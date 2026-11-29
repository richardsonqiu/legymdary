import { reviewDecisionRequestSchema } from "@legymdary/shared";
import { body, fromResult, idOf, route, type IdCtx } from "@/lib/services/http";
import { decideReview } from "@/lib/services/plan";

/** Answer a pending review: "updated" takes the suggested target, "kept" keeps the current one. */
export const POST = route<IdCtx>(async (request, { userId }, ctx) => {
  const { choice } = await body(request, reviewDecisionRequestSchema);
  return fromResult(await decideReview(userId, await idOf(ctx), choice));
});
