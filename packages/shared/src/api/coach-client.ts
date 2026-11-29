import { okResponseSchema, type OkResponse } from "./food";
import type { BurnBonusRequest, ReviewCadenceRequest, ReviewDecisionRequest } from "./body-plan";
import { askResponseSchema, recapResponseSchema, reportResponseSchema, type AskResponse, type RecapResponse, type ReportResponse } from "./insights";
import type { Requester } from "./progress-client";

/** Client methods for the AI brief, questions, recap and target reviews (web features the phone lacked). Spread into the client in client.ts. */
export function coachMethods(request: Requester) {
  return {
    report: (date: string): Promise<ReportResponse> => request("GET", `/api/v1/insights/report?date=${date}`, reportResponseSchema),
    /** Makes a new AI brief for the day (12 a day). 400 with the reason when it can't. */
    makeReport: (date: string): Promise<ReportResponse> => request("POST", "/api/v1/insights/report", reportResponseSchema, { date }),
    ask: (date: string, question: string): Promise<AskResponse> => request("POST", "/api/v1/insights/ask", askResponseSchema, { date, question }),
    recap: (period: "week" | "month" | "year"): Promise<RecapResponse> => request("GET", `/api/v1/recap?p=${period}`, recapResponseSchema),
    decideReview: (id: number, body: ReviewDecisionRequest): Promise<OkResponse> => request("POST", `/api/v1/plan/review/${id}`, okResponseSchema, body),
    setReviewCadence: (body: ReviewCadenceRequest): Promise<OkResponse> => request("PUT", "/api/v1/plan/review-cadence", okResponseSchema, body),
    /** Steady mode: take the plan's current number as the target from today. */
    relockTarget: (): Promise<OkResponse> => request("POST", "/api/v1/plan/relock", okResponseSchema, {}),
    claimBurnBonus: (body: BurnBonusRequest): Promise<OkResponse> => request("POST", "/api/v1/plan/burn-bonus", okResponseSchema, body),
  };
}
