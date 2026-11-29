/**
 * Colour for the Food ring (calories eaten as a % of today's target).
 *
 * Going over is flagged at any time. Being under is normal during the day,
 * and on a cut ending a little under is fine, so under-eating is only flagged
 * in the evening (from 20:00), once most eating is done:
 *   - under 75% of target: "under" (amber). On a cut the target already has
 *     the deficit, so a quarter less is a much bigger deficit than planned.
 *   - under 50%: "wayUnder" (red). Too little to recover and keep muscle.
 */
export type FoodTone = "ok" | "under" | "wayUnder" | "over" | "wayOver";

/** From this time (minutes after midnight) the day's eating counts as mostly done. */
export const FOOD_EVENING_MIN = 20 * 60;

export function foodTone(pctOfTarget: number, nowMinutes: number | null): FoodTone {
  if (pctOfTarget > 115) return "wayOver";
  if (pctOfTarget > 105) return "over";
  if (nowMinutes != null && nowMinutes >= FOOD_EVENING_MIN) {
    if (pctOfTarget < 50) return "wayUnder";
    if (pctOfTarget < 75) return "under";
  }
  return "ok";
}
