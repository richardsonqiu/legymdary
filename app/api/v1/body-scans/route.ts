import { ok, route } from "@/lib/services/http";
import { bodyScansDto } from "@/lib/services/parity";

/** Body-composition scans, oldest first. Read only: adding a scan stays on the web. */
export const GET = route(async () => ok(await bodyScansDto()));
