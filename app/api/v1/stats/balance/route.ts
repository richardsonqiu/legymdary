import { ok, route } from "@/lib/services/http";
import { balanceDto } from "@/lib/services/parity";

/** Calorie balance (eaten vs burned, against the scale) for the last week, month and year. */
export const GET = route(async () => ok(await balanceDto()));
