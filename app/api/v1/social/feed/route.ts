import { ok, route } from "@/lib/services/http";
import { getFeed } from "@/lib/services/social";
import { userToday } from "@/lib/session";

/** ?scope=following (default) or everyone; ?before= is the last page's `next`. */
export const GET = route(async (request, { userId }) => {
  const q = new URL(request.url).searchParams;
  return ok(await getFeed(userId, q.get("scope") === "everyone" ? "everyone" : "following", await userToday(), q.get("before")));
});
