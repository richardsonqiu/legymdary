import { askRequestSchema, type AskResponse } from "@legymdary/shared";
import { body, fail, ok, route } from "@/lib/services/http";
import { askDay } from "@/lib/services/insights";

/** A question about one day, answered from its day card. 30 a day. */
export const POST = route(async (request, { userId }) => {
  const { date, question } = await body(request, askRequestSchema);
  const r = await askDay(userId, date, question);
  return r.ok ? ok({ answer: r.answer } satisfies AskResponse) : fail(r.error);
});
