import { connectGarminRequestSchema, disconnectGarminRequestSchema, garminSettingsRequestSchema } from "@legymdary/shared";
import * as garmin from "@/lib/services/garmin";
import { body, fail, ok, route } from "@/lib/services/http";

/** Connect with a Garmin Personal API key (imports 30 days), like the web Garmin page. */
export const POST = route(async (request, { userId }) => {
  const { apiKey } = await body(request, connectGarminRequestSchema);
  const r = await garmin.connectGarmin(userId, apiKey);
  if ("error" in r) return fail(r.error);
  const { ok: okSync, days, activities, weighIns, error } = r.sync;
  return ok({ sync: { ok: okSync, days, activities, weighIns, error } });
});

export const PATCH = route(async (request, { userId }) => {
  const { adjustForActivity } = await body(request, garminSettingsRequestSchema);
  await garmin.setActivityAdjust(userId, adjustForActivity);
  return ok({ ok: true });
});

export const DELETE = route(async (request, { userId }) => {
  const { deleteData } = await body(request, disconnectGarminRequestSchema);
  await garmin.disconnectGarmin(userId, deleteData);
  return ok({ ok: true });
});
