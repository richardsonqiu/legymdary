import { badgesSeenRequestSchema } from "@legymdary/shared";
import { body, ok, route } from "@/lib/services/http";
import { getBadges, markBadgesSeen } from "@/lib/services/week";
import { userToday } from "@/lib/session";

/** Your badges and how far you are towards the rest. */
export const GET = route(async (_request, { userId }) => ok(await getBadges(userId, await userToday())));

/** The app has shown these. */
export const POST = route(async (request, { userId }) => {
  await markBadgesSeen(userId, (await body(request, badgesSeenRequestSchema)).ids);
  return ok({ ok: true });
});
