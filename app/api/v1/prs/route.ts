import type { PrsResponse } from "@legymdary/shared";
import { getAllPRs } from "@/lib/queries";
import { ok, route } from "@/lib/services/http";

/** Best estimated 1RM per exercise, best first (the web's PRs page). */
export const GET = route(async () => ok({ prs: await getAllPRs() } satisfies PrsResponse));
