import { reviewCadenceRequestSchema } from "@legymdary/shared";
import { body, fromResult, route } from "@/lib/services/http";
import { setReviewCadence } from "@/lib/services/plan";

export const PUT = route(async (request, { userId }) => {
  const { cadence } = await body(request, reviewCadenceRequestSchema);
  return fromResult(await setReviewCadence(userId, cadence));
});
