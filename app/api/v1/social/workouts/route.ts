import { publishWorkoutRequestSchema } from "@legymdary/shared";
import { body, ok, route } from "@/lib/services/http";
import { publishWorkout, searchSharedWorkouts } from "@/lib/services/social";

/** The shared workout library. ?sort=popular (default, most thumbs up) or new; ?q= searches. */
export const GET = route(async (request, { userId }) => {
  const p = new URL(request.url).searchParams;
  return ok({ workouts: await searchSharedWorkouts(userId, p.get("q") ?? "", p.get("sort") === "new" ? "new" : "popular") });
});

/** Publishes one of your finished workouts (exercises, sets and reps; never weights). */
export const POST = route(async (request, { userId }) => ok(await publishWorkout(userId, await body(request, publishWorkoutRequestSchema)), 201));
