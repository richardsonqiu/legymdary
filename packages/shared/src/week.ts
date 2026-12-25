import { addDaysStr } from "./utils";

/**
 * Weekly goals, points and challenges. Everything counts per week (Monday to
 * Sunday), never per day in a row, and points stop at a cap, so a rest day costs nothing.
 */

export const GOALS = [
  { key: "move", label: "Move", unit: "days", what: "Days with a workout, or 15 minutes of activity", min: 2, max: 6, start: 3, cap: 5 },
  { key: "food", label: "Log food", unit: "days", what: "Days with a meal snapped or typed in", min: 3, max: 7, start: 5, cap: 6 },
  { key: "balance", label: "On budget", unit: "days", what: "Days within 10% of your calorie target. Too little counts as a miss, like too much", min: 2, max: 6, start: 4, cap: 5 },
] as const;
export type GoalKey = (typeof GOALS)[number]["key"];
export type WeekGoals = Record<GoalKey, number>;
export const DEFAULT_GOALS: WeekGoals = { move: 3, food: 5, balance: 4 };

export const POINTS = { day: 10, goal: 50, challenge: 50 } as const;
export const MAX_POINTS = GOALS.reduce((n, g) => n + g.cap * POINTS.day + POINTS.goal, 0) + POINTS.challenge;

/** What one day holds, for any user. */
export type DayFacts = { date: string; active: boolean; logged: boolean; meals: number; onBudget: boolean };
type Days = Map<string, DayFacts>;

export type Challenge = {
  key: string;
  title: string;
  text: string;
  target: number;
  unit: string;
  /** Days of the week given Monday first; days still to come are undefined or empty. `elapsed` counts days that are over. */
  count: (week: (DayFacts | undefined)[], elapsed: number) => number;
};
const n = (week: (DayFacts | undefined)[], f: (d: DayFacts) => boolean) => week.filter((d) => d && f(d)).length;

/** One for everybody each week, in turn. */
export const CHALLENGES: Challenge[] = [
  { key: "strong-start", title: "Strong start", text: "Move on two days before Thursday", target: 2, unit: "days", count: (w) => n(w.slice(0, 3), (d) => d.active) },
  { key: "full-plate", title: "Full plate", text: "Log three meals or more on four days", target: 4, unit: "days", count: (w) => n(w, (d) => d.meals >= 3) },
  { key: "train-rest-repeat", title: "Train, rest, repeat", text: "Move on three days and take two full rest days", target: 5, unit: "days", count: (w, elapsed) => Math.min(3, n(w, (d) => d.active)) + Math.min(2, w.slice(0, elapsed).filter((d) => !d?.active).length) },
  { key: "weekend-mover", title: "Weekend mover", text: "Move on Saturday or Sunday", target: 1, unit: "day", count: (w) => Math.min(1, n(w.slice(5), (d) => d.active)) },
  { key: "even-keel", title: "Even keel", text: "Land on your calorie budget three days, one of them at the weekend", target: 3, unit: "days", count: (w) => Math.min(2, n(w.slice(0, 5), (d) => d.onBudget)) + Math.min(1, n(w.slice(5), (d) => d.onBudget)) },
  { key: "whole-days", title: "Whole days", text: "Move, log your food and land on budget, all on the same day, twice", target: 2, unit: "days", count: (w) => n(w, (d) => d.active && d.logged && d.onBudget) },
];
const WEEK = 7 * 86_400_000;
/** Monday 5 January 1970 is week 0. */
const weekIndex = (monday: string) => Math.round((Date.parse(`${monday}T00:00:00Z`) - 4 * 86_400_000) / WEEK);
export const challengeFor = (monday: string): Challenge => CHALLENGES[((weekIndex(monday) % CHALLENGES.length) + CHALLENGES.length) % CHALLENGES.length];

export const mondayOf = (date: string) => addDaysStr(date, -((new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7));

export type WeekScore = {
  from: string;
  done: Record<GoalKey, number>;
  hit: Record<GoalKey, boolean>;
  perfect: boolean;
  challengeDone: number;
  challengeHit: boolean;
  points: number;
  restDays: number;
};

/** Scores the week starting `monday`, up to and including `today`. */
export function scoreWeek(days: Days, monday: string, goals: WeekGoals, today: string): WeekScore {
  const dates = Array.from({ length: 7 }, (_, i) => addDaysStr(monday, i));
  const week = dates.map((d) => (d <= today ? days.get(d) : undefined));
  const elapsed = dates.filter((d) => d < today).length;
  const done = { move: n(week, (d) => d.active), food: n(week, (d) => d.logged), balance: n(week, (d) => d.onBudget) };
  const hit = { move: done.move >= goals.move, food: done.food >= goals.food, balance: done.balance >= goals.balance };
  const ch = challengeFor(monday);
  const challengeDone = Math.min(ch.target, ch.count(week, elapsed));
  const challengeHit = challengeDone >= ch.target;
  const points = GOALS.reduce((p, g) => p + Math.min(g.cap, done[g.key]) * POINTS.day + (hit[g.key] ? POINTS.goal : 0), 0) + (challengeHit ? POINTS.challenge : 0);
  return { from: monday, done, hit, perfect: hit.move && hit.food && hit.balance, challengeDone, challengeHit, points, restDays: week.slice(0, elapsed).filter((d) => !d?.active).length };
}

/** After this many goal weeks you hold one rest week, which covers a missed one. */
export const REST_WEEK_EVERY = 4;

/** Goal weeks in a row, oldest week first. A week off uses up a saved rest week instead of ending the run. */
export function goalRun(weeks: { hit: boolean; /** Not over yet: it can add, not end. */ open?: boolean }[]) {
  let current = 0;
  let best = 0;
  let toward = 0;
  let rest = false;
  for (const w of weeks) {
    if (w.hit) {
      current++;
      toward++;
      if (toward >= REST_WEEK_EVERY) {
        rest = true;
        toward = 0;
      }
    } else if (!w.open) {
      if (rest && current > 0) rest = false;
      else current = 0;
      toward = 0;
    }
    best = Math.max(best, current);
  }
  return { current, best, rest: rest && current > 0 };
}
