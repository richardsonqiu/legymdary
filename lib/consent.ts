import { AI_OFF, LEGAL_VERSION, SHARE_COPY, SHARE_MIN_AGE, type ConsentDto, type ConsentRequest } from "@legymdary/shared";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { consents, goals, users } from "@/db/schema";

/** A yes to sharing lasts a year, then counts as no until they say it again. */
const SHARE_LASTS = 365 * 86_400_000;

/** What they agreed to, or null when the account no longer exists (a sign-in can outlive a deleted account). */
export async function getConsent(userId: string): Promise<ConsentDto | null> {
  const [row] = await db
    .select({ id: users.id, terms: consents.termsVersion, health: consents.healthAt, ai: consents.ai, share: consents.share, shareAt: consents.shareAt })
    .from(users)
    .leftJoin(consents, eq(consents.userId, users.id))
    .where(eq(users.id, userId))
    .limit(1);
  return row ? { terms: row.terms === LEGAL_VERSION, health: !!row.health, ai: row.ai, share: !!row.share && !!row.shareAt && Date.now() - row.shareAt.getTime() < SHARE_LASTS, version: LEGAL_VERSION } : null;
}

/** Null once saved, else the message to show. */
export async function saveConsent(userId: string, c: ConsentRequest): Promise<string | null> {
  if (c.share && (await underage(userId))) {
    if (!c.health) return SHARE_COPY.tooYoung;
    // "Agree to all" from someone too young: the rest counts, this stays off.
    c = { ...c, share: false };
  }
  const now = new Date();
  const vals = {
    // Only the version we show now can be accepted.
    ...(c.terms === LEGAL_VERSION ? { termsVersion: LEGAL_VERSION, termsAt: now } : {}),
    ...(c.health ? { healthAt: now } : {}),
    ...(c.ai === undefined ? {} : { ai: c.ai, aiAt: now }),
    ...(c.share === undefined ? {} : { share: c.share, shareAt: now, shareVersion: LEGAL_VERSION }),
  };
  if (!Object.keys(vals).length) return null;
  await db.insert(consents).values({ userId, ...vals }).onConflictDoUpdate({ target: consents.userId, set: vals });
  return null;
}

/** By the birth year in their goal details, if they gave one. In the year they turn 18 it still says underage. */
async function underage(userId: string): Promise<boolean> {
  const [g] = await db.select({ born: goals.birthYear }).from(goals).where(eq(goals.userId, userId)).limit(1);
  return g?.born != null && new Date().getFullYear() - g.born <= SHARE_MIN_AGE;
}

/** Null when AI may be used, else the message to show. Older phone apps never asked, so "not asked" still works there. */
export async function aiRefusal(userId: string): Promise<string | null> {
  const [row] = await db.select({ ai: consents.ai }).from(consents).where(eq(consents.userId, userId)).limit(1);
  return row?.ai === false ? AI_OFF : null;
}
