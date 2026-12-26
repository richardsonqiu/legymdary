import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { saveConsent } from "@/lib/consent";
import { hashPassword } from "@/lib/password";
import { clientIp, rateLimit, tooMany } from "@/lib/rate-limit";

export type SignUpResult = { ok: true; user: { id: string; email: string; name: string | null } } | { ok: false; error: string };

/**
 * Creates an email + password account. Shared by the web sign-up (app/login/actions.ts) and
 * POST /api/v1/auth/signup, so both check the same things and share one rate limit per IP.
 */
export async function createPasswordAccount(rawEmail: unknown, rawPassword: unknown, headers?: Headers, terms?: string): Promise<SignUpResult> {
  const email = String(rawEmail ?? "").trim().toLowerCase();
  const password = String(rawPassword ?? "");

  if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: "Enter a valid email." };
  if (password.length < 8) return { ok: false, error: "Password must be at least 8 characters." };
  if (password.length > 256) return { ok: false, error: "Password must be at most 256 characters." };

  const limit = await rateLimit(`signup:ip:${await clientIp(headers)}`, 5, 60 * 60 * 1000);
  if (!limit.ok) return { ok: false, error: tooMany(limit.retryAfterSec) };

  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
  if (existing) return { ok: false, error: "An account with that email already exists." };

  const passwordHash = await hashPassword(password);
  const [created] = await db
    .insert(users)
    .values({ email, name: email.split("@")[0], passwordHash })
    .returning({ id: users.id, email: users.email, name: users.name });
  if (terms) await saveConsent(created.id, { terms });
  return { ok: true, user: created };
}
