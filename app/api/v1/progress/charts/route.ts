import type { ProgressChartsResponse } from "@legymdary/shared";
import { getAllExerciseProgress, getTrainingOverview, getWeeklyCheckin, getWeeklyVolume } from "@/lib/queries";
import { ok, route } from "@/lib/services/http";

/** The charts on the web's Progress page (weekly training, gym volume, exercise progress, week vs last week). */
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
