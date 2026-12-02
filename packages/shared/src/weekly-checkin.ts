/**
 * "This week vs last week": the numbers, comparisons and tips behind the Progress check-in.
 * Pure, so the web page and the apps (through /api/v1/stats/trends) show the same thing.
 */
import type { DailyTargets } from "./nutrition";
import { kg } from "./utils";

export type CheckinWeek = {
  /** Gym workouts with sets, and watch / phone activities of 15 minutes or more. */
  workouts: number;
  activities: number;
  sets: number;
  volume: number;
  /** Completed days (before today) with food logged. */
  daysLogged: number;
  avgCalories: number | null;
  avgProtein: number | null;
};

export type CheckinInput = {
  thisWeek: CheckinWeek;
  lastWeek: CheckinWeek;
  /** This week's completed days. */
  days: { date: string; calories: number; protein: number }[];
  /** Today's food so far, or null. */
  today: unknown;
  weightNow: number | null;
  weightWeekAgo: number | null;
};

export type CheckinMetric = {
  label: string;
  value: string;
  /** "▲ vs last wk", "same as last wk" or "–" when both weeks are empty. */
  change: string;
  trend: "up" | "down" | "none";
  note: string | null;
};
export type CheckinSmall = { label: string; value: string; sub: string };
export type CheckinView = { metrics: CheckinMetric[]; small: CheckinSmall[]; tips: string[] };

function metric(label: string, value: string, cur: number, prev: number, note: string | null = null): CheckinMetric {
  const empty = prev === 0 && cur === 0;
  const diff = cur - prev;
  return {
    label,
    value,
    change: empty ? "–" : diff === 0 ? "same as last wk" : `${diff > 0 ? "▲" : "▼"} vs last wk`,
    trend: empty ? "none" : diff >= 0 ? "up" : "down",
    note,
  };
}

export function weeklyCheckinView(
  data: CheckinInput,
  targets: DailyTargets,
  /** Each past day's locked target (else today's is used). */
  targetsByDate: Record<string, NonNullable<DailyTargets>> = {},
  /** What the non-gym sessions are called. */
  activityLabel = "Garmin",
): CheckinView {
  const tFor = (date: string) => targetsByDate[date] ?? targets;
  const t = data.thisWeek;
  const l = data.lastWeek;
  const proteinHits =
    targets?.protein != null ? data.days.filter((d) => d.protein >= (tFor(d.date)?.protein ?? targets.protein!) * 0.9).length : null;
  const calorieHits =
    targets != null
      ? data.days.filter((d) => {
          const c = tFor(d.date)?.calories ?? targets.calories;
          return Math.abs(d.calories - c) <= c * 0.1;
        }).length
      : null;
  const weightDelta = data.weightNow != null && data.weightWeekAgo != null ? data.weightNow - data.weightWeekAgo : null;
  const sessions = t.workouts + t.activities;
  const lastSessions = l.workouts + l.activities;

  const tips: string[] = [];
  if (sessions === 0 && lastSessions > 0) tips.push("No workouts yet this week.");
  if (proteinHits != null && t.daysLogged >= 2 && proteinHits < t.daysLogged / 2) tips.push("Protein is low. Add some to your next meal.");
  if (t.daysLogged === 0) tips.push(data.today ? "Today's meals count from tomorrow." : "Log meals to see how you track against your plan.");

  return {
    metrics: [
      metric("Workouts", String(sessions), sessions, lastSessions, t.activities ? `${t.workouts} gym · ${t.activities} ${activityLabel}` : null),
      metric("Sets", String(t.sets), t.sets, l.sets),
      metric("Volume", t.volume >= 10000 ? `${kg(t.volume / 1000)}t` : `${kg(t.volume)} kg`, t.volume, l.volume),
    ],
    small: [
      {
        label: "Avg kcal",
        value: t.avgCalories != null ? Math.round(t.avgCalories).toLocaleString("en-US") : "–",
        sub:
          calorieHits != null && t.daysLogged
            ? `${calorieHits}/${t.daysLogged} days on target`
            : `${t.daysLogged} day${t.daysLogged === 1 ? "" : "s"} logged`,
      },
      {
        label: "Protein",
        value: t.avgProtein != null ? `${Math.round(t.avgProtein)} g` : "–",
        sub: proteinHits != null && t.daysLogged ? `${proteinHits}/${t.daysLogged} days hit` : "daily avg",
      },
      {
        label: "Weight 7d",
        value: weightDelta != null ? `${weightDelta > 0 ? "+" : ""}${kg(weightDelta)} kg` : "–",
        sub: data.weightNow != null ? `now ${kg(data.weightNow)} kg` : "add on Progress",
      },
    ],
    tips,
  };
}
