import { idOf, ok, route, type IdCtx } from "@/lib/services/http";
import { startSharedWorkout } from "@/lib/services/social";
import { userToday } from "@/lib/session";

/** Starts a shared workout today, with its sets and reps as targets. */
export const POST = route<IdCtx>(async (_request, { userId }, ctx) => ok(await startSharedWorkout(userId, await idOf(ctx), await userToday()), 201));
