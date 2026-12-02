import { addDaysStr, buildBatchRequests, localDate, type ApiClient, type HealthSource, type RawHealth } from "@legymdary/shared";
import * as SecureStore from "expo-secure-store";
import type { SyncProgress, SyncResult } from "./types";

/** First sync reads this many days; later syncs start a little before the last one. */
const FIRST_DAYS = 30;
const OVERLAP_DAYS = 2;
/** Health Connect keeps 30 days before the grant by default; cap a normal sync's lookback either way. */
const MAX_DAYS = 90;

/**
 * Apple Health keeps years of data, so it is imported in full (this replaces the export.zip upload):
 * 30-day windows, newest first, until HISTORY_EMPTY_STOP windows in a row hold nothing, or HISTORY_MAX_DAYS.
 */
const HISTORY_WINDOW_DAYS = 30;
const HISTORY_EMPTY_STOP = 6;
const HISTORY_MAX_DAYS = 3650;
/**
 * Bump when the reader starts reading something new (a data type, or workouts that an older build missed):
 * everyone who already connected gets their history imported again once, so nothing from before stays missing.
 */
// health_connect 2: heart rate, HRV, breathing, blood oxygen and exercise minutes, and full history with past-data access.
const READER_VERSION: Record<HealthSource, number> = { apple: 2, health_connect: 2 };

const key = (userId: string, source: HealthSource, name: string) => `legymdary.health.${userId.replace(/[^\w.-]/g, "_")}.${source}.${name}`;
const get = (userId: string, source: HealthSource, name: string) => SecureStore.getItemAsync(key(userId, source, name)).catch(() => null);
const set = (userId: string, source: HealthSource, name: string, v: string) => SecureStore.setItemAsync(key(userId, source, name), v);

/** When the last sync finished, as an ISO time, or null. Kept in SecureStore (already a dependency), one cursor per user and source. */
export async function getLastSync(userId: string, source: HealthSource): Promise<string | null> {
  return get(userId, source, "lastSync");
}

const daysAgo = (n: number, from = new Date()) => localDate(new Date(from.getFullYear(), from.getMonth(), from.getDate() - n, 12).toISOString());

/** The date range a normal sync reads. */
export function syncWindow(lastSync: string | null, now = new Date()): { from: string; to: string } {
  const to = localDate(now.toISOString());
  const earliest = daysAgo(MAX_DAYS, now);
  if (!lastSync) return { from: daysAgo(FIRST_DAYS - 1, now), to };
  const last = new Date(lastSync);
  if (Number.isNaN(last.getTime())) return { from: daysAgo(FIRST_DAYS - 1, now), to };
  const from = daysAgo(OVERLAP_DAYS, last);
  return { from: from < earliest ? earliest : from, to };
}

const isEmpty = (r: RawHealth) => Object.values(r).every((list) => list.length === 0);

type Counts = Omit<SyncResult, "from" | "to" | "empty">;
const zero = (): Counts => ({ requests: 0, days: 0, sleep: 0, workouts: 0, body: 0 });

/** Reads one window and posts it. Returns null when the read was empty (nothing posted). */
async function syncWindowOnce(
  api: Pick<ApiClient, "syncHealthBatch">,
  source: HealthSource,
  read: (from: string, to: string) => Promise<RawHealth>,
  from: string,
  to: string,
): Promise<Counts | null> {
  const raw = await read(from, to);
  if (isEmpty(raw)) return null;
  const requests = buildBatchRequests(raw, source, from, to);
  for (const r of requests) await api.syncHealthBatch(r);
  const count = (pick: (r: (typeof requests)[number]) => number) => requests.reduce((n, r) => n + pick(r), 0);
  return { requests: requests.length, days: count((r) => r.days.length), sleep: count((r) => r.sleep.length), workouts: count((r) => r.workouts.length), body: count((r) => r.body.length) };
}

const add = (a: Counts, b: Counts | null): Counts =>
  b ? { requests: a.requests + b.requests, days: a.days + b.days, sleep: a.sleep + b.sleep, workouts: a.workouts + b.workouts, body: a.body + b.body } : a;

/**
 * Builds `sync` for one platform from its `read`.
 * - When all history can be read (Apple Health always; Health Connect with "Access past data"), the first time,
 *   after READER_VERSION changes, or with `history`: imports all history, window by window. Progress is saved
 *   after each window, so an interrupted import carries on where it stopped.
 * - Health Connect without past-data access: a READER_VERSION change re-reads the first-sync window once.
 * - Otherwise: reads from a little before the last sync.
 * The cursor moves only after every chunk was accepted, and not at all when the newest read returned nothing
 * (denied reads look empty, and moving on would skip that history).
 */
export function makeSync(source: HealthSource, read: (from: string, to: string) => Promise<RawHealth>, canReadHistory: () => Promise<boolean>) {
  const run = async (
    api: Pick<ApiClient, "syncHealthBatch">,
    userId: string,
    opts: { full?: boolean; history?: boolean; onProgress?: (p: SyncProgress) => void } = {},
  ): Promise<SyncResult> => {
    const started = new Date();
    const today = localDate(started.toISOString());
    const version = String(READER_VERSION[source]);
    const doneVersion = await get(userId, source, "historyVersion");
    const fullHistory = await canReadHistory().catch(() => false);

    if (fullHistory && (opts.history || doneVersion !== version)) {
      // Resume an interrupted import of this version; a requested re-import starts over.
      const resumeFrom = opts.history ? null : await get(userId, source, `historyNext.v${version}`);
      let to = resumeFrom ?? today;
      let counts = zero();
      let emptyRun = 0;
      let windows = 0;
      let oldest = to;
      const limit = addDaysStr(today, -HISTORY_MAX_DAYS);
      while (to >= limit && emptyRun < HISTORY_EMPTY_STOP) {
        const from = addDaysStr(to, -(HISTORY_WINDOW_DAYS - 1));
        opts.onProgress?.({ from, to, windows, workouts: counts.workouts });
        const got = await syncWindowOnce(api, source, read, from, to);
        // Newest window empty on a fresh start: most likely denied access. Leave the cursor alone.
        if (!got && windows === 0 && !resumeFrom) return { from, to, ...zero(), empty: true };
        emptyRun = got ? 0 : emptyRun + 1;
        counts = add(counts, got);
        windows++;
        oldest = from;
        to = addDaysStr(from, -1);
        await set(userId, source, `historyNext.v${version}`, to);
      }
      await set(userId, source, "historyVersion", version);
      await set(userId, source, "lastSync", started.toISOString());
      return { from: oldest, to: today, ...counts, empty: false };
    }

    // A newer reader reads more types: read the first-sync window again once so recent days get them too.
    const reread = opts.full || opts.history || doneVersion !== version;
    const { from, to } = syncWindow(reread ? null : await getLastSync(userId, source), started);
    const got = await syncWindowOnce(api, source, read, from, to);
    if (!got) return { from, to, ...zero(), empty: true };
    await set(userId, source, "lastSync", started.toISOString());
    await set(userId, source, "historyVersion", version);
    return { from, to, ...got, empty: false };
  };

  // One sync at a time: a "Sync now" tap during the automatic one waits for it instead of reading twice.
  let running: ReturnType<typeof run> | null = null;
  return (...args: Parameters<typeof run>) => {
    const opts = args[2];
    if (running && !opts?.full && !opts?.history) return running;
    const next = (running ?? Promise.resolve()).catch(() => {}).then(() => run(...args));
    running = next;
    void next.catch(() => {}).finally(() => {
      if (running === next) running = null;
    });
    return next;
  };
}

/** How old the last sync must be before opening the app syncs again. */
const AUTO_GAP_MS = 15 * 60_000;

/**
 * Whether opening the app should sync on its own: only after a first sync (never starts a
 * permission sheet or a long history import) and not more often than every 15 minutes.
 */
export async function autoSyncDue(userId: string, source: HealthSource, now = Date.now()): Promise<boolean> {
  const last = await get(userId, source, "lastSync");
  if (!last) return false;
  if (source === "apple" && (await get(userId, source, "historyVersion")) !== String(READER_VERSION[source])) return false;
  return now - Date.parse(last) >= AUTO_GAP_MS;
}

/** Marks that the iOS permission sheet was shown (HealthKit cannot be asked what was allowed). */
export const iosAskedKey = "legymdary.health.ios.asked";

/** Local midnight at the start of `date` (YYYY-MM-DD) and of the day after `date`. */
export function dayBounds(from: string, to: string): { start: Date; end: Date } {
  const [fy, fm, fd] = from.split("-").map(Number);
  const [ty, tm, td] = to.split("-").map(Number);
  return { start: new Date(fy, fm - 1, fd), end: new Date(ty, tm - 1, td + 1) };
}
