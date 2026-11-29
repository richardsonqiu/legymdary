import { fromResult, route } from "@/lib/services/http";
import { relockTarget } from "@/lib/services/plan";

/** Steady mode: take the plan's current number as the target from today. */
export const POST = route(async (_request, { userId }) => fromResult(await relockTarget(userId)));
