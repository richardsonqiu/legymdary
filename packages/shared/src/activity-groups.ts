import { mondayOf } from "./week";

/**
 * Watches and rings log every short walk on its own. In lists, a day's walks are
 * one line, and so are its short sessions of the same kind; the rest stand alone.
 */
export type GroupableActivity = { activityId: string; date: string; startTimeLocal: string | null; name: string; type: string | null; durationSec: number | null; distanceM: number | null; calories: number | null };
export type ActivityGroup<T> = {
  key: string;
  date: string;
  title: string;
  durationSec: number | null;
  distanceM: number | null;
  calories: number | null;
  /** Earliest first. More than one: show them on request. */
  items: T[];
};

/** Sessions from this length on are never folded into another, except walks. */
export const SHORT_SESSION_MIN = 20;
export const isWalk = (type: string | null | undefined) => /walk/i.test(type ?? "");
const label = (type: string) => type.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());

/** Newest day first; in a day the longest session first and walks last. */
export function groupActivities<T extends GroupableActivity>(list: T[]): ActivityGroup<T>[] {
  const by = new Map<string, T[]>();
  for (const a of list) {
    const walk = isWalk(a.type);
    const alone = !walk && (!a.type || (a.durationSec ?? 0) >= SHORT_SESSION_MIN * 60);
    const key = alone ? a.activityId : `${a.date}/${walk ? "walking" : a.type}`;
    by.set(key, [...(by.get(key) ?? []), a]);
  }
  const sum = (xs: (number | null)[]) => xs.reduce<number>((n, x) => n + (x ?? 0), 0) || null;
  return [...by]
    .map(([key, xs]) => {
      const items = xs.sort((a, b) => (a.startTimeLocal ?? "").localeCompare(b.startTimeLocal ?? ""));
      const one = items[0];
      return {
        key,
        date: one.date,
        title: items.length === 1 ? one.name : `${isWalk(one.type) ? "Walking" : label(one.type ?? "Activity")}, ${items.length} times`,
        durationSec: sum(items.map((i) => i.durationSec)),
        distanceM: sum(items.map((i) => i.distanceM)),
        calories: sum(items.map((i) => i.calories)),
        items,
      };
    })
    .sort((a, b) => b.date.localeCompare(a.date) || Number(isWalk(a.items[0].type)) - Number(isWalk(b.items[0].type)) || (b.durationSec ?? 0) - (a.durationSec ?? 0));
}

export type WalkWeek<T> = { key: string; /** Its Monday. */ from: string; title: string; durationSec: number | null; distanceM: number | null; calories: number | null; days: ActivityGroup<T>[] };

/** For a long list: workouts by themselves, and walks as one row a week, so a ring's daily walks don't bury them. */
export function splitWalks<T extends GroupableActivity>(list: T[]): { workouts: ActivityGroup<T>[]; walks: WalkWeek<T>[] } {
  const groups = groupActivities(list);
  const weeks = new Map<string, ActivityGroup<T>[]>();
  for (const g of groups) if (isWalk(g.items[0].type)) weeks.set(mondayOf(g.date), [...(weeks.get(mondayOf(g.date)) ?? []), g]);
  const sum = (xs: (number | null)[]) => xs.reduce<number>((n, x) => n + (x ?? 0), 0) || null;
  return {
    workouts: groups.filter((g) => !isWalk(g.items[0].type)),
    walks: [...weeks].map(([from, days]) => {
      const n = days.reduce((k, d) => k + d.items.length, 0);
      return { key: `walks-${from}`, from, title: `${n} ${n === 1 ? "walk" : "walks"}`, durationSec: sum(days.map((d) => d.durationSec)), distanceM: sum(days.map((d) => d.distanceM)), calories: sum(days.map((d) => d.calories)), days };
    }),
  };
}
