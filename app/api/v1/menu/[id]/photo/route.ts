import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { savedMeals } from "@/db/schema";
import { idOf, photoResponse, route, type IdCtx } from "@/lib/services/http";

/** A My menu item's thumbnail as an image (the web gets it inline with the list). */
export const GET = route<IdCtx>(async (_request, { userId }, ctx) => {
  const id = await idOf(ctx);
  const [row] = await db
    .select({ photo: savedMeals.photo })
    .from(savedMeals)
    .where(and(eq(savedMeals.id, id), eq(savedMeals.userId, userId)))
    .limit(1);
  return photoResponse(row?.photo);
});
