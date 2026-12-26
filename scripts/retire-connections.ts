/**
 * Runs in every production deploy. For each device whose direct sync is switched off (DIRECT_SYNC), tells
 * Oura to cancel the access it gave us and deletes the stored keys. The imported history stays.
 */
import { DIRECT_SYNC } from "@legymdary/shared";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { garminConnections, ouraConnections } from "@/db/schema";
import { decryptSecret } from "@/lib/garmin/crypto";
import { revokeToken } from "@/lib/oura/client";

async function main() {
  // A preview build may share the live database: only the live site decides.
  if (process.env.VERCEL && process.env.VERCEL_ENV !== "production") return console.log("Connections: left alone (not production).");
  if (!DIRECT_SYNC.oura) {
    const rows = await db.select({ userId: ouraConnections.userId, token: ouraConnections.accessTokenEnc }).from(ouraConnections);
    for (const r of rows) {
      try {
        await revokeToken(decryptSecret(r.token));
      } catch {
        /* best effort: without the key we can't read anything either */
      }
      await db.delete(ouraConnections).where(eq(ouraConnections.userId, r.userId));
    }
    console.log(`Connections: ${rows.length} Oura removed.`);
  }
  if (!DIRECT_SYNC.garmin) {
    const gone = await db.delete(garminConnections).returning({ userId: garminConnections.userId });
    console.log(`Connections: ${gone.length} Garmin removed.`);
  }
}

void main().then(() => process.exit(0), (e) => {
  console.error("Couldn't remove old connections:", e instanceof Error ? e.message : e);
  process.exit(1);
});
