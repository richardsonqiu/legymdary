import { WEEKLY_TARGET, addDaysStr, foodStreak, isFullyLogged, kg, localDateMinutes, weekStreak, type ConsistencyDay, type ShareCard } from "@legymdary/shared";
import { and, between, eq, isNull, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { dailyTargets, exercises, garminActivities, sets, workoutExercises, workouts } from "@/db/schema";
import type { DayRow } from "@/lib/analysis/extract";
import type { Recap, RecapRange } from "@/lib/recap";
import { userTimeZone } from "@/lib/session";

/**
 * The recap's extra slides: trends over the period. A month gets a few; the
 * year, which only opens in December, gets everything. Each is a plain card,
 * so the web, the phone and the share image all show the same one.
 */

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const DAY_WORDS = ["Mondays", "Tuesdays", "Wednesdays", "Thursdays", "Fridays", "Saturdays", "Sundays"];

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const mean = (xs: number[]) => (xs.length ? sum(xs) / xs.length : null);
const nf = (n: number) => Math.round(n).toLocaleString("en-US");
const n1 = (n: number) => `${Math.round(n * 10) / 10}`;
const s = (n: number, one: string) => `${nf(n)} ${one}${n === 1 ? "" : "s"}`;
export const hm = (min: number) => {
  const h = Math.floor(Math.round(min) / 60);
  const m = Math.round(min) % 60;
  return h ? (m ? `${nf(h)} h ${m} m` : `${nf(h)} h`) : `${m} min`;
};
const utc = (d: string) => new Date(`${d}T00:00:00Z`);
const weekday = (d: string) => (utc(d).getUTCDay() + 6) % 7;
const mondayOf = (d: string) => addDaysStr(d, -weekday(d));
export const shortDay = (d: string) => utc(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const monthOf = (d: string) => Number(d.slice(5, 7)) - 1;

export const card = (c: Partial<ShareCard> & Pick<ShareCard, "id" | "palette" | "eyebrow" | "title">): ShareCard => ({
  hero: null,
  stats: [],
  bars: null,
  barsLabel: "",
  grid: null,
  list: null,
  line: null,
  ...c,
});

const isLift = (r: DayRow) => r.activities.some((a) => /strength|weight/i.test(a.type ?? ""));
const minutesOf = (r: DayRow) => sum(r.activities.map((a) => a.min)) + (isLift(r) ? 0 : r.strengthSets * 2.5);
const isActive = (r: DayRow) => r.strengthSets > 0 || r.activities.some((a) => a.min >= 15);
const ateLogged = (r: DayRow) => r.mealCount > 0 || r.skippedCount > 0;
const fullDay = (r: DayRow) => isFullyLogged({ date: r.date, calories: r.intakeKcal, count: r.mealCount, skipped: r.skippedCount });
const asDay = (r: DayRow): ConsistencyDay => ({
  date: r.date,
  sets: r.strengthSets,
  garmin: r.activities.length,
  garminMin: sum(r.activities.map((a) => a.min)),
  meals: r.mealCount,
  skipped: r.skippedCount,
  kcal: r.intakeKcal,
});

/** Longest run of consecutive days where `ok` holds, with its last day. */
function longestRun(rows: DayRow[], ok: (r: DayRow) => boolean) {
  let best = { n: 0, end: "" };
  let n = 0;
  let prev = "";
  for (const r of rows) {
    n = ok(r) ? (prev && addDaysStr(prev, 1) === r.date ? n + 1 : 1) : 0;
    prev = r.date;
    if (n > best.n) best = { n, end: r.date };
  }
  return best;
}

/** One bar per month, or null when fewer than two months have a value. */
function monthly(rows: DayRow[], of: (rs: DayRow[]) => number | null) {
  const vals = MONTHS.map((label, m) => ({ label, value: of(rows.filter((r) => monthOf(r.date) === m)) ?? 0 }));
  return vals.filter((v) => v.value > 0).length >= 2 ? vals : null;
}
const peak = (bars: { value: number }[]) => bars.reduce((b, v, i) => (v.value > bars[b].value ? i : b), 0);
/** The lowest month that has any data. */
const low = (bars: { value: number }[]) => bars.reduce((b, v, i) => (v.value > 0 && (b < 0 || v.value < bars[b].value) ? i : b), -1);

async function onTargetDays(userId: string, rows: DayRow[], from: string, to: string) {
  const targets = new Map(
    (
      await db
        .select({ date: dailyTargets.date, calories: dailyTargets.calories, bonus: dailyTargets.bonus })
        .from(dailyTargets)
        .where(and(eq(dailyTargets.userId, userId), between(dailyTargets.date, from, to)))
    ).map((t) => [t.date, t.calories + t.bonus]),
  );
  const judged = rows.filter((r) => fullDay(r) && (targets.get(r.date) ?? 0) > 0);
  const hit = judged.filter((r) => Math.abs(r.intakeKcal - targets.get(r.date)!) <= targets.get(r.date)! * 0.1);
  return { judged: judged.length, hit: hit.length };
}

const targetCard = (t: { judged: number; hit: number }, noun: string): ShareCard | null =>
  t.judged < 5
    ? null
    : card({
        id: "on-target",
        palette: "forest",
        eyebrow: "Calorie consistency",
        title: "On target",
        hero: { value: `${Math.round((t.hit / t.judged) * 100)}`, unit: "%", label: "of logged days within 10% of target" },
        stats: [
          { value: nf(t.hit), label: "days on target" },
          { value: nf(t.judged), label: "days fully logged" },
        ],
        line: t.hit / t.judged >= 0.7 ? `You ate to plan for most of the ${noun}.` : "Close counts. Every logged day makes the next one easier.",
      });

export type ExtraInput = {
  userId: string;
  range: RecapRange;
  /** Last day with data to count. */
  to: string;
  rows: DayRow[];
  prev: DayRow[];
  mealNames: { date: string; name: string; calories: number }[];
  base: Omit<Recap, "extras">;
};

export async function recapExtras(input: ExtraInput): Promise<ShareCard[]> {
  return input.range.period === "year" ? yearExtras(input) : monthExtras(input);
}

async function monthExtras({ userId, range, to, rows, prev, base }: ExtraInput): Promise<ShareCard[]> {
  const out: (ShareCard | null)[] = [];
  const weeks = new Map<string, DayRow[]>();
  for (const r of rows) weeks.set(mondayOf(r.date), [...(weeks.get(mondayOf(r.date)) ?? []), r]);
  const weekBars = [...weeks.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([, rs], i) => ({ label: `W${i + 1}`, value: Math.round(sum(rs.map(minutesOf))) }));
  if (weekBars.filter((w) => w.value > 0).length >= 2) {
    const best = peak(weekBars);
    out.push(
      card({
        id: "weeks",
        palette: "carbon",
        eyebrow: "Week by week",
        title: `Week ${best + 1} was your biggest`,
        bars: weekBars,
        barsLabel: "Training minutes a week",
        stats: [
          { value: hm(weekBars[best].value), label: "in your best week" },
          { value: hm(sum(weekBars.map((w) => w.value)) / weekBars.length), label: "a week on average" },
        ],
      }),
    );
  }
  out.push(targetCard(await onTargetDays(userId, rows, range.from, to), range.noun));
  const lastActive = prev.filter(isActive).length;
  if (lastActive > 0 && base.training.activeDays > 0) {
    const cmp = compare(rows, prev);
    if (cmp.length >= 2)
      out.push(card({ id: "versus", palette: "indigo", eyebrow: "Against the month before", title: base.training.activeDays >= lastActive ? "More than last month" : "Quieter than last month", list: cmp }));
  }
  return out.filter((c): c is ShareCard => !!c);
}

const arrow = (now: number, before: number) => (now === before ? "same" : `${now > before ? "↑" : "↓"} ${before ? Math.abs(Math.round(((now - before) / before) * 100)) : 100}%`);

/** "Active days: 142 (↑ 12%)" for everything both periods have. */
function compare(rows: DayRow[], prev: DayRow[]) {
  const pair = (label: string, of: (rs: DayRow[]) => number | null, show: (n: number) => string) => {
    const [now, before] = [of(rows), of(prev)];
    return now && before ? [{ label, value: `${show(now)}  ${arrow(now, before)}` }] : [];
  };
  return [
    ...pair("Active days", (rs) => rs.filter(isActive).length, nf),
    ...pair("Training time", (rs) => sum(rs.map(minutesOf)), hm),
    ...pair("Weight lifted", (rs) => sum(rs.map((r) => r.strengthVolume)), (n) => `${nf(n)} kg`),
    ...pair("Days of food logged", (rs) => rs.filter(ateLogged).length, nf),
    ...pair("Steps a day", (rs) => mean(rs.map((r) => r.steps).filter((x): x is number => !!x)), nf),
    ...pair("Sleep a night", (rs) => mean(rs.map((r) => r.sleepSec).filter((x): x is number => !!x)), (n) => `${n1(n / 3600)} h`),
  ];
}

type SetRow = { date: string; name: string; muscle: string; reps: number; weight: number };

async function yearExtras({ userId, range, to, rows, prev, mealNames, base }: ExtraInput): Promise<ShareCard[]> {
  const [setRows, acts, logged, tz, target] = await Promise.all([
    db
      .select({ date: workouts.date, name: exercises.name, muscle: exercises.muscleGroup, reps: sets.reps, weight: sets.weight })
      .from(sets)
      .innerJoin(workoutExercises, eq(sets.workoutExerciseId, workoutExercises.id))
      .innerJoin(workouts, eq(workoutExercises.workoutId, workouts.id))
      .innerJoin(exercises, eq(exercises.id, workoutExercises.exerciseId))
      .where(and(eq(workouts.userId, userId), between(workouts.date, range.from, to), eq(sets.isWarmup, false))) as Promise<SetRow[]>,
    db
      .select({ date: garminActivities.date, start: garminActivities.startTimeLocal, type: garminActivities.type, name: garminActivities.name, meters: garminActivities.distanceM })
      .from(garminActivities)
      .where(and(eq(garminActivities.userId, userId), eq(garminActivities.excluded, false), between(garminActivities.date, range.from, to))),
    // Workouts without a watch activity, for their time of day.
    db
      .select({ date: workouts.date, createdAt: workouts.createdAt })
      .from(workouts)
      .where(
        and(
          eq(workouts.userId, userId),
          between(workouts.date, range.from, to),
          or(
            isNull(workouts.garminActivityId),
            sql`not exists (select 1 from ${garminActivities} a where a.user_id = ${userId} and a.activity_id = ${workouts.garminActivityId} and a.excluded = 0)`,
          ),
        ),
      ),
    userTimeZone(),
    onTargetDays(userId, rows, range.from, to),
  ]);
  const out: (ShareCard | null)[] = [];
  const year = range.label;

  /* ---- Movement ---- */
  const minutes = monthly(rows, (rs) => sum(rs.map(minutesOf)));
  const activeBars = monthly(rows, (rs) => rs.filter(isActive).length);
  if (activeBars) {
    const [hi, lo] = [peak(activeBars), low(activeBars)];
    out.push(
      card({
        id: "months",
        palette: "carbon",
        eyebrow: "Twelve months",
        title: `${LONG[hi]} was on fire`,
        bars: activeBars,
        barsLabel: "Active days a month",
        stats: [
          { value: nf(activeBars[hi].value), label: `active days in ${LONG[hi]}` },
          ...(minutes ? [{ value: hm(minutes[hi].value), label: "of training that month" }] : []),
        ],
        line: lo !== hi ? `Quietest: ${LONG[lo]}, with ${s(activeBars[lo].value, "active day")}.` : null,
      }),
    );
  }

  const weeks = new Map<string, { min: number; active: number; fed: number; days: number }>();
  for (const r of rows) {
    const w = weeks.get(mondayOf(r.date)) ?? { min: 0, active: 0, fed: 0, days: 0 };
    weeks.set(mondayOf(r.date), { min: w.min + minutesOf(r), active: w.active + Number(isActive(r)), fed: w.fed + Number(ateLogged(r)), days: w.days + 1 });
  }
  const bigWeek = [...weeks.entries()].sort((a, b) => b[1].min - a[1].min)[0];
  const bigDay = [...rows].sort((a, b) => minutesOf(b) - minutesOf(a))[0];
  if (bigWeek && bigWeek[1].min >= 60)
    out.push(
      card({
        id: "biggest-week",
        palette: "ember",
        eyebrow: "Your biggest week",
        title: `${shortDay(bigWeek[0])} to ${shortDay(addDaysStr(bigWeek[0], 6))}`,
        hero: { value: hm(bigWeek[1].min), unit: "", label: `${shortDay(bigWeek[0])} to ${shortDay(addDaysStr(bigWeek[0], 6))}` },
        stats: [
          { value: nf(bigWeek[1].active), label: "active days that week" },
          { value: hm(minutesOf(bigDay)), label: `biggest day, ${shortDay(bigDay.date)}` },
        ],
      }),
    );

  const byDay = DAYS.map((label, i) => ({ label, value: rows.filter((r) => weekday(r.date) === i && isActive(r)).length }));
  if (sum(byDay.map((d) => d.value)) >= 10) {
    const hi = peak(byDay);
    const lo = byDay.reduce((b, v, i) => (v.value < byDay[b].value ? i : b), 0);
    out.push(card({ id: "weekday", palette: "indigo", eyebrow: "Your favourite day", title: `${DAY_WORDS[hi]} are yours`, bars: byDay, barsLabel: "Times you trained", line: `${DAY_WORDS[lo]} were for resting.` }));
  }

  const PARTS = [
    { label: "Morning", from: 5, to: 12, word: "Early bird" },
    { label: "Afternoon", from: 12, to: 17, word: "Lunch-break athlete" },
    { label: "Evening", from: 17, to: 21, word: "After-work regular" },
    { label: "Night", from: 21, to: 29, word: "Night owl" },
  ];
  const hours = [
    ...acts.flatMap((a) => (a.start && a.start.length >= 13 ? [Number(a.start.slice(11, 13))] : [])),
    ...(tz ? logged.flatMap((w) => { const l = localDateMinutes(w.createdAt, tz); return l.date === w.date ? [Math.floor(l.minutes / 60)] : []; }) : []),
  ].filter((h) => Number.isFinite(h));
  if (hours.length >= 10) {
    const parts = PARTS.map((p) => ({ ...p, n: hours.filter((h) => { const x = h < 5 ? h + 24 : h; return x >= p.from && x < p.to; }).length }));
    const top = [...parts].sort((a, b) => b.n - a.n)[0];
    out.push(
      card({
        id: "time-of-day",
        palette: "night",
        eyebrow: "When you train",
        title: top.word,
        hero: { value: `${Math.round((top.n / hours.length) * 100)}`, unit: "%", label: `${top.word}: of sessions in the ${top.label.toLowerCase()}` },
        list: parts.map((p) => ({ label: p.label, value: s(p.n, "session") })),
      }),
    );
  }

  const meters = sum(acts.map((a) => a.meters ?? 0));
  if (meters >= 5000) {
    const byType = new Map<string, number>();
    for (const a of acts) if (a.meters) byType.set(a.type ?? "other", (byType.get(a.type ?? "other") ?? 0) + a.meters);
    const far = [...acts].sort((a, b) => (b.meters ?? 0) - (a.meters ?? 0))[0];
    const km = meters / 1000;
    out.push(
      card({
        id: "distance",
        palette: "lagoon",
        eyebrow: "Distance covered",
        title: `${nf(km)} km`,
        hero: { value: nf(km), unit: "km", label: "under your own power" },
        list: [...byType.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([t, m]) => ({ label: t.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase()), value: `${nf(m / 1000)} km` })),
        line: `${km >= 42.2 ? `That's ${n1(km / 42.195)} marathons. ` : ""}Longest: ${n1((far.meters ?? 0) / 1000)} km on ${shortDay(far.date)}.`,
      }),
    );
  }

  /* ---- Streaks ---- */
  const byDate = new Map(rows.map((r) => [r.date, asDay(r)]));
  const [wk, fd] = [weekStreak(byDate, to), foodStreak(byDate, to)];
  const run = longestRun(rows, isActive);
  if (wk.longest >= 2 || fd.longest >= 3)
    out.push(
      card({
        id: "streaks",
        palette: "citron",
        eyebrow: `Longest streaks of ${year}`,
        title: "You kept showing up",
        hero: wk.longest >= 2 ? { value: nf(wk.longest), unit: "weeks", label: `in a row with ${WEEKLY_TARGET}+ active days` } : { value: nf(fd.longest), unit: "days", label: "in a row with food logged" },
        stats: [...(wk.longest >= 2 && fd.longest >= 2 ? [{ value: s(fd.longest, "day"), label: "of food logged in a row" }] : []), ...(run.n >= 2 ? [{ value: s(run.n, "day"), label: "trained back to back" }] : [])],
      }),
    );
  const perfect = [...weeks.values()].filter((w) => w.days === 7 && w.active >= WEEKLY_TARGET && w.fed === 7).length;
  const both = rows.filter((r) => isActive(r) && ateLogged(r)).length;
  if (perfect > 0 || both >= 10)
    out.push(
      card({
        id: "perfect",
        palette: "sun",
        eyebrow: "Everything clicked",
        title: perfect ? "Perfect weeks" : "Trained and logged",
        hero: perfect ? { value: nf(perfect), unit: perfect === 1 ? "week" : "weeks", label: `with ${WEEKLY_TARGET}+ active days and every day's food logged` } : { value: nf(both), unit: "days", label: "you trained and logged your food" },
        stats: perfect ? [{ value: nf(both), label: "days you trained and logged food" }] : [],
        grid: base.training.grid.map((g) => g.v),
      }),
    );

  /* ---- Lifting ---- */
  const volume = sum(setRows.map((r) => r.reps * r.weight));
  const reps = sum(setRows.map((r) => r.reps));
  if (volume >= 1000) {
    const bars = monthly(rows, (rs) => sum(rs.map((r) => r.strengthVolume)));
    const t = volume / 1000;
    out.push(
      card({
        id: "volume",
        palette: "ember",
        eyebrow: "Weight lifted",
        title: `${n1(t)} tonnes`,
        hero: { value: t >= 100 ? nf(t) : n1(t), unit: "tonnes", label: "moved, one rep at a time" },
        stats: [
          { value: nf(setRows.length), label: "working sets" },
          { value: nf(reps), label: "reps" },
        ],
        bars,
        barsLabel: "Kilos lifted a month",
        line: t >= 12 ? `About ${s(Math.round(t / 6), "elephant")}.` : `About ${s(Math.max(1, Math.round(t / 1.5)), "small car")}.`,
      }),
    );
  }
  const byName = new Map<string, SetRow[]>();
  for (const r of setRows) byName.set(r.name, [...(byName.get(r.name) ?? []), r]);
  if (byName.size >= 2)
    out.push(
      card({
        id: "top-exercises",
        palette: "paper",
        eyebrow: "Most trained",
        title: [...byName.entries()].sort((a, b) => b[1].length - a[1].length)[0][0],
        list: [...byName.entries()].sort((a, b) => b[1].length - a[1].length).slice(0, 5).map(([label, rs]) => ({ label, value: s(rs.length, "set") })),
        line: `${byName.size} different exercises this year.`,
      }),
    );
  const muscles = new Map<string, number>();
  for (const r of setRows) muscles.set(r.muscle, (muscles.get(r.muscle) ?? 0) + 1);
  if (muscles.size >= 3) {
    const top = [...muscles.entries()].sort((a, b) => b[1] - a[1]);
    out.push(card({ id: "muscles", palette: "indigo", eyebrow: "Where the work went", title: `${top[0][0]} got the most`, list: top.slice(0, 6).map(([label, n]) => ({ label, value: `${Math.round((n / setRows.length) * 100)}%` })) }));
  }
  // First month an exercise was done against its best later set, by estimated one-rep max.
  const e1rm = (r: SetRow) => r.weight * (1 + Math.min(r.reps, 12) / 30);
  const gains = [...byName.entries()]
    .flatMap(([name, all]) => {
      const rs = all.filter((r) => r.weight > 0).sort((a, b) => a.date.localeCompare(b.date));
      if (!rs.length) return [];
      const until = addDaysStr(rs[0].date, 30);
      const later = rs.filter((r) => r.date > until);
      if (!later.length) return [];
      const from = Math.max(...rs.filter((r) => r.date <= until).map(e1rm));
      const best = Math.max(...later.map(e1rm));
      return best > from ? [{ name, kg: best - from, pct: ((best - from) / from) * 100 }] : [];
    })
    .sort((a, b) => b.kg - a.kg);
  if (gains.length)
    out.push(
      card({
        id: "gains",
        palette: "forest",
        eyebrow: "Stronger than you started",
        title: gains[0].name,
        hero: { value: `+${n1(gains[0].kg)}`, unit: "kg", label: `on your estimated ${gains[0].name} max` },
        list: gains.slice(1, 5).map((g) => ({ label: g.name, value: `+${n1(g.kg)} kg` })),
        line: "Your first month of each lift against your best since.",
      }),
    );
  const heavy = [...setRows].sort((a, b) => b.weight - a.weight || b.reps - a.reps)[0];
  if (heavy && heavy.weight > 0)
    out.push(
      card({
        id: "heaviest",
        palette: "carbon",
        eyebrow: "Heaviest set",
        title: heavy.name,
        hero: { value: `${kg(heavy.weight)}`, unit: "kg", label: heavy.name },
        stats: [
          { value: `${heavy.reps}`, label: heavy.reps === 1 ? "rep" : "reps" },
          { value: shortDay(heavy.date), label: "the day it moved" },
        ],
      }),
    );

  /* ---- Food ---- */
  out.push(targetCard(target, range.noun));
  const kcal = monthly(rows, (rs) => mean(rs.filter(fullDay).map((r) => r.intakeKcal)));
  if (kcal) {
    const protein = mean(rows.filter(fullDay).map((r) => r.protein));
    const [hi, lo] = [peak(kcal), low(kcal)];
    out.push(
      card({
        id: "calories",
        palette: "sun",
        eyebrow: "What you ate",
        title: "A year on the plate",
        bars: kcal.map((b) => ({ ...b, value: Math.round(b.value) })),
        barsLabel: "Average calories a day",
        stats: [
          { value: nf(sum(rows.map((r) => r.intakeKcal))), label: "kcal logged" },
          ...(protein != null ? [{ value: `${Math.round(protein)} g`, label: "protein a day" }] : []),
        ],
        line: hi !== lo ? `Most in ${LONG[hi]} (${nf(kcal[hi].value)} a day), least in ${LONG[lo]} (${nf(kcal[lo].value)}).` : null,
      }),
    );
  }
  const names = new Map<string, number>();
  for (const m of mealNames) if (m.date >= range.from && m.date <= to) names.set(m.name, (names.get(m.name) ?? 0) + 1);
  const topMeals = [...names.entries()].filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).slice(0, 5);
  if (topMeals.length >= 3) out.push(card({ id: "top-meals", palette: "paper", eyebrow: "On repeat", title: "Your top meals", list: topMeals.map(([label, n]) => ({ label, value: `${n}×` })), line: `${nf(names.size)} different meals logged.` }));

  /* ---- Recovery, steps, weight ---- */
  const sleep = monthly(rows, (rs) => { const v = mean(rs.map((r) => r.sleepSec).filter((x): x is number => !!x)); return v == null ? null : v / 3600; });
  if (sleep) {
    const [hi, lo] = [peak(sleep), low(sleep)];
    const beds = rows.map((r) => r.bedtimeMin).filter((x): x is number => x != null);
    const bed = mean(beds);
    const clock = bed == null ? null : ((Math.round(bed) % 1440) + 1440) % 1440;
    out.push(
      card({
        id: "sleep-months",
        palette: "night",
        eyebrow: "A year of nights",
        title: `${LONG[hi]} slept best`,
        bars: sleep.map((b) => ({ ...b, value: Math.round(b.value * 10) / 10 })),
        barsLabel: "Hours a night",
        stats: [
          { value: nf(sum(rows.map((r) => r.sleepSec ?? 0)) / 3600), label: "hours asleep" },
          ...(clock != null ? [{ value: `${String(Math.floor(clock / 60)).padStart(2, "0")}:${String(clock % 60).padStart(2, "0")}`, label: "usual bedtime" }] : []),
        ],
        line: hi !== lo ? `${n1(sleep[hi].value)} h a night in ${LONG[hi]}, ${n1(sleep[lo].value)} h in ${LONG[lo]}.` : null,
      }),
    );
  }
  const steps = monthly(rows, (rs) => mean(rs.map((r) => r.steps).filter((x): x is number => !!x)));
  if (steps) {
    const days10k = rows.filter((r) => (r.steps ?? 0) >= 10_000).length;
    out.push(
      card({
        id: "steps-months",
        palette: "citron",
        eyebrow: "Step by step",
        title: `${LONG[peak(steps)]} went furthest`,
        bars: steps.map((b) => ({ ...b, value: Math.round(b.value) })),
        barsLabel: "Average steps a day",
        stats: [
          { value: nf(days10k), label: "days over 10,000" },
          { value: nf(steps[peak(steps)].value), label: `a day in ${LONG[peak(steps)]}` },
        ],
      }),
    );
  }
  const weighed = rows.filter((r) => r.weight != null);
  if (weighed.length >= 4) {
    const w = weighed.map((r) => r.weight!);
    const at = (v: number) => weighed.find((r) => r.weight === v)!.date;
    const [hi, lo] = [Math.max(...w), Math.min(...w)];
    out.push(
      card({
        id: "weight-year",
        palette: "lagoon",
        eyebrow: "Body weight",
        title: "The scale, start to finish",
        list: [
          { label: `Started, ${shortDay(weighed[0].date)}`, value: `${n1(w[0])} kg` },
          { label: `Highest, ${shortDay(at(hi))}`, value: `${n1(hi)} kg` },
          { label: `Lowest, ${shortDay(at(lo))}`, value: `${n1(lo)} kg` },
          { label: `Latest, ${shortDay(weighed[weighed.length - 1].date)}`, value: `${n1(w[w.length - 1])} kg` },
        ],
        line: `${s(weighed.length, "weigh-in")} this year.`,
      }),
    );
  }

  /* ---- The whole year ---- */
  const h1 = rows.filter((r) => monthOf(r.date) < 6);
  const h2 = rows.filter((r) => monthOf(r.date) >= 6);
  const [a1, a2] = [h1.filter(isActive).length, h2.filter(isActive).length];
  if (a1 + a2 >= 10 && a1 > 0)
    out.push(
      card({
        id: "halves",
        palette: "ember",
        eyebrow: "First half, second half",
        title: a2 > a1 ? "You finished stronger" : a2 === a1 ? "Steady all year" : "You came out fast",
        list: [
          { label: "Active days, Jan to Jun", value: nf(a1) },
          { label: "Active days, Jul to Dec", value: nf(a2) },
          { label: "Training time, Jan to Jun", value: hm(sum(h1.map(minutesOf))) },
          { label: "Training time, Jul to Dec", value: hm(sum(h2.map(minutesOf))) },
        ],
      }),
    );
  const cmp = compare(rows, prev);
  if (cmp.length >= 2) out.push(card({ id: "versus", palette: "indigo", eyebrow: `${year} against ${Number(year) - 1}`, title: "Then and now", list: cmp }));
  out.push(persona(base, target, rows));
  return out.filter((c): c is ShareCard => !!c);
}

/** One line that sums the year up. */
function persona(base: ExtraInput["base"], target: { judged: number; hit: number }, rows: DayRow[]): ShareCard | null {
  const { training: t, food, steps } = base;
  if (t.activeDays < 10 && food.daysLogged < 30) return null;
  const days = Math.max(1, rows.length);
  const cardio = sum(t.types.filter((x) => !/gym|strength|weight/i.test(x.name)).map((x) => x.pct));
  const [title, line] =
    t.activeDays / days >= 0.6
      ? ["The Relentless", "More days on than off. Rest days ask for permission."]
      : target.judged >= 60 && target.hit / target.judged >= 0.7
        ? ["The Precisionist", "Targets are there to be hit, and you hit them."]
        : food.daysLogged / days >= 0.8 && t.activeDays / days >= 0.35
          ? ["The All-Rounder", "Trained, fed and written down."]
          : t.gymSessions >= 30 && cardio < 40
            ? ["The Lifter", "If it's heavy, it moves."]
            : cardio >= 60
              ? ["The Engine", "Heart rate up, head clear."]
              : (steps.avgPerDay ?? 0) >= 10_000
                ? ["The Wanderer", "Ten thousand steps is where you start."]
                : ["The Builder", "One session at a time. It adds up."];
  return card({
    id: "persona",
    palette: "citron",
    eyebrow: `Your ${base.range.label} type`,
    title,
    stats: [
      { value: nf(t.activeDays), label: "active days" },
      { value: hm(t.minutes), label: "of training" },
      ...(food.daysLogged ? [{ value: nf(food.daysLogged), label: "days of food" }] : []),
    ],
    line,
  });
}
