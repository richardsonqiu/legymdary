import { explainPlan, type PlanResponse, type TargetReviewDto } from "@legymdary/shared";
import type { TargetReview } from "@/db/schema";
import { getEnergyContext } from "@/lib/energy-data";
import { nudgeFrom } from "@/lib/nudge-data";
import { cadenceOf, nextReviewDate, recentReviews } from "@/lib/review";
import { goalsDto, planDto } from "@/lib/services/dto";
import { ok, route } from "@/lib/services/http";
import { userToday } from "@/lib/session";

const reviewDto = (r: TargetReview): TargetReviewDto => ({
  id: r.id,
  periodStart: r.periodStart,
  cadence: r.cadence,
  current: r.current,
  suggested: r.suggested,
  applied: r.applied,
  decision: r.decision,
  trendKgWeek: r.trendKgWeek,
  loggedDays: r.loggedDays,
  avgIntake: r.avgIntake,
  avgBurn: r.avgBurn,
});

/** Goals, the calculated plan, today's locked target, the target review and the current nudge (the web's Goal page and popup). */
export const GET = route(async (_request, { userId }) => {
  const [e, today, reviews] = await Promise.all([getEnergyContext(), userToday(), recentReviews(userId, 9)]);
  const cadence = cadenceOf(e.goals);
  const res: PlanResponse = {
    goals: e.goals ? goalsDto(e.goals) : null,
    plan: planDto(e.plan),
    targets: e.targets,
    targetMode: e.targetMode,
    weight: e.body.weight,
    bodyFat: e.body.bodyFat,
    review: e.review ? reviewDto(e.review) : null,
    reviewHistory: reviews.filter((r) => r.id !== e.review?.id).map(reviewDto),
    reviewCadence: cadence,
    nextReview: nextReviewDate(today, cadence),
    nudge: nudgeFrom(e, today),
    why: explainPlan(e.livePlan, e.planInput, { measured: e.measured, watch: e.garminMaint, locked: e.targets }),
  };
  return ok(res);
});
