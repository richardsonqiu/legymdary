import {
  SHARE_STATS,
  addDaysStr,
  isFullyLogged,
  isLoggedDay,
  kg,
  type FeedDay,
  type FeedDaysResponse,
  type FeedItem,
  type FeedResponse,
  type FeedScope,
  type MyProfileResponse,
  type Person,
  type PersonAction,
  type ProfileRequest,
  type ProfileStat,
  type PublishWorkoutRequest,
  type Relation,
  type SharedWorkout,
  type SharedWorkoutAction,
  type ShareStat,
  type UserProfileResponse,
  type WorkoutSort,
} from "@legymdary/shared";
import { and, asc, between, desc, eq, inArray, isNull, notInArray, or, sql, type SQL } from "drizzle-orm";
import { unionAll } from "drizzle-orm/sqlite-core";
import { db } from "@/db";
import {
  blocks,
  dailyTargets,
  exercises,
  feedHidden,
  feedLikes,
  follows,
  garminActivities,
  garminDaily,
  meals,
  profiles,
  reports,
  sets,
  sharedWorkoutExercises,
  sharedWorkoutLikes,
  sharedWorkouts,
  templateExercises,
  templates,
  users,
  workoutExercises,
  workouts,
  type Profile,
} from "@/db/schema";
import { STARTER_USER_ID } from "@/db/starter-workouts";
import { consistencyDaysFor, prsFor } from "@/lib/queries";
import { rateLimit, tooMany } from "@/lib/rate-limit";
import { followedBy, notBlocked } from "./social-access";
import { HOUR, RateLimitError, UserError, clip } from "./util";
import { badgeIds, moveRun, weekHistory } from "./week";

/**
 * Social. The rules every read here follows:
 * - no profile = not on Social, in either direction;
 * - a block hides both people from each other everywhere;
 * - a private account's stats and activities go to accepted followers only;
 * - a stat is only ever read for someone else when its owner turned it on.
 * Users are named by handle; ids and emails never leave the server.
 */

const NOT_FOUND = "That person isn't on Social.";
const FEED_DAYS = 30;
const PAGE = 20;

const statsOf = (p: Pick<Profile, "shared">): ShareStat[] => {
  try {
    const v = JSON.parse(p.shared) as unknown;
    return SHARE_STATS.map((s) => s.key).filter((k) => Array.isArray(v) && v.includes(k));
  } catch {
    return [];
  }
};

async function writeLimit(userId: string) {
  const r = await rateLimit(`social:${userId}`, 300, HOUR);
  if (!r.ok) throw new RateLimitError(tooMany(r.retryAfterSec), r.retryAfterSec);
}

async function profileOf(userId: string): Promise<Profile | null> {
  const [p] = await db.select().from(profiles).where(eq(profiles.userId, userId)).limit(1);
  return p ?? null;
}

/** Social is for people who are on it: you see others once they can see you. */
async function requireProfile(userId: string): Promise<Profile> {
  const p = await profileOf(userId);
  if (!p) throw new UserError("Set up your Social profile first.");
  return p;
}

const shares = (key: ShareStat) => sql`exists (select 1 from json_each(${profiles.shared}) j where j.value = ${key})`;

/** The person behind a handle, or a "not on Social" error (also when either side blocked the other). */
async function byHandle(viewer: string, handle: string, opts: { evenBlocked?: boolean } = {}): Promise<Profile> {
  const [p] = await db
    .select()
    .from(profiles)
    .where(and(eq(profiles.handle, handle.toLowerCase()), opts.evenBlocked ? undefined : notBlocked(viewer, profiles.userId)))
    .limit(1);
  if (!p) throw new UserError(NOT_FOUND);
  return p;
}

async function relationTo(viewer: string, other: string): Promise<Relation> {
  if (viewer === other) return "self";
  const [f] = await db.select({ status: follows.status }).from(follows).where(and(eq(follows.followerId, viewer), eq(follows.followeeId, other))).limit(1);
  return !f ? "none" : f.status === "accepted" ? "following" : "requested";
}

const canSee = (p: Profile, relation: Relation) => !p.isPrivate || relation === "following" || relation === "self";

/* ------------------------------------------------------------------ */
/* Your profile                                                        */
/* ------------------------------------------------------------------ */

const countFollows = (col: typeof follows.followerId | typeof follows.followeeId, userId: string, status: string) =>
  db.$count(follows, and(eq(col, userId), eq(follows.status, status)));

export async function getMyProfile(userId: string): Promise<MyProfileResponse> {
  const [p, followers, following, requests, [u]] = await Promise.all([
    profileOf(userId),
    countFollows(follows.followeeId, userId, "accepted"),
    countFollows(follows.followerId, userId, "accepted"),
    countFollows(follows.followeeId, userId, "pending"),
    db.select({ name: users.name }).from(users).where(eq(users.id, userId)).limit(1),
  ]);
  return {
    profile: p ? { handle: p.handle, displayName: p.displayName, bio: p.bio, isPrivate: p.isPrivate, shared: statsOf(p), showBadges: p.showBadges } : null,
    followers,
    following,
    requests,
    suggestedName: u?.name?.slice(0, 40) ?? "",
  };
}

export async function saveProfile(userId: string, input: ProfileRequest): Promise<void> {
  await writeLimit(userId);
  const [taken] = await db.select({ userId: profiles.userId }).from(profiles).where(eq(profiles.handle, input.handle)).limit(1);
  if (taken && taken.userId !== userId) throw new UserError("That handle is taken. Try another.");
  const set = {
    handle: input.handle,
    displayName: input.displayName,
    bio: input.bio || null,
    isPrivate: input.isPrivate,
    shared: JSON.stringify([...new Set(input.shared)]),
    ...(input.showBadges === undefined ? {} : { showBadges: input.showBadges }),
  };
  try {
    await db.insert(profiles).values({ userId, ...set }).onConflictDoUpdate({ target: profiles.userId, set });
  } catch (e) {
    // Two people saving the same handle at once: the unique index decides.
    if (/UNIQUE/i.test(`${(e as Error).message} ${((e as Error).cause as Error | undefined)?.message ?? ""}`)) throw new UserError("That handle is taken. Try another.");
    throw e;
  }
  // Going public lets in everyone who was waiting.
  if (!input.isPrivate) await db.update(follows).set({ status: "accepted" }).where(and(eq(follows.followeeId, userId), eq(follows.status, "pending")));
}

/** Leaves Social: the profile, follows, thumbs up and published workouts go. Training data stays. */
export async function leaveSocial(userId: string): Promise<void> {
  const mine = db.select({ id: sharedWorkouts.id }).from(sharedWorkouts).where(eq(sharedWorkouts.userId, userId));
  await db.batch([
    db.delete(sharedWorkoutLikes).where(or(eq(sharedWorkoutLikes.userId, userId), inArray(sharedWorkoutLikes.sharedWorkoutId, mine))),
    db.delete(sharedWorkoutExercises).where(inArray(sharedWorkoutExercises.sharedWorkoutId, mine)),
    db.delete(sharedWorkouts).where(eq(sharedWorkouts.userId, userId)),
    db.delete(feedLikes).where(or(eq(feedLikes.userId, userId), eq(feedLikes.ownerId, userId))),
    db.delete(follows).where(or(eq(follows.followerId, userId), eq(follows.followeeId, userId))),
    db.delete(profiles).where(eq(profiles.userId, userId)),
  ]);
}

/* ------------------------------------------------------------------ */
/* People                                                              */
/* ------------------------------------------------------------------ */

const likePattern = (q: string) => `%${q.replace(/[\\%_]/g, "\\$&")}%`;

const personCols = (viewer: string) => ({
  handle: profiles.handle,
  name: profiles.displayName,
  bio: profiles.bio,
  isPrivate: profiles.isPrivate,
  userId: profiles.userId,
  status: sql<string | null>`(select f.status from ${follows} f where f.follower_id = ${viewer} and f.followee_id = ${profiles.userId})`,
});
const toPerson = (viewer: string, r: { handle: string; name: string; bio: string | null; isPrivate: boolean; userId: string; status: string | null }): Person => ({
  handle: r.handle,
  name: r.name,
  bio: r.bio,
  isPrivate: r.isPrivate,
  relation: r.userId === viewer ? "self" : r.status === "accepted" ? "following" : r.status === "pending" ? "requested" : "none",
});

/** People matching a condition on `profiles`, by name. Callers leave out blocked ones. */
export async function peopleWhere(viewer: string, where: SQL): Promise<Person[]> {
  const rows = await db.select(personCols(viewer)).from(profiles).where(where).orderBy(asc(profiles.displayName)).limit(500);
  return rows.map((r) => toPerson(viewer, r));
}

/** People by handle or name. An empty search suggests the most followed. */
export async function searchPeople(viewer: string, q: string): Promise<Person[]> {
  await requireProfile(viewer);
  const term = clip(q, 40).replace(/^@/, "");
  const like = likePattern(term);
  // Suggestions leave out the app's own account: it has workouts but no activities to follow.
  const rows = await db
    .select(personCols(viewer))
    .from(profiles)
    .where(
      and(
        notBlocked(viewer, profiles.userId),
        term ? sql`(${profiles.handle} like ${like} escape '\\' or ${profiles.displayName} like ${like} escape '\\')` : notInArray(profiles.userId, [viewer, STARTER_USER_ID]),
      ),
    )
    .orderBy(
      sql`${profiles.handle} = ${term.toLowerCase()} desc`,
      sql`(select count(*) from ${follows} f where f.followee_id = ${profiles.userId} and f.status = 'accepted') desc`,
      asc(profiles.handle),
    )
    .limit(30);
  return rows.map((r) => toPerson(viewer, r));
}

export async function peopleList(viewer: string, list: "followers" | "following" | "requests" | "blocked"): Promise<Person[]> {
  await requireProfile(viewer);
  const where = {
    followers: sql`exists (select 1 from ${follows} f where f.followee_id = ${viewer} and f.follower_id = ${profiles.userId} and f.status = 'accepted')`,
    requests: sql`exists (select 1 from ${follows} f where f.followee_id = ${viewer} and f.follower_id = ${profiles.userId} and f.status = 'pending')`,
    following: sql`exists (select 1 from ${follows} f where f.follower_id = ${viewer} and f.followee_id = ${profiles.userId})`,
    blocked: sql`exists (select 1 from ${blocks} b where b.blocker_id = ${viewer} and b.blocked_id = ${profiles.userId})`,
  }[list];
  return peopleWhere(viewer, where);
}

export async function personAction(viewer: string, handle: string, action: PersonAction, reason?: string): Promise<void> {
  await writeLimit(viewer);
  await requireProfile(viewer);
  const p = await byHandle(viewer, handle, { evenBlocked: action === "unblock" });
  const them = p.userId;
  if (them === viewer) throw new UserError("That's you.");
  const iFollow = and(eq(follows.followerId, viewer), eq(follows.followeeId, them));
  const theyFollow = and(eq(follows.followerId, them), eq(follows.followeeId, viewer));
  switch (action) {
    case "follow":
      await db.insert(follows).values({ followerId: viewer, followeeId: them, status: p.isPrivate ? "pending" : "accepted" }).onConflictDoNothing();
      return;
    case "unfollow":
      await db.delete(follows).where(iFollow);
      return;
    case "accept":
      await db.update(follows).set({ status: "accepted" }).where(theyFollow);
      return;
    case "decline":
    case "remove":
      await db.delete(follows).where(theyFollow);
      return;
    case "block":
      await db.batch([
        db.insert(blocks).values({ blockerId: viewer, blockedId: them }).onConflictDoNothing(),
        db.delete(follows).where(or(iFollow, theyFollow)),
      ]);
      return;
    case "unblock":
      await db.delete(blocks).where(and(eq(blocks.blockerId, viewer), eq(blocks.blockedId, them)));
      return;
    case "report":
      await db.insert(reports).values({ reporterId: viewer, kind: "profile", targetId: them, reason: clip(reason, 300) || null });
  }
}

/* ------------------------------------------------------------------ */
/* Feed                                                                */
/* ------------------------------------------------------------------ */

const STRENGTH = "Strength";
const typeLabel = (t: string | null) => (/strength|weight/i.test(t ?? "") ? STRENGTH : t ? t.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase()) : "Activity");

/** What is in the feed and where, for logged workouts (w) and watch activities (a). `who` is a condition on `profiles`. */
function feedParts(viewer: string, who: SQL | undefined, today: string) {
  const from = addDaysStr(today, -FEED_DAYS);
  const to = addDaysStr(today, 1);
  // The place in the feed: day and time, then the item, so a page never repeats or skips one.
  const wAt = sql<string>`${workouts.date} || 'T' || strftime('%H:%M:%S', ${workouts.createdAt} / 1000, 'unixepoch') || '|w:' || ${workouts.id}`;
  const aAt = sql<string>`${garminActivities.date} || 'T' || coalesce(substr(${garminActivities.startTimeLocal}, 12, 8), '12:00:00') || '|a:' || ${garminActivities.activityId}`;
  const hiddenIs = (key: SQL) => sql<number>`exists (select 1 from ${feedHidden} h where h.user_id = ${profiles.userId} and h.item_key = ${key})`;
  const wKey = sql`'w:' || ${workouts.id}`;
  const aKey = sql`'a:' || ${garminActivities.activityId}`;
  // Hidden as a watch activity, then linked to a workout: still hidden.
  const wHidden = sql<number>`(${hiddenIs(wKey)} or ${hiddenIs(sql`'a:' || ${workouts.garminActivityId}`)})`;
  const aHidden = hiddenIs(aKey);
  const visible = and(who, shares("activities"));
  const wWhere = and(
    visible,
    between(workouts.date, from, to),
    sql`${workouts.finishedAt} is not null`,
    sql`exists (select 1 from ${workoutExercises} we join ${sets} s on s.workout_exercise_id = we.id where we.workout_id = ${workouts.id} and s.is_warmup = 0)`,
    sql`(${profiles.userId} = ${viewer} or not ${wHidden})`,
  );
  const aWhere = and(
    visible,
    between(garminActivities.date, from, to),
    eq(garminActivities.excluded, false),
    sql`coalesce(${garminActivities.durationSec}, 0) >= 300`,
    sql`not exists (select 1 from ${workouts} lw where lw.user_id = ${garminActivities.userId} and lw.garmin_activity_id = ${garminActivities.activityId} and lw.finished_at is not null)`,
    sql`(${profiles.userId} = ${viewer} or not ${aHidden})`,
  );
  return { wAt, aAt, wKey, aKey, wHidden, aHidden, wWhere, aWhere };
}

/**
 * One page of sessions, newest first, from the people `who` matches (a condition
 * on `profiles`). Read live from workouts and watch activities; a watch activity
 * linked to a logged workout is one item. `before` is the previous page's `next`.
 */
async function feedPage(viewer: string, who: SQL | undefined, opts: { before?: string | null; today: string; limit?: number; days?: SQL }): Promise<FeedResponse> {
  const limit = opts.limit ?? PAGE;
  const { wAt, aAt, wKey, aKey, wHidden, aHidden, wWhere, aWhere } = feedParts(viewer, who, opts.today);
  const likesOf = (key: SQL) => sql<number>`(select count(*) from ${feedLikes} l where l.owner_id = ${profiles.userId} and l.item_key = ${key})`;
  const likedBy = (key: SQL) => sql<number>`exists (select 1 from ${feedLikes} l where l.owner_id = ${profiles.userId} and l.item_key = ${key} and l.user_id = ${viewer})`;
  const owner = { userId: profiles.userId, handle: profiles.handle, ownerName: profiles.displayName };

  const [ws, as] = await Promise.all([
    db
      .select({
        ...owner,
        at: wAt,
        id: workouts.id,
        title: workouts.name,
        date: workouts.date,
        createdAt: workouts.createdAt,
        finishedAt: workouts.finishedAt,
        durationSec: garminActivities.durationSec,
        distanceM: garminActivities.distanceM,
        calories: garminActivities.calories,
        start: garminActivities.startTimeLocal,
        type: garminActivities.type,
        likes: likesOf(wKey),
        liked: likedBy(wKey),
        hidden: wHidden,
      })
      .from(workouts)
      .innerJoin(profiles, eq(profiles.userId, workouts.userId))
      .leftJoin(garminActivities, and(eq(garminActivities.userId, workouts.userId), eq(garminActivities.activityId, workouts.garminActivityId)))
      .where(
        and(
          wWhere,
          opts.days ? sql`(${profiles.userId}, ${workouts.date}) in ${opts.days}` : undefined,
          opts.before ? sql`${wAt} < ${opts.before}` : undefined,
        ),
      )
      .orderBy(desc(wAt))
      .limit(limit + 1),
    db
      .select({
        ...owner,
        at: aAt,
        id: garminActivities.activityId,
        title: garminActivities.name,
        date: garminActivities.date,
        durationSec: garminActivities.durationSec,
        distanceM: garminActivities.distanceM,
        calories: garminActivities.calories,
        start: garminActivities.startTimeLocal,
        type: garminActivities.type,
        likes: likesOf(aKey),
        liked: likedBy(aKey),
        hidden: aHidden,
      })
      .from(garminActivities)
      .innerJoin(profiles, eq(profiles.userId, garminActivities.userId))
      .where(
        and(
          aWhere,
          opts.days ? sql`(${profiles.userId}, ${garminActivities.date}) in ${opts.days}` : undefined,
          opts.before ? sql`${aAt} < ${opts.before}` : undefined,
        ),
      )
      .orderBy(desc(aAt))
      .limit(limit + 1),
  ]);

  const merged = [...ws.map((w) => ({ kind: "w" as const, at: w.at, row: w })), ...as.map((a) => ({ kind: "a" as const, at: a.at, row: a }))].sort((x, y) => (x.at < y.at ? 1 : -1));
  const page = merged.slice(0, limit);
  const lifts = await exercisesOf(page.flatMap((m) => (m.kind === "w" ? [m.row.id] : [])));

  const items = page.map((m): FeedItem => {
    const r = m.row;
    const ex = m.kind === "w" ? (lifts.get(m.row.id) ?? []) : [];
    let minutes = r.durationSec ? Math.round(r.durationSec / 60) : null;
    if (m.kind === "w" && minutes == null && m.row.finishedAt) {
      // Typed in afterwards takes a minute or two; that isn't how long the session was.
      const n = Math.round((m.row.finishedAt.getTime() - m.row.createdAt.getTime()) / 60_000);
      if (n >= 10 && n <= 240) minutes = n;
    }
    return {
      key: `${m.kind}:${r.id}`,
      owner: { handle: r.handle, name: r.ownerName },
      mine: r.userId === viewer,
      title: r.title,
      type: m.kind === "w" ? STRENGTH : typeLabel(r.type),
      date: r.date,
      time: r.start && r.start.length >= 16 ? r.start.slice(11, 16) : null,
      minutes,
      distanceKm: r.distanceM ? Math.round(r.distanceM / 10) / 100 : null,
      kcal: r.calories ? Math.round(r.calories) : null,
      sets: ex.reduce((n, e) => n + e.sets, 0),
      volumeKg: Math.round(ex.reduce((n, e) => n + e.volume, 0)),
      exercises: ex.map(({ name, sets: n, best }) => ({ name, sets: n, best })),
      likes: Number(r.likes),
      liked: !!r.liked,
      hidden: !!r.hidden,
    };
  });
  return { items, next: merged.length > limit ? page[page.length - 1].at : null };
}

/**
 * The same sessions as one post per person and day, so a watch that records every
 * short walk doesn't fill the feed. A page is `limit` posts; each comes whole.
 */
async function feedDayPage(viewer: string, who: SQL | undefined, opts: { before?: string | null; today: string; limit?: number }): Promise<FeedDaysResponse> {
  const limit = opts.limit ?? PAGE;
  const { wAt, aAt, wWhere, aWhere } = feedParts(viewer, who, opts.today);
  const all = unionAll(
    db.select({ userId: profiles.userId, date: sql<string>`${workouts.date}`.as("day"), at: wAt.as("at") }).from(workouts).innerJoin(profiles, eq(profiles.userId, workouts.userId)).where(wWhere),
    db.select({ userId: profiles.userId, date: sql<string>`${garminActivities.date}`.as("day"), at: aAt.as("at") }).from(garminActivities).innerJoin(profiles, eq(profiles.userId, garminActivities.userId)).where(aWhere),
  ).as("feed_all");
  const last = sql<string>`max(${all.at})`;
  const rows = await db
    .select({ userId: all.userId, date: all.date, at: last })
    .from(all)
    .groupBy(all.userId, sql`${all.date}`)
    .having(opts.before ? sql`${last} < ${opts.before}` : undefined)
    .orderBy(desc(last))
    .limit(limit + 1);
  const page = rows.slice(0, limit);
  if (!page.length) return { days: [], next: null };
  const pairs = sql`(values ${sql.join(page.map((r) => sql`(${r.userId}, ${r.date})`), sql`, `)})`;
  const [{ items }, likes, owners] = await Promise.all([
    feedPage(viewer, who, { today: opts.today, limit: 2000, days: pairs }),
    // Thumbs up are per person: on the day, or on one session from an older app.
    db.select({ userId: feedLikes.userId, ownerId: feedLikes.ownerId, key: feedLikes.itemKey }).from(feedLikes).where(inArray(feedLikes.ownerId, [...new Set(page.map((r) => r.userId))])),
    db.select({ userId: profiles.userId, handle: profiles.handle, name: profiles.displayName }).from(profiles).where(inArray(profiles.userId, [...new Set(page.map((r) => r.userId))])),
  ]);
  const byDay = Map.groupBy(items, (i) => `${i.owner.handle}|${i.date}`);
  const days = page.flatMap((r): FeedDay[] => {
    const o = owners.find((x) => x.userId === r.userId);
    const sessions = (o && byDay.get(`${o.handle}|${r.date}`)) ?? [];
    if (!o || !sessions.length) return [];
    // A logged workout leads, then the longest.
    sessions.sort((a, b) => Number(b.key.startsWith("w:")) - Number(a.key.startsWith("w:")) || (b.minutes ?? 0) - (a.minutes ?? 0));
    const keys = new Set([`d:${r.date}`, ...sessions.map((i) => i.key)]);
    const by = new Set(likes.filter((l) => l.ownerId === r.userId && keys.has(l.key)).map((l) => l.userId));
    // Totals are what others see: your hidden sessions don't add up.
    const shown = sessions.filter((i) => !i.hidden);
    const sum = (f: (i: FeedItem) => number | null) => shown.reduce((n, i) => n + (f(i) ?? 0), 0);
    return [
      {
        key: `d:${r.date}`,
        owner: { handle: o.handle, name: o.name },
        mine: r.userId === viewer,
        date: r.date,
        minutes: sum((i) => i.minutes) || null,
        distanceKm: Math.round(sum((i) => i.distanceKm) * 100) / 100 || null,
        kcal: sum((i) => i.kcal) || null,
        sets: sum((i) => i.sets),
        volumeKg: sum((i) => i.volumeKg),
        likes: by.size,
        liked: by.has(viewer),
        sessions,
      },
    ];
  });
  return { days, next: rows.length > limit ? page[page.length - 1].at : null };
}

/** Working sets per exercise for some workouts: count, volume and the heaviest set. */
async function exercisesOf(workoutIds: number[]) {
  const out = new Map<number, { name: string; sets: number; volume: number; best: string }[]>();
  if (!workoutIds.length) return out;
  const rows = await db
    .select({ workoutId: workoutExercises.workoutId, weId: workoutExercises.id, name: exercises.name, reps: sets.reps, weight: sets.weight })
    .from(sets)
    .innerJoin(workoutExercises, eq(sets.workoutExerciseId, workoutExercises.id))
    .innerJoin(exercises, eq(exercises.id, workoutExercises.exerciseId))
    .where(and(inArray(workoutExercises.workoutId, workoutIds), eq(sets.isWarmup, false)))
    .orderBy(asc(workoutExercises.position), asc(sets.position));
  const byWe = new Map<number, { workoutId: number; name: string; list: { reps: number; weight: number }[] }>();
  for (const r of rows) {
    const e = byWe.get(r.weId) ?? { workoutId: r.workoutId, name: r.name, list: [] };
    e.list.push({ reps: r.reps, weight: r.weight });
    byWe.set(r.weId, e);
  }
  for (const e of byWe.values()) {
    const top = [...e.list].sort((a, b) => b.weight - a.weight || b.reps - a.reps)[0];
    const list = out.get(e.workoutId) ?? [];
    list.push({
      name: e.name,
      sets: e.list.length,
      volume: e.list.reduce((n, s) => n + s.reps * s.weight, 0),
      best: top.weight > 0 ? `${kg(top.weight)} kg × ${top.reps}` : `${top.reps} reps`,
    });
    out.set(e.workoutId, list);
  }
  return out;
}

const BEFORE_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\|[wa]:[\w-]{1,40}$/;

/** "following": you and people you follow. "everyone": every public account that shares activities. */
const feedOf = (viewer: string, scope: FeedScope) =>
  scope === "following"
      ? and(notBlocked(viewer, profiles.userId), or(eq(profiles.userId, viewer), followedBy(viewer, profiles.userId)))
      : and(notBlocked(viewer, profiles.userId), or(eq(profiles.isPrivate, false), eq(profiles.userId, viewer), followedBy(viewer, profiles.userId)));

/** One item per session: for apps from before the feed was grouped by day. */
export async function getFeed(viewer: string, scope: FeedScope, today: string, before?: string | null): Promise<FeedResponse> {
  await requireProfile(viewer);
  if (before && !BEFORE_RE.test(before)) throw new UserError("Invalid page");
  return feedPage(viewer, feedOf(viewer, scope), { before, today });
}

export async function getFeedDays(viewer: string, scope: FeedScope, today: string, before?: string | null): Promise<FeedDaysResponse> {
  await requireProfile(viewer);
  if (before && !BEFORE_RE.test(before)) throw new UserError("Invalid page");
  return feedDayPage(viewer, feedOf(viewer, scope), { before, today });
}

export async function likeActivity(viewer: string, ownerHandle: string, key: string, on: boolean): Promise<void> {
  await writeLimit(viewer);
  await requireProfile(viewer);
  const p = await byHandle(viewer, ownerHandle);
  const day = key.startsWith("d:") ? key.slice(2) : null;
  if (!on) {
    // Taking back a day's thumbs up also takes back ones on its sessions.
    const keys = [key, ...(day ? await dayKeys(p.userId, day) : [])];
    await db.delete(feedLikes).where(and(eq(feedLikes.userId, viewer), eq(feedLikes.ownerId, p.userId), inArray(feedLikes.itemKey, keys)));
    return;
  }
  if (!canSee(p, await relationTo(viewer, p.userId)) || !statsOf(p).includes("activities") || !(day ? await showsDay(viewer, p, day) : await ownsItem(p.userId, key))) throw new UserError("Activity not found.");
  if (p.userId !== viewer && !day) {
    const [hidden] = await db.select({ k: feedHidden.itemKey }).from(feedHidden).where(and(eq(feedHidden.userId, p.userId), eq(feedHidden.itemKey, key))).limit(1);
    if (hidden) throw new UserError("Activity not found.");
  }
  await db.insert(feedLikes).values({ userId: viewer, ownerId: p.userId, itemKey: key }).onConflictDoNothing();
}

/** Item keys of everything someone did on a day. */
async function dayKeys(userId: string, date: string): Promise<string[]> {
  const [w, a] = await Promise.all([
    db.select({ id: workouts.id }).from(workouts).where(and(eq(workouts.userId, userId), eq(workouts.date, date))),
    db.select({ id: garminActivities.activityId }).from(garminActivities).where(and(eq(garminActivities.userId, userId), eq(garminActivities.date, date))),
  ]);
  return [...w.map((x) => `w:${x.id}`), ...a.map((x) => `a:${x.id}`)];
}

/** Whether the viewer has a post for that day in their feed. */
async function showsDay(viewer: string, owner: Profile, date: string): Promise<boolean> {
  const { items } = await feedPage(viewer, eq(profiles.userId, owner.userId), { today: date, limit: 1, days: sql`(values (${owner.userId}, ${date}))` });
  return items.length > 0;
}

async function ownsItem(userId: string, key: string): Promise<boolean> {
  const id = key.slice(2);
  return key.startsWith("w:")
    ? (await db.$count(workouts, and(eq(workouts.userId, userId), eq(workouts.id, Number(id))))) > 0
    : (await db.$count(garminActivities, and(eq(garminActivities.userId, userId), eq(garminActivities.activityId, id)))) > 0;
}

/** Keeps one of your own sessions off the feed (or puts it back). */
export async function hideActivity(userId: string, key: string, on: boolean): Promise<void> {
  await writeLimit(userId);
  if (!(await ownsItem(userId, key))) throw new UserError("Activity not found.");
  if (on) {
    await db.insert(feedHidden).values({ userId, itemKey: key }).onConflictDoNothing();
    return;
  }
  // A linked session may have been hidden under its watch activity.
  const keys = [key];
  if (key.startsWith("w:")) {
    const [w] = await db.select({ a: workouts.garminActivityId }).from(workouts).where(and(eq(workouts.userId, userId), eq(workouts.id, Number(key.slice(2))))).limit(1);
    if (w?.a) keys.push(`a:${w.a}`);
  }
  await db.delete(feedHidden).where(and(eq(feedHidden.userId, userId), inArray(feedHidden.itemKey, keys)));
}

/* ------------------------------------------------------------------ */
/* Profile page                                                        */
/* ------------------------------------------------------------------ */

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

export type CalorieConsistency = { logged: number; full: number; onTarget: number; judged: number; days: number; pct: number | null };

/** The last 30 complete days: how many have food logged, and how many fully logged ones landed within 10% of that day's target. */
export async function calorieConsistency(userId: string, today: string): Promise<CalorieConsistency> {
  const from = addDaysStr(today, -30);
  const to = addDaysStr(today, -1);
  const [days, targets] = await Promise.all([
    consistencyDaysFor(userId, from, to),
    db.select({ date: dailyTargets.date, calories: dailyTargets.calories, bonus: dailyTargets.bonus }).from(dailyTargets).where(and(eq(dailyTargets.userId, userId), between(dailyTargets.date, from, to))),
  ]);
  const target = new Map(targets.map((t) => [t.date, t.calories + t.bonus]));
  const full = days.filter((d) => isFullyLogged({ date: d.date, calories: d.kcal, count: d.meals, skipped: d.skipped }));
  const judged = full.filter((d) => (target.get(d.date) ?? 0) > 0);
  const onTarget = judged.filter((d) => Math.abs(d.kcal - target.get(d.date)!) <= target.get(d.date)! * 0.1).length;
  return { logged: days.filter(isLoggedDay).length, full: full.length, onTarget, judged: judged.length, days: 30, pct: judged.length >= 3 ? Math.round((onTarget / judged.length) * 100) : null };
}

async function profileStats(userId: string, keys: ShareStat[], today: string): Promise<ProfileStat[]> {
  const want = new Set(keys);
  const from = addDaysStr(today, -30);
  const to = addDaysStr(today, -1);
  const [weeks, cc, food, prs, daily] = await Promise.all([
    want.has("training_streak") || want.has("food_streak") ? weekHistory(userId, today) : null,
    want.has("calorie_consistency") ? calorieConsistency(userId, today) : null,
    want.has("calories")
      ? db
          .select({ date: meals.date, kcal: sql<number>`sum(${meals.calories})`, protein: sql<number>`sum(${meals.protein})`, n: sql<number>`count(*)` })
          .from(meals)
          .where(and(eq(meals.userId, userId), between(meals.date, from, to)))
          .groupBy(meals.date)
      : null,
    want.has("prs") ? prsFor(userId) : null,
    want.has("steps") || want.has("sleep")
      ? db.select({ steps: garminDaily.steps, sleep: garminDaily.sleepSeconds }).from(garminDaily).where(and(eq(garminDaily.userId, userId), between(garminDaily.date, from, to)))
      : null,
  ]);
  const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
  const out: ProfileStat[] = [];
  const add = (key: ShareStat, label: string, value: string, sub: string | null = null) => out.push({ key, label, value, sub });
  if (weeks) {
    const hits = (k: "move" | "food") => plural(weeks.weeks.filter((w) => w.hit[k]).length, "week");
    const run = moveRun(weeks).current;
    if (want.has("training_streak")) add("training_streak", "Move goal hit", hits("move"), run >= 2 ? `${run} weeks in a row` : `goal: ${weeks.goals.move} days a week`);
    if (want.has("food_streak")) add("food_streak", "Food goal hit", hits("food"), `goal: ${weeks.goals.food} days a week`);
  }
  if (cc) add("calorie_consistency", "Calorie consistency", cc.pct != null ? `${cc.pct}%` : `${cc.logged} of ${cc.days} days`, cc.pct != null ? `within 10% of target · logged ${cc.logged} of ${cc.days} days` : "with food logged");
  if (food) {
    const full = food.filter((d) => isFullyLogged({ date: d.date, calories: Number(d.kcal), count: Number(d.n) }));
    const kcal = mean(full.map((d) => Number(d.kcal)));
    if (kcal != null) add("calories", "Average calories", `${Math.round(kcal).toLocaleString("en-US")} kcal`, `${Math.round(mean(full.map((d) => Number(d.protein)))!)} g protein a day`);
  }
  const steps = mean((daily ?? []).map((d) => d.steps).filter((x): x is number => !!x));
  if (want.has("steps") && steps != null) add("steps", "Steps", Math.round(steps).toLocaleString("en-US"), "a day, last 30 days");
  const sleep = mean((daily ?? []).map((d) => d.sleep).filter((x): x is number => !!x));
  if (want.has("sleep") && sleep != null) add("sleep", "Sleep", `${Math.round(sleep / 360) / 10} h`, "a night, last 30 days");
  for (const p of (prs ?? []).slice(0, 3)) add("prs", p.exerciseName, `${kg(p.weight)} kg × ${p.reps}`, "personal record");
  return out;
}

export async function getUserProfile(viewer: string, handle: string, today: string): Promise<UserProfileResponse> {
  await requireProfile(viewer);
  const p = await byHandle(viewer, handle);
  const relation = await relationTo(viewer, p.userId);
  const open = canSee(p, relation);
  const keys = open ? statsOf(p) : [];
  const [followers, following, stats, recent, days, shownBadges, list] = await Promise.all([
    countFollows(follows.followeeId, p.userId, "accepted"),
    countFollows(follows.followerId, p.userId, "accepted"),
    profileStats(p.userId, keys, today),
    keys.includes("activities") ? feedPage(viewer, eq(profiles.userId, p.userId), { today, limit: 10 }) : { items: [] },
    keys.includes("activities") ? feedDayPage(viewer, eq(profiles.userId, p.userId), { today, limit: 7 }) : { days: [] },
    open && (p.showBadges || relation === "self") ? badgeIds(p.userId) : null,
    listSharedWorkouts(viewer, { author: p.userId, sort: "new" }),
  ]);
  return {
    person: { handle: p.handle, name: p.displayName, bio: p.bio, isPrivate: p.isPrivate, relation },
    followers,
    following,
    locked: !open,
    stats,
    recent: recent.items,
    days: days.days,
    badges: shownBadges,
    workouts: list,
  };
}

/* ------------------------------------------------------------------ */
/* Shared workouts                                                     */
/* ------------------------------------------------------------------ */

async function listSharedWorkouts(viewer: string, opts: { q?: string; sort: WorkoutSort; author?: string; id?: number }): Promise<SharedWorkout[]> {
  const term = clip(opts.q, 60);
  const like = likePattern(term);
  const likes = sql<number>`(select count(*) from ${sharedWorkoutLikes} l where l.shared_workout_id = ${sharedWorkouts.id})`;
  const rows = await db
    .select({
      id: sharedWorkouts.id,
      userId: sharedWorkouts.userId,
      title: sharedWorkouts.title,
      description: sharedWorkouts.description,
      createdAt: sharedWorkouts.createdAt,
      handle: profiles.handle,
      name: profiles.displayName,
      likes,
      liked: sql<number>`exists (select 1 from ${sharedWorkoutLikes} l where l.shared_workout_id = ${sharedWorkouts.id} and l.user_id = ${viewer})`,
    })
    .from(sharedWorkouts)
    .innerJoin(profiles, eq(profiles.userId, sharedWorkouts.userId))
    .where(
      and(
        notBlocked(viewer, profiles.userId),
        opts.author ? eq(sharedWorkouts.userId, opts.author) : undefined,
        opts.id ? eq(sharedWorkouts.id, opts.id) : undefined,
        term
          ? sql`(${sharedWorkouts.title} like ${like} escape '\\' or ${sharedWorkouts.description} like ${like} escape '\\' or exists (select 1 from ${sharedWorkoutExercises} e where e.shared_workout_id = ${sharedWorkouts.id} and (e.name like ${like} escape '\\' or e.muscle_group like ${like} escape '\\')))`
          : undefined,
      ),
    )
    .orderBy(...(opts.sort === "popular" ? [desc(likes)] : []), desc(sharedWorkouts.createdAt), desc(sharedWorkouts.id))
    .limit(50);
  const ex = rows.length
    ? await db.select().from(sharedWorkoutExercises).where(inArray(sharedWorkoutExercises.sharedWorkoutId, rows.map((r) => r.id))).orderBy(asc(sharedWorkoutExercises.position))
    : [];
  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    description: r.description,
    author: { handle: r.handle, name: r.name },
    mine: r.userId === viewer,
    createdAt: r.createdAt.toISOString(),
    likes: Number(r.likes),
    liked: !!r.liked,
    exercises: ex.filter((e) => e.sharedWorkoutId === r.id).map((e) => ({ name: e.name, muscleGroup: e.muscleGroup, equipment: e.equipment, sets: e.sets, reps: e.reps })),
  }));
}

/** The library: most thumbs up first, or newest. Searches titles, notes, exercises and muscle groups. */
export async function searchSharedWorkouts(viewer: string, q: string, sort: WorkoutSort): Promise<SharedWorkout[]> {
  await requireProfile(viewer);
  return listSharedWorkouts(viewer, { q, sort });
}

export async function getSharedWorkout(viewer: string, id: number): Promise<SharedWorkout> {
  await requireProfile(viewer);
  const [w] = await listSharedWorkouts(viewer, { id, sort: "new" });
  if (!w) throw new UserError("Workout not found.");
  return w;
}

/** Publishes a finished workout: exercises, set counts and rep ranges. Weights and notes stay private. */
export async function publishWorkout(userId: string, input: PublishWorkoutRequest): Promise<{ id: number }> {
  await writeLimit(userId);
  await requireProfile(userId);
  const w = await db.query.workouts.findFirst({
    where: and(eq(workouts.id, input.workoutId), eq(workouts.userId, userId)),
    with: { workoutExercises: { orderBy: (f, ops) => ops.asc(f.position), with: { exercise: true, sets: true } } },
  });
  if (!w) throw new UserError("Workout not found.");
  if (!w.finishedAt) throw new UserError("Finish the workout first.");
  const items = w.workoutExercises.flatMap((we) => {
    const reps = we.sets.filter((s) => !s.isWarmup).map((s) => s.reps);
    if (!reps.length) return [];
    const [lo, hi] = [Math.min(...reps), Math.max(...reps)];
    return [{ exerciseId: we.exercise.userId ? null : we.exerciseId, name: we.exercise.name, muscleGroup: we.exercise.muscleGroup, equipment: we.exercise.equipment, sets: reps.length, reps: lo === hi ? `${lo}` : `${lo}–${hi}` }];
  });
  if (!items.length) throw new UserError("Log at least one set first.");
  const set = { title: input.title, description: input.description || null };
  const [row] = await db
    .insert(sharedWorkouts)
    .values({ userId, sourceWorkoutId: w.id, ...set })
    .onConflictDoUpdate({ target: [sharedWorkouts.userId, sharedWorkouts.sourceWorkoutId], set })
    .returning({ id: sharedWorkouts.id });
  await db.batch([
    db.delete(sharedWorkoutExercises).where(eq(sharedWorkoutExercises.sharedWorkoutId, row.id)),
    db.insert(sharedWorkoutExercises).values(items.map((e, position) => ({ sharedWorkoutId: row.id, position, ...e }))),
  ]);
  return { id: row.id };
}

export async function unpublishWorkout(userId: string, id: number): Promise<void> {
  const [w] = await db.select({ id: sharedWorkouts.id }).from(sharedWorkouts).where(and(eq(sharedWorkouts.id, id), eq(sharedWorkouts.userId, userId))).limit(1);
  if (!w) throw new UserError("Workout not found.");
  await db.batch([
    db.delete(sharedWorkoutLikes).where(eq(sharedWorkoutLikes.sharedWorkoutId, id)),
    db.delete(sharedWorkoutExercises).where(eq(sharedWorkoutExercises.sharedWorkoutId, id)),
    db.delete(sharedWorkouts).where(eq(sharedWorkouts.id, id)),
  ]);
}

/** The user's own exercise ids for a shared workout: built-ins as they are, customs matched by name or created. */
async function ownExercises(userId: string, sharedId: number) {
  const items = await db.select().from(sharedWorkoutExercises).where(eq(sharedWorkoutExercises.sharedWorkoutId, sharedId)).orderBy(asc(sharedWorkoutExercises.position));
  const library = await db
    .select({ id: exercises.id, name: exercises.name })
    .from(exercises)
    .where(or(isNull(exercises.userId), eq(exercises.userId, userId)));
  const ids = new Set(library.map((e) => e.id));
  const byName = new Map(library.map((e) => [e.name.toLowerCase(), e.id]));
  const out: { exerciseId: number; sets: number; reps: string }[] = [];
  for (const it of items) {
    let id = it.exerciseId != null && ids.has(it.exerciseId) ? it.exerciseId : byName.get(it.name.toLowerCase());
    if (id == null) {
      const [row] = await db.insert(exercises).values({ name: it.name, muscleGroup: it.muscleGroup, equipment: it.equipment, isCustom: true, userId }).returning({ id: exercises.id });
      id = row.id;
      byName.set(it.name.toLowerCase(), id);
    }
    out.push({ exerciseId: id, sets: it.sets, reps: it.reps });
  }
  return out;
}

export async function sharedWorkoutAction(viewer: string, id: number, action: SharedWorkoutAction, reason?: string): Promise<void> {
  await writeLimit(viewer);
  const w = await getSharedWorkout(viewer, id);
  switch (action) {
    case "like":
      await db.insert(sharedWorkoutLikes).values({ sharedWorkoutId: id, userId: viewer }).onConflictDoNothing();
      return;
    case "unlike":
      await db.delete(sharedWorkoutLikes).where(and(eq(sharedWorkoutLikes.sharedWorkoutId, id), eq(sharedWorkoutLikes.userId, viewer)));
      return;
    case "save": {
      const items = await ownExercises(viewer, id);
      const [t] = await db.insert(templates).values({ userId: viewer, name: w.title }).returning({ id: templates.id });
      await db.insert(templateExercises).values(items.map((e, position) => ({ templateId: t.id, exerciseId: e.exerciseId, position, targetSets: e.sets })));
      return;
    }
    case "report":
      await db.insert(reports).values({ reporterId: viewer, kind: "workout", targetId: String(id), reason: clip(reason, 300) || null });
  }
}

/** Starts a shared workout today, with its sets and reps as targets. */
export async function startSharedWorkout(userId: string, id: number, today: string): Promise<{ id: number }> {
  await writeLimit(userId);
  const w = await getSharedWorkout(userId, id);
  if (await db.$count(workouts, and(eq(workouts.userId, userId), isNull(workouts.finishedAt)))) throw new UserError("Finish or discard the workout in progress first.");
  const items = await ownExercises(userId, id);
  const [row] = await db.insert(workouts).values({ userId, name: w.title, date: today }).returning({ id: workouts.id });
  await db.insert(workoutExercises).values(items.map((e, position) => ({ workoutId: row.id, exerciseId: e.exerciseId, position, targetSets: e.sets, targetReps: e.reps })));
  return { id: row.id };
}

