import { DIRECT_SYNC, PAUSED_SYNC } from "@legymdary/shared";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { bodyStats, garminActivities, garminConnections, garminDatasets, garminRaw, sourceDaily } from "@/db/schema";
import { exchangeKey, GarminError } from "@/lib/garmin/client";
import { encryptSecret } from "@/lib/garmin/crypto";
import { syncGarminForUser, type SyncResult } from "@/lib/garmin/sync";
import { rateLimit, tooMany } from "@/lib/rate-limit";
import { resolveDays } from "@/lib/sources";
import { HOUR, RateLimitError } from "./util";

/** Connect, sync and disconnect Garmin. Used by the web's server actions and /api/v1/garmin (the apps). */

export async function connectGarmin(userId: string, apiKey: string): Promise<{ ok: true; sync: SyncResult } | { error: string }> {
  if (!DIRECT_SYNC.garmin) return { error: PAUSED_SYNC.error };
  const limit = await rateLimit(`garmin:connect:${userId}`, 10, HOUR);
  if (!limit.ok) return { error: tooMany(limit.retryAfterSec) };
  const key = apiKey?.trim();
  if (!key || key.length < 16 || key.length > 4096 || /\s/.test(key)) {
    return { error: "That doesn't look like a Garmin API key. Copy it exactly as shown." };
  }
  let token: { token: string; expiresAt: Date };
  try {
    token = await exchangeKey(key);
  } catch (err) {
    return { error: err instanceof GarminError ? err.message : "Couldn't reach Garmin right now. Please try again." };
  }
  const vals = {
    apiKeyEnc: encryptSecret(key),
    keyHint: key.slice(-4),
    tokenEnc: encryptSecret(token.token),
    tokenExpiresAt: token.expiresAt,
    status: "ok",
    lastError: null,
    connectedAt: new Date(),
  };
  await db
    .insert(garminConnections)
    .values({ userId, ...vals })
    .onConflictDoUpdate({ target: garminConnections.userId, set: vals });
  const sync = await syncGarminForUser(userId, { days: 30 });
  // A second source: settle every day already stored, not only the 30 just synced.
  await resolveDays(userId);
  return { ok: true, sync };
}

export async function syncGarminNow(userId: string): Promise<SyncResult> {
  if (!DIRECT_SYNC.garmin) return { ok: false, days: 0, activities: 0, weighIns: 0, warnings: [], error: PAUSED_SYNC.error };
  const limit = await rateLimit(`garmin:sync:${userId}`, 20, HOUR);
  if (!limit.ok) throw new RateLimitError(tooMany(limit.retryAfterSec), limit.retryAfterSec);
  return syncGarminForUser(userId, { days: 7 });
}

export async function setActivityAdjust(userId: string, on: boolean): Promise<void> {
  await db.update(garminConnections).set({ adjustForActivity: !!on }).where(eq(garminConnections.userId, userId));
}

/** Removes the stored key and, optionally, all imported Garmin data. */
export async function disconnectGarmin(userId: string, deleteData: boolean): Promise<void> {
  await db.delete(garminConnections).where(eq(garminConnections.userId, userId));
  if (!deleteData) return;
  // Other devices (Apple, Oura) and spreadsheet imports share these tables; keep them.
  await db.delete(sourceDaily).where(and(eq(sourceDaily.userId, userId), eq(sourceDaily.source, "garmin")));
  await db
    .delete(garminActivities)
    .where(and(eq(garminActivities.userId, userId), sql`${garminActivities.activityId} not like 'apple-%' and ${garminActivities.activityId} not like 'hc-%' and ${garminActivities.activityId} not like 'sheet-%' and ${garminActivities.activityId} not like 'oura-%'`));
  await db.delete(garminRaw).where(and(eq(garminRaw.userId, userId), sql`${garminRaw.key} not like 'apple-%' and ${garminRaw.key} not like 'hc-%' and ${garminRaw.key} not like 'sheet-%' and ${garminRaw.key} not like 'oura-%'`));
  await db.delete(garminDatasets).where(eq(garminDatasets.userId, userId));
  await db.delete(bodyStats).where(and(eq(bodyStats.userId, userId), eq(bodyStats.source, "garmin")));
  await resolveDays(userId);
}
