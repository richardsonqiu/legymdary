import { getRecommendation } from "@/lib/training/history";
import { userToday } from "@/lib/session";
import { fromResult, ok, route } from "@/lib/services/http";
import { startRecommendedWorkout } from "@/lib/services/workouts";

/** Today's recommended session (what web Train shows): exercises with sets, reps and weights. */
export const GET = route(async (_request, { userId }) => ok({ recommendation: await getRecommendation(userId, await userToday()) }));

/** Starts today's recommended session with its exercises and targets. */
export const POST = route(async (_request, { userId }) => fromResult(await startRecommendedWorkout(userId), 201));
