import { addDaysStr, compareScans, parseSegments, segmentBalance, type ConsistencyDay, type TodayGuideInput } from "@legymdary/shared";
import type { getEnergyContext } from "@/lib/energy-data";
import type { BodyScan } from "@/db/schema";
import type { DayTotals } from "@/lib/queries";

/** The inputs of Home's guide, from data the page already loaded. Used by the web Home and /api/v1/home. */
export function homeGuideInput({
  today,
  energy,
  scans,
  totals,
  consistency,
  slots,
  moveGoal,
  goalWeek,
}: {
  today: string;
  energy: Awaited<ReturnType<typeof getEnergyContext>>;
  scans: BodyScan[];
  totals: DayTotals[];
  consistency: ConsistencyDay[];
  slots: { logged: string[]; skipped: string[] };
  moveGoal: number;
  goalWeek: boolean;
}): TodayGuideInput {
  const { plan, body, goals } = energy;
  const [scanCur, scanPrev] = [scans[scans.length - 1], scans[scans.length - 2]];
  const scanChange = scanCur && scanPrev ? compareScans(scanPrev, scanCur) : null;
  const legGap = scanCur ? segmentBalance(parseSegments(scanCur.segmentalLean))?.upperLowerGap : null;
  const recentSleep = energy.garminDays.filter((d) => d.date >= addDaysStr(today, -6) && d.sleepSeconds != null);
  const sleepDebt =
    recentSleep.length >= 3 ? Math.round(recentSleep.reduce((a, d) => a + Math.max(0, 450 - d.sleepSeconds! / 60), 0) / 6) / 10 : null;
  return {
    weight: body.weight,
    weightDate: body.weightDate,
    bodyFat: body.bodyFat,
    scan: scanCur ? { muscleChange: scanChange?.muscle ?? null, fatChange: scanChange?.fat ?? null, legAdvice: (legGap ?? 0) >= 8 } : null,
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
    consistency,
    readinessByDate: energy.readinessByDate,
    sleepDebtHours: sleepDebt,
    garminConnected: energy.wearable,
    loggedSlots: slots.logged,
    skippedSlots: slots.skipped,
    hasMeal: consistency.some((d) => d.meals > 0),
    hasWorkout: consistency.some((d) => d.sets > 0 || d.garmin > 0),
    hasScan: scans.length > 0,
    hasGoalWeek: goalWeek,
    moveGoal,
  };
}
