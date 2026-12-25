import { fail, ok, route } from "@/lib/services/http";
import { startWorkoutForActivity } from "@/lib/services/watch-link";

/** Opens (or reopens) the workout that holds this watch activity's exercises. */
export const POST = route<{ params: Promise<{ id: string }> }>(async (_request, { userId }, ctx) => {
  const { id } = await ctx.params;
  if (!/^[\w-]{1,40}$/.test(id)) return fail("Activity not found", 404);
  return ok(await startWorkoutForActivity(userId, id), 201);
});
