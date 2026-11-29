/**
 * Colour for the Food ring (calories eaten as a % of today's target).
 * Being under the target is fine: the day isn't over, and on a cut ending a
 * little under is the point. Only going over is flagged.
 */
export type FoodTone = "ok" | "over" | "wayOver";

export function foodTone(pctOfTarget: number): FoodTone {
  if (pctOfTarget > 115) return "wayOver";
  if (pctOfTarget > 105) return "over";
  return "ok";
}
