import { deleteAccountRequestSchema, type MeResponse } from "@legymdary/shared";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { getConsent } from "@/lib/consent";
import { deleteAccount } from "@/lib/delete-account";
import { body, fail, ok, route } from "@/lib/services/http";

export const GET = route(async (_request, { userId }) => {
  const [[user], consent] = await Promise.all([
    db.select({ id: users.id, email: users.email, name: users.name }).from(users).where(eq(users.id, userId)).limit(1),
    getConsent(userId),
  ]);
  if (!user || !consent) return fail("Unauthorized", 401);
  return ok({ user, consent } satisfies MeResponse);
});

/** Deletes the account and everything in it. */
export const DELETE = route(async (request, { userId }) => {
  await body(request, deleteAccountRequestSchema);
  await deleteAccount(userId);
  return ok({ ok: true });
});
