import { z } from "zod";
import { targetsSchema, ymdSchema } from "./food";

/** Request and response shapes for /api/v1/body-stats, /plan and /stats. */

export const bodyStatDtoSchema = z.object({
  id: z.number(),
  date: ymdSchema,
  weight: z.number().nullable(),
  waist: z.number().nullable(),
  bodyFat: z.number().nullable(),
  /** "manual", "garmin", "apple", "health_connect", "inbody". */
  source: z.string(),
});
export type BodyStatDto = z.infer<typeof bodyStatDtoSchema>;
export const bodyStatsResponseSchema = z.object({ bodyStats: z.array(bodyStatDtoSchema) });
export type BodyStatsResponse = z.infer<typeof bodyStatsResponseSchema>;

export const logBodyStatRequestSchema = z.object({
  date: ymdSchema,
  weight: z.number().nullish(),
  waist: z.number().nullish(),
  bodyFat: z.number().nullish(),
});
export type LogBodyStatRequest = z.infer<typeof logBodyStatRequestSchema>;

export const goalsDtoSchema = z.object({
  sex: z.string().nullable(),
  birthYear: z.number().nullable(),
  heightCm: z.number().nullable(),
  activityLevel: z.string().nullable(),
  targetWeight: z.number().nullable(),
  targetBodyFat: z.number().nullable(),
  weeklyRate: z.number().nullable(),
  targetDate: ymdSchema.nullable(),
  calorieOverride: z.number().nullable(),
  targetMode: z.enum(["steady", "adaptive"]),
  trainingDays: z.number().nullable(),
});
export type GoalsDto = z.infer<typeof goalsDtoSchema>;

export const saveGoalsRequestSchema = z.object({
  sex: z.enum(["male", "female"]).nullish(),
  birthYear: z.number().nullish(),
  heightCm: z.number().nullish(),
  activityLevel: z.string().nullish(),
  targetWeight: z.number().nullish(),
  targetBodyFat: z.number().nullish(),
  /** Leave out to keep the pace chosen with PUT /plan/pace. */
  weeklyRate: z.number().nullish(),
  calorieOverride: z.number().nullish(),
});
export type SaveGoalsRequest = z.infer<typeof saveGoalsRequestSchema>;

export const goalPaceRequestSchema = z.union([
  z.object({ weeklyRate: z.number() }),
  z.object({ targetDate: ymdSchema }),
]);
export type GoalPaceRequest = z.infer<typeof goalPaceRequestSchema>;

export const targetModeRequestSchema = z.object({ mode: z.enum(["steady", "adaptive"]) });
export type TargetModeRequest = z.infer<typeof targetModeRequestSchema>;

export const planDtoSchema = z.object({
  missing: z.array(z.string()),
  maintenanceSource: z.enum(["measured", "garmin", "formula"]).nullable(),
  bmr: z.number().nullable(),
  tdee: z.number().nullable(),
  goalWeight: z.number().nullable(),
  direction: z.enum(["lose", "gain", "maintain"]),
  weeklyRate: z.number(),
  dailyDelta: z.number(),
  calorieTarget: z.number().nullable(),
  protein: z.number().nullable(),
  carbs: z.number().nullable(),
  fat: z.number().nullable(),
  weeksToGoal: z.number().nullable(),
  targetDate: ymdSchema.nullable(),
  usingOverride: z.boolean(),
  /** The fields below feed the Goal page's pace line and notes. Optional: an older server leaves them out. */
  effectiveWeeklyRate: z.number().optional(),
  leanMass: z.number().nullable().optional(),
  impliedWeightForBodyFat: z.number().nullable().optional(),
  impliedBodyFatAtTarget: z.number().nullable().optional(),
  rateWasCapped: z.boolean().optional(),
  calorieFloorApplied: z.boolean().optional(),
  dateTooSoon: z.boolean().optional(),
  targetDatePassed: z.boolean().optional(),
});
export type PlanDto = z.infer<typeof planDtoSchema>;

/** One weekly (or monthly) target review: a suggested new calorie target to accept or keep. */
export const targetReviewDtoSchema = z.object({
  id: z.number(),
  periodStart: ymdSchema,
  cadence: z.string(),
  current: z.number(),
  suggested: z.number().nullable(),
  applied: z.number().nullable(),
  /** pending | updated | kept | auto | no_change | not_enough_data | too_early */
  decision: z.string(),
  trendKgWeek: z.number().nullable(),
  loggedDays: z.number(),
  avgIntake: z.number().nullable(),
  avgBurn: z.number().nullable(),
});
export type TargetReviewDto = z.infer<typeof targetReviewDtoSchema>;

/** The one popup the web would show now (see shared/nudges.ts). "burn" offers eating part of a big-burn day back. */
export const nudgeDtoSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("burn"), id: z.string(), extra: z.number(), earned: z.number(), monthCount: z.number(), claimed: z.number(), canClaim: z.boolean() }),
  z.object({ kind: z.literal("onTrack"), id: z.string(), weekBalance: z.number(), kgChange: z.number().nullable(), streak: z.number(), direction: z.enum(["lose", "gain"]) }),
  z.object({ kind: z.literal("offTrack"), id: z.string(), overDays: z.number(), of: z.number(), avgOver: z.number(), direction: z.enum(["lose", "gain"]), lowActivity: z.boolean() }),
]);
export type NudgeDto = z.infer<typeof nudgeDtoSchema>;

/* ---------------- Plan: how we got your number (optional field of GET /api/v1/plan) ---------------- */

export const planWhySchema = z.object({
  steps: z.array(
    z.object({
      key: z.string(),
      title: z.string(),
      value: z.string(),
      math: z.string().optional(),
      note: z.string().optional(),
      tone: z.enum(["plus", "minus", "neutral"]).optional(),
    }),
  ),
  macros: z.array(z.object({ key: z.enum(["protein", "fat", "carbs"]), grams: z.number(), kcal: z.number(), math: z.string(), note: z.string() })),
});
export type PlanWhyDto = z.infer<typeof planWhySchema>;

/** GET /api/v1/plan */
export const planResponseSchema = z.object({
  goals: goalsDtoSchema.nullable(),
  plan: planDtoSchema,
  /** Today's locked daily target. */
  targets: targetsSchema.nullable(),
  targetMode: z.enum(["steady", "adaptive"]),
  weight: z.number().nullable(),
  bodyFat: z.number().nullable(),
  /** This period's target review, the last few, and when the next one is due. Optional: older servers leave them out. */
  review: targetReviewDtoSchema.nullable().optional(),
  reviewHistory: z.array(targetReviewDtoSchema).optional(),
  reviewCadence: z.enum(["weekly", "monthly"]).optional(),
  nextReview: ymdSchema.optional(),
  nudge: nudgeDtoSchema.nullable().optional(),
  /** The steps behind the calorie target. Soft: an older server omits it, and a parse problem drops only this field. */
  why: planWhySchema.nullable().optional().catch(undefined),
});
export type PlanResponse = z.infer<typeof planResponseSchema>;

export const reviewDecisionRequestSchema = z.object({ choice: z.enum(["updated", "kept"]) });
export type ReviewDecisionRequest = z.infer<typeof reviewDecisionRequestSchema>;
export const reviewCadenceRequestSchema = z.object({ cadence: z.enum(["weekly", "monthly"]) });
export type ReviewCadenceRequest = z.infer<typeof reviewCadenceRequestSchema>;
export const burnBonusRequestSchema = z.object({ amount: z.number().positive().max(2000) });
export type BurnBonusRequest = z.infer<typeof burnBonusRequestSchema>;

export const consistencyDaySchema = z.object({
  date: ymdSchema,
  sets: z.number(),
  garmin: z.number(),
  garminMin: z.number(),
  meals: z.number(),
  skipped: z.number(),
  kcal: z.number(),
});

/** GET /api/v1/stats/consistency?from=&to= */
export const consistencyResponseSchema = z.object({
  days: z.array(consistencyDaySchema),
  foodStreak: z.object({ current: z.number(), longest: z.number() }),
  weekStreak: z.object({ current: z.number(), longest: z.number(), thisWeek: z.number() }),
});
export type ConsistencyResponse = z.infer<typeof consistencyResponseSchema>;
