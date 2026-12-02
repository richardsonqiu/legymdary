import { addDaysStr, balanceVerdict, computeBalance, type Balance, type BalanceOverview, type Period } from "@legymdary/shared";
import type { EnergyContext } from "@/lib/energy-data";
import { getDailyTotals, getGarminDaily, getTargetHistory } from "@/lib/queries";

const PERIODS = ["week", "month", "year"] as const;

/** Calorie balance for week, month and year: a year of food logs and watch burn, with weigh-ins. */
export async function balanceOverview(
  today: string,
  bodyStats: { date: string; weight: number | null }[],
  energy: EnergyContext,
): Promise<BalanceOverview> {
  const from = addDaysStr(today, -366);
  const [totals, burn, targetHistory] = await Promise.all([getDailyTotals(from, today), getGarminDaily(from, today), getTargetHistory(from, today)]);
  const burnBy = new Map(burn.map((g) => [g.date, g.totalKcal]));
  const days = totals.map((t) => ({ date: t.date, eaten: t.calories, meals: t.count, skipped: t.skipped, burned: burnBy.get(t.date) ?? null }));
  const weights = bodyStats.filter((s) => s.weight != null).map((s) => ({ date: s.date, weight: s.weight as number }));
  const byPeriod = Object.fromEntries(
    PERIODS.map((p) => [p, computeBalance(p, today, days, weights, energy.plan.tdee ?? null, targetHistory)]),
  ) as Record<Period, Balance>;
  const verdicts = Object.fromEntries(PERIODS.map((p) => [p, balanceVerdict(byPeriod[p], energy.plan.direction)])) as Record<Period, string | null>;
  return {
    byPeriod,
    verdicts,
    direction: energy.plan.direction,
    planDaily: energy.plan.calorieTarget != null ? energy.plan.dailyDelta : null,
  };
}
