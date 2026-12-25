import { recapYear, type RecapResponse } from "@legymdary/shared";
import { getMealNames } from "@/lib/queries";
import { buildRecap, recapRange, type RecapPeriod } from "@/lib/recap";
import { ok, route } from "@/lib/services/http";
import { userToday } from "@/lib/session";

/** The web's Recap numbers for ?p=month (default) or year. Apps from before the weekly recap ended still ask for week and get the month. */
export const GET = route(async (request, { userId }) => {
  const p = new URL(request.url).searchParams.get("p");
  const period: RecapPeriod = p === "year" ? "year" : "month";
  const today = await userToday();
  const range = recapRange(period, today, null);
  const r = await buildRecap(userId, range, today, await getMealNames(range.from, range.to));
  const res: RecapResponse = {
    range: { period: range.period, from: range.from, to: range.to, label: range.label, noun: range.noun, partial: range.partial },
    hasData: r.hasData,
    training: {
      activeDays: r.training.activeDays,
      days: r.training.days,
      prevActiveDays: r.training.prevActiveDays,
      sessions: r.training.sessions,
      gymSessions: r.training.gymSessions,
      minutes: r.training.minutes,
      prevMinutes: r.training.prevMinutes,
      kcal: r.training.kcal,
      sets: r.training.sets,
      volumeKg: r.training.volumeKg,
      types: r.training.types,
      longest: r.training.longest,
      bestRhythm: r.training.bestRhythm,
      rhythm: r.training.rhythm,
      grid: r.training.grid,
    },
    prs: r.prs,
    food: r.food,
    sleep: { nights: r.sleep.nights, avgHours: r.sleep.avgHours, avgScore: r.sleep.avgScore, prevAvgHours: r.sleep.prevAvgHours, best: r.sleep.best },
    steps: { total: r.steps.total, avgPerDay: r.steps.avgPerDay, best: r.steps.best },
    weight: r.weight,
    extras: r.extras,
    nextYear: recapYear(today).next,
  };
  return ok(res);
});
