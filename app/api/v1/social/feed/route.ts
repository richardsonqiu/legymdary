import { ok, route } from "@/lib/services/http";
import { getFeed, getFeedDays } from "@/lib/services/social";
import { userToday } from "@/lib/session";

/** ?by=day groups a day into one post (older apps ask without it). ?scope=following (default) or everyone; ?before= is the last page's `next`. */
export const GET = route(async (request, { userId }) => {
  const q = new URL(request.url).searchParams;
  const read = q.get("by") === "day" ? getFeedDays : getFeed;
  return ok(await read(userId, q.get("scope") === "everyone" ? "everyone" : "following", await userToday(), q.get("before")));
});
