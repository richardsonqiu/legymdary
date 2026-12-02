import {
  addDaysStr,
  balanceVerdict,
  compareScans,
  computeBalance,
  mealRegularity,
  parseSegments,
  segmentBalance,
  type Balance,
  type BalanceResponse,
  type BodyScansResponse,
  type GuideResponse,
  type Period,
  type RhythmResponse,
} from "@legymdary/shared";
import { getEnergyContext } from "@/lib/energy-data";
import {
  getBodyScans,
  getBodyStats,
  getConsistencyDays,
  getDailyTotals,
  getGarminDaily,
  getMealSlots,
  getTargetHistory,
  getTimedMeals,
} from "@/lib/queries";
import { userToday } from "@/lib/session";

/** Meal-time regularity for the 14 finished days before `date`, and the meals behind the dial. Same inputs as the web Food page. */
export async function rhythmDto(date: string): Promise<RhythmResponse> {
  const [timed, energy] = await Promise.all([getTimedMeals(addDaysStr(date, -14), date), getEnergyContext()]);
  const regularity = mealRegularity(timed, {
    today: date,
    sleepScoreByDate: Object.fromEntries(energy.garminDays.map((d) => [d.date, d.sleepScore])),
  });
  const dto = (m: (typeof timed)[number]) => ({
    id: m.id,
    name: m.name,
    mealType: m.mealType,
    date: m.date,
    minutes: m.minutes,
    band: m.band,
    calories: m.calories,
    estimated: m.estimated,
  });
  return {
    date,
    regularity,
    day: timed.filter((m) => m.date === date).map(dto),
    week: timed.filter((m) => m.date >= addDaysStr(date, -6)).map(dto),
  };
}

/** Calorie balance for a week, month and year: a year of food logs and watch burn, with weigh-ins. Same maths as the web Progress page. */
export async function balanceDto(): Promise<BalanceResponse> {
  const today = await userToday();
  const [energy, bodyStats, yearTotals, yearBurn, targetHistory] = await Promise.all([
    getEnergyContext(),
    getBodyStats(),
    getDailyTotals(addDaysStr(today, -366), today),
    getGarminDaily(addDaysStr(today, -366), today),
    getTargetHistory(addDaysStr(today, -366), today),
  ]);
  const burnBy = new Map(yearBurn.map((g) => [g.date, g.totalKcal]));
  const days = yearTotals.map((t) => ({ date: t.date, eaten: t.calories, meals: t.count, skipped: t.skipped, burned: burnBy.get(t.date) ?? null }));
  const weights = bodyStats.filter((s) => s.weight != null).map((s) => ({ date: s.date, weight: s.weight as number }));
  const fallbackBurn = energy.plan.tdee ?? null;
  const periods = ["week", "month", "year"] as const;
  const balance = Object.fromEntries(periods.map((p) => [p, computeBalance(p, today, days, weights, fallbackBurn, targetHistory)])) as Record<Period, Balance>;
  const verdicts = Object.fromEntries(periods.map((p) => [p, balanceVerdict(balance[p], energy.plan.direction)])) as Record<Period, string | null>;
  return {
    direction: energy.plan.direction,
    planDaily: energy.plan.calorieTarget != null ? energy.plan.dailyDelta : null,
    balance,
    verdicts,
  };
}

/** Body scans, oldest first, without the user id. */
export async function bodyScansDto(): Promise<BodyScansResponse> {
  const [scans, energy] = await Promise.all([getBodyScans(), getEnergyContext()]);
  return {
    scans: scans.map((s) => ({
      id: s.id,
      date: s.date,
      time: s.time,
      device: s.device,
      score: s.score,
      weight: s.weight,
      skeletalMuscle: s.skeletalMuscle,
      fatMass: s.fatMass,
      bodyFatPct: s.bodyFatPct,
      bmi: s.bmi,
      visceralFat: s.visceralFat,
      waistHip: s.waistHip,
      totalBodyWater: s.totalBodyWater,
      protein: s.protein,
      mineral: s.mineral,
      bmr: s.bmr,
      smi: s.smi,
      segmentalLean: s.segmentalLean,
      segmentalFat: s.segmentalFat,
      bodyType: s.bodyType,
      balance: s.balance,
    })),
    targetBodyFat: energy.goals?.targetBodyFat ?? null,
  };
}

/** The inputs of the web Home "Today" guide (same assembly as app/(app)/dashboard/page.tsx). */
export async function guideDto(): Promise<GuideResponse> {
  const today = await userToday();
  const recentFrom = addDaysStr(today, -13);
  const [consistency, totals, energy, scans, slots] = await Promise.all([
    getConsistencyDays(addDaysStr(today, -380), addDaysStr(today, 1)),
    getDailyTotals(addDaysStr(today, -1), addDaysStr(today, 1)),
    getEnergyContext(),
    getBodyScans(),
    getMealSlots(today),
  ]);
  const { plan, body, goals } = energy;
  const [cur, prev] = [scans[scans.length - 1], scans[scans.length - 2]];
  const change = cur && prev ? compareScans(prev, cur) : null;
  const legGap = cur ? segmentBalance(parseSegments(cur.segmentalLean))?.upperLowerGap : null;
  const recentSleep = energy.garminDays.filter((d) => d.date >= addDaysStr(today, -6) && d.sleepSeconds != null);
  const sleepDebtHours =
    recentSleep.length >= 3
      ? Math.round(recentSleep.reduce((a, d) => a + Math.max(0, 450 - d.sleepSeconds! / 60), 0) / 6) / 10
      : null;
  return {
    weight: body.weight,
    weightDate: body.weightDate,
    bodyFat: body.bodyFat,
    bodyFatSource: body.bodyFatSource,
    scan: cur ? { date: cur.date, muscleChange: change?.muscle ?? null, fatChange: change?.fat ?? null, legAdvice: (legGap ?? 0) >= 8 } : null,
    goalText:
      plan.goalWeight != null
        ? `${Math.round(plan.goalWeight * 10) / 10} kg${goals?.targetBodyFat ? ` at ${goals.targetBodyFat}% body fat` : ""}`
        : null,
    eta: plan.weeksToGoal != null ? addDaysStr(today, Math.ceil(plan.weeksToGoal * 7)) : null,
    weeklyRate: plan.direction === "maintain" ? null : Math.round(plan.effectiveWeeklyRate * 10) / 10,
    direction: plan.direction,
    targets: energy.targets,
    hasGoal: !!goals && (goals.targetWeight != null || goals.targetBodyFat != null || goals.calorieOverride != null),
    totals,
    consistency: consistency.filter((d) => d.date >= recentFrom),
    readinessByDate: Object.fromEntries(Object.entries(energy.readinessByDate).filter(([d]) => d >= recentFrom)),
    sleepDebtHours,
    garminConnected: energy.wearable,
    loggedSlots: slots.logged,
    skippedSlots: slots.skipped,
    hasMeal: consistency.some((d) => d.meals > 0),
    hasWorkout: consistency.some((d) => d.sets > 0 || d.garmin > 0),
    hasScan: scans.length > 0,
  };
}
