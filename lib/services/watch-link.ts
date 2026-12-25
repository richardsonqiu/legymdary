import { addDaysStr, localDateMinutes, type WatchLinkPrompt } from "@legymdary/shared";
import { and, between, desc, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { feedLikes, garminActivities, sets, workoutExercises, workouts } from "@/db/schema";
import { userTimeZone } from "@/lib/session";
import { UserError } from "./util";

/**
 * Pairing what the watch recorded with what was logged in the app. The watch
 * knows time, heart rate and calories; the log knows exercises and weights.
 * After a sync the app asks which logged workout an activity was, or, when
 * nothing was logged, what they did. A linked pair counts as one session.
 */

const PROMPT_DAYS = 7;
/** Kinds with exercises to write down. Watches also file gym time under "other". */
const GYM_TYPE = /strength|weight|hiit|cross_?fit|cross_training|functional|core_training|gym|^other$/i;
const GYM_NAME = /strength|weights|gym|hiit|crossfit/i;
const sourceOf = (id: string) => (id.startsWith("apple-") ? "apple" : id.startsWith("hc-") ? "health_connect" : id.startsWith("oura-") ? "oura" : "garmin");
const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(Math.floor(m % 60)).padStart(2, "0")}`;

type Span = { start: number; end: number };
const dayMin = (date: string) => Date.parse(`${date}T00:00:00Z`) / 60_000;

/** Local wall-clock minutes the watch recorded, or null without a start time. */
function activitySpan(a: { startTimeLocal: string | null; durationSec: number | null }): Span | null {
  const m = a.startTimeLocal && /^(\d{4}-\d{2}-\d{2})[T ](\d{2}):(\d{2})/.exec(a.startTimeLocal);
  if (!m) return null;
  const start = dayMin(m[1]) + Number(m[2]) * 60 + Number(m[3]);
  return { start, end: start + (a.durationSec ?? 0) / 60 };
}

/** The same for a workout logged live. Null when it was typed in for another day or the time zone is unknown. */
function workoutSpan(w: { date: string; createdAt: Date; finishedAt: Date | null }, tz: string | null, now: Date): Span | null {
  if (!tz) return null;
  const s = localDateMinutes(w.createdAt, tz);
  if (s.date !== w.date) return null;
  const start = dayMin(s.date) + s.minutes;
  return { start, end: start + Math.max(1, ((w.finishedAt ?? now).getTime() - w.createdAt.getTime()) / 60_000) };
}

const overlaps = (a: Span | null, b: Span | null) => !!a && !!b && a.start < b.end && b.start < a.end;

const notLinked = (userId: string) =>
  sql`not exists (select 1 from ${workouts} lw where lw.user_id = ${userId} and lw.garmin_activity_id = ${garminActivities.activityId})`;

/** Recent watch activities the app should ask about, newest first (at most 3). */
export async function getWatchLinkPrompts(userId: string, today: string): Promise<WatchLinkPrompt[]> {
  const from = addDaysStr(today, -PROMPT_DAYS);
  const to = addDaysStr(today, 1);
  const [acts, logged, tz] = await Promise.all([
    db
      .select()
      .from(garminActivities)
      .where(
        and(
          eq(garminActivities.userId, userId),
          between(garminActivities.date, from, to),
          eq(garminActivities.excluded, false),
          isNull(garminActivities.linkDismissedAt),
          sql`coalesce(${garminActivities.durationSec}, 0) >= 300`,
          notLinked(userId),
        ),
      )
      .orderBy(desc(garminActivities.date), desc(garminActivities.startTimeLocal)),
    db
      .select({
        id: workouts.id,
        name: workouts.name,
        date: workouts.date,
        createdAt: workouts.createdAt,
        finishedAt: workouts.finishedAt,
        // "workouts"."id" is spelled out: in a one-table select Drizzle drops the table name, and "id" would mean we.id.
        exercises: sql<number>`(select count(*) from ${workoutExercises} we where we.workout_id = "workouts"."id")`,
        sets: sql<number>`(select count(*) from ${sets} s join ${workoutExercises} we on we.id = s.workout_exercise_id where we.workout_id = "workouts"."id" and s.is_warmup = 0)`,
      })
      .from(workouts)
      .where(and(eq(workouts.userId, userId), between(workouts.date, from, to), isNull(workouts.garminActivityId))),
    userTimeZone(),
  ]);
  const now = new Date();
  const out: WatchLinkPrompt[] = [];
  for (const a of acts) {
    const span = activitySpan(a);
    const gym = GYM_TYPE.test(a.type ?? "") || GYM_NAME.test(a.name);
    const candidates = logged
      .map((w) => ({ w, span: workoutSpan(w, tz, now) }))
      .map((c) => ({ ...c, over: overlaps(span, c.span) }))
      // The watch may call a gym session anything; if the times overlap it is worth asking.
      .filter((c) => c.over || (gym && c.w.date === a.date))
      .sort((x, y) => Number(y.over) - Number(x.over) || y.w.id - x.w.id)
      .slice(0, 3)
      .map(({ w, span: s, over }) => ({ id: w.id, name: w.name, date: w.date, time: s ? hhmm(s.start - dayMin(w.date)) : null, exercises: Number(w.exercises), sets: Number(w.sets), overlaps: over }));
    if (!gym && !candidates.length) continue;
    out.push({
      activity: {
        activityId: a.activityId,
        name: a.name,
        date: a.date,
        time: a.startTimeLocal && a.startTimeLocal.length >= 16 ? a.startTimeLocal.slice(11, 16) : null,
        minutes: a.durationSec ? Math.round(a.durationSec / 60) : null,
        kcal: a.calories ? Math.round(a.calories) : null,
        source: sourceOf(a.activityId),
      },
      candidates,
    });
    if (out.length >= 3) break;
  }
  return out;
}

async function ownedActivity(userId: string, activityId: string) {
  const [a] = await db
    .select()
    .from(garminActivities)
    .where(and(eq(garminActivities.userId, userId), eq(garminActivities.activityId, activityId)))
    .limit(1);
  if (!a) throw new UserError("Activity not found.");
  return a;
}

/** Joins a logged workout and a watch activity into one session. */
export async function linkWorkout(userId: string, workoutId: number, activityId: string): Promise<void> {
  await ownedActivity(userId, activityId);
  const [w] = await db.select({ linked: workouts.garminActivityId }).from(workouts).where(and(eq(workouts.id, workoutId), eq(workouts.userId, userId))).limit(1);
  if (!w) throw new UserError("Workout not found.");
  if (w.linked === activityId) return;
  if (w.linked) throw new UserError("That workout is already linked to another activity.");
  const done = await db
    .update(workouts)
    .set({ garminActivityId: activityId })
    .where(
      and(
        eq(workouts.id, workoutId),
        eq(workouts.userId, userId),
        sql`not exists (select 1 from ${workouts} x where x.user_id = ${userId} and x.garmin_activity_id = ${activityId})`,
      ),
    )
    .returning({ id: workouts.id });
  if (!done.length) throw new UserError("That activity already has a workout.");
  // The pair shows as the workout from now on, so thumbs up on the activity move over.
  await db.run(sql`insert or ignore into ${feedLikes} (user_id, owner_id, item_key, created_at)
    select user_id, owner_id, ${`w:${workoutId}`}, created_at from ${feedLikes} where owner_id = ${userId} and item_key = ${`a:${activityId}`}`);
}

export async function unlinkWorkout(userId: string, workoutId: number): Promise<void> {
  const [w] = await db
    .select({ activityId: workouts.garminActivityId })
    .from(workouts)
    .where(and(eq(workouts.id, workoutId), eq(workouts.userId, userId)))
    .limit(1);
  if (!w) throw new UserError("Workout not found.");
  await db.update(workouts).set({ garminActivityId: null }).where(eq(workouts.id, workoutId));
  // Taken apart on purpose: don't ask again.
  if (w.activityId) await dismissWatchLink(userId, w.activityId);
}

/** "Not now": stop asking about this activity. It can still be filled in from its own page. */
export async function dismissWatchLink(userId: string, activityId: string): Promise<void> {
  await db
    .update(garminActivities)
    .set({ linkDismissedAt: new Date() })
    .where(and(eq(garminActivities.userId, userId), eq(garminActivities.activityId, activityId)));
}

/**
 * On finish: link by itself only when it is certain, that is exactly one free
 * activity ran at the same time. Anything less sure is asked (getWatchLinkPrompts).
 */
export async function autoLinkActivity(userId: string, workoutId: number): Promise<void> {
  const [w] = await db
    .select({ date: workouts.date, createdAt: workouts.createdAt, finishedAt: workouts.finishedAt, linked: workouts.garminActivityId })
    .from(workouts)
    .where(and(eq(workouts.id, workoutId), eq(workouts.userId, userId)))
    .limit(1);
  if (!w || w.linked) return;
  const span = workoutSpan(w, await userTimeZone(), new Date());
  if (!span) return;
  const free = await db
    .select({ activityId: garminActivities.activityId, startTimeLocal: garminActivities.startTimeLocal, durationSec: garminActivities.durationSec })
    .from(garminActivities)
    // Two apps' copies of one session: only the shown one can be linked.
    .where(and(eq(garminActivities.userId, userId), eq(garminActivities.date, w.date), eq(garminActivities.excluded, false), notLinked(userId)));
  const same = free.filter((a) => overlaps(activitySpan(a), span));
  if (same.length === 1) await linkWorkout(userId, workoutId, same[0].activityId);
}

/**
 * "Add exercises" on a watch activity: opens (or reopens) the workout linked
 * to it in the logger, during the session or afterwards.
 */
export async function startWorkoutForActivity(userId: string, activityId: string): Promise<{ id: number }> {
  const act = await ownedActivity(userId, activityId);
  const [open] = await db
    .select({ id: workouts.id, linked: workouts.garminActivityId, date: workouts.date })
    .from(workouts)
    .where(and(eq(workouts.userId, userId), isNull(workouts.finishedAt)))
    .limit(1);
  const [linked] = await db
    .select({ id: workouts.id })
    .from(workouts)
    .where(and(eq(workouts.userId, userId), eq(workouts.garminActivityId, activityId)))
    .limit(1);
  if (open && open.id !== linked?.id) {
    // A session already running that day with nothing linked: attach it to this activity.
    if (!open.linked && !linked && open.date === act.date) {
      await linkWorkout(userId, open.id, activityId);
      return { id: open.id };
    }
    throw new UserError("Finish or discard the workout in progress first.");
  }
  if (linked) {
    await db.update(workouts).set({ finishedAt: null }).where(eq(workouts.id, linked.id));
    return { id: linked.id };
  }
  const [w] = await db
    .insert(workouts)
    .values({ userId, name: act.name.slice(0, 80) || "Workout", date: act.date, garminActivityId: activityId })
    .returning({ id: workouts.id });
  return { id: w.id };
}
