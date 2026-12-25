import { boardScopeSchema, challengeRequestSchema } from "@legymdary/shared";
import { body, ok, route } from "@/lib/services/http";
import { suggestedCountry } from "@/lib/country";
import { getLeaderboard, joinChallenge } from "@/lib/services/week";
import { userToday } from "@/lib/session";

/** ?scope=friends (default), country or global; ?week=last for the week before. */
export const GET = route(async (request, { userId }) => {
  const q = new URL(request.url).searchParams;
  const scope = boardScopeSchema.catch("friends").parse(q.get("scope"));
  return ok(await getLeaderboard(userId, scope, await userToday(), { last: q.get("week") === "last", suggestedCountry: suggestedCountry(request.headers) }));
});

/** Join or leave, and the country you compete for. */
export const PUT = route(async (request, { userId }) => {
  await joinChallenge(userId, await body(request, challengeRequestSchema));
  return ok({ ok: true });
});
