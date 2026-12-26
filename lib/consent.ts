import { AI_OFF, LEGAL_VERSION, type ConsentDto, type ConsentRequest } from "@legymdary/shared";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { consents, users } from "@/db/schema";

/** What they agreed to, or null when the account no longer exists (a sign-in can outlive a deleted account). */
export async function getConsent(userId: string): Promise<ConsentDto | null> {
  const [row] = await db
    .select({ id: users.id, terms: consents.termsVersion, health: consents.healthAt, ai: consents.ai })
    .from(users)
    .leftJoin(consents, eq(consents.userId, users.id))
    .where(eq(users.id, userId))
    .limit(1);
  return row ? { terms: row.terms === LEGAL_VERSION, health: !!row.health, ai: row.ai, version: LEGAL_VERSION } : null;
}

export async function saveConsent(userId: string, c: ConsentRequest): Promise<void> {
  const now = new Date();
  const vals = {
    // Only the version we show now can be accepted.
    ...(c.terms === LEGAL_VERSION ? { termsVersion: LEGAL_VERSION, termsAt: now } : {}),
    ...(c.health ? { healthAt: now } : {}),
    ...(c.ai === undefined ? {} : { ai: c.ai, aiAt: now }),
  };
  if (!Object.keys(vals).length) return;
  await db.insert(consents).values({ userId, ...vals }).onConflictDoUpdate({ target: consents.userId, set: vals });
}

/** Null when AI may be used, else the message to show. Older phone apps never asked, so "not asked" still works there. */
export async function aiRefusal(userId: string): Promise<string | null> {
  const [row] = await db.select({ ai: consents.ai }).from(consents).where(eq(consents.userId, userId)).limit(1);
  return row?.ai === false ? AI_OFF : null;
}
