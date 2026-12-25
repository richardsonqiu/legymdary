import type { BoardScope, ChallengeRequest, WeekGoals } from "@legymdary/shared";
import { useAuth } from "../auth";
import { KEYS, invalidate, useApi } from "./useApi";

// Keyed under "today": every meal, workout and health sync asks again.
const KEY = `${KEYS.today}:week`;

export const useWeek = () => useApi(KEY, (api) => api.week());
export const useBadges = () => useApi(`${KEY}:badges`, (api) => api.badges());
export const useBoard = (scope: BoardScope, last: boolean) => useApi(`${KEY}:board:${scope}:${last ? "last" : "now"}`, (api) => api.leaderboard(scope, last));

export function useWeekActions() {
  const { api } = useAuth();
  const after = <T,>(p: Promise<T>) => p.then((r) => (invalidate(KEY), r));
  return {
    saveGoals: (g: WeekGoals) => after(api.saveWeekGoals(g)),
    seen: (ids: string[]) => after(api.badgesSeen(ids)),
    join: (b: ChallengeRequest) => after(api.joinChallenge(b)),
  };
}
