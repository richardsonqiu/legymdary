import { burnBonusRequestSchema } from "@legymdary/shared";
import { body, fromResult, route } from "@/lib/services/http";
import { claimBurnBonus } from "@/lib/services/plan";

/** After a big-burn day, add part of it to today's target (up to 600 kcal). */
export const POST = route(async (request, { userId }) => {
  const { amount } = await body(request, burnBonusRequestSchema);
  return fromResult(await claimBurnBonus(userId, amount));
});
