/** Wording on the Goal page that web and phone share: the "How it's going" verdict and the plan notes. */
import { kg } from "./utils";

export function trendVerdict(trend: number, direction: "lose" | "gain", rate: number): string {
  const actual = direction === "lose" ? -trend : trend;
  if (actual <= 0)
    return direction === "lose"
      ? "Weight isn't dropping yet. If that lasts 2 weeks, eat 150 to 200 kcal less a day, or check your logging."
      : "Weight isn't rising yet. If that lasts 2 weeks, eat 150 to 200 kcal more a day.";
  if (actual < rate * 0.6) return "Slower than planned. Give it a week. If it continues, change your calories by 100 to 150 a day.";
  if (actual > rate * 1.5)
    return direction === "lose"
      ? "Faster than planned. Eat a little more to protect your muscle."
      : "Faster than planned. Some of it may be fat, so eat a little less.";
  return "Right on track. Keep it up.";
}

/** The plan fields the notes read. Optional so an older server's PlanDto fits too. */
export type PlanNoteFields = {
  leanMass?: number | null;
  impliedWeightForBodyFat?: number | null;
  impliedBodyFatAtTarget?: number | null;
  targetDatePassed?: boolean;
  rateWasCapped?: boolean;
  calorieFloorApplied?: boolean;
};

export function planNotes(plan: PlanNoteFields, goals: { targetWeight: number | null; targetBodyFat: number | null } | null): string[] {
  const notes: string[] = [];
  if (goals?.targetBodyFat != null && goals.targetWeight == null && plan.impliedWeightForBodyFat != null) {
    notes.push(
      `To reach ${kg(goals.targetBodyFat)}% body fat while keeping your lean mass, you'd weigh about ${kg(plan.impliedWeightForBodyFat)} kg. The plan aims for that.`,
    );
  }
  if (goals?.targetBodyFat != null && goals.targetWeight != null && plan.impliedBodyFatAtTarget != null) {
    notes.push(
      `At ${kg(goals.targetWeight)} kg with your current lean mass you'd be ~${kg(plan.impliedBodyFatAtTarget)}% body fat` +
        (plan.impliedWeightForBodyFat != null
          ? `; ${kg(goals.targetBodyFat)}% would be ~${kg(plan.impliedWeightForBodyFat)} kg. Building muscle closes the gap.`
          : "."),
    );
  }
  if (goals?.targetBodyFat != null && plan.leanMass === null) {
    // `=== null`, not undefined: an older server leaves leanMass out, and that must not read as "no body fat logged".
    notes.push("Log your body fat % on the Progress tab to connect your body-fat goal to a target weight.");
  }
  if (plan.targetDatePassed) notes.push("Your goal date has passed. Pick a new pace or date below.");
  if (plan.rateWasCapped) notes.push("Your pace was capped to a sustainable maximum to protect muscle.");
  if (plan.calorieFloorApplied) notes.push("Your calories were raised to a safe minimum, so the goal takes a bit longer.");
  return notes;
}
