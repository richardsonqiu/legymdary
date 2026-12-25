import { shareQueryString, type FeedScope, type PersonAction, type ShareQuery, type WorkoutSort } from "@legymdary/shared";
import { useAuth } from "../auth";
import { KEYS, invalidate, useApi } from "./useApi";

const KEY = "social";

export const useMyProfile = () => useApi(`${KEY}:me`, (api) => api.myProfile());
export const useFeed = (scope: FeedScope) => useApi(`${KEY}:feed:${scope}`, (api) => api.feedDays(scope));
export const usePeopleSearch = (q: string) => useApi(`${KEY}:search:${q}`, (api) => api.searchPeople(q));
export const usePeopleList = (list: "followers" | "following" | "requests" | "blocked") => useApi(`${KEY}:list:${list}`, (api) => api.peopleList(list));
export const useUserProfile = (handle: string) => useApi(`${KEY}:user:${handle}`, (api) => api.userProfile(handle));
export const useSharedWorkouts = (q: string, sort: WorkoutSort) => useApi(`${KEY}:library:${sort}:${q}`, (api) => api.sharedWorkouts(q, sort));
export const useSharedWorkout = (id: number) => useApi(`${KEY}:shared:${id}`, (api) => api.sharedWorkout(id));
/** Watch activities waiting for their exercises. Keyed under workouts, so logging and every health sync ask again. */
export const useWatchLinks = () => useApi(`${KEYS.workout}:watch-links`, (api) => api.watchLinks());

/** What to put on a share image. Keyed under workouts, so "latest" is asked for again after each one. */
export const useShareCards = (q: ShareQuery) => useApi(`${KEYS.workout}:share:${shareQueryString(q)}`, (api) => api.shareCards(q));

const after = <T,>(p: Promise<T>, ...names: string[]) => p.then((r) => (names.forEach((n) => invalidate(n)), r));

/** Social and watch-link writes. Each refreshes what shows it. */
export function useSocialActions() {
  const { api } = useAuth();
  return {
    saveProfile: (b: Parameters<typeof api.saveProfile>[0]) => after(api.saveProfile(b), KEY, KEYS.today),
    leave: () => after(api.leaveSocial(), KEY, KEYS.today),
    person: (handle: string, action: PersonAction, reason?: string) => after(api.personAction(handle, action, reason), KEY),
    likeActivity: (owner: string, key: string, on: boolean) => after(api.likeActivity({ owner, key, on }), KEY),
    hideActivity: (key: string, on: boolean) => after(api.hideActivity({ key, on }), KEY),
    publish: (workoutId: number, title: string, description: string | null) => after(api.publishWorkout({ workoutId, title, description }), KEY),
    unpublish: (id: number) => after(api.unpublishWorkout(id), KEY),
    likeWorkout: (id: number, on: boolean) => after(api.sharedWorkoutAction(id, on ? "like" : "unlike"), KEY),
    saveWorkout: (id: number) => after(api.sharedWorkoutAction(id, "save"), KEYS.templates, KEYS.exercises),
    reportWorkout: (id: number, reason: string) => api.sharedWorkoutAction(id, "report", reason),
    startWorkout: (id: number) => after(api.startSharedWorkout(id), KEYS.workout, KEYS.today, KEYS.exercises),
    link: (activityId: string, workoutId: number) => after(api.watchLink({ action: "link", activityId, workoutId }), KEYS.workout, KEYS.today, KEY),
    unlink: (workoutId: number) => after(api.watchLink({ action: "unlink", workoutId }), KEYS.workout, KEYS.today, KEY),
    dismiss: (activityId: string) => after(api.watchLink({ action: "dismiss", activityId }), KEYS.workout),
    logActivity: (activityId: string) => after(api.logForActivity(activityId), KEYS.workout, KEYS.today),
  };
}
