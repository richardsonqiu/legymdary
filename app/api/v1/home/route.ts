import { addDaysStr, buildTodayGuide, recapBanner, yearRecapBanner, type HomeResponse } from "@legymdary/shared";
import { getEnergyContext } from "@/lib/energy-data";
import { getBodyScans, getConsistencyDays, getDailyTotals, getMealSlots, getPRsThisWeek } from "@/lib/queries";
import { userNowMinutes, userToday } from "@/lib/session";
import { homeGuideInput } from "@/lib/services/home-guide";
import { ok, route } from "@/lib/services/http";
import { hasGoalWeek, moveGoalOf } from "@/lib/services/week";

/** What web Home shows below the scores: the guide, the recap banner and this week's PRs. */
export const GET = route(async (_request, { userId }) => {
  const today = await userToday();
  const [consistency, energy, scans, totals, slots, prs, minutes, moveGoal, goalWeek] = await Promise.all([
    getConsistencyDays(addDaysStr(today, -380), addDaysStr(today, 1)),
    getEnergyContext(),
    getBodyScans(),
    getDailyTotals(addDaysStr(today, -1), addDaysStr(today, 1)),
    getMealSlots(today),
    getPRsThisWeek(),
    userNowMinutes(),
    moveGoalOf(userId, today),
    hasGoalWeek(userId),
  ]);
  const input = homeGuideInput({ today, energy, scans, totals, consistency, slots, moveGoal, goalWeek });
  const res: HomeResponse = {
    guide: buildTodayGuide(input, today, Math.floor((minutes ?? 12 * 60) / 60)),
    recap: recapBanner(today, consistency),
    yearRecap: yearRecapBanner(today, consistency),
    weekPrs: prs.map((p) => ({ exerciseId: p.exerciseId, exerciseName: p.exerciseName, weight: p.weight, reps: p.reps, date: p.date, e1rm: p.e1rm })),
  };
  return ok(res);
});
