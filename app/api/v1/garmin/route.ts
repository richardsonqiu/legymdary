import { connectGarminRequestSchema, disconnectGarminRequestSchema, garminSettingsRequestSchema, type GarminStatusResponse } from "@legymdary/shared";
import { getGarminStatus } from "@/lib/queries";
import * as garmin from "@/lib/services/garmin";
import { body, fail, ok, route } from "@/lib/services/http";

async function status(): Promise<GarminStatusResponse> {
  const g = await getGarminStatus();
  return {
    garmin: g
      ? { status: g.status, lastError: g.lastError, lastSyncAt: g.lastSyncAt?.toISOString() ?? null, keyHint: g.keyHint, connectedAt: g.connectedAt.toISOString(), adjustForActivity: g.adjustForActivity }
      : null,
  };
}

/** Whether Garmin is connected (never the key itself). */
export const GET = route(async () => ok(await status()));

/** Connect with a Garmin Personal API key (imports 30 days), like the web Garmin page. */
export const POST = route(async (request, { userId }) => {
  const { apiKey } = await body(request, connectGarminRequestSchema);
  const r = await garmin.connectGarmin(userId, apiKey);
  if ("error" in r) return fail(r.error);
  const { ok: okSync, days, activities, weighIns, error } = r.sync;
  return ok({ ...(await status()), sync: { ok: okSync, days, activities, weighIns, error } });
});

export const PATCH = route(async (request, { userId }) => {
  const { adjustForActivity } = await body(request, garminSettingsRequestSchema);
  await garmin.setActivityAdjust(userId, adjustForActivity);
  return ok({ ok: true });
});

/**
 * Disconnect, optionally deleting imported Garmin data (Apple Health / Health Connect rows stay).
 * The flag comes in the body; app builds from before it moved there send ?deleteData=1.
 */
export const DELETE = route(async (request, { userId }) => {
  const sent = disconnectGarminRequestSchema.safeParse(await request.json().catch(() => null));
  const deleteData = sent.success ? sent.data.deleteData : new URL(request.url).searchParams.get("deleteData") === "1";
  await garmin.disconnectGarmin(userId, deleteData);
  return ok({ ok: true, ...(await status()) });
});
