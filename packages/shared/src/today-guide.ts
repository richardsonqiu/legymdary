/**
 * Home's beginner guide ("where you are → your target → do this today"), the getting-started
 * checklist and the recap banner. Pure, so the web (client) and the apps (server) show the
 * same words and numbers. Links are web paths; the apps map them to their own screens.
 */
import type { DailyTargets } from "./nutrition";
import { activeDaysInWeek, isActiveDay, WEEKLY_TARGET, type ConsistencyDay } from "./streaks";
import { addDaysStr, formatMedium, formatShort } from "./utils";

export type TodayGuideInput = {
  // body
  weight: number | null;
  weightDate: string | null;
  bodyFat: number | null;
  scan: { muscleChange: number | null; fatChange: number | null; legAdvice: boolean } | null;
  // goal / plan
  goalText: string | null;
  eta: string | null;
  weeklyRate: number | null;
  direction: "lose" | "gain" | "maintain";
  targets: DailyTargets;
  hasGoal: boolean;
  // data
  totals: { date: string; calories: number; protein: number; count: number }[];
  consistency: ConsistencyDay[];
  readinessByDate: Record<string, { verdict: string } | null>;
  sleepDebtHours: number | null;
  garminConnected: boolean;
  /** Today's meal slots that have food, and the ones marked as skipped. */
  loggedSlots: string[];
  skippedSlots: string[];
  // onboarding
  hasMeal: boolean;
  hasWorkout: boolean;
  hasScan: boolean;
  hasGoalWeek: boolean;
  /** Active days a week they aim for. */
  moveGoal?: number;
};

export type GuideStat = { label: string; value: string; sub?: string; warn?: boolean };
export type GuideAction = { key: string; text: string; href: string; done: boolean };
export type GuideStep = { text: string; href: string; done: boolean };
export type GuideView = {
  onboarding: GuideStep[];
  now: GuideStat[];
  /** null until a goal is set. */
  target: { text: string; detail: string | null; tiles: { label: string; value: string }[] } | null;
  actions: GuideAction[];
};

const signed = (v: number) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v)}`;
const num = (v: number) => Math.round(v).toLocaleString("en-US");

export function buildTodayGuide(g: TodayGuideInput, today: string, hour: number): GuideView {
  const t = g.totals.find((d) => d.date === today);
  const byDate = new Map(g.consistency.map((d) => [d.date, d]));
  const trainedToday = isActiveDay(byDate.get(today));
  const weekActive = activeDaysInWeek(byDate, today);
  const goal = g.moveGoal ?? WEEKLY_TARGET;
  const readiness = g.readinessByDate[today] ?? null;
  const weighedRecently = g.weightDate != null && (Date.parse(today) - Date.parse(g.weightDate)) / 86_400_000 <= 7;

  /* ---------- 1. Now: numbers, not sentences ---------- */
  const now: GuideStat[] = [];
  now.push(
    g.weight != null
      ? {
          label: "Weight",
          value: `${Math.round(g.weight * 10) / 10} kg`,
          sub: [g.bodyFat != null ? `${Math.round(g.bodyFat * 10) / 10}% body fat` : null, formatShort(g.weightDate!)].filter(Boolean).join(" · "),
        }
      : { label: "Weight", value: "Not set", sub: "Add it on Progress", warn: true },
  );
  if (g.scan?.muscleChange != null && g.scan.fatChange != null) {
    now.push({
      label: "Since last scan",
      value: `Muscle ${signed(g.scan.muscleChange)} kg`,
      sub: `Fat ${signed(g.scan.fatChange)} kg`,
      warn: g.scan.muscleChange < 0 && g.scan.fatChange > 0,
    });
  }
  now.push({ label: "Active days this week", value: `${weekActive}`, sub: weekActive >= goal ? `Goal of ${goal} hit` : `Goal ${goal}` });
  if (g.targets) {
    now.push({
      label: "Eaten today",
      value: `${num(t?.calories ?? 0)} kcal`,
      sub: [
        `of ${num(g.targets.calories)}`,
        g.targets.protein ? `${Math.round(t?.protein ?? 0)}/${g.targets.protein} g protein` : null,
        g.skippedSlots.length ? `skipped ${g.skippedSlots.join(", ")}` : null,
      ]
        .filter(Boolean)
        .join(" · "),
    });
  }

  /* ---------- 2. Target ---------- */
  const target =
    g.hasGoal && g.goalText
      ? {
          text: g.goalText,
          detail:
            [g.eta ? `By ${formatMedium(g.eta)}` : null, g.weeklyRate && g.direction !== "maintain" ? `${g.weeklyRate} kg a week` : null]
              .filter(Boolean)
              .join(" · ") || null,
          tiles: g.targets
            ? [
                { label: "Calories", value: num(g.targets.calories) },
                { label: "Protein", value: g.targets.protein ? `${g.targets.protein} g` : "–" },
                { label: "Active days", value: `${goal} a week` },
              ]
            : [],
        }
      : null;

  /* ---------- 3. Today's actions ---------- */
  const actions: GuideAction[] = [];
  const meals = t?.count ?? 0;
  // The next main meal for this time of day, passing over meals you skipped or already logged.
  const MAIN = ["breakfast", "lunch", "dinner"] as const;
  const fromSlot = hour < 11 ? 0 : hour < 16 ? 1 : 2;
  const nextMeal =
    hour >= 21
      ? "your next meal"
      : (MAIN.slice(fromSlot).find((s) => !g.skippedSlots.includes(s) && !g.loggedSlots.includes(s)) ?? "your next meal");
  const allSkipped = MAIN.every((s) => g.skippedSlots.includes(s));
  actions.push({
    key: "log",
    text: meals > 0 ? `Food logged (${meals} meal${meals === 1 ? "" : "s"})` : allSkipped ? "All meals skipped today" : `Log ${nextMeal}`,
    href: "/food",
    done: meals > 0 || allSkipped,
  });
  if (g.targets?.protein) {
    const left = Math.round(g.targets.protein - (t?.protein ?? 0));
    actions.push({ key: "protein", text: left > 0 ? `Eat ${left} g more protein` : "Protein goal hit", href: "/food", done: left <= 0 });
  }
  if (weekActive < goal || trainedToday) {
    const easy = readiness?.verdict === "easy";
    actions.push({
      key: "train",
      text: trainedToday ? "Workout done" : easy ? "Easy day: walk or stretch" : g.scan?.legAdvice ? "Train today, legs first" : "Train today",
      href: easy ? "/insights" : "/log",
      done: trainedToday,
    });
  }
  if (!weighedRecently) actions.push({ key: "weigh", text: "Weigh in", href: "/stats", done: false });
  if (g.sleepDebtHours != null && g.sleepDebtHours >= 2) {
    actions.push({ key: "sleep", text: `Sleep earlier tonight (${g.sleepDebtHours} h behind this week)`, href: "/insights", done: false });
  }

  const onboarding: GuideStep[] = [
    { text: "Join the One Up Club", href: "/profile/badges", done: true },
    { text: "Log your first workout", href: "/log", done: g.hasWorkout },
    { text: "Log your first meal", href: "/food", done: g.hasMeal },
    { text: "Set your weight and goal", href: "/plan", done: g.hasGoal && (g.weight != null || g.hasScan) },
    { text: "Hit your first weekly goal", href: "/profile/goals", done: g.hasGoalWeek },
  ];

  return { onboarding, now, target, actions: actions.slice(0, 5) };
}

/** Nothing logged yet: no workout and no meal. Home then shows the first steps and little else. */
export const isStarting = (steps: GuideStep[]) => !steps.some((s) => s.done && (s.href === "/log" || s.href === "/food"));

/** The year recap opens on 1 December. Until then the newest is last year's; `next` is the one still closed. */
export function recapYear(today: string): { year: number; next: number | null } {
  const y = Number(today.slice(0, 4));
  return today.slice(5, 7) === "12" ? { year: y, next: null } : { year: y - 1, next: y };
}

const recapLogged = (x: ConsistencyDay) => x.sets > 0 || x.garmin > 0 || x.meals > 0;

/** Home banner in the first week of a month, when the last one has data. */
export function recapBanner(today: string, days: ConsistencyDay[]): { period: "month"; label: string } | null {
  if (Number(today.slice(8)) > 7) return null;
  const lastMonth = addDaysStr(`${today.slice(0, 7)}-01`, -1).slice(0, 7);
  if (!days.some((x) => x.date.slice(0, 7) === lastMonth && recapLogged(x))) return null;
  const name = new Date(`${lastMonth}-15T12:00:00`).toLocaleDateString("en-US", { month: "long" });
  return { period: "month", label: `Your ${name} recap is ready` };
}

/** Home banner for the year recap: all of December and the first half of January. */
export function yearRecapBanner(today: string, days: ConsistencyDay[]): { label: string } | null {
  const month = today.slice(5, 7);
  if (month !== "12" && !(month === "01" && Number(today.slice(8)) <= 15)) return null;
  const { year } = recapYear(today);
  return days.some((x) => x.date.startsWith(`${year}-`) && recapLogged(x)) ? { label: `Your ${year} is ready to look back on` } : null;
}
