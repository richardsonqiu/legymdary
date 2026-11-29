import { addDaysStr, type ActivitiesResponse } from "@legymdary/shared";
import { getGarminActivities } from "@/lib/queries";
import { ok, route } from "@/lib/services/http";
import { userToday } from "@/lib/session";

const sourceOf = (id: string) => (id.startsWith("apple-") ? "apple" : id.startsWith("hc-") ? "health_connect" : id.startsWith("oura-") ? "oura" : "garmin");

/** Synced watch, ring and phone workouts (the web History page's Activities). ?days=1..365, default 30. */
export const GET = route(async (request) => {
  const n = Number(new URL(request.url).searchParams.get("days") ?? 30);
  const days = Number.isInteger(n) ? Math.min(365, Math.max(1, n)) : 30;
  const today = await userToday();
  const rows = await getGarminActivities(addDaysStr(today, -days), addDaysStr(today, 1));
  const res: ActivitiesResponse = {
    activities: rows.map((a) => ({
      activityId: a.activityId,
      date: a.date,
      startTimeLocal: a.startTimeLocal,
      name: a.name,
      type: a.type,
      durationSec: a.durationSec,
      calories: a.calories,
      avgHr: a.avgHr,
      distanceM: a.distanceM,
      source: sourceOf(a.activityId),
    })),
  };
  return ok(res);
});
