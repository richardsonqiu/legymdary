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
  const readiness = g.readinessByDate[today] ?? null;
  const weighedRecently = g.weightDate != null && (Date.parse(today) - Date.parse(g.weightDate)) / 86_400_000 <= 7;

  /* ---------- 1. Now: numbers, not sentences ---------- */
  const now: GuideStat[] = [];
  now.push(
    g.weight != null
      ? {
          label: "Weight",
          value: `${g.weight} kg`,
          sub: [g.bodyFat != null ? `${g.bodyFat}% body fat` : null, formatShort(g.weightDate!)].filter(Boolean).join(" · "),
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
  now.push({ label: "Workouts this week", value: `${weekActive}`, sub: weekActive >= WEEKLY_TARGET ? `Goal of ${WEEKLY_TARGET} hit` : `Goal ${WEEKLY_TARGET}` });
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
                { label: "Workouts", value: `${WEEKLY_TARGET} a week` },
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
  if (weekActive < WEEKLY_TARGET || trainedToday) {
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
    { text: "Set your goal", href: "/plan", done: g.hasGoal },
    { text: "Add your weight (or an InBody scan)", href: "/stats", done: g.weight != null },
    { text: "Log your first meal", href: "/food", done: g.hasMeal },
    { text: "Log your first workout", href: "/log", done: g.hasWorkout },
    { text: "Connect Garmin or Apple Health (optional)", href: "/connect", done: g.garminConnected },
    { text: "Add an InBody scan (optional)", href: "/stats", done: g.hasScan },
  ];

  return { onboarding, now, target, actions: actions.slice(0, 5) };
}

/** Home banner early in a new week (Mon–Wed) or month (1st–3rd), when the last one has data. */
export function recapBanner(today: string, days: ConsistencyDay[]): { period: "week" | "month"; label: string } | null {
  const d = new Date(`${today}T12:00:00`);
  const dom = d.getDate();
  const dow = (d.getDay() + 6) % 7; // Mon = 0
  const thisMonday = addDaysStr(today, -dow);
  const lastMonth = addDaysStr(`${today.slice(0, 7)}-01`, -1).slice(0, 7);
  const logged = (x: ConsistencyDay) => x.sets > 0 || x.garmin > 0 || x.meals > 0;
  const hasMonth = days.some((x) => x.date.slice(0, 7) === lastMonth && logged(x));
  if (dom <= 3 && hasMonth) {
    const name = new Date(d.getFullYear(), d.getMonth() - 1, 1).toLocaleDateString("en-US", { month: "long" });
    return { period: "month", label: `Your ${name} recap is ready` };
  }
  const hasWeek = days.some((x) => x.date >= addDaysStr(thisMonday, -7) && x.date < thisMonday && (logged(x) || x.skipped > 0));
  return dow <= 2 && hasWeek ? { period: "week", label: "Your week in review is ready" } : null;
}
