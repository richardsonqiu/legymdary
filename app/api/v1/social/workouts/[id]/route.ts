import { sharedWorkoutActionSchema } from "@legymdary/shared";
import { body, idOf, ok, route, type IdCtx } from "@/lib/services/http";
import { getSharedWorkout, sharedWorkoutAction, unpublishWorkout } from "@/lib/services/social";

export const GET = route<IdCtx>(async (_request, { userId }, ctx) => ok({ workout: await getSharedWorkout(userId, await idOf(ctx)) }));

/** like, unlike, save (to your templates) or report. */
export const POST = route<IdCtx>(async (request, { userId }, ctx) => {
  const { action, reason } = await body(request, sharedWorkoutActionSchema);
  await sharedWorkoutAction(userId, await idOf(ctx), action, reason);
  return ok({ ok: true });
});

/** Takes your own workout out of the library. */
export const DELETE = route<IdCtx>(async (_request, { userId }, ctx) => {
  await unpublishWorkout(userId, await idOf(ctx));
  return ok({ ok: true });
});
