import { disconnectFacebook, facebookPeople } from "@/lib/services/facebook";
import { ok, route } from "@/lib/services/http";

/** Facebook friends on Social. Connecting happens on the website (/api/facebook/connect). */
export const GET = route(async (_request, { userId }) => ok(await facebookPeople(userId)));

export const DELETE = route(async (_request, { userId }) => {
  await disconnectFacebook(userId);
  return ok({ ok: true });
});
