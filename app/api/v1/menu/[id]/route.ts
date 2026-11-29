import { idOf, ok, route, type IdCtx } from "@/lib/services/http";
import { removeMenuItem } from "@/lib/services/food";

export const DELETE = route<IdCtx>(async (_request, { userId }, ctx) => {
  await removeMenuItem(userId, await idOf(ctx));
  return ok({ ok: true });
});
