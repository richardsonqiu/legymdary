import { trainingDaysRequestSchema } from "@legymdary/shared";
import { body, fromResult, route } from "@/lib/services/http";
import { setTrainingDays } from "@/lib/services/plan";

export const PUT = route(async (request, { userId }) => {
  const input = await body(request, trainingDaysRequestSchema);
  return fromResult(await setTrainingDays(userId, input.days));
});
