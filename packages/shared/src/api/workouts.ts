import { z } from "zod";
import { ymdSchema } from "./food";

/** Request and response shapes for /api/v1/workouts, /exercises, /templates, /sets. */

export const loggedSetSchema = z.object({
  id: z.number(),
  reps: z.number(),
  weight: z.number(),
  isWarmup: z.boolean(),
  notes: z.string().nullable(),
});

export const workoutExerciseSchema = z.object({
  workoutExerciseId: z.number(),
  exerciseId: z.number(),
  name: z.string(),
  muscleGroup: z.string(),
  equipment: z.string(),
  sets: z.array(loggedSetSchema),
  targetSets: z.number().nullable(),
  targetReps: z.string().nullable(),
  targetWeight: z.number().nullable(),
});

export const workoutDtoSchema = z.object({
  id: z.number(),
  name: z.string(),
  date: ymdSchema,
  notes: z.string().nullable(),
  finished: z.boolean(),
  exercises: z.array(workoutExerciseSchema),
  totalSets: z.number(),
  totalVolume: z.number(),
  exerciseCount: z.number(),
  /** ISO time the session started. */
  startedAt: z.string().nullable(),
  garminActivityId: z.string().nullable(),
  planKey: z.string().nullable(),
});
export type WorkoutDto = z.infer<typeof workoutDtoSchema>;

export const workoutsResponseSchema = z.object({ workouts: z.array(workoutDtoSchema) });
export type WorkoutsResponse = z.infer<typeof workoutsResponseSchema>;
export const workoutResponseSchema = z.object({ workout: workoutDtoSchema.nullable() });
export type WorkoutResponse = z.infer<typeof workoutResponseSchema>;

export const createWorkoutRequestSchema = z.object({ name: z.string().max(200), date: ymdSchema });
export type CreateWorkoutRequest = z.infer<typeof createWorkoutRequestSchema>;

export const updateWorkoutRequestSchema = z.object({
  name: z.string().max(200).optional(),
  date: ymdSchema.optional(),
  notes: z.string().max(5000).nullable().optional(),
});
export type UpdateWorkoutRequest = z.infer<typeof updateWorkoutRequestSchema>;

export const workoutIdResponseSchema = z.object({ id: z.number() });
export type WorkoutIdResponse = z.infer<typeof workoutIdResponseSchema>;

export const fromTemplateRequestSchema = z.object({ templateId: z.number().int(), date: ymdSchema.optional() });
export type FromTemplateRequest = z.infer<typeof fromTemplateRequestSchema>;

export const addExerciseRequestSchema = z.object({ exerciseId: z.number().int() });
export type AddExerciseRequest = z.infer<typeof addExerciseRequestSchema>;
export const workoutExerciseIdResponseSchema = z.object({ workoutExerciseId: z.number() });

export const logSetRequestSchema = z.object({
  reps: z.number().int().min(1).max(1000),
  weight: z.number().min(0).max(2000),
  isWarmup: z.boolean().optional(),
  notes: z.string().max(1000).nullish(),
});
export type LogSetRequest = z.infer<typeof logSetRequestSchema>;
export const logSetResponseSchema = z.object({ isPR: z.boolean(), e1rm: z.number() });
export type LogSetResponse = z.infer<typeof logSetResponseSchema>;

export const exerciseDtoSchema = z.object({
  id: z.number(),
  name: z.string(),
  muscleGroup: z.string(),
  equipment: z.string(),
  isCustom: z.boolean(),
});
export type ExerciseDto = z.infer<typeof exerciseDtoSchema>;
export const exercisesResponseSchema = z.object({ exercises: z.array(exerciseDtoSchema) });
export type ExercisesResponse = z.infer<typeof exercisesResponseSchema>;

export const createExerciseRequestSchema = z.object({
  name: z.string().max(200),
  muscleGroup: z.string().max(80).default("Other"),
  equipment: z.string().max(80).default("Other"),
});
export type CreateExerciseRequest = z.infer<typeof createExerciseRequestSchema>;

export const templateDtoSchema = z.object({
  id: z.number(),
  name: z.string(),
  lastUsedAt: z.string().nullable(),
  exercises: z.array(z.object({ name: z.string(), targetSets: z.number().nullable() })),
});
export type TemplateDto = z.infer<typeof templateDtoSchema>;
export const templatesResponseSchema = z.object({ templates: z.array(templateDtoSchema) });
export type TemplatesResponse = z.infer<typeof templatesResponseSchema>;

/** POST /api/v1/templates: save a workout's exercises as a template. */
export const saveTemplateRequestSchema = z.object({ workoutId: z.number().int().positive(), name: z.string().min(1).max(80) });
export type SaveTemplateRequest = z.infer<typeof saveTemplateRequestSchema>;

/** PUT /api/v1/plan/training-days: gym days a week (2-6), or null to work it out from history. */
export const trainingDaysRequestSchema = z.object({ days: z.number().int().min(2).max(6).nullable() });
export type TrainingDaysRequest = z.infer<typeof trainingDaysRequestSchema>;

export const prDtoSchema = z.object({
  exerciseId: z.number(),
  exerciseName: z.string(),
  muscleGroup: z.string(),
  equipment: z.string(),
  weight: z.number(),
  reps: z.number(),
  e1rm: z.number(),
  date: z.string(),
});
export type PrDto = z.infer<typeof prDtoSchema>;
/** GET /api/v1/prs: best estimated 1RM per exercise, best first. */
export const prsResponseSchema = z.object({ prs: z.array(prDtoSchema) });
export type PrsResponse = z.infer<typeof prsResponseSchema>;

/** A watch, ring or phone workout (Garmin, Apple Health, Health Connect, Oura), as the web's Activities list shows it. */
export const activityDtoSchema = z.object({
  activityId: z.string(),
  date: ymdSchema,
  startTimeLocal: z.string().nullable(),
  name: z.string(),
  type: z.string().nullable(),
  durationSec: z.number().nullable(),
  calories: z.number().nullable(),
  avgHr: z.number().nullable(),
  distanceM: z.number().nullable(),
  /** "garmin" | "apple" | "health_connect" | "oura", from the id prefix. */
  source: z.string(),
});
export type ActivityDto = z.infer<typeof activityDtoSchema>;
/** GET /api/v1/activities?days=30 (1..365): newest first. */
export const activitiesResponseSchema = z.object({ activities: z.array(activityDtoSchema) });
export type ActivitiesResponse = z.infer<typeof activitiesResponseSchema>;

const nn = z.number().nullable();
/** GET /api/v1/activities/[id]: one synced workout in detail (the web's /activities/[id] page). Garmin fills the most fields. */
export const activityDetailSchema = z.object({
  id: z.string(),
  name: z.string(),
  type: z.string().nullable(),
  typeLabel: z.string(),
  date: z.string().nullable(),
  startLocal: z.string().nullable(),
  location: z.string().nullable(),
  /** "garmin" | "apple" | "health_connect" | "oura", from the id prefix. */
  source: z.string(),
  durationSec: nn,
  movingSec: nn,
  distanceKm: nn,
  paceMinPerKm: nn,
  speedKmh: nn,
  maxSpeedKmh: nn,
  elevationGain: nn,
  elevationLoss: nn,
  calories: nn,
  avgHr: nn,
  maxHr: nn,
  minHr: nn,
  /** Seconds in heart-rate zones 1..5. */
  zonesSec: z.array(nn),
  aerobicTE: nn,
  anaerobicTE: nn,
  /** Plain words for the aerobic and anaerobic training effect. */
  aerobicWords: z.string().nullable(),
  anaerobicWords: z.string().nullable(),
  teLabel: z.string().nullable(),
  load: nn,
  vo2max: nn,
  cadenceAvg: nn,
  cadenceMax: nn,
  cadenceUnit: z.string().nullable(),
  powerAvg: nn,
  powerMax: nn,
  powerNorm: nn,
  strideCm: nn,
  groundContactMs: nn,
  verticalOscCm: nn,
  tempMin: nn,
  tempMax: nn,
  bodyBatteryImpact: nn,
  sweatMl: nn,
  intensityModerate: nn,
  intensityVigorous: nn,
  sets: z.array(z.object({ name: z.string(), sets: nn, reps: nn, maxWeightKg: nn, volumeKg: nn })),
  steps: z.array(z.object({ name: z.string(), detail: z.string() })),
  splits: z.array(z.object({ n: z.number(), distanceKm: nn, durationSec: nn, paceMinPerKm: nn, avgHr: nn, elevationGain: nn })),
});
export type ActivityDetail = z.infer<typeof activityDetailSchema>;
export const activityDetailResponseSchema = z.object({ activity: activityDetailSchema });
export type ActivityDetailResponse = z.infer<typeof activityDetailResponseSchema>;
