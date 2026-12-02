/**
 * Colour for the Steps ring. A low count early in the day is normal, so it is judged
 * against the clock:
 *   - goal reached: "done".
 *   - before 5 PM, or time unknown: "ok" (no warning).
 *   - from 5 PM, under half the goal: "behind" (amber).
 *   - from 8 PM, under 75%: "behind" (amber); under 50%: "farBehind" (red).
 */
export type StepTone = "done" | "ok" | "behind" | "farBehind";

export const STEP_AFTERNOON_MIN = 17 * 60;
export const STEP_EVENING_MIN = 20 * 60;

export function stepTone(pctOfGoal: number, nowMinutes: number | null): StepTone {
  if (pctOfGoal >= 100) return "done";
  if (nowMinutes == null || nowMinutes < STEP_AFTERNOON_MIN) return "ok";
  if (nowMinutes < STEP_EVENING_MIN) return pctOfGoal < 50 ? "behind" : "ok";
  if (pctOfGoal < 50) return "farBehind";
  return pctOfGoal < 75 ? "behind" : "ok";
}
