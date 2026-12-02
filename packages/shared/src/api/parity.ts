import { z } from "zod";
import { consistencyDaySchema } from "./body-plan";
import { dayTotalsSchema, readinessSchema, targetsSchema, ymdSchema } from "./food";
import type { Requester } from "./progress-client";

/**
 * Data the phone needs to match the web screens: meal rhythm, the Home guide, calorie balance,
 * body scans. Every route is read-only and additive. A client that finds one missing (an older
 * server answers 404) shows the screen without that card.
 */

const nn = z.number().nullable();
const band = z.enum(["limited", "fair", "good", "nutritious"]);

/* ---------------- GET /api/v1/meals/rhythm?date= ---------------- */

export const timedMealSchema = z.object({
  id: z.number(),
  name: z.string(),
  mealType: z.string(),
  date: ymdSchema,
  /** Minutes after midnight, in the user's zone. */
  minutes: z.number(),
  band: band.nullable(),
  calories: z.number(),
  /** The time was guessed (older meals). */
  estimated: z.boolean(),
});
export type TimedMealDto = z.infer<typeof timedMealSchema>;

const verdictSchema = z.object({ tone: z.enum(["good", "ok", "watch"]), word: z.string() });
const range = z.tuple([z.number(), z.number()]);

export const regularitySchema = z.object({
  days: z.number(),
  needed: z.number(),
  calibrating: z.boolean(),
  score: nn,
  label: z.string(),
  firstAvg: nn,
  firstSd: nn,
  lastAvg: nn,
  lastSd: nn,
  firstRange: range.nullable(),
  lastRange: range.nullable(),
  windowAvg: nn,
  lateDays: z.number(),
  verdicts: z.object({ first: verdictSchema, last: verdictSchema, window: verdictSchema, late: verdictSchema }).nullable(),
  sleep: z.object({ lateAvg: z.number(), otherAvg: z.number(), lateNights: z.number(), otherNights: z.number() }).nullable(),
  actions: z.array(z.string()),
  excluded: z.number(),
});
export type RegularityDto = z.infer<typeof regularitySchema>;

export const rhythmResponseSchema = z.object({
  date: ymdSchema,
  regularity: regularitySchema,
  /** Meals with a time on `date`. */
  day: z.array(timedMealSchema),
  /** Meals with a time in the 7 days up to `date`. */
  week: z.array(timedMealSchema),
});
export type RhythmResponse = z.infer<typeof rhythmResponseSchema>;

/* ---------------- GET /api/v1/stats/balance ---------------- */

export const balanceSchema = z.object({
  period: z.enum(["week", "month", "year"]),
  from: ymdSchema,
  to: ymdSchema,
  days: z.number(),
  counted: z.number(),
  eaten: z.number(),
  burned: z.number(),
  balance: z.number(),
  avgDaily: nn,
  estimateKg: nn,
  scale: z.object({ change: z.number(), from: z.number(), to: z.number(), weighIns: z.number() }).nullable(),
  vsTarget: nn,
  vsTargetDays: z.number(),
  compareDays: z.number(),
  estimatedBurn: z.boolean(),
  bars: z.array(z.object({ label: z.string(), value: nn, date: ymdSchema })),
});
export type BalanceDto = z.infer<typeof balanceSchema>;

const byPeriod = <T extends z.ZodType>(s: T) => z.object({ week: s, month: s, year: s });

export const balanceResponseSchema = z.object({
  direction: z.enum(["lose", "gain", "maintain"]),
  /** The plan's daily calorie change vs maintenance, or null without a plan. */
  planDaily: nn,
  balance: byPeriod(balanceSchema),
  verdicts: byPeriod(z.string().nullable()),
});
export type BalanceResponse = z.infer<typeof balanceResponseSchema>;

/* ---------------- GET /api/v1/body-scans ---------------- */

export const bodyScanSchema = z.object({
  id: z.number(),
  date: ymdSchema,
  time: z.string().nullable(),
  device: z.string(),
  score: nn,
  weight: nn,
  skeletalMuscle: nn,
  fatMass: nn,
  bodyFatPct: nn,
  bmi: nn,
  visceralFat: nn,
  waistHip: nn,
  totalBodyWater: nn,
  protein: nn,
  mineral: nn,
  bmr: nn,
  smi: nn,
  /** JSON text; parse with parseSegments from @legymdary/shared. */
  segmentalLean: z.string().nullable(),
  segmentalFat: z.string().nullable(),
  bodyType: z.string().nullable(),
  /** JSON text { upper, lower, upperLower }. */
  balance: z.string().nullable(),
});
export type BodyScanDto = z.infer<typeof bodyScanSchema>;

export const bodyScansResponseSchema = z.object({
  /** Oldest first, like the web. */
  scans: z.array(bodyScanSchema),
  targetBodyFat: nn,
});
export type BodyScansResponse = z.infer<typeof bodyScansResponseSchema>;

/* ---------------- GET /api/v1/home/guide ---------------- */

/** The inputs of the web's Today guide, built on the server. The last 14 days only for `consistency` and `readinessByDate`. */
export const guideResponseSchema = z.object({
  weight: nn,
  weightDate: ymdSchema.nullable(),
  bodyFat: nn,
  bodyFatSource: z.string().nullable(),
  scan: z.object({ date: ymdSchema, muscleChange: nn, fatChange: nn, legAdvice: z.boolean() }).nullable(),
  goalText: z.string().nullable(),
  eta: ymdSchema.nullable(),
  weeklyRate: nn,
  direction: z.enum(["lose", "gain", "maintain"]),
  targets: targetsSchema.nullable(),
  hasGoal: z.boolean(),
  totals: z.array(dayTotalsSchema),
  consistency: z.array(consistencyDaySchema),
  readinessByDate: z.record(z.string(), readinessSchema.nullable()),
  sleepDebtHours: nn,
  garminConnected: z.boolean(),
  loggedSlots: z.array(z.string()),
  skippedSlots: z.array(z.string()),
  hasMeal: z.boolean(),
  hasWorkout: z.boolean(),
  hasScan: z.boolean(),
});
export type GuideResponse = z.infer<typeof guideResponseSchema>;

export function parityMethods(request: Requester) {
  return {
    /** Meal-time regularity and the meals behind it (the web's Meal rhythm card). */
    mealRhythm: (date?: string): Promise<RhythmResponse> => request("GET", `/api/v1/meals/rhythm${date ? `?date=${date}` : ""}`, rhythmResponseSchema),
    /** Calorie balance for the last week, month and year (the web's Calorie balance card). */
    calorieBalance: (): Promise<BalanceResponse> => request("GET", "/api/v1/stats/balance", balanceResponseSchema),
    /** InBody scans, read only. Adding or editing a scan stays on the web. */
    bodyScans: (): Promise<BodyScansResponse> => request("GET", "/api/v1/body-scans", bodyScansResponseSchema),
    /** What the web's Today guide is built from. */
    homeGuide: (): Promise<GuideResponse> => request("GET", "/api/v1/home/guide", guideResponseSchema),
  };
}
