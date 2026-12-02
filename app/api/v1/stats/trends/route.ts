import { weeklyCheckinView, type TrendsResponse } from "@legymdary/shared";
import { getEnergyContext } from "@/lib/energy-data";
import { getAllExerciseProgress, getBodyStats, getTrainingOverview, getWeeklyCheckin, getWeeklyVolume } from "@/lib/queries";
import { userToday } from "@/lib/session";
import { balanceOverview } from "@/lib/services/balance";
import { ok, route } from "@/lib/services/http";

/** The Progress › Body charts: calorie balance, this week vs last, weekly training, gym volume and exercise progress. */
export const GET = route(async () => {
  const [today, bodyStats, energy, checkin, training, volume, progress] = await Promise.all([
    userToday(),
    getBodyStats(),
    getEnergyContext(),
    getWeeklyCheckin(),
    getTrainingOverview(12),
    getWeeklyVolume(12),
    getAllExerciseProgress(),
  ]);
  const res: TrendsResponse = {
    balance: await balanceOverview(today, bodyStats, energy),
    // "synced": for app users these sessions often come from Apple Health or Health Connect.
    checkin: weeklyCheckinView(checkin, energy.targets, energy.targetsByDate, "synced"),
    training,
    volume,
    exercises: progress.exercises.map((e) => ({ ...e, points: progress.byExercise[e.id] ?? [] })),
  };
  return ok(res);
});
