import type { ProgressChartsResponse } from "@legymdary/shared";
import { getAllExerciseProgress, getTrainingOverview, getWeeklyCheckin, getWeeklyVolume } from "@/lib/queries";
import { ok, route } from "@/lib/services/http";

/**
 * The first app charts endpoint. Current apps use /api/v1/stats/trends; this stays for builds already installed.
 * Remove it once none of those are in use.
 */
export const GET = route(async () => {
  const [training, weeklyVolume, progress, checkin] = await Promise.all([getTrainingOverview(12), getWeeklyVolume(12), getAllExerciseProgress(), getWeeklyCheckin()]);
  const res: ProgressChartsResponse = {
    training,
    weeklyVolume,
    exerciseProgress: { exercises: progress.exercises, byExercise: Object.fromEntries(Object.entries(progress.byExercise).map(([k, v]) => [String(k), v])) },
    checkin: { weekStart: checkin.weekStart, thisWeek: checkin.thisWeek, lastWeek: checkin.lastWeek, weightNow: checkin.weightNow, weightWeekAgo: checkin.weightWeekAgo },
  };
  return ok(res);
});
