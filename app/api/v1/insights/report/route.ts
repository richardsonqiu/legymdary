import { reportRequestSchema, type ReportResponse } from "@legymdary/shared";
import { body, dateParam, fail, ok, route } from "@/lib/services/http";
import { makeReport, storedReport } from "@/lib/services/insights";
import { userToday } from "@/lib/session";

/** The stored AI brief for ?date= (default today), or nulls when none was made. */
export const GET = route(async (request, { userId }) => {
  const date = dateParam(new URL(request.url), "date", await userToday());
  const r = await storedReport(userId, date);
  const res: ReportResponse = r ?? { report: null, model: null, createdAt: null };
  return ok(res);
});

/** Makes (or remakes) the brief. 12 a day; 400 with the reason when the AI could not answer. */
export const POST = route(async (request, { userId }) => {
  const { date } = await body(request, reportRequestSchema);
  const r = await makeReport(userId, date);
  if (!r.ok) return fail(r.error);
  const res: ReportResponse = { report: r.report, model: r.model, createdAt: new Date().toISOString() };
  return ok(res);
});
