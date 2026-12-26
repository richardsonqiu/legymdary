import { cleanPrefs, prefsSchema, type ConnectionsResponse } from "@legymdary/shared";
import { hasHealthConnectData } from "@/lib/apple-health/store";
import { scheduleGarminSync } from "@/lib/garmin/background";
import { getAppleHealthStatus, getGarminStatus, getOuraStatus, getSourcePrefs } from "@/lib/queries";
import { rateLimit, tooMany } from "@/lib/rate-limit";
import { pausedSources } from "@/lib/paused-sources";
import { body, ok, route } from "@/lib/services/http";
import { HOUR, RateLimitError } from "@/lib/services/util";
import { resolveDays, savePrefs } from "@/lib/sources";

/** What is connected, and which device is used for what (the web Connections page). */
export const GET = route(async (_request, { userId }) => {
  const [garmin, apple, oura, prefs, healthConnect] = await Promise.all([
    getGarminStatus(),
    getAppleHealthStatus(),
    getOuraStatus(),
    getSourcePrefs(),
    hasHealthConnectData(userId),
  ]);
  // Like opening the web app: a stale Garmin is synced after the response is sent.
  scheduleGarminSync(userId, garmin);
  const res: ConnectionsResponse = {
    garmin: garmin
      ? {
          status: garmin.status,
          keyHint: garmin.keyHint,
          lastError: garmin.lastError,
          lastSyncAt: garmin.lastSyncAt?.toISOString() ?? null,
          connectedAt: garmin.connectedAt.toISOString(),
          adjustForActivity: garmin.adjustForActivity,
        }
      : null,
    apple: apple ? { importedAt: apple.importedAt.toISOString(), lastDate: apple.lastDate } : null,
    healthConnect,
    oura: !!oura,
    prefs,
    paused: await pausedSources(userId),
  };
  return ok(res);
});

/** Save "which device for what" and rebuild every day with it. */
export const PUT = route(async (request, { userId }) => {
  const input = await body(request, prefsSchema);
  const limit = await rateLimit(`sources:prefs:${userId}`, 30, HOUR);
  if (!limit.ok) throw new RateLimitError(tooMany(limit.retryAfterSec), limit.retryAfterSec);
  await savePrefs(userId, cleanPrefs(input));
  await resolveDays(userId);
  return ok({ ok: true });
});
