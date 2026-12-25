import { weekGoalsSchema } from "@legymdary/shared";
import { body, ok, route } from "@/lib/services/http";
import { getWeek, saveWeekGoals } from "@/lib/services/week";
import { userToday } from "@/lib/session";

/** This week's goals, challenge, points and new badges. */
export const GET = route(async (_request, { userId }) => ok(await getWeek(userId, await userToday())));

export const PUT = route(async (request, { userId }) => {
  await saveWeekGoals(userId, await body(request, weekGoalsSchema), await userToday());
  return ok({ ok: true });
});
