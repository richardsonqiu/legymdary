import { profileRequestSchema } from "@legymdary/shared";
import { body, ok, route } from "@/lib/services/http";
import { getMyProfile, leaveSocial, saveProfile } from "@/lib/services/social";

/** Your Social profile (null until you join), what you share, and how many follow you. */
export const GET = route(async (_request, { userId }) => ok(await getMyProfile(userId)));

export const PUT = route(async (request, { userId }) => {
  await saveProfile(userId, await body(request, profileRequestSchema));
  return ok({ ok: true });
});

/** Leaves Social. Workouts, food and body data stay. */
export const DELETE = route(async (_request, { userId }) => {
  await leaveSocial(userId);
  return ok({ ok: true });
});
