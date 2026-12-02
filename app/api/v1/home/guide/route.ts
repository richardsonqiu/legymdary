import { ok, route } from "@/lib/services/http";
import { guideDto } from "@/lib/services/parity";

/** The inputs of the Home "Today" guide, assembled on the server like the web dashboard. */
export const GET = route(async () => ok(await guideDto()));
