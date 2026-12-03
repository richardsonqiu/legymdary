import { emptyRawHealth, hasRealData, healthTypeLabel, type HealthSample, type RawHealth, type RawSleepSegment, type RawWorkout, type SleepStageName } from "@legymdary/shared";
import type { ReadRecordsResult, RecordType } from "react-native-health-connect";
import { dayBounds, makeSync } from "./sync";
import type { HealthApi } from "./types";

/** Health Connect through react-native-health-connect. Mapping to the server batch is in @legymdary/shared. */
type HC = typeof import("react-native-health-connect");
type Permission = Parameters<HC["requestPermission"]>[0][number];
type Range = { operator: "between"; startTime: string; endTime: string };

/** Loaded on first use so a build without the native module (Expo Go) still opens; the screen then says "not available". */
function hc(): HC | null {
  try {
    return require("react-native-health-connect") as HC;
  } catch {
    return null;
  }
}

/**
 * Everything the iOS reader reads, in Health Connect terms: daily totals, nights, workouts, weigh-ins, and the
 * readings averaged over nights and workouts (heart rate, HRV, breathing, blood oxygen). Keep in sync with app.json.
 */
const RECORDS = [
  "Steps",
  "ActiveCaloriesBurned",
  "BasalMetabolicRate",
  "RestingHeartRate",
  "SleepSession",
  "Weight",
  "BodyFat",
  "ExerciseSession",
  "Distance",
  "HeartRate",
  "HeartRateVariabilityRmssd",
  "RespiratoryRate",
  "OxygenSaturation",
] as const;
type Rec = (typeof RECORDS)[number];
/** Lets the app read further back than 30 days before access was granted, so history imports like Apple Health. */
const HISTORY = "ReadHealthDataHistory";
const PERMISSIONS: Permission[] = [
  ...RECORDS.map((recordType): Permission => ({ accessType: "read", recordType })),
  { accessType: "read", recordType: HISTORY } as Permission,
];

export const healthName = "Health Connect";

export const isAvailable: HealthApi["isAvailable"] = async () => {
  const m = hc();
  if (!m) return false;
  try {
    return (await m.getSdkStatus()) === m.SdkAvailabilityStatus.SDK_AVAILABLE && (await m.initialize());
  } catch {
    return false;
  }
};

/** Read permissions the user has allowed (record types, plus "ReadHealthDataHistory"). */
async function grantedTypes(m: HC): Promise<Set<string>> {
  const granted = await m.getGrantedPermissions();
  return new Set(granted.filter((p) => p.accessType === "read").map((p) => p.recordType as string));
}

export const getPermissionState: HealthApi["getPermissionState"] = async () => {
  const m = hc();
  if (!m) return "unavailable";
  try {
    // Health Connect is missing (Android 13 and older) or needs an update: send the user to the store.
    if ((await m.getSdkStatus()) !== m.SdkAvailabilityStatus.SDK_AVAILABLE) return "needs_install";
  } catch {
    return "unavailable";
  }
  if (!(await isAvailable())) return "unavailable";
  const have = await grantedTypes(m);
  return RECORDS.some((r) => have.has(r)) ? "granted" : "needed";
};

/** Plain names of requested types that are switched off in Health Connect (empty when all are allowed). */
export const missingPermissions: HealthApi["missingPermissions"] = async () => {
  const m = hc();
  if (!m || !(await isAvailable())) return [];
  const have = await grantedTypes(m);
  return RECORDS.filter((r) => !have.has(r)).map(healthTypeLabel);
};

/** True when "Access past data" is allowed, so the whole history can be imported (otherwise ~30 days). */
export const canReadHistory: HealthApi["canReadHistory"] = async () => {
  const m = hc();
  if (!m || !(await isAvailable())) return false;
  return (await grantedTypes(m)).has(HISTORY);
};

export const requestPermissions: HealthApi["requestPermissions"] = async () => {
  if (!(await isAvailable())) return false;
  const granted = await hc()!.requestPermission(PERMISSIONS);
  return granted.some((p) => p.accessType === "read" && (RECORDS as readonly string[]).includes(p.recordType));
};

/** Every page of a record type in the range. */
async function all<T extends RecordType>(m: HC, type: T, range: Range): Promise<ReadRecordsResult<T>["records"]> {
  const out: ReadRecordsResult<T>["records"] = [];
  let pageToken: string | undefined;
  do {
    const page = await m.readRecords(type, { timeRangeFilter: range, pageSize: 1000, pageToken });
    out.push(...page.records);
    pageToken = page.pageToken;
  } while (pageToken);
  return out;
}

const origin = (r: { metadata?: { dataOrigin?: string } }) => r.metadata?.dataOrigin ?? "";
const ms = (iso: string) => new Date(iso).getTime();

/**
 * Daily totals from raw records: summed per app, then the largest app per day (phone and watch both count steps).
 * Used when Health Connect's own aggregate comes back empty, which happens when the writing app is not on its
 * data-source priority list (aggregates only count apps on that list).
 */
function largestAppPerDay<T extends { startTime: string; metadata?: { dataOrigin?: string } }>(records: T[], value: (r: T) => number): HealthSample[] {
  const byDay = new Map<string, Map<string, { start: string; v: number }>>();
  for (const r of records) {
    const d = new Date(r.startTime);
    const day = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    const apps = byDay.get(day) ?? new Map<string, { start: string; v: number }>();
    const cur = apps.get(origin(r)) ?? { start: new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12).toISOString(), v: 0 };
    cur.v += value(r);
    apps.set(origin(r), cur);
    byDay.set(day, apps);
  }
  return [...byDay.values()].map((apps) => [...apps.values()].reduce((a, b) => (b.v > a.v ? b : a))).map((b) => ({ start: b.start, value: b.v })).filter((s) => s.value > 0);
}

/** Health Connect SleepStageType values. */
const STAGE: Record<number, SleepStageName> = { 0: "asleep", 1: "awake", 2: "asleep", 4: "light", 5: "deep", 6: "rem", 7: "awake" };
// Apple workout activity names for the types the app treats specially; any other type is its own name in CamelCase.
const ACTIVITY: Record<string, string> = {
  STRENGTH_TRAINING: "TraditionalStrengthTraining",
  WEIGHTLIFTING: "TraditionalStrengthTraining",
  CALISTHENICS: "FunctionalStrengthTraining",
  HIGH_INTENSITY_INTERVAL_TRAINING: "HighIntensityIntervalTraining",
  RUNNING_TREADMILL: "Running",
  BIKING: "Cycling",
  BIKING_STATIONARY: "Cycling",
  SWIMMING_POOL: "Swimming",
  SWIMMING_OPEN_WATER: "Swimming",
  ROWING_MACHINE: "Rowing",
  STAIR_CLIMBING_MACHINE: "StairClimbing",
  OTHER_WORKOUT: "Other",
};
const camel = (s: string) => s.toLowerCase().replace(/(^|_)(\w)/g, (_, __, c: string) => c.toUpperCase());

export const read: HealthApi["read"] = async (from, to) => {
  const m = hc();
  if (!m || !(await isAvailable())) throw new Error("Health Connect is not available on this device.");
  const { start, end } = dayBounds(from, to);
  const range: Range = { operator: "between", startTime: start.toISOString(), endTime: end.toISOString() };
  const out: RawHealth = emptyRawHealth();
  // A type switched off in Health Connect is skipped (empty) instead of failing the whole sync.
  const have = await grantedTypes(m);
  const ifGranted = <T,>(type: Rec, f: () => Promise<T[]>): Promise<T[]> => (have.has(type) ? f() : Promise.resolve([]));
  /** Extra readings (heart rate, HRV, breathing, blood oxygen) never fail the whole sync, as on iOS. */
  const optional = <T,>(type: Rec, f: () => Promise<T[]>): Promise<T[]> => ifGranted(type, f).catch((): T[] => []);

  const perDay = async <T extends "Steps" | "ActiveCaloriesBurned" | "BasalMetabolicRate">(recordType: T, pick: (r: never) => number): Promise<HealthSample[]> => {
    // Aggregates remove the overlap between phone and watch that summing raw records would double count.
    const groups = await m.aggregateGroupByPeriod({ recordType, timeRangeFilter: range, timeRangeSlicer: { period: "DAYS", length: 1 } });
    // A day with no records still returns a computed default (basal rate), so days without a data origin are dropped.
    return groups.filter((g) => hasRealData(g.result)).map((g) => ({ start: g.startTime, value: pick(g.result as never) })).filter((s) => Number.isFinite(s.value) && s.value > 0);
  };

  // Nights start the evening before `from`, so the first night is whole; overnight readings use the same window.
  const sleepRange: Range = { ...range, startTime: new Date(start.getTime() - 18 * 3600_000).toISOString() };
  const [steps, active, basal, rhr, sleep, weight, fat, sessions, heart, hrv, resp, oxygen] = await Promise.all([
    ifGranted("Steps", () => perDay("Steps", (r: { COUNT_TOTAL: number }) => r.COUNT_TOTAL)),
    ifGranted("ActiveCaloriesBurned", () => perDay("ActiveCaloriesBurned", (r: { ACTIVE_CALORIES_TOTAL: { inKilocalories: number } }) => r.ACTIVE_CALORIES_TOTAL.inKilocalories)),
    ifGranted("BasalMetabolicRate", () => perDay("BasalMetabolicRate", (r: { BASAL_CALORIES_TOTAL: { inKilocalories: number } }) => r.BASAL_CALORIES_TOTAL.inKilocalories)),
    ifGranted("RestingHeartRate", () => all(m, "RestingHeartRate", range)),
    ifGranted("SleepSession", () => all(m, "SleepSession", sleepRange)),
    ifGranted("Weight", () => all(m, "Weight", range)),
    ifGranted("BodyFat", () => all(m, "BodyFat", range)),
    ifGranted("ExerciseSession", () => all(m, "ExerciseSession", range)),
    optional("HeartRate", () => all(m, "HeartRate", sleepRange)),
    optional("HeartRateVariabilityRmssd", () => all(m, "HeartRateVariabilityRmssd", sleepRange)),
    optional("RespiratoryRate", () => all(m, "RespiratoryRate", sleepRange)),
    optional("OxygenSaturation", () => all(m, "OxygenSaturation", sleepRange)),
  ]);

  // Raw active-calorie and distance records: the fallback for empty aggregates, and each workout's own totals.
  const needRawActive = have.has("ActiveCaloriesBurned") && (active.length === 0 || sessions.length > 0);
  const [rawActive, rawDistance] = await Promise.all([
    needRawActive ? all(m, "ActiveCaloriesBurned", range).catch(() => []) : Promise.resolve([]),
    have.has("Distance") && sessions.length > 0 ? all(m, "Distance", range).catch(() => []) : Promise.resolve([]),
  ]);

  out.steps = steps.length || !have.has("Steps") ? steps : largestAppPerDay(await all(m, "Steps", range), (r) => r.count);
  out.activeKcal = active.length ? active : largestAppPerDay(rawActive, (r) => r.energy.inKilocalories);
  out.basalKcal = basal;
  out.restingHr = rhr.map((r) => ({ start: r.time, value: r.beatsPerMinute }));
  out.weightKg = weight.map((r) => ({ start: r.time, value: r.weight.inKilograms }));
  out.bodyFatPct = fat.map((r) => ({ start: r.time, value: r.percentage }));
  out.heartRate = heart.flatMap((r) => r.samples.map((s) => ({ start: s.time, value: s.beatsPerMinute })));
  // Health Connect's HRV is RMSSD in ms (like Garmin); Apple's is SDNN. Each is only compared with your own baseline.
  out.hrv = hrv.map((r) => ({ start: r.time, value: r.heartRateVariabilityMillis }));
  out.respiratoryRate = resp.map((r) => ({ start: r.time, value: r.rate }));
  out.spo2 = oxygen.map((r) => ({ start: r.time, value: r.percentage }));
  out.sleep = sleep.flatMap((s): RawSleepSegment[] =>
    s.stages?.length
      ? s.stages.flatMap((g) => (STAGE[g.stage] ? [{ start: g.startTime, end: g.endTime, stage: STAGE[g.stage] }] : []))
      : [{ start: s.startTime, end: s.endTime, stage: "asleep" }],
  );
  // Exercise minutes: the time in workouts each day (Health Connect has no "exercise minutes" type like Apple's ring).
  // Two apps can record the same workout (watch and phone): overlapping sessions count once.
  const spans: { start: string; a: number; b: number }[] = [];
  for (const s of [...sessions].sort((x, y) => ms(x.startTime) - ms(y.startTime))) {
    const last = spans[spans.length - 1];
    if (last && ms(s.startTime) < last.b) last.b = Math.max(last.b, ms(s.endTime));
    else spans.push({ start: s.startTime, a: ms(s.startTime), b: ms(s.endTime) });
  }
  out.exerciseMin = spans.map((s) => ({ start: s.start, value: (s.b - s.a) / 60_000 })).filter((s) => s.value > 0);

  const names = Object.fromEntries(Object.entries(m.ExerciseType).map(([name, n]) => [n, name]));
  /** Records the workout's own app wrote inside the workout (a watch writes one calorie / distance record per workout). */
  const own = <R extends { startTime: string; endTime: string; metadata?: { dataOrigin?: string } }>(list: R[], s: { startTime: string; endTime: string; metadata?: { dataOrigin?: string } }) =>
    list.filter((r) => origin(r) === origin(s) && ms(r.startTime) >= ms(s.startTime) && ms(r.endTime) <= ms(s.endTime));
  const aggregate = async (startTime: string, endTime: string) => {
    const timeRangeFilter = { operator: "between", startTime, endTime } as const;
    // A failed lookup leaves the number empty; the workout itself is still synced.
    const [kcal, dist] = await Promise.all([
      (have.has("ActiveCaloriesBurned") ? m.aggregateRecord({ recordType: "ActiveCaloriesBurned", timeRangeFilter }) : Promise.reject(new Error("not allowed"))).then((r) => r.ACTIVE_CALORIES_TOTAL.inKilocalories, () => null),
      (have.has("Distance") ? m.aggregateRecord({ recordType: "Distance", timeRangeFilter }) : Promise.reject(new Error("not allowed"))).then((r) => r.DISTANCE.inMeters, () => null),
    ]);
    return { kcal: kcal || null, distanceM: dist || null };
  };
  out.workouts = [];
  for (const s of sessions) {
    if (!s.metadata?.id) continue;
    const name = names[s.exerciseType] ?? "OTHER_WORKOUT";
    const ownKcal = own(rawActive, s).reduce((n, r) => n + r.energy.inKilocalories, 0);
    const ownDist = own(rawDistance, s).reduce((n, r) => n + r.distance.inMeters, 0);
    // Prefer what the workout's app wrote for it; otherwise Health Connect's total over the workout's time.
    const agg = ownKcal > 0 && (ownDist > 0 || !have.has("Distance")) ? { kcal: null, distanceM: null } : await aggregate(s.startTime, s.endTime);
    const w: RawWorkout = {
      id: s.metadata.id,
      start: s.startTime,
      end: s.endTime,
      activity: ACTIVITY[name] ?? camel(name),
      kcal: ownKcal > 0 ? ownKcal : agg.kcal,
      distanceM: ownDist > 0 ? ownDist : agg.distanceM,
    };
    out.workouts.push(w);
  }
  return out;
};

export const sync: HealthApi["sync"] = makeSync("health_connect", read, canReadHistory);
export const healthApi = { isAvailable, missingPermissions, canReadHistory, getPermissionState, requestPermissions, read, sync } satisfies HealthApi;
export type { PermissionState, SyncResult } from "./types";
