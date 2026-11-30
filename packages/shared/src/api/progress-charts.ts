import { z } from "zod";

/** GET /api/v1/progress/charts: the charts on the web's Progress → Body page, in one call. */
const weekStats = z.object({
  workouts: z.number(),
  sets: z.number(),
  volume: z.number(),
  /** Watch activities of 15+ minutes. */
  activities: z.number(),
  /** Completed days with food logged. */
  daysLogged: z.number(),
  avgCalories: z.number().nullable(),
  avgProtein: z.number().nullable(),
});

export const progressChartsResponseSchema = z.object({
  /** Gym sessions logged here plus watch activities, per week (oldest first). */
  training: z.object({
    weeks: z.array(z.object({ week: z.string(), gymSessions: z.number(), gymMin: z.number(), garminSessions: z.number(), garminMin: z.number() })),
    /** Watch activities in the last 90 days by type. */
    types: z.array(z.object({ type: z.string(), count: z.number(), minutes: z.number(), km: z.number(), kcal: z.number() })),
  }),
  /** Working sets per week from logged workouts (oldest first). */
  weeklyVolume: z.array(z.object({ week: z.string(), sets: z.number() })),
  /** Per exercise: best weight, volume and estimated 1RM per session. */
  exerciseProgress: z.object({
    exercises: z.array(z.object({ id: z.number(), name: z.string() })),
    byExercise: z.record(z.string(), z.array(z.object({ date: z.string(), topWeight: z.number(), volume: z.number(), bestE1rm: z.number() }))),
  }),
  /** This week (Monday to today) against last week. */
  checkin: z.object({
    weekStart: z.string(),
    thisWeek: weekStats,
    lastWeek: weekStats,
    weightNow: z.number().nullable(),
    weightWeekAgo: z.number().nullable(),
  }),
});
export type ProgressChartsResponse = z.infer<typeof progressChartsResponseSchema>;
