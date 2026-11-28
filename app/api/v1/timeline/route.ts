import { userToday } from "@/lib/session";
import { dateParam, ok, route } from "@/lib/services/http";
import { getTimeline } from "@/lib/services/timeline";

/** The day in order: sleep, meals, gym sessions, activities and weigh-ins (newest first). */
export const GET = route(async (request, { userId }) => {
  const today = await userToday();
  const date = dateParam(new URL(request.url), "date", today);
  return ok(await getTimeline(userId, date, today));
});
