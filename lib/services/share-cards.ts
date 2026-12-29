import { badgeById, comparisons, estimate1RM, challengeFor, isFullyLogged, isActiveDay, isLoggedDay, addDaysStr, kg, sportOf, type ShareCard, type ShareCardsResponse, type Shareable } from "@legymdary/shared";
import { and, asc, desc, eq, gte, isNotNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { garminActivities, garminDaily, profiles, sets, workoutExercises, workouts } from "@/db/schema";
import { getActivityView, ZONES, type ActivityView } from "@/lib/garmin/activity";
import { consistencyDaysFor, getMealNames, prsFor } from "@/lib/queries";
import { buildRecap, recapRange, type Recap, type RecapPeriod } from "@/lib/recap";
import { card, hm, shortDay } from "@/lib/recap-extras";
import { calorieConsistency } from "./social";
import { UserError } from "./util";
import { getBadges, moveRun, weekHistory } from "./week";

/** The words and numbers for share images (packages/shared/src/share/layout.ts draws them). Always the user's own data. */

const nf = (n: number) => Math.round(n).toLocaleString("en-US");
const cap = (s: string) => s.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());
const longDay = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });

export async function shareCards(userId: string, q: { kind: string; id: string | null; period: RecapPeriod }, today: string): Promise<ShareCardsResponse> {
  const one = q.kind === "latest" || q.kind === "workout" || q.kind === "activity";
  const recent = one ? await recentWorkouts(userId) : undefined;
  if (q.kind === "latest") {
    if (!recent?.length) throw new UserError("Nothing to share yet. Log a workout first.");
    q = { ...q, kind: recent[0].kind, id: recent[0].id };
  }
  const [cards, [p]] = await Promise.all([
    q.kind === "streaks" ? weekCards(userId, today) : q.kind === "badge" ? badgeCards(userId, q.id ?? "", today) : q.kind === "recap" ? recapShareCards(userId, q.period, today) : q.kind === "workout" ? workoutCards(userId, Number(q.id), today) : q.kind === "activity" ? activityCards(userId, q.id ?? "", today) : q.kind === "invite" ? inviteCards(userId) : null,
    db.select({ handle: profiles.handle }).from(profiles).where(eq(profiles.userId, userId)).limit(1),
  ]);
  if (!cards) throw new UserError("Nothing to share here.");
  return { cards, handle: p?.handle ?? null, ...(one ? { recent, id: q.id } : {}) };
}

/** Finished workouts and watch activities of ten minutes and up (walks of twenty), newest first. A linked pair is one: the workout. */
export async function recentWorkouts(userId: string, limit = 20): Promise<Shareable[]> {
  const [lifted, acts] = await Promise.all([
    db
      .select({ id: workouts.id, date: workouts.date, name: workouts.name, sets: sql<number>`count(${sets.id})`, })
      .from(workouts)
      .innerJoin(workoutExercises, eq(workoutExercises.workoutId, workouts.id))
      .innerJoin(sets, and(eq(sets.workoutExerciseId, workoutExercises.id), eq(sets.isWarmup, false)))
      .where(and(eq(workouts.userId, userId), isNotNull(workouts.finishedAt)))
      .groupBy(workouts.id)
      .orderBy(desc(workouts.date), desc(workouts.id))
      .limit(limit),
    db
      .select()
      .from(garminActivities)
      .where(and(eq(garminActivities.userId, userId), eq(garminActivities.excluded, false), gte(garminActivities.durationSec, 600), sql`(coalesce(${garminActivities.type}, '') not like '%walk%' or ${garminActivities.durationSec} >= 1200)`, sql`not exists (select 1 from ${workouts} w where w.user_id = ${userId} and w.garmin_activity_id = ${garminActivities.activityId})`))
      .orderBy(desc(garminActivities.date), desc(garminActivities.startTimeLocal))
      .limit(limit),
  ]);
  return [
    ...lifted.map((w) => ({ kind: "workout" as const, id: String(w.id), title: w.name, date: w.date, sub: `${w.sets} ${Number(w.sets) === 1 ? "set" : "sets"}` })),
    ...acts.map((a) => ({ kind: "activity" as const, id: a.activityId, title: a.name, date: a.date, sub: [(a.distanceM ?? 0) >= 500 ? `${Math.round(a.distanceM! / 100) / 10} km` : null, hm((a.durationSec ?? 0) / 60)].filter(Boolean).join(" · ") })),
  ]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, limit);
}

/** "Follow me on One Up", for a story with the invite link on it. */
async function inviteCards(userId: string): Promise<ShareCard[] | null> {
  const [p] = await db.select({ handle: profiles.handle }).from(profiles).where(eq(profiles.userId, userId)).limit(1);
  if (!p) return null;
  const hero = (label: string) => ({ value: `@${p.handle}`, unit: "", label });
  return [
    card({ id: "invite", palette: "citron", eyebrow: "One Up", title: "Train with me", hero: hero("Train with me on One Up") }),
    card({ id: "partner", palette: "carbon", eyebrow: "Gym partner wanted", title: "Gym partner", hero: hero("Follow me on One Up") }),
    card({ id: "dare", palette: "ember", eyebrow: "I dare you", title: "Beat my week", hero: hero("Beat my week on One Up") }),
  ];
}

/** For someone new: being in is the news, not a row of zeros. */
async function clubCard(userId: string, today: string): Promise<ShareCard> {
  const { earned } = await getBadges(userId, today);
  return card({
    id: "club",
    palette: "citron",
    eyebrow: "One Up Club",
    title: "I'm in the One Up Club",
    hero: { value: "1", unit: "", label: "I'm in the One Up Club" },
    stats: [
      { value: shortDay(earned.find((e) => e.id === "club-1")?.on ?? today), label: "in the club since" },
      ...(earned.length > 1 ? [{ value: nf(earned.length), label: "badges so far" }] : []),
    ],
    line: "1% better every day.",
    badge: "club-1",
  });
}

/** A badge you have earned. */
async function badgeCards(userId: string, id: string, today: string): Promise<ShareCard[] | null> {
  const b = badgeById(id);
  const { earned } = await getBadges(userId, today);
  const mine = earned.find((e) => e.id === id);
  if (!b || !mine) return null;
  if (b.family === "club") return [await clubCard(userId, today)];
  return [
    card({
      id: "badge",
      palette: b.palette === "citron" ? "carbon" : "citron",
      eyebrow: "Badge earned",
      title: b.title,
      hero: { value: nf(b.value), unit: "", label: b.title },
      line: `${b.how}.`,
      stats: [
        { value: shortDay(mine.on), label: "earned" },
        { value: nf(earned.length), label: earned.length === 1 ? "badge so far" : "badges so far" },
      ],
      badge: b.id,
    }),
  ];
}

/** Weekly goals: how many weeks were hit, this week's days, and calorie consistency. */
async function weekCards(userId: string, today: string): Promise<ShareCard[]> {
  const [h, cc, days] = await Promise.all([weekHistory(userId, today), calorieConsistency(userId, today), consistencyDaysFor(userId, addDaysStr(today, -29), today)]);
  const by = new Map(days.map((d) => [d.date, d]));
  const grid = Array.from({ length: 30 }, (_, i) => by.get(addDaysStr(today, i - 29))).map((d) => (isActiveDay(d) ? 2 : 0) + (isLoggedDay(d) ? 1 : 0));
  const active = grid.filter((v) => v >= 2).length;
  const kcalDays = Array.from({ length: 7 }, (_, i) => by.get(addDaysStr(today, i - 7)));
  const week = kcalDays.map((d, i) => ({
    label: new Date(`${addDaysStr(today, i - 7)}T00:00:00Z`).toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" }),
    value: d && isFullyLogged({ date: d.date, calories: d.kcal, count: d.meals, skipped: d.skipped }) ? Math.round(d.kcal) : 0,
  }));
  const now = h.weeks[h.weeks.length - 1];
  const hits = (k: "move" | "food" | "balance") => h.weeks.filter((w) => w.hit[k]).length;
  const run = moveRun(h);
  const weeks = (n: number) => (n === 1 ? "week" : "weeks");
  // Before the first goal week, this week's days are the thing to show.
  const lead = (k: "move" | "food", what: string) =>
    hits(k)
      ? { hero: { value: nf(hits(k)), unit: weeks(hits(k)), label: `with ${h.goals[k]} or more ${what}` }, now: [{ value: nf(now.done[k]), label: `days this week, goal ${h.goals[k]}` }] }
      : { hero: { value: nf(now.done[k]), unit: now.done[k] === 1 ? "day" : "days", label: `this week, goal ${h.goals[k]}` }, now: [] };
  const [move, food] = [lead("move", "active days"), lead("food", "days of food logged")];
  const more = [
    { value: nf(now.points), label: "points this week" },
    ...(now.challengeHit ? [{ value: "Done", label: challengeFor(now.from).title }] : []),
    ...(run.current >= 2 ? [{ value: nf(run.current), label: "goal weeks in a row" }] : []),
    { value: nf(h.weeks.filter((w) => w.perfect).length), label: "weeks with all three goals" },
  ];
  const out = [
    card({
      id: "training",
      palette: "carbon",
      eyebrow: "Move goal",
      title: now.hit.move ? "Goal hit this week" : hits("move") ? "My training weeks" : "My training week",
      hero: move.hero,
      stats: [
        ...move.now,
        { value: nf(active), label: "active days in 30" },
      ],
      grid,
      more,
    }),
    card({
      id: "food",
      palette: "forest",
      eyebrow: "Food goal",
      title: now.hit.food ? "Logged it all this week" : "My food log",
      hero: food.hero,
      stats: [
        ...food.now,
        { value: `${cc.logged} of ${cc.days}`, label: "days logged" },
      ],
      grid,
      more,
    }),
  ];
  if (cc.pct != null)
    out.push(
      card({
        id: "calories",
        palette: "ember",
        eyebrow: "Calorie consistency",
        title: "Eating to plan",
        hero: { value: `${cc.pct}`, unit: "%", label: "of days within 10% of my target" },
        stats: [
          { value: nf(cc.onTarget), label: "days on target" },
          { value: nf(cc.judged), label: "days fully logged" },
        ],
        bars: week.filter((b) => b.value > 0).length >= 3 ? week : null,
        barsLabel: "Calories, last 7 days",
      }),
    );
  // Nothing to show for a goal yet: leave it out. Until the first goal week the club comes first.
  const real = out.filter((c) => (c.id === "training" ? hits("move") || now.done.move : c.id === "food" ? hits("food") || now.done.food : true));
  return hits("move") || hits("food") ? real : [await clubCard(userId, today), ...real];
}

type More = NonNullable<ShareCard["more"]>;
const one = (n: number) => `${Math.round(n * 10) / 10}`;
const clock = (sec: number) => {
  const s = Math.round(sec);
  const [h, m] = [Math.floor(s / 3600), Math.floor((s % 3600) / 60)];
  return `${h ? `${h}:${String(m).padStart(2, "0")}` : m}:${String(s % 60).padStart(2, "0")}`;
};
/** Rows under one heading, without what was not measured. */
const group = (title: string, rows: [number | string | null | undefined, (v: never) => string, string][]): More => rows.flatMap(([v, f, label]) => (v == null || v === "" || v === 0 ? [] : [{ value: f(v as never), label, group: title }]));

/** Everything the watch measured, to pick from. Labels are short: they go under the number in the picture. */
function watchStats(a: ActivityView): More {
  const zones = a.zonesSec.map((z) => z ?? 0);
  const total = zones.reduce((n, z) => n + z, 0);
  const text = (v: string) => v;
  const unit = (u: string, f: (n: number) => string = nf) => (n: number) => `${f(n)} ${u}`;
  const reps = a.sets.reduce((n, s) => n + (s.reps ?? 0), 0);
  const top = Math.max(0, ...a.sets.map((s) => s.maxWeightKg ?? 0));
  return [
    ...group("Time and place", [
      [a.durationSec, clock, "time"],
      [a.movingSec && a.durationSec && a.movingSec < a.durationSec - 30 ? a.movingSec : null, clock, "moving time"],
      [a.startLocal?.slice(11, 16), text, "start"],
      [a.location, text, "place"],
    ]),
    ...group("Distance and speed", [
      [a.distanceKm, unit("km", (n) => `${Math.round(n * 100) / 100}`), "distance"],
      [a.paceMinPerKm && Number.isFinite(a.paceMinPerKm) ? a.paceMinPerKm * 60 : null, clock, "min per km"],
      [a.speedKmh, unit("km/h", one), "average speed"],
      [a.maxSpeedKmh, unit("km/h", one), "top speed"],
      [a.elevationGain, unit("m"), "climbed"],
      [a.elevationLoss, unit("m"), "descended"],
    ]),
    ...group("Heart", [
      [a.avgHr, nf, "average heart rate"],
      [a.maxHr, nf, "highest heart rate"],
      [a.minHr, nf, "lowest heart rate"],
      ...ZONES.map((z, i): [number | null, (n: number) => string, string] => [zones[i] >= 30 ? zones[i] : null, clock, `zone ${z.n}, ${z.name.toLowerCase()}`]),
      [total && zones[3] + zones[4] >= 30 ? Math.round(((zones[3] + zones[4]) / total) * 100) : null, (n: number) => `${n}%`, "in hard zones"],
    ]),
    ...group("Effort", [
      [a.calories, nf, "kcal"],
      [a.calories && a.durationSec && a.durationSec >= 300 ? a.calories / (a.durationSec / 60) : null, one, "kcal a minute"],
      [a.load, nf, "training load"],
      [a.aerobicTE, unit("/ 5", one), "endurance effect"],
      [a.anaerobicTE, unit("/ 5", one), "power effect"],
      [a.teLabel ? cap(a.teLabel.toLowerCase()) : null, text, "main benefit"],
      [(a.intensityModerate ?? 0) + (a.intensityVigorous ?? 0), nf, "intensity minutes"],
      [a.intensityVigorous, nf, "vigorous minutes"],
      [a.bodyBatteryImpact, (n: number) => `${n > 0 ? "+" : "−"}${nf(Math.abs(n))}`, "Body Battery"],
      [a.sweatMl, unit("ml"), "sweat (estimate)"],
      [a.vo2max, nf, "VO2 max"],
    ]),
    ...group("Technique", [
      [a.cadenceAvg, nf, a.cadenceUnit === "steps/min" ? "steps a minute" : a.cadenceUnit === "strokes/min" ? "strokes a minute" : "pedal turns a minute"],
      [a.powerAvg, unit("W"), "average power"],
      [a.powerMax, unit("W"), "highest power"],
      [a.strideCm, unit("cm"), "stride length"],
      [a.groundContactMs, unit("ms"), "ground contact"],
      [a.verticalOscCm, unit("cm", one), "bounce"],
      [a.tempMax, unit("°C"), "warmest"],
    ]),
    ...group("Counted by your watch", [
      [reps, nf, "reps counted"],
      [top, unit("kg", kg), "heaviest counted"],
    ]),
  ];
}

const zoneBars = (a: ActivityView | null): Pick<ShareCard, "moreBars"> =>
  a && a.zonesSec.some((z) => (z ?? 0) >= 60) ? { moreBars: { label: "Minutes in each heart-rate zone", bars: a.zonesSec.map((z, i) => ({ label: `Z${i + 1}`, value: Math.round((z ?? 0) / 60) })) } } : {};

/** How the day and the week around a workout went. */
async function aroundStats(userId: string, date: string, today: string): Promise<More> {
  const [[d], h] = await Promise.all([db.select().from(garminDaily).where(and(eq(garminDaily.userId, userId), eq(garminDaily.date, date))).limit(1), weekHistory(userId, today)]);
  const week = h.weeks.find((w, i) => w.from <= date && (h.weeks[i + 1]?.from ?? "9999") > date);
  const run = moveRun(h);
  return [
    ...group("That day", [
      [d?.steps, nf, "steps that day"],
      [d?.activeKcal, nf, "active kcal that day"],
      [d?.sleepSeconds ? d.sleepSeconds / 60 : null, hm, "sleep the night before"],
      [d?.sleepScore, nf, "sleep score"],
      [d?.restingHr, nf, "resting heart rate"],
      [d?.hrvLastNight, (n: number) => `${nf(n)} ms`, "HRV"],
    ]),
    ...group("My week", [
      [week?.done.move, (n: number) => `${nf(n)} of ${h.goals.move}`, "active days that week"],
      [week?.points, nf, "points that week"],
      [run.current >= 2 ? run.current : null, nf, "goal weeks in a row"],
      [h.weeks.filter((w) => w.hit.move).length, nf, "goal weeks in all"],
    ]),
  ];
}

/** `more` without what the picture already starts with. */
const beyond = (stats: { value: string; label: string }[], more: More) => {
  const seen = new Set(stats.map((s) => s.label));
  return more.filter((m) => !seen.has(m.label) && seen.add(m.label));
};

async function workoutCards(userId: string, id: number, today: string): Promise<ShareCard[] | null> {
  if (!Number.isInteger(id)) return null;
  const w = await db.query.workouts.findFirst({
    where: and(eq(workouts.id, id), eq(workouts.userId, userId), isNotNull(workouts.finishedAt)),
    with: { workoutExercises: { orderBy: (f, ops) => ops.asc(f.position), with: { exercise: true, sets: { orderBy: (f) => asc(f.position) } } } },
  });
  if (!w) return null;
  const [[act], view, prs, around] = await Promise.all([
    w.garminActivityId ? db.select().from(garminActivities).where(and(eq(garminActivities.userId, userId), eq(garminActivities.activityId, w.garminActivityId))).limit(1) : [],
    w.garminActivityId ? getActivityView(userId, w.garminActivityId) : null,
    prsFor(userId),
    aroundStats(userId, w.date, today),
  ]);
  const ex = w.workoutExercises.flatMap((we) => {
    const s = we.sets.filter((x) => !x.isWarmup);
    if (!s.length) return [];
    const top = [...s].sort((a, b) => b.weight - a.weight || b.reps - a.reps)[0];
    return [{ id: we.exerciseId, name: we.exercise.name, sets: s.length, volume: s.reduce((n, x) => n + x.reps * x.weight, 0), best: top.weight > 0 ? `${kg(top.weight)} kg × ${top.reps}` : `${s.length} × ${top.reps}` }];
  });
  if (!ex.length) return null;
  const sets = ex.reduce((n, e) => n + e.sets, 0);
  const volume = ex.reduce((n, e) => n + e.volume, 0);
  const typed = (w.finishedAt!.getTime() - w.createdAt.getTime()) / 60_000;
  const minutes = act?.durationSec ? act.durationSec / 60 : typed >= 10 && typed <= 240 ? typed : null;
  const stats = [
    ...(minutes ? [{ value: hm(minutes), label: "training" }] : []),
    { value: nf(sets), label: sets === 1 ? "set" : "sets" },
    ...(act?.calories ? [{ value: nf(act.calories), label: "kcal" }] : []),
  ];
  const list = ex.map((e) => ({ label: e.name, value: e.best }));
  const eyebrow = longDay(w.date);
  const reps = w.workoutExercises.reduce((n, we) => n + we.sets.reduce((m, x) => m + (x.isWarmup ? 0 : x.reps), 0), 0);
  const heavy = w.workoutExercises.flatMap((we) => we.sets.filter((x) => !x.isWarmup && x.weight > 0).map((x) => ({ name: we.exercise.name, weight: x.weight }))).sort((a, b) => b.weight - a.weight)[0];
  const muscles = [...new Map(w.workoutExercises.map((we) => [we.exercise.muscleGroup, 0])).keys()];
  const most = [...ex].sort((a, b) => b.volume - a.volume)[0];
  const strongest = w.workoutExercises.flatMap((we) => we.sets.filter((x) => !x.isWarmup && x.weight > 0 && x.reps > 0).map((x) => ({ name: we.exercise.name, e1rm: estimate1RM(x.weight, x.reps) }))).sort((a, b) => b.e1rm - a.e1rm)[0];
  const kilos = (n: number) => `${kg(n)} kg`;
  const more = beyond(stats, [
    ...group("Lifting", [
      [ex.length, nf, ex.length === 1 ? "exercise" : "exercises"],
      [reps, nf, "reps"],
      [heavy?.weight, kilos, `heaviest, ${heavy?.name}`],
      [strongest?.e1rm, (n: number) => kilos(Math.round(n)), `1RM (estimate), ${strongest?.name}`],
      [ex.length > 1 ? most.volume : null, (n: number) => `${nf(n)} kg`, `on ${most.name}`],
      [reps && volume ? volume / reps : null, (n: number) => `${one(n)} kg`, "average a rep"],
      [minutes && volume ? volume / minutes : null, (n: number) => `${nf(n)} kg`, "lifted a minute"],
      [muscles.length, nf, muscles.length === 1 ? "muscle group" : "muscle groups"],
      [prs.filter((p) => p.date === w.date && ex.some((e) => e.id === p.exerciseId)).length, nf, "personal records"],
    ]),
    ...(view ? watchStats(view) : []),
    ...around,
  ]);
  const compare = comparisons({ volumeKg: volume, heaviestKg: heavy?.weight, minutes, kcal: act?.calories, avgHr: act?.avgHr });
  // What you logged are sets, so strength, unless the watch says something else.
  const seen = act ? sportOf(act.type, act.name) : "other";
  const sport = seen === "other" || seen === "cardio" ? "strength" : seen;
  const out = [volume > 0 ? card({ id: "volume", sport, palette: "carbon", eyebrow, title: w.name, hero: { value: nf(volume), unit: "kg", label: `${w.name}: total lifted` }, stats, list, more, compare, ...zoneBars(view) }) : card({ id: "volume", sport, palette: "carbon", eyebrow, title: w.name, stats, list, more, compare, ...zoneBars(view) })];
  const pr = prs.filter((p) => p.date === w.date && ex.some((e) => e.id === p.exerciseId)).sort((a, b) => b.e1rm - a.e1rm)[0];
  if (pr) out.push(card({ id: "pr", sport, palette: "sun", eyebrow: "New personal record", title: pr.exerciseName, hero: pr.weight > 0 ? { value: kg(pr.weight), unit: `kg × ${pr.reps}`, label: pr.exerciseName } : { value: `${pr.reps}`, unit: "reps", label: pr.exerciseName }, stats, more, compare: comparisons({ heaviestKg: pr.weight, minutes, kcal: act?.calories, avgHr: act?.avgHr }), line: `Set on ${eyebrow}.` }));
  return out;
}

async function activityCards(userId: string, id: string, today: string): Promise<ShareCard[] | null> {
  const [a] = await db.select().from(garminActivities).where(and(eq(garminActivities.userId, userId), eq(garminActivities.activityId, id))).limit(1);
  if (!a) return null;
  const [view, around] = await Promise.all([getActivityView(userId, id), aroundStats(userId, a.date, today)]);
  const min = (a.durationSec ?? 0) / 60;
  const km = (a.distanceM ?? 0) / 1000;
  const foot = /run|walk|hik/i.test(a.type ?? "");
  const pace = km >= 0.5 && min > 0 ? min / km : null;
  const time = min ? [{ value: hm(min), label: "moving" }] : [];
  const rest = [
    ...(pace ? [foot ? { value: `${Math.floor(Math.round(pace * 60) / 60)}:${String(Math.round(pace * 60) % 60).padStart(2, "0")}`, label: "min per km" } : { value: `${Math.round((60 / pace) * 10) / 10}`, label: "km/h" }] : []),
    ...(a.calories ? [{ value: nf(a.calories), label: "kcal" }] : []),
  ];
  const eyebrow = `${cap(a.type ?? "Workout")} · ${shortDay(a.date)}`;
  const hero = km >= 0.5 ? { value: `${Math.round(km * 100) / 100}`, unit: "km", label: a.name } : min ? { value: hm(min), unit: "", label: a.name } : null;
  const stats = km >= 0.5 ? [...time, ...rest] : rest;
  const more = beyond(stats, [...(view ? watchStats(view) : []), ...around]);
  const sport = sportOf(a.type, a.name);
  const swim = /swim/i.test(a.type ?? "") || sport === "swimming" || sport === "openwater";
  const own = foot || /cycl|bik|ride/i.test(a.type ?? "");
  // Climbing and top speed only count where your own legs did it (not a ski lift or a boat).
  const compare = comparisons({ meters: a.distanceM, swim, climbM: own ? view?.elevationGain : null, topKmh: own ? view?.maxSpeedKmh : null, minutes: min, kcal: a.calories, avgHr: a.avgHr, watts: view?.powerAvg });
  return [card({ id: "main", sport, palette: foot ? "flame" : "carbon", eyebrow, title: a.name, hero, stats, more, compare, ...zoneBars(view) })];
}

async function recapShareCards(userId: string, period: RecapPeriod, today: string): Promise<ShareCard[] | null> {
  const range = recapRange(period, today);
  const r = await buildRecap(userId, range, today, await getMealNames(range.from, range.to));
  return r.hasData ? recapCards(r) : null;
}

/** The recap as cards: a summary, then one per story slide with the same id as the slide. */
export function recapCards(r: Recap): ShareCard[] {
  const { training: t, food, sleep, steps, prs, weight, range } = r;
  const what = range.period === "year" ? range.label : `${range.label} ${range.from.slice(0, 4)}`;
  const facts = [
    t.activeDays ? { value: nf(t.activeDays), label: "active days" } : null,
    t.minutes ? { value: hm(t.minutes), label: "training" } : null,
    t.volumeKg ? { value: `${nf(t.volumeKg)} kg`, label: "lifted" } : null,
    prs.count ? { value: nf(prs.count), label: prs.count === 1 ? "personal record" : "personal records" } : null,
    food.daysLogged ? { value: nf(food.daysLogged), label: "days of food logged" } : null,
    sleep.avgHours != null ? { value: `${sleep.avgHours} h`, label: "sleep a night" } : null,
    steps.total ? { value: nf(steps.total), label: "steps" } : null,
  ].filter((x): x is { value: string; label: string } => !!x);
  const grid = t.grid.map((g) => g.v);
  const out: ShareCard[] = [
    card({
      id: "summary",
      palette: "carbon",
      eyebrow: "Rewind",
      title: range.partial ? `My ${what} so far` : `My ${what}`,
      hero: t.activeDays ? { value: nf(t.activeDays), unit: "days", label: `My ${what}, on the move` } : null,
      stats: facts.slice(t.activeDays ? 1 : 0).slice(0, 4),
      grid,
    }),
  ];
  if (t.activeDays || t.minutes)
    out.push(card({ id: "moved", palette: "ember", eyebrow: `Moving in ${range.label}`, title: hm(t.minutes), hero: { value: hm(t.minutes), unit: "", label: "of training" }, stats: [{ value: nf(t.activeDays), label: "active days" }, { value: nf(t.sessions), label: "sessions" }, ...(t.kcal ? [{ value: nf(t.kcal), label: "kcal" }] : [])], grid, compare: comparisons({ minutes: t.minutes, kcal: t.kcal }) }));
  if (t.types[0])
    out.push(card({ id: "top", palette: "paper", eyebrow: "My number one", title: t.types[0].name, hero: { value: `${t.types[0].pct}`, unit: "%", label: `${t.types[0].name}, most of my training` }, list: t.types.map((x) => ({ label: x.name, value: hm(x.minutes) })) }));
  if (t.longest && t.longest.minutes >= 15) out.push(card({ id: "longest", palette: "forest", eyebrow: "Longest session", title: t.longest.name, hero: { value: hm(t.longest.minutes), unit: "", label: t.longest.name }, line: longDay(t.longest.date), compare: comparisons({ minutes: t.longest.minutes }) }));
  if (prs.best)
    out.push(card({ id: "prs", palette: "sun", eyebrow: "Personal records", title: prs.best.name, hero: { value: nf(prs.count), unit: prs.count === 1 ? "record" : "records", label: `Best: ${prs.best.name}` }, stats: [{ value: `${kg(prs.best.weight)} kg × ${prs.best.reps}`, label: longDay(prs.best.date) }] }));
  if (t.bestRhythm) {
    const top = Math.max(...t.rhythm.map((x) => x.minutes));
    out.push(card({ id: "rhythm", palette: "indigo", eyebrow: "My rhythm", title: range.period === "year" ? `${t.bestRhythm} was the big one` : `${t.bestRhythm} is for moving`, bars: t.rhythm.map((x) => ({ label: x.label, value: x.minutes })), barsLabel: range.period === "year" ? "Training minutes a month" : "Training minutes by weekday", stats: [{ value: nf(t.activeDays), label: "active days" }, { value: hm(top), label: range.period === "year" ? `in ${t.bestRhythm}` : `on ${t.bestRhythm}s` }] }));
  }
  if (food.daysLogged)
    out.push(card({ id: "food", palette: "lagoon", eyebrow: "Food logged", title: `${food.daysLogged} of ${t.days} days`, hero: { value: nf(food.daysLogged), unit: `of ${t.days} days`, label: "with food logged" }, stats: [{ value: nf(food.meals), label: "meals" }, ...(food.avgProtein != null ? [{ value: `${food.avgProtein} g`, label: "protein a day" }] : [])] }));
  if (food.goTo) out.push(card({ id: "goto", palette: "paper", eyebrow: "My go-to meal", title: food.goTo.name, hero: { value: nf(food.goTo.count), unit: "times", label: food.goTo.name } }));
  if (sleep.avgHours != null)
    out.push(card({ id: "sleep", palette: "night", eyebrow: "My nights", title: `${sleep.avgHours} h a night`, hero: { value: `${sleep.avgHours}`, unit: "hours", label: "of sleep a night" }, stats: [...(sleep.avgScore != null ? [{ value: `${sleep.avgScore}`, label: "average score" }] : []), { value: nf(sleep.nights), label: "nights tracked" }] }));
  if (steps.total) out.push(card({ id: "steps", palette: "citron", eyebrow: "On foot", title: `${nf(steps.total)} steps`, hero: { value: nf(steps.total), unit: "", label: "steps" }, stats: [...(steps.avgPerDay != null ? [{ value: nf(steps.avgPerDay), label: "a day" }] : []), ...(steps.best ? [{ value: nf(steps.best.steps), label: `best day, ${shortDay(steps.best.date)}` }] : [])] }));
  if (weight.change != null)
    out.push(card({ id: "weight", palette: "carbon", eyebrow: "Body weight", title: `${weight.start} to ${weight.end} kg`, hero: { value: `${weight.change > 0 ? "+" : weight.change < 0 ? "−" : ""}${Math.abs(weight.change)}`, unit: "kg", label: `from ${weight.start} to ${weight.end} kg` } }));
  return [...out, ...r.extras];
}
