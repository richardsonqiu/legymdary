import { invalidate, useApi } from "./useApi";

/** Query names for the Progress and Insights tabs. `invalidate(name)` refreshes every screen that reads it. */
export const PKEYS = { body: "body", plan: "plan", consistency: "consistency", insights: "insights" } as const;

/** Named under "today" so meal, workout and weigh-in writes all refresh the charts. */
export const useTrends = () => useApi("today:trends", (api) => api.trends());
export const useBodyStats = () => useApi(`${PKEYS.body}:list`, (api) => api.bodyStats());
export const usePlan = () => useApi(`${PKEYS.plan}:now`, (api) => api.plan());
export const useConsistency = () => useApi(`${PKEYS.consistency}:90`, (api) => api.consistency());
export const useInsights = (date: string | null) => useApi(`${PKEYS.insights}:${date ?? "latest"}`, (api) => api.insights(date ?? undefined));

/** A weigh-in or goal change moves the plan, today's targets and the recovery summary. */
export function invalidateBody() {
  invalidate(PKEYS.body);
  invalidate(PKEYS.plan);
  invalidate(PKEYS.insights);
  invalidate("today");
}

/** Meal-time regularity for a day. Keyed under "meals" so every food write refreshes it. */
export const useMealRhythm = (date: string) => useApi(`meals:rhythm:${date}`, (api) => api.mealRhythm(date));
/** InBody scans (read only). */
export const useBodyScans = () => useApi(`${PKEYS.body}:scans`, (api) => api.bodyScans());
/** The inputs of the Home Today guide. */
export const useHomeGuide = () => useApi("today:guide", (api) => api.homeGuide());
