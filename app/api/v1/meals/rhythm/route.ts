import { dateParam, ok, route } from "@/lib/services/http";
import { rhythmDto } from "@/lib/services/parity";
import { userToday } from "@/lib/session";

/** Meal-time regularity and the timed meals behind it. ?date=YYYY-MM-DD (default: today). */
export const GET = route(async (request) => {
  const date = dateParam(new URL(request.url), "date", await userToday());
  return ok(await rhythmDto(date));
});
