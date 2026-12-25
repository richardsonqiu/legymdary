import {
  BADGES,
  DEFAULT_GOALS,
  GOALS,
  addDaysStr,
  challengeFor,
  goalRun,
  isFullyLogged,
  mondayOf,
  scoreWeek,
  type Badge,
  type BadgeFamily,
  type BadgesResponse,
  type BoardResponse,
  type BoardScope,
  type ChallengeRequest,
  type DayFacts,
  type WeekGoals,
  type WeekResponse,
  type WeekScore,
} from "@legymdary/shared";
import { and, asc, between, eq, gte, inArray, isNull, lt, lte, ne, sql, type SQL } from "drizzle-orm";
import type { SQLiteColumn } from "drizzle-orm/sqlite-core";
import { db } from "@/db";
import { badges, dailyTargets, feedLikes, follows, garminActivities, garminDaily, meals, profiles, sets, sharedWorkoutLikes, sharedWorkouts, skippedMeals, weekGoals, workoutExercises, workouts } from "@/db/schema";
import { STARTER_USER_ID } from "@/db/starter-workouts";
import { followedBy, notBlocked } from "./social-access";
import { UserError } from "./util";

/** Weekly goals, the weekly challenge, badges and leaderboards. The rules are in packages/shared/src/{week,badges}.ts. */

const EPOCH = "2000-01-01";
/** The first weekly challenge. Weeks before it can't count as one. */
const CHALLENGES_FROM = "2026-12-21";

type Facts = Map<string, DayFacts>;

/** What each day held, for every user `who` matches. A budget day counts once the day is over. */
async function factsOf(who: (col: SQLiteColumn) => SQL, from: string, today: string): Promise<Map<string, Facts>> {
  // A user ahead of UTC can already be on tomorrow's date.
  const range = (col: SQLiteColumn) => between(col, from, addDaysStr(today, 1));
  const [lifted, acts, ate, skipped, targets] = await Promise.all([
    db
      .select({ userId: workouts.userId, date: workouts.date })
      .from(workouts)
      .where(and(who(workouts.userId), range(workouts.date), sql`exists (select 1 from ${workoutExercises} we join ${sets} s on s.workout_exercise_id = we.id where we.workout_id = ${workouts.id} and s.is_warmup = 0)`))
      .groupBy(workouts.userId, workouts.date),
    db
      .select({ userId: garminActivities.userId, date: garminActivities.date, sec: sql<number>`coalesce(sum(${garminActivities.durationSec}), 0)` })
      .from(garminActivities)
      .where(and(who(garminActivities.userId), range(garminActivities.date), eq(garminActivities.excluded, false)))
      .groupBy(garminActivities.userId, garminActivities.date),
    db
      .select({ userId: meals.userId, date: meals.date, n: sql<number>`count(*)`, kcal: sql<number>`coalesce(sum(${meals.calories}), 0)` })
      .from(meals)
      .where(and(who(meals.userId), range(meals.date)))
      .groupBy(meals.userId, meals.date),
    db
      .select({ userId: skippedMeals.userId, date: skippedMeals.date, n: sql<number>`count(*)` })
      .from(skippedMeals)
      .where(and(who(skippedMeals.userId), range(skippedMeals.date)))
      .groupBy(skippedMeals.userId, skippedMeals.date),
    db
      .select({ userId: dailyTargets.userId, date: dailyTargets.date, kcal: sql<number>`${dailyTargets.calories} + ${dailyTargets.bonus}` })
      .from(dailyTargets)
      .where(and(who(dailyTargets.userId), range(dailyTargets.date))),
  ]);
  const out = new Map<string, Facts>();
  const day = (userId: string, date: string) => {
    let u = out.get(userId);
    if (!u) out.set(userId, (u = new Map()));
    let d = u.get(date);
    if (!d) u.set(date, (d = { date, active: false, logged: false, meals: 0, onBudget: false }));
    return d;
  };
  for (const r of lifted) day(r.userId, r.date).active = true;
  for (const r of acts) if (Number(r.sec) >= 15 * 60) day(r.userId, r.date).active = true;
  const skips = new Map(skipped.map((r) => [`${r.userId}|${r.date}`, Number(r.n)]));
  const target = new Map(targets.map((r) => [`${r.userId}|${r.date}`, Number(r.kcal)]));
  for (const r of ate) {
    const d = day(r.userId, r.date);
    const kcal = Number(r.kcal);
    const goal = target.get(`${r.userId}|${r.date}`) ?? 0;
    d.logged = true;
    d.meals = Number(r.n);
    d.onBudget = r.date < today && goal > 0 && isFullyLogged({ date: r.date, calories: kcal, count: d.meals, skipped: skips.get(`${r.userId}|${r.date}`) ?? 0 }) && Math.abs(kcal - goal) <= goal * 0.1;
  }
  return out;
}

type GoalRow = typeof weekGoals.$inferSelect;
const goalsFor = (rows: GoalRow[], monday: string): WeekGoals => {
  // Newest row that has started; before any choice, the defaults.
  const r = rows.filter((x) => x.from <= monday).at(-1);
  return r ? { move: r.move, food: r.food, balance: r.balance } : DEFAULT_GOALS;
};

/** Active days a week they aim for now. */
export async function moveGoalOf(userId: string, today: string): Promise<number> {
  const rows = await db.select().from(weekGoals).where(and(eq(weekGoals.userId, userId), lte(weekGoals.from, mondayOf(today)))).orderBy(asc(weekGoals.from));
  return goalsFor(rows, mondayOf(today)).move;
}

export type WeekHistory = { facts: Facts; rows: GoalRow[]; goals: WeekGoals; weeks: WeekScore[] };

/** Every week since the first day with anything in it, oldest first, ending with this one. */
export async function weekHistory(userId: string, today: string): Promise<WeekHistory> {
  const [all, rows] = await Promise.all([
    factsOf((c) => eq(c, userId), EPOCH, today),
    db.select().from(weekGoals).where(eq(weekGoals.userId, userId)).orderBy(asc(weekGoals.from)),
  ]);
  const facts = all.get(userId) ?? new Map();
  const now = mondayOf(today);
  const first = [...facts.keys()].reduce((a, b) => (b < a ? b : a), today);
  const weeks: WeekScore[] = [];
  for (let w = mondayOf(first); w <= now; w = addDaysStr(w, 7)) weeks.push(scoreWeek(facts, w, goalsFor(rows, w), today));
  return { facts, rows, goals: goalsFor(rows, now), weeks };
}

export const moveRun = (h: WeekHistory) => goalRun(h.weeks.map((w, i) => ({ hit: w.hit.move, open: i === h.weeks.length - 1 })));

/* ------------------------------------------------------------------ */
/* Badges                                                              */
/* ------------------------------------------------------------------ */

/** What each badge family counts, as [day, amount], so a badge gets the day it was really earned. */
async function tally(userId: string, h: WeekHistory, today: string): Promise<Record<BadgeFamily, [string, number][]>> {
  const ymd = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : today);
  const [lifted, foot, photos, sleep, crew, thumbsA, thumbsB] = await Promise.all([
    db
      .select({ date: workouts.date, n: sql<number>`sum(${sets.reps} * ${sets.weight}) / 1000.0` })
      .from(sets)
      .innerJoin(workoutExercises, eq(sets.workoutExerciseId, workoutExercises.id))
      .innerJoin(workouts, eq(workoutExercises.workoutId, workouts.id))
      .where(and(eq(workouts.userId, userId), eq(sets.isWarmup, false)))
      .groupBy(workouts.date),
    db
      .select({ date: garminActivities.date, n: sql<number>`sum(${garminActivities.distanceM}) / 1000.0` })
      .from(garminActivities)
      .where(and(eq(garminActivities.userId, userId), eq(garminActivities.excluded, false), sql`(${garminActivities.type} like '%run%' or ${garminActivities.type} like '%walk%' or ${garminActivities.type} like '%hik%')`))
      .groupBy(garminActivities.date),
    db.select({ date: meals.date, n: sql<number>`count(*)` }).from(meals).where(and(eq(meals.userId, userId), sql`${meals.photo} is not null`)).groupBy(meals.date),
    db.select({ date: garminDaily.date }).from(garminDaily).where(and(eq(garminDaily.userId, userId), gte(garminDaily.sleepSeconds, 7 * 3600))),
    db.select({ at: follows.createdAt }).from(follows).where(and(eq(follows.followerId, userId), eq(follows.status, "accepted"), ne(follows.followeeId, STARTER_USER_ID))),
    db.select({ at: feedLikes.createdAt }).from(feedLikes).where(and(eq(feedLikes.ownerId, userId), ne(feedLikes.userId, userId))),
    db
      .select({ at: sharedWorkoutLikes.createdAt })
      .from(sharedWorkoutLikes)
      .innerJoin(sharedWorkouts, eq(sharedWorkouts.id, sharedWorkoutLikes.sharedWorkoutId))
      .where(and(eq(sharedWorkouts.userId, userId), ne(sharedWorkoutLikes.userId, userId))),
  ]);
  const end = (w: WeekScore) => (addDaysStr(w.from, 6) < today ? addDaysStr(w.from, 6) : today);
  const weeks = (f: (w: WeekScore) => boolean) => h.weeks.filter(f).map((w): [string, number] => [end(w), 1]);
  // Each time the longest run grows, by how much.
  const runs: [string, number][] = [];
  let best = 0;
  h.weeks.forEach((w, i) => {
    if (!w.hit.move) return;
    const b = goalRun(h.weeks.slice(0, i + 1).map((x) => ({ hit: x.hit.move }))).best;
    if (b > best) runs.push([end(w), b - best]);
    best = b;
  });
  const days = (rows: { date: string; n: number }[]) => rows.map((r): [string, number] => [r.date, Number(r.n)]);
  const each = (rows: { at: Date | null }[]) => rows.map((r): [string, number] => [ymd(r.at), 1]);
  return {
    // Everyone, on the first day we work out their badges. People from before the badge get it now.
    club: [[today, 1]],
    move: weeks((w) => w.hit.move),
    food: weeks((w) => w.hit.food),
    balance: weeks((w) => w.hit.balance),
    perfect: weeks((w) => w.perfect),
    run: runs,
    challenge: weeks((w) => w.challengeHit && w.from >= CHALLENGES_FROM),
    active: [...h.facts.values()].filter((d) => d.active && d.date <= today).map((d) => [d.date, 1]),
    lifted: days(lifted),
    foot: days(foot),
    photos: days(photos),
    // A week is only rested once it is over.
    rest: weeks((w) => w.hit.move && w.restDays >= 2 && addDaysStr(w.from, 6) < today),
    sleep: sleep.map((r) => [r.date, 1]),
    crew: each(crew),
    thumbs: each([...thumbsA, ...thumbsB]),
  };
}

/** Works out the badges, stores new ones and returns them all. */
async function awardBadges(userId: string, h: WeekHistory, today: string) {
  const [t, stored] = await Promise.all([tally(userId, h, today), db.select().from(badges).where(eq(badges.userId, userId))]);
  const have: Record<string, number> = {};
  const reached = new Map<string, string>();
  for (const [family, events] of Object.entries(t) as [BadgeFamily, [string, number][]][]) {
    const tiers = BADGES.filter((b) => b.family === family);
    let total = 0;
    for (const [date, n] of [...events].sort((a, b) => a[0].localeCompare(b[0]))) {
      total += n;
      for (const b of tiers) if (total >= b.value && !reached.has(b.id)) reached.set(b.id, date);
    }
    have[family] = Math.floor(total * 10) / 10;
  }
  const known = new Set(stored.map((b) => b.badgeId));
  const add = [...reached].filter(([id]) => !known.has(id)).map(([badgeId, earnedOn]) => ({ userId, badgeId, earnedOn, seenAt: null }));
  if (add.length) await db.insert(badges).values(add).onConflictDoNothing();
  const all = [...stored, ...add].filter((b) => BADGES.some((x) => x.id === b.badgeId)).sort((a, b) => b.earnedOn.localeCompare(a.earnedOn));
  return { all, have };
}

export async function getBadges(userId: string, today: string): Promise<BadgesResponse> {
  const { all, have } = await awardBadges(userId, await weekHistory(userId, today), today);
  return { earned: all.map((b) => ({ id: b.badgeId, on: b.earnedOn })), have };
}

export async function markBadgesSeen(userId: string, ids: string[]): Promise<void> {
  if (ids.length) await db.update(badges).set({ seenAt: new Date() }).where(and(eq(badges.userId, userId), inArray(badges.badgeId, ids), isNull(badges.seenAt)));
}

/** Ids for a profile, newest first. Callers check that they may see them. */
export async function badgeIds(userId: string): Promise<string[]> {
  const rows = await db.select({ id: badges.badgeId, on: badges.earnedOn }).from(badges).where(eq(badges.userId, userId));
  return rows.filter((r) => BADGES.some((b) => b.id === r.id)).sort((a, b) => b.on.localeCompare(a.on)).map((r) => r.id);
}

/* ------------------------------------------------------------------ */
/* This week                                                           */
/* ------------------------------------------------------------------ */

export async function getWeek(userId: string, today: string): Promise<WeekResponse> {
  const from = mondayOf(today);
  const [h, [p], [budget]] = await Promise.all([
    weekHistory(userId, today),
    db.select({ inChallenge: profiles.inChallenge }).from(profiles).where(eq(profiles.userId, userId)).limit(1),
    db.select({ d: dailyTargets.date }).from(dailyTargets).where(and(eq(dailyTargets.userId, userId), gte(dailyTargets.date, addDaysStr(today, -7)))).limit(1),
  ]);
  const now = h.weeks[h.weeks.length - 1];
  const ch = challengeFor(from);
  const [{ all, have }, board] = await Promise.all([awardBadges(userId, h, today), p?.inChallenge ? getLeaderboard(userId, "friends", today) : null]);
  const earned = new Set(all.map((b) => b.badgeId));
  // The nearest one you work towards by training, eating or sleeping (not by being liked), one per family.
  const next = BADGES.filter((b, i) => !earned.has(b.id) && b.family !== "crew" && b.family !== "thumbs" && (have[b.family] ?? 0) > 0 && !BADGES.slice(0, i).some((x) => x.family === b.family && !earned.has(x.id)))
    .map((b: Badge) => ({ id: b.id, have: have[b.family] ?? 0, near: (have[b.family] ?? 0) / b.value }))
    .sort((a, b) => b.near - a.near)[0];
  const nextRow = h.rows.find((r) => r.from > from);
  const fact = { move: (d?: DayFacts) => !!d?.active, food: (d?: DayFacts) => !!d?.logged, balance: (d?: DayFacts) => !!d?.onBudget };
  return {
    from,
    today,
    goals: GOALS.map((g) => ({
      key: g.key,
      target: h.goals[g.key],
      done: now.done[g.key],
      hit: now.hit[g.key],
      days: Array.from({ length: 7 }, (_, i) => {
        const date = addDaysStr(from, i);
        // Today's budget is only known tonight.
        return date > today || (g.key === "balance" && date === today) ? null : fact[g.key](h.facts.get(date));
      }),
    })),
    nextGoals: nextRow ? { move: nextRow.move, food: nextRow.food, balance: nextRow.balance } : null,
    hasBudget: !!budget,
    challenge: { key: ch.key, title: ch.title, text: ch.text, target: ch.target, unit: ch.unit, done: now.challengeDone, hit: now.challengeHit },
    points: now.points,
    run: moveRun(h),
    badges: { earned: all.length, total: BADGES.length, fresh: all.filter((b) => !b.seenAt).map((b) => b.badgeId) },
    next: next ? { id: next.id, have: next.have } : null,
    rank: board && board.people > 1 ? { place: board.rows.find((r) => r.me)!.place, of: board.people } : null,
    joined: !!p?.inChallenge,
  };
}

/** Has any weekly goal ever been hit? From the stored badges. */
export const hasGoalWeek = async (userId: string) => (await db.$count(badges, and(eq(badges.userId, userId), inArray(badges.badgeId, GOALS.map((g) => `${g.key}-1`))))) > 0;

export const hasWeekGoals = async (userId: string) => (await db.$count(weekGoals, eq(weekGoals.userId, userId))) > 0;

/** The first choice counts from this week; later ones from Monday, so a goal can't be lowered to hit it. */
export async function saveWeekGoals(userId: string, g: WeekGoals, today: string): Promise<void> {
  const now = mondayOf(today);
  const [any] = await db.select({ from: weekGoals.from }).from(weekGoals).where(and(eq(weekGoals.userId, userId), lte(weekGoals.from, now))).limit(1);
  const from = any ? addDaysStr(now, 7) : now;
  const set = { move: g.move, food: g.food, balance: g.balance };
  await db.insert(weekGoals).values({ userId, from, ...set }).onConflictDoUpdate({ target: [weekGoals.userId, weekGoals.from], set });
}

/* ------------------------------------------------------------------ */
/* Leaderboards                                                        */
/* ------------------------------------------------------------------ */

const TOP = 50;

/** Everyone who joined, ranked by the week's points: people you follow, your country, or all. Private accounts show to followers only. */
export async function getLeaderboard(viewer: string, scope: BoardScope, today: string, opts: { last?: boolean; suggestedCountry?: string | null } = {}): Promise<BoardResponse> {
  const from = addDaysStr(mondayOf(today), opts.last ? -7 : 0);
  const [me] = await db.select().from(profiles).where(eq(profiles.userId, viewer)).limit(1);
  if (!me) throw new UserError("Set up your Social profile first.");
  const base = { from, scope, joined: me.inChallenge, country: me.country, suggestedCountry: opts.suggestedCountry ?? null };
  if (scope === "country" && !me.country) return { ...base, people: 0, rows: [] };
  const seen = scope === "friends" ? followedBy(viewer, profiles.userId) : sql`(${profiles.isPrivate} = 0 or ${followedBy(viewer, profiles.userId)})`;
  const people = await db
    .select({ userId: profiles.userId, handle: profiles.handle, name: profiles.displayName, country: profiles.country })
    .from(profiles)
    .where(and(eq(profiles.inChallenge, true), ne(profiles.userId, STARTER_USER_ID), notBlocked(viewer, profiles.userId), sql`(${profiles.userId} = ${viewer} or ${seen})`, scope === "country" ? eq(profiles.country, me.country!) : undefined));
  if (!people.length) return { ...base, people: 0, rows: [] };
  const joined = (col: SQLiteColumn) => sql`exists (select 1 from ${profiles} pr where pr.user_id = ${col} and pr.in_challenge = 1)`;
  const until = addDaysStr(from, 6) < today ? addDaysStr(from, 7) : today;
  const [facts, goals] = await Promise.all([factsOf(joined, from, until), db.select().from(weekGoals).where(and(joined(weekGoals.userId), lt(weekGoals.from, addDaysStr(from, 7)))).orderBy(asc(weekGoals.from))]);
  const goalRows = Map.groupBy(goals, (g) => g.userId);
  const ranked = people
    .map((p) => ({ p, s: scoreWeek(facts.get(p.userId) ?? new Map(), from, goalsFor(goalRows.get(p.userId) ?? [], from), until) }))
    .sort((a, b) => b.s.points - a.s.points || a.p.name.localeCompare(b.p.name));
  let place = 0;
  const rows = ranked.map(({ p, s }, i) => {
    // Same points, same place.
    if (i === 0 || s.points < ranked[i - 1].s.points) place = i + 1;
    return { place, handle: p.handle, name: p.name, country: p.country, points: s.points, hit: s.hit, me: p.userId === viewer };
  });
  return { ...base, people: rows.length, rows: rows.filter((r, i) => i < TOP || r.me) };
}

export async function joinChallenge(userId: string, { on, country }: ChallengeRequest): Promise<void> {
  const [p] = await db.update(profiles).set({ inChallenge: on, country }).where(eq(profiles.userId, userId)).returning({ id: profiles.userId });
  if (!p) throw new UserError("Set up your Social profile first.");
}
