import { and, eq, inArray } from "drizzle-orm";
import { DIRECT_SYNC } from "@legymdary/shared";
import { db } from "@/db";
import { sourceDaily } from "@/db/schema";

type Direct = keyof typeof DIRECT_SYNC;

/** Garmin and Oura, when their sync is switched off and this person still has history from them. */
export async function pausedSources(userId: string): Promise<Direct[]> {
  const off = (Object.keys(DIRECT_SYNC) as Direct[]).filter((k) => !DIRECT_SYNC[k]);
  if (!off.length) return [];
  const rows = await db
    .selectDistinct({ source: sourceDaily.source })
    .from(sourceDaily)
    .where(and(eq(sourceDaily.userId, userId), inArray(sourceDaily.source, off)));
  return off.filter((k) => rows.some((r) => r.source === k));
}
