import type { GarminSyncResponse } from "@legymdary/shared";
import { syncGarminNow } from "@/lib/actions";
import { ok, route } from "@/lib/services/http";

/** "Sync now": the last 7 days from Garmin (rate limited like the web button). */
export const POST = route(async () => {
  const r = await syncGarminNow();
  const res: GarminSyncResponse = { ok: r.ok, days: r.days, activities: r.activities, weighIns: r.weighIns, warnings: r.warnings, error: r.error };
  return ok(res);
});
