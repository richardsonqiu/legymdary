import * as garmin from "@/lib/services/garmin";
import { ok, route } from "@/lib/services/http";

/** "Sync now": the last 7 days. A failed sync is a 200 with ok:false and the reason. */
export const POST = route(async (_request, { userId }) => {
  const { ok: okSync, days, activities, weighIns, warnings, error } = await garmin.syncGarminNow(userId);
  return ok({ ok: okSync, days, activities, weighIns, warnings, error });
});
