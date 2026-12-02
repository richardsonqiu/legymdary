import { garminConnectRequestSchema, type GarminStatusResponse } from "@legymdary/shared";
import { connectGarmin, disconnectGarmin } from "@/lib/actions";
import { getGarminStatus } from "@/lib/queries";
import { body, fail, ok, route } from "@/lib/services/http";

async function status() {
  const g = await getGarminStatus();
  const res: GarminStatusResponse = {
    garmin: g
      ? { status: g.status, lastError: g.lastError, lastSyncAt: g.lastSyncAt?.toISOString() ?? null, keyHint: g.keyHint, connectedAt: g.connectedAt.toISOString() }
      : null,
  };
  return res;
}

/** Whether Garmin is connected (never the key itself). */
export const GET = route(async () => ok(await status()));

/** Connect with a Personal API key: same checks, encryption and 30-day backfill as the web. */
export const POST = route(async (request) => {
  const { apiKey } = await body(request, garminConnectRequestSchema);
  const r = await connectGarmin(apiKey);
  if ("error" in r) return fail(r.error);
  return ok({ ...(await status()), sync: r.sync });
});

/** Disconnect. ?deleteData=1 also removes imported Garmin data (Apple Health / Health Connect rows stay). */
export const DELETE = route(async (request) => {
  await disconnectGarmin(new URL(request.url).searchParams.get("deleteData") === "1");
  return ok(await status());
});
