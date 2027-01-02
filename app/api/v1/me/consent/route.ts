import { consentRequestSchema } from "@legymdary/shared";
import { getConsent, saveConsent } from "@/lib/consent";
import { body, fail, ok, route } from "@/lib/services/http";

/** Records what they agreed to and answers with where that leaves them. */
export const POST = route(async (request, { userId }) => {
  const refused = await saveConsent(userId, await body(request, consentRequestSchema));
  if (refused) return fail(refused, 400);
  const c = await getConsent(userId);
  return c ? ok(c) : fail("Unauthorized", 401);
});
