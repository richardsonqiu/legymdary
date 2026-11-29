import type { MeResponse } from "@legymdary/shared";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { jsonError, withAuth } from "@/lib/api-auth";
import { rateLimit } from "@/lib/rate-limit";
import { deleteAccount } from "@/lib/services/account";

export const GET = withAuth(async (_request, { userId }) => {
  const [user] = await db
    .select({ id: users.id, email: users.email, name: users.name })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  if (!user) return jsonError("Unauthorized", 401);
  const body: MeResponse = { user };
  return Response.json(body);
});

/** Deletes the account and all its data now. Body: { confirm: "DELETE" }. */
export const DELETE = withAuth(async (request, { userId }) => {
  const body = (await request.json().catch(() => null)) as { confirm?: unknown } | null;
  if (body?.confirm !== "DELETE") return jsonError('Send { "confirm": "DELETE" } to delete the account.', 400);
  const limit = await rateLimit(`account:delete:${userId}`, 5, 60 * 60 * 1000);
  if (!limit.ok) return jsonError("Too many attempts. Try again later.", 429);
  await deleteAccount(userId);
  return Response.json({ ok: true });
});
