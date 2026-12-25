import { watchLinkRequestSchema } from "@legymdary/shared";
import { body, ok, route } from "@/lib/services/http";
import { dismissWatchLink, getWatchLinkPrompts, linkWorkout, unlinkWorkout } from "@/lib/services/watch-link";
import { userToday } from "@/lib/session";

/** Watch activities from the last week that have no exercises yet, with the logged workouts they may belong to. */
export const GET = route(async (_request, { userId }) => ok({ prompts: await getWatchLinkPrompts(userId, await userToday()) }));

export const POST = route(async (request, { userId }) => {
  const b = await body(request, watchLinkRequestSchema);
  if (b.action === "link") await linkWorkout(userId, b.workoutId, b.activityId);
  else if (b.action === "unlink") await unlinkWorkout(userId, b.workoutId);
  else await dismissWatchLink(userId, b.activityId);
  return ok({ ok: true });
});
