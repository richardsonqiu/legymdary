import { personActionSchema } from "@legymdary/shared";
import { body, ok, route } from "@/lib/services/http";
import { getUserProfile, personAction } from "@/lib/services/social";
import { userToday } from "@/lib/session";

type Ctx = { params: Promise<{ handle: string }> };

/** Someone's profile with only the stats they share. */
export const GET = route<Ctx>(async (_request, { userId }, ctx) => ok(await getUserProfile(userId, (await ctx.params).handle, await userToday())));

/** Follow, unfollow, accept, decline, remove, block, unblock or report. */
export const POST = route<Ctx>(async (request, { userId }, ctx) => {
  const { action, reason } = await body(request, personActionSchema);
  await personAction(userId, (await ctx.params).handle, action, reason);
  return ok({ ok: true });
});
