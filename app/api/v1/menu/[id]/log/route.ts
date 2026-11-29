import { logMenuItemRequestSchema } from "@legymdary/shared";
import { body, idOf, ok, route, type IdCtx } from "@/lib/services/http";
import { logMenuItem } from "@/lib/services/food";

/** Logs a menu item as a meal on a day and slot. No AI call. */
export const POST = route<IdCtx>(async (request, { userId }, ctx) => {
  const input = await body(request, logMenuItemRequestSchema);
  return ok(await logMenuItem(userId, { id: await idOf(ctx), ...input }), 201);
});
