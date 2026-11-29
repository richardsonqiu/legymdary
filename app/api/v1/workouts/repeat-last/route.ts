import { fail, ok, route } from "@/lib/services/http";
import { duplicateLastWorkout } from "@/lib/services/workouts";

/** Starts a copy of the last finished workout. 400 when there is nothing to repeat. */
export const POST = route(async (_request, { userId }) => {
  const id = await duplicateLastWorkout(userId);
  return id == null ? fail("No finished workout to repeat yet.") : ok({ id }, 201);
});
