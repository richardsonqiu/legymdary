import { likeRequestSchema } from "@legymdary/shared";
import { body, ok, route } from "@/lib/services/http";
import { likeActivity } from "@/lib/services/social";

/** Thumbs up (or take it back) on a feed item. */
export const POST = route(async (request, { userId }) => {
  const { owner, key, on } = await body(request, likeRequestSchema);
  await likeActivity(userId, owner, key, on);
  return ok({ ok: true });
});
