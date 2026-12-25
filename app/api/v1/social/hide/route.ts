import { hideRequestSchema } from "@legymdary/shared";
import { body, ok, route } from "@/lib/services/http";
import { hideActivity } from "@/lib/services/social";

/** Keeps one of your own sessions off the feed, or puts it back. */
export const POST = route(async (request, { userId }) => {
  const { key, on } = await body(request, hideRequestSchema);
  await hideActivity(userId, key, on);
  return ok({ ok: true });
});
