import { invalidate, useApi } from "./useApi";

/** Query names for the Progress and Insights tabs. `invalidate(name)` refreshes every screen that reads it. */
export const PKEYS = { body: "body", plan: "plan", consistency: "consistency", insights: "insights" } as const;

export const useBodyStats = () => useApi(`${PKEYS.body}:list`, (api) => api.bodyStats());
export const usePlan = () => useApi(`${PKEYS.plan}:now`, (api) => api.plan());
export const useConsistency = () => useApi(`${PKEYS.consistency}:90`, (api) => api.consistency());
export const useInsights = (date: string | null) => useApi(`${PKEYS.insights}:${date ?? "latest"}`, (api) => api.insights(date ?? undefined));
/** The Progress charts. Keyed under "workout" so logging a set or syncing health refreshes them. */
export const useProgressCharts = () => useApi("workout:charts", (api) => api.progressCharts());

/** A weigh-in or goal change moves the plan, today's targets and the recovery summary. */
export function invalidateBody() {
  invalidate(PKEYS.body);
  invalidate(PKEYS.plan);
  invalidate(PKEYS.insights);
  invalidate("today");
}

/** Meal-time regularity for a day. Keyed under "meals" so every food write refreshes it. */
export const useMealRhythm = (date: string) => useApi(`meals:rhythm:${date}`, (api) => api.mealRhythm(date));
/** Calorie balance for the week, month and year. Keyed under "today" so food writes and syncs refresh it. */
export const useCalorieBalance = () => useApi("today:balance", (api) => api.calorieBalance());
/** InBody scans (read only). */
export const useBodyScans = () => useApi(`${PKEYS.body}:scans`, (api) => api.bodyScans());
/** The inputs of the Home Today guide. */
export const useHomeGuide = () => useApi("today:guide", (api) => api.homeGuide());
