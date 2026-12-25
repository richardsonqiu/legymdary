import { z } from "zod";
import { shareCardSchema } from "./share";
import { ymdSchema } from "./food";

/** GET /api/v1/insights?date=YYYY-MM-DD: the recovery and nutrition summary the web Insights page shows (no AI brief). */

const nn = z.number().nullable();
/** Optional field that never fails the whole reply: missing or malformed becomes undefined. */
const soft = <T extends z.ZodType>(s: T) => s.optional().catch(undefined);
const trendSchema = z.object({ now: nn, usual: nn, dir: z.enum(["up", "down", "flat"]).nullable() });

export const insightsReadinessSchema = z.object({
  score: z.number(),
  band: z.enum(["push", "normal", "easy"]),
  label: z.string(),
  confidence: z.enum(["high", "medium", "low"]),
  contributors: z.array(z.object({ label: z.string(), score: z.number(), detail: z.string() })),
});

export const insightsSleepSchema = z.object({
  hours: nn,
  needHours: z.number(),
  score: nn,
  bedtime: z.string().nullable(),
  wake: z.string().nullable(),
  hrv: nn,
  hrvUsual: nn,
  restingHr: nn,
  restingHrUsual: nn,
  bodyBatteryAtWake: nn,
  /** One-line verdict from the rules-only sleep summary. */
  headline: z.string().nullable(),
  verdict: z.enum(["excellent", "good", "fair", "poor"]).nullable(),
});

const stageSchema = z.object({
  key: z.enum(["deep", "rem", "light", "awake"]),
  minutes: z.number(),
  pct: z.number(),
  typical: z.tuple([z.number(), z.number()]).nullable(),
  status: z.enum(["low", "ok", "high"]).nullable(),
});

export const insightsSleepSummarySchema = z.object({
  date: ymdSchema,
  hours: z.number(),
  minutes: z.number(),
  needHours: z.number(),
  pctOfNeed: z.number(),
  score: nn,
  verdict: z.enum(["excellent", "good", "fair", "poor"]),
  headline: z.string(),
  stages: z.array(stageSchema),
  efficiency: nn,
  awakeMin: nn,
  awakeCount: nn,
  restless: nn,
  bed: z.string().nullable(),
  wake: z.string().nullable(),
  bedVsUsualMin: nn,
  vsUsual: z.object({ score: nn, hours: nn }),
  recovery: z.object({ hrv: nn, hrvUsual: nn, rhr: nn, rhrUsual: nn, bodyBatteryCharged: nn, bodyBatteryWake: nn }),
  parts: z.array(z.object({ label: z.string(), rating: z.string() })),
  drivers: z.array(z.object({ tone: z.enum(["good", "bad"]), text: z.string() })),
  tip: z.string().nullable(),
  week: z.array(z.object({ date: ymdSchema, score: nn, hours: nn })),
  weekAvgScore: nn,
  prevWeekAvgScore: nn,
});
export type InsightsSleepSummary = z.infer<typeof insightsSleepSummarySchema>;

export const insightsBodyCompositionSchema = z.object({
  date: ymdSchema,
  daysAgo: z.number(),
  weightKg: nn,
  skeletalMuscleKg: nn,
  fatMassKg: nn,
  bodyFatPct: nn,
  leanMassKg: nn,
  visceralFatLevel: nn,
  waistHipRatio: nn,
  bmrKcal: nn,
  sincePrevious: z
    .object({ days: z.number(), weightKg: nn, muscleKg: nn, fatKg: nn, bodyFatPct: nn, verdict: z.string().nullable() })
    .nullable(),
  segmental: z.object({ armsPctOfIdeal: nn, legsPctOfIdeal: nn, upperLowerGap: nn, advice: z.string().nullable() }).nullable(),
});

export const insightsYesterdaySchema = z.object({
  date: ymdSchema,
  strain: z.number(),
  eatenKcal: z.number(),
  burnedKcal: nn,
  netKcal: nn,
  protein: z.number(),
  carbs: z.number(),
  fat: z.number(),
  meals: z.number(),
  skippedMeals: z.number(),
  fullyLogged: z.boolean(),
  steps: nn,
  strengthSets: z.number(),
  activities: z.number(),
  /** Detail below is optional and soft: an older server omits it, and a parse problem drops only that field. */
  load: soft(z.number()),
  strengthVolumeKg: soft(z.number()),
  intensityMinutes: soft(nn),
  stressAvg: soft(nn),
  lastMeal: soft(z.string().nullable()),
  alcohol: soft(z.boolean()),
  activityList: soft(
    z.array(
      z.object({
        id: z.string().nullable(),
        name: z.string(),
        type: z.string().nullable(),
        min: z.number(),
        kcal: nn,
        load: nn,
        aerobicTE: nn,
      }),
    ),
  ),
});

export const insightsSeriesPointSchema = z.object({
  date: ymdSchema,
  readiness: nn,
  hrv: nn,
  rhr: nn,
  sleepHours: nn,
  eaten: nn,
  burned: nn,
});

export const insightsResponseSchema = z.object({
  date: ymdSchema,
  /** The day the page opens on and the newest it can show: today, or last night while today's sync is pending (same as Home). */
  latest: ymdSchema,
  /** Today in the user's time zone. */
  today: ymdSchema,
  /** Newest day with a night of sleep (may be older than `latest`). */
  lastNight: ymdSchema,
  /** Today's daily data has synced from a watch, ring or phone. */
  todaySynced: z.boolean(),
  /** Connected sleep/recovery sources, e.g. ["Garmin", "Oura"]. */
  sources: z.array(z.string()),
  /** Any watch, ring or health data in the last four months. */
  hasWearableData: z.boolean(),
  readiness: insightsReadinessSchema.nullable(),
  sleep: insightsSleepSchema.nullable(),
  sleepDebtHours: nn,
  yesterday: insightsYesterdaySchema,
  /** Last seven days of fully logged food against watch burn. */
  energy7d: z.object({ fullyLoggedDays: z.number(), avgNetKcal: nn, impliedKgPerWeek: nn }),
  flags: z.array(z.object({ level: z.enum(["info", "warn"]), text: z.string() })),
  patterns: z.array(z.string()),
  coverage: z.object({ sleepDays: z.number(), hrvDays: z.number(), loggedDays: z.number() }),
  series: z.array(insightsSeriesPointSchema),
  /** The full morning sleep summary: stages, drivers, week (Insights and Home). */
  sleepSummary: soft(insightsSleepSummarySchema.nullable()),
  bodyBattery: soft(
    z
      .object({ wake: nn, usualWake: nn, charged: nn, drainedYesterday: nn, highYesterday: nn, lowYesterday: nn, week: z.array(nn) })
      .nullable(),
  ),
  bodyComposition: soft(insightsBodyCompositionSchema.nullable()),
  /** Training load, acute vs chronic. */
  load: soft(z.object({ acute: z.number(), chronic: z.number(), ratio: nn }).nullable()),
  sleepConsistency: soft(z.object({ bedSd: z.number(), wakeSd: nn }).nullable()),
  trends7d: soft(z.record(z.string(), trendSchema)),
});
export type InsightsResponse = z.infer<typeof insightsResponseSchema>;

/* ---------------- AI daily brief and questions ---------------- */

export const dailyReportSchema = z.object({
  headline: z.string(),
  standouts: z.array(z.string()),
  training: z.string(),
  nutrition: z.string(),
  recovery: z.string(),
  watchouts: z.array(z.string()),
  pattern: z.string().nullable(),
});
export type DailyReportDto = z.infer<typeof dailyReportSchema>;
/** GET /api/v1/insights/report?date= (stored brief or null); POST makes a new one (12 a day). */
export const reportResponseSchema = z.object({ report: dailyReportSchema.nullable(), model: z.string().nullable(), createdAt: z.string().nullable() });
export type ReportResponse = z.infer<typeof reportResponseSchema>;
export const reportRequestSchema = z.object({ date: ymdSchema });
export type ReportRequest = z.infer<typeof reportRequestSchema>;
/** POST /api/v1/insights/ask: a question about one day (30 a day). */
export const askRequestSchema = z.object({ date: ymdSchema, question: z.string().min(3).max(500) });
export type AskRequest = z.infer<typeof askRequestSchema>;
export const askResponseSchema = z.object({ answer: z.string() });
export type AskResponse = z.infer<typeof askResponseSchema>;

/* ---------------- Recap (month / year story) ---------------- */

const nb = z.number().nullable();
/** GET /api/v1/recap?p=month|year: the web's Recap page numbers. */
export const recapResponseSchema = z.object({
  range: z.object({
    period: z.enum(["week", "month", "year"]),
    from: ymdSchema,
    to: ymdSchema,
    label: z.string(),
    /** "week", "month" or "year" in a sentence. */
    noun: z.string(),
    /** The period is still running. */
    partial: z.boolean(),
  }),
  hasData: z.boolean(),
  training: z.object({
    activeDays: z.number(),
    days: z.number(),
    prevActiveDays: z.number(),
    sessions: z.number(),
    gymSessions: z.number(),
    minutes: z.number(),
    prevMinutes: z.number(),
    kcal: z.number(),
    sets: z.number(),
    volumeKg: z.number(),
    types: z.array(z.object({ name: z.string(), minutes: z.number(), pct: z.number() })),
    longest: z.object({ name: z.string(), date: ymdSchema, minutes: z.number() }).nullable(),
    bestRhythm: z.string().nullable(),
    /** Active minutes per weekday (Mon..Sun), or per month for a year. */
    rhythm: z.array(z.object({ label: z.string(), minutes: z.number() })),
    /** One per day: 0 nothing, 1 food only, 2 trained, 3 both. */
    grid: z.array(z.object({ date: ymdSchema, v: z.number() })),
  }),
  prs: z.object({ count: z.number(), best: z.object({ name: z.string(), weight: z.number(), reps: z.number(), date: ymdSchema }).nullable() }),
  food: z.object({
    daysLogged: z.number(),
    meals: z.number(),
    skipped: z.number(),
    avgKcal: nb,
    avgProtein: nb,
    goTo: z.object({ name: z.string(), count: z.number() }).nullable(),
    biggest: z.object({ name: z.string(), kcal: z.number(), date: ymdSchema }).nullable(),
  }),
  sleep: z.object({ nights: z.number(), avgHours: nb, avgScore: nb, prevAvgHours: nb, best: z.object({ date: ymdSchema, score: z.number() }).nullable() }),
  steps: z.object({ total: z.number(), avgPerDay: nb, best: z.object({ date: ymdSchema, steps: z.number() }).nullable() }),
  weight: z.object({ start: nb, end: nb, change: nb }),
  /** Trend slides after the main ones: a few for a month, many for a year. */
  extras: soft(z.array(shareCardSchema)),
  /** This year, while its recap is still closed (it opens on 1 December). */
  nextYear: soft(z.number().nullable()),
});
export type RecapResponse = z.infer<typeof recapResponseSchema>;
