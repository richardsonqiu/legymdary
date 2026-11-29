import { pinMealRequestSchema } from "@legymdary/shared";
import { body, fromResult, route } from "@/lib/services/http";
import { pinMeal } from "@/lib/services/food";

/** Copies a logged meal into My menu (no change when the same meal is already there). */
export const POST = route(async (request, { userId }) => {
  const { mealId } = await body(request, pinMealRequestSchema);
  return fromResult(await pinMeal(userId, mealId));
});
