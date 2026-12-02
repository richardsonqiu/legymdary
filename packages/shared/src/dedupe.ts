/**
 * One person, several apps reporting the same thing. Garmin Connect writes into Apple Health,
 * so a user with both connected here would otherwise see every day and every workout twice.
 * Nothing is ever added together: for each day value and each workout, ONE record is shown.
 *
 * The rule on "Auto" when Apple Health and Garmin both have it:
 *   - Apple Health first.
 *   - Garmin when it has more: more data points (sleep score, HRV status, training load…), or,
 *     for running totals (steps, calories), a total over 10% higher, which means Apple Health's
 *     copy of that day is incomplete (the phone has not synced since).
 * Pure: used by the server (lib/sources.ts, lib/analysis/extract.ts) and by tests.
 */
import { sourceOfKey, type Device, type Prefs } from "./sources-shared";

/* ---- day values --------------------------------------------------- */

export type DayValues = Record<string, unknown>;

type Group = {
  /** Fields that come from the same record, so two devices' measuring systems are never mixed. */
  fields: string[];
  /** A running total: a clearly higher number means a more complete day. */
  total?: string;
};

export const DAY_GROUPS: Record<"activity" | "sleep" | "recovery", Group[]> = {
  activity: [
    { fields: ["totalKcal", "activeKcal", "bmrKcal"], total: "totalKcal" },
    { fields: ["steps"], total: "steps" },
    { fields: ["intensityMinutes"] },
    { fields: ["consumedKcal"] },
  ],
  sleep: [{ fields: ["sleepSeconds", "sleepScore"] }],
  // Apple's HRV (SDNN) and Garmin's (RMSSD) are different measures: take all three from one.
  recovery: [{ fields: ["restingHr"] }, { fields: ["hrvLastNight", "hrvWeeklyAvg", "hrvStatus"] }],
};

/** How much higher a running total must be before the other record counts as more complete. */
export const MORE_COMPLETE = 1.1;

const points = (r: DayValues | undefined, fields: string[]) => (r ? fields.filter((f) => r[f] != null).length : 0);

/** Apple Health or Garmin for one group of fields; null when neither has any of them. */
export function pickDayRecord<T extends DayValues>(apple: T | undefined, garmin: T | undefined, group: Group): T | null {
  const a = points(apple, group.fields);
  const g = points(garmin, group.fields);
  if (!a && !g) return null;
  if (g > a) return garmin!;
  if (a > g) return apple!;
  if (group.total) {
    const av = apple![group.total];
    const gv = garmin![group.total];
    if (typeof av === "number" && typeof gv === "number" && gv > av * MORE_COMPLETE) return garmin!;
  }
  return apple!;
}

/* ---- workouts ----------------------------------------------------- */

export type SessionLike = {
  /** "apple-…", "hc-…", "oura-…", "sheet-…", or Garmin's own activity id. */
  key: string;
  /** Local start, "YYYY-MM-DD HH:MM:SS" or with a T. */
  start: string | null;
  durationSec: number | null;
  distanceM: number | null;
  calories: number | null;
  avgHr: number | null;
  trainingLoad: number | null;
};

/** Apps that collect from other apps can hold two copies of one session themselves. */
const HUBS = new Set<string>(["apple", "health_connect"]);
const TIE: Device[] = ["apple", "health_connect", "garmin", "oura"];

function seconds(local: string | null): number | null {
  const m = local ? /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?/.exec(local) : null;
  return m ? Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] ?? 0)) / 1000 : null;
}

const near = (a: number | null, b: number | null, tolerance: number) =>
  a != null && b != null && a > 0 && b > 0 && Math.abs(a - b) <= Math.max(a, b) * tolerance;

export const sessionPoints = (s: SessionLike) =>
  [s.durationSec, s.distanceM, s.calories, s.avgHr, s.trainingLoad].filter((v) => v != null && v > 0).length;

/**
 * Whether two records are the same session, and how far apart their starts are (smaller = surer).
 * Either they overlap in time, or (different devices only) they are identical sessions whose local
 * times differ by a time-zone step, which happens when history is imported after travelling.
 */
export function sameSession(x: SessionLike, y: SessionLike): number | null {
  const dx = sourceOfKey(x.key);
  const dy = sourceOfKey(y.key);
  if (dx === "sheet" || dy === "sheet") return null; // typed in by the user: always kept
  if (dx === dy && !HUBS.has(dx)) return null;
  const a = seconds(x.start);
  const b = seconds(y.start);
  if (a == null || b == null) return null;
  const gap = Math.abs(a - b);
  if (gap <= 5 * 60) return gap;
  const durX = x.durationSec ?? 0;
  const durY = y.durationSec ?? 0;
  const shared = Math.min(a + durX, b + durY) - Math.max(a, b);
  if (durX > 0 && durY > 0 && shared >= Math.min(durX, durY) / 2) return gap;

  if (dx === dy || gap > 14 * 3600) return null;
  const offStep = Math.min(gap % 900, 900 - (gap % 900));
  if (offStep > 120 || !durX || !durY || Math.abs(durX - durY) > 60) return null;
  const identical =
    x.distanceM && y.distanceM ? near(x.distanceM, y.distanceM, 0.02) : near(x.calories, y.calories, 0.03);
  // Ranked after every real overlap.
  return identical ? 24 * 3600 + gap : null;
}

/** Records grouped by the session they describe. */
export function groupSessions<T extends SessionLike>(items: T[]): T[][] {
  const groupOf = items.map((_, i) => i);
  const members = items.map((x) => [x]);
  const pairs: [number, number, number][] = [];
  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      const gap = sameSession(items[i], items[j]);
      if (gap != null) pairs.push([gap, i, j]);
    }
  }
  pairs.sort((p, q) => p[0] - q[0]);
  for (const [, i, j] of pairs) {
    const a = groupOf[i];
    const b = groupOf[j];
    if (a === b) continue;
    // One Garmin (or Oura) activity per session: two of them are two sessions.
    const devices = new Set(members[a].map((m) => sourceOfKey(m.key)));
    if (members[b].some((m) => devices.has(sourceOfKey(m.key)) && !HUBS.has(sourceOfKey(m.key)))) continue;
    for (let k = 0; k < groupOf.length; k++) if (groupOf[k] === b) groupOf[k] = a;
    members[a].push(...members[b]);
    members[b] = [];
  }
  return members.filter((m) => m.length);
}

/** The record to show for one session: the user's chosen device, else the one with most data (Apple first). */
export function chooseSession<T extends SessionLike>(group: T[], pref: Prefs["workouts"]): T {
  const rank = (s: T) => TIE.indexOf(sourceOfKey(s.key) as Device);
  const preferred = pref === "auto" ? [] : group.filter((s) => sourceOfKey(s.key) === pref);
  return [...(preferred.length ? preferred : group)].sort((x, y) => sessionPoints(y) - sessionPoints(x) || rank(x) - rank(y))[0];
}

/** One record per session, in the order given. */
export function dedupeSessions<T extends SessionLike>(items: T[], pref: Prefs["workouts"]): T[] {
  const keep = new Set(groupSessions(items).map((g) => chooseSession(g, pref)));
  return items.filter((x) => keep.has(x));
}
