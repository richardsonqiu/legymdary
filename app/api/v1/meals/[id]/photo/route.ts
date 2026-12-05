import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { meals } from "@/db/schema";
import { idOf, photoResponse, route, type IdCtx } from "@/lib/services/http";

/** The meal's thumbnail as an image (the web route is cookie-only). */
export const GET = route<IdCtx>(async (_request, { userId }, ctx) => {
  const id = await idOf(ctx);
  const [row] = await db
    .select({ photo: meals.photo })
    .from(meals)
    .where(and(eq(meals.id, id), eq(meals.userId, userId)))
    .limit(1);
  return photoResponse(row?.photo);
});
