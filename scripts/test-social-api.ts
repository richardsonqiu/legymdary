/**
 * End to end over the real /api/v1 handlers with a THROWAWAY database: who can see what on
 * Social, the shared workout library, pairing watch activities with logged workouts, the
 * month and year recap, weekly goals, badges, leaderboards and share cards.
 *
 *   npm run test:social
 */
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.DATABASE_URL = `file:${join(mkdtempSync(join(tmpdir(), "legymdary-social-")), "e2e.db")}`;
process.env.DATABASE_AUTH_TOKEN = "";
process.env.AUTH_SECRET ||= "e2e-test-secret";

type Handler = (req: Request, ctx: never) => Promise<Response>;
const TZ = "Asia/Singapore";

async function main() {
  const { db } = await import("@/db");
  const s = await import("@/db/schema");
  const shared = await import("@legymdary/shared");
  const { migrate } = await import("drizzle-orm/libsql/migrator");
  const { and, eq } = await import("drizzle-orm");
  await migrate(db, { migrationsFolder: "./drizzle" });
  const { createApiToken } = await import("@/lib/api-token");

  const today = shared.localDateMinutes(new Date(), TZ).date;
  const ago = (n: number) => shared.addDaysStr(today, -n);
  const tokens: Record<string, string> = {};
  for (const u of ["ana", "ben", "cat"]) {
    await db.insert(s.users).values({ id: u, email: `${u}@example.test`, name: u === "ana" ? "Ana Lift" : u });
    tokens[u] = (await createApiToken(u, "e2e")).token;
  }
  async function call(who: string, route: string, method = "GET", body?: unknown, params: Record<string, string> = {}, query = "") {
    const h: Record<string, string> = { "x-timezone": TZ, authorization: `Bearer ${tokens[who]}`, "content-type": "application/json" };
    (globalThis as { __smokeHeaders?: unknown }).__smokeHeaders = h;
    const mod = (await import(`@/app/api/v1/${route}/route`)) as Record<string, Handler>;
    const res = await mod[method](new Request(`http://localhost/api/v1/x${query}`, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) }), { params: Promise.resolve(params) } as never);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return { status: res.status, json: (await res.json()) as any };
  }
  const okay = async (...a: Parameters<typeof call>) => {
    const r = await call(...a);
    assert.ok(r.status < 300, `${a.slice(0, 3).join(" ")} -> ${r.status} ${JSON.stringify(r.json)}`);
    return r.json;
  };
  const refused = async (re: RegExp, ...a: Parameters<typeof call>) => {
    const r = await call(...a);
    assert.equal(r.status, 400, `${a.slice(0, 3).join(" ")} should be refused, got ${r.status} ${JSON.stringify(r.json)}`);
    assert.match(r.json.error, re);
  };
  const profile = (handle: string, more: object = {}) => ({ handle, displayName: handle, bio: null, isPrivate: false, shared: [], ...more });
  const feed = async (who: string, scope = "following") => shared.feedResponseSchema.parse(await okay(who, "social/feed", "GET", undefined, {}, `?scope=${scope}`)).items;
  const seeProfile = async (who: string, handle: string) => shared.userProfileResponseSchema.parse(await okay(who, "social/users/[handle]", "GET", undefined, { handle }));
  const person = (who: string, handle: string, action: string) => okay(who, "social/users/[handle]", "POST", { action }, { handle });

  /* ---- Ana's data: a gym session with weights, a run, food ---- */
  const [bench] = await db.insert(s.exercises).values({ name: "Barbell Bench Press", muscleGroup: "Chest", equipment: "Barbell" }).returning();
  const [own] = await db.insert(s.exercises).values({ name: "Ana's cable thing", muscleGroup: "Back", equipment: "Cable", isCustom: true, userId: "ana" }).returning();
  async function gym(user: string, date: string, name: string, at: { start: Date; end: Date | null } = { start: new Date(), end: new Date() }) {
    const [w] = await db.insert(s.workouts).values({ userId: user, name, date, createdAt: at.start, finishedAt: at.end }).returning();
    for (const [position, exerciseId] of [bench.id, own.id].entries()) {
      const [we] = await db.insert(s.workoutExercises).values({ workoutId: w.id, exerciseId, position }).returning();
      await db.insert(s.sets).values([
        { workoutExerciseId: we.id, position: 0, reps: 12, weight: 40, isWarmup: true },
        { workoutExerciseId: we.id, position: 1, reps: 8, weight: 60 },
        { workoutExerciseId: we.id, position: 2, reps: 6, weight: 62.5 },
      ]);
    }
    return w.id;
  }
  const act = (id: string, date: string, startLocal: string, type: string, name: string, min = 60) =>
    db.insert(s.garminActivities).values({ userId: "ana", activityId: id, date, startTimeLocal: `${date} ${startLocal}`, name, type, durationSec: min * 60, calories: 400, avgHr: 151, distanceM: type === "running" ? 8000 : null });
  const push = await gym("ana", ago(1), "Push Day");
  await act("apple-run1", ago(2), "07:00:00", "running", "Morning Run");
  for (let i = 0; i < 20; i++) {
    await db.insert(s.meals).values(["breakfast", "lunch", "dinner"].map((mealType) => ({ userId: "ana", date: ago(i), mealType, name: "Rice bowl", calories: 700, protein: 40, carbs: 80, fat: 20 })));
    await db.insert(s.dailyTargets).values({ userId: "ana", date: ago(i), calories: i % 2 ? 2100 : 3000, protein: 150, carbs: 200, fat: 60 });
  }

  /* ---- Not on Social: nothing in, nothing out ---- */
  assert.equal((await okay("ana", "social/profile")).profile, null);
  await refused(/profile/i, "ana", "social/feed");
  await refused(/profile/i, "ana", "social/workouts", "POST", { workoutId: push, title: "Push", description: null });
  await okay("ben", "social/profile", "PUT", profile("ben"));
  await refused(/isn't on Social/, "ben", "social/users/[handle]", "GET", undefined, { handle: "ana" });
  assert.deepEqual((await okay("ben", "social/people", "GET", undefined, {}, "?q=ana")).people, []);

  /* ---- Handles: valid, unique ---- */
  assert.equal((await call("ana", "social/profile", "PUT", profile("A!"))).status, 400);
  await refused(/taken/, "ana", "social/profile", "PUT", profile("BEN"));

  /* ---- Nothing is shared until it is turned on ---- */
  await okay("ana", "social/profile", "PUT", profile("ana", { displayName: "Ana Lift" }));
  await person("ben", "ana", "follow");
  let p = await seeProfile("ben", "ana");
  assert.deepEqual([p.stats, p.recent, p.locked, p.person.relation, p.followers], [[], [], false, "following", 1]);
  assert.equal((await feed("ben")).length, 0);
  assert.equal((await feed("ben", "everyone")).length, 0);
  await refused(/not found/i, "ben", "social/like", "POST", { owner: "ana", key: `w:${push}`, on: true });

  await okay("ana", "social/profile", "PUT", profile("ana", { displayName: "Ana Lift", shared: ["food_streak", "calorie_consistency"] }));
  p = await seeProfile("ben", "ana");
  assert.deepEqual(p.stats.map((x) => x.key), ["food_streak", "calorie_consistency"]);
  assert.match(p.stats[0].value, /^\d+ weeks?$/);
  assert.match(p.stats[1].value, /^\d+%$/);
  assert.equal(p.recent.length, 0);

  /* ---- The feed: activities, likes, hiding; no heart rate, ids or emails ---- */
  const open = profile("ana", { displayName: "Ana Lift", shared: ["activities", "training_streak", "food_streak", "calorie_consistency", "calories", "prs", "steps", "sleep"] });
  await okay("ana", "social/profile", "PUT", open);
  let items = await feed("ben");
  assert.deepEqual(items.map((i) => i.title), ["Push Day", "Morning Run"]);
  assert.deepEqual([items[0].sets, items[0].volumeKg, items[0].exercises[0].best], [4, 1710, "62.5 kg × 6"]);
  assert.equal(items[1].distanceKm, 8);
  const raw = JSON.stringify([(await call("ben", "social/feed")).json, (await call("ben", "social/users/[handle]", "GET", undefined, { handle: "ana" })).json]);
  for (const secret of ["151", "@example.test", '"userId"', "avgHr"]) assert.ok(!raw.includes(secret), `leaks ${secret}`);
  await okay("ben", "social/like", "POST", { owner: "ana", key: "a:apple-run1", on: true });
  await okay("ben", "social/like", "POST", { owner: "ana", key: "a:apple-run1", on: true });
  items = await feed("ana");
  assert.deepEqual([items[1].likes, items[1].liked, items[1].mine], [1, false, true]);
  await okay("ana", "social/hide", "POST", { key: "a:apple-run1", on: true });
  assert.deepEqual((await feed("ben")).map((i) => i.title), ["Push Day"]);
  assert.equal((await feed("ana"))[1].hidden, true);
  await refused(/not found/i, "ben", "social/like", "POST", { owner: "ana", key: "a:apple-run1", on: true });
  await refused(/not found/i, "ben", "social/hide", "POST", { key: `w:${push}`, on: true });

  /* ---- Linking a hidden activity keeps it hidden; its likes move with it ---- */
  const jog = await gym("ana", ago(2), "Run and lift");
  await okay("ana", "watch-links", "POST", { action: "link", activityId: "apple-run1", workoutId: jog });
  assert.deepEqual((await feed("ben")).map((i) => i.title), ["Push Day"]);
  const linked = (await feed("ana")).find((i) => i.key === `w:${jog}`)!;
  assert.deepEqual([linked.hidden, linked.likes, linked.distanceKm], [true, 1, 8]);
  await okay("ana", "social/hide", "POST", { key: `w:${jog}`, on: false });
  assert.equal((await feed("ben")).length, 2, "one item for the pair, visible again");

  /* ---- Private accounts ---- */
  await okay("cat", "social/profile", "PUT", profile("cat"));
  await okay("ana", "social/profile", "PUT", { ...open, isPrivate: true });
  p = await seeProfile("cat", "ana");
  assert.deepEqual([p.locked, p.stats, p.recent], [true, [], []]);
  assert.equal((await feed("cat", "everyone")).length, 0);
  assert.equal((await feed("ben")).length, 2, "existing followers still see it");
  await person("cat", "ana", "follow");
  assert.equal((await seeProfile("cat", "ana")).person.relation, "requested");
  assert.equal((await feed("cat")).length, 0);
  assert.equal((await okay("ana", "social/profile")).requests, 1);
  await person("ana", "cat", "accept");
  assert.equal((await feed("cat")).length, 2);
  await person("ana", "cat", "remove");
  assert.equal((await feed("cat")).length, 0);

  /* ---- The library: publish, search, thumbs up, save, start ---- */
  const made = await okay("ana", "social/workouts", "POST", { workoutId: push, title: "Chest builder", description: "Slow on the way down" });
  const again = await okay("ana", "social/workouts", "POST", { workoutId: push, title: "Chest builder 2", description: null });
  assert.equal(made.id, again.id, "publishing twice updates it");
  const bens = await gym("ben", ago(1), "Quick one");
  await okay("ben", "social/workouts", "POST", { workoutId: bens, title: "Quick one", description: null });
  const lib = async (who: string, query = "") => shared.sharedWorkoutsResponseSchema.parse(await okay(who, "social/workouts", "GET", undefined, {}, query)).workouts;
  await okay("cat", "social/workouts/[id]", "POST", { action: "like" }, { id: String(made.id) });
  await okay("cat", "social/workouts/[id]", "POST", { action: "like" }, { id: String(made.id) });
  assert.deepEqual((await lib("ben")).map((w) => [w.title, w.likes]), [["Chest builder 2", 1], ["Quick one", 0]]);
  assert.equal((await lib("ben", "?sort=new"))[0].title, "Quick one");
  assert.deepEqual((await lib("ben", "?q=chest%20builder")).map((w) => w.title), ["Chest builder 2"]);
  assert.equal((await lib("ben", "?q=bench")).length, 2, "finds by exercise");
  assert.equal((await lib("ben", "?q=%25")).length, 0, "a % is just a letter");
  const one = (await lib("ben"))[0];
  assert.deepEqual(one.exercises.map((e) => [e.name, e.sets, e.reps]), [["Barbell Bench Press", 2, "6–8"], ["Ana's cable thing", 2, "6–8"]]);
  assert.ok(!JSON.stringify(one).includes("62.5"), "weights stay private");
  await okay("ben", "social/workouts/[id]", "POST", { action: "save" }, { id: String(made.id) });
  const t = await db.query.templates.findFirst({ where: eq(s.templates.userId, "ben") });
  assert.equal(t!.name, "Chest builder 2");
  const mineNow = await db.select().from(s.exercises).where(and(eq(s.exercises.userId, "ben"), eq(s.exercises.name, "Ana's cable thing")));
  assert.equal(mineNow.length, 1, "a custom exercise becomes ben's own copy");
  const started = await okay("ben", "social/workouts/[id]/start", "POST", {}, { id: String(made.id) });
  const wes = await db.select().from(s.workoutExercises).where(eq(s.workoutExercises.workoutId, started.id));
  assert.deepEqual(wes.map((w) => [w.targetSets, w.targetReps]), [[2, "6–8"], [2, "6–8"]]);
  await refused(/in progress/, "ben", "social/workouts/[id]/start", "POST", {}, { id: String(made.id) });
  await db.delete(s.workouts).where(eq(s.workouts.id, started.id));
  await refused(/not found/i, "ben", "social/workouts/[id]", "DELETE", undefined, { id: String(made.id) });

  /* ---- Blocks hide both ways ---- */
  await okay("ana", "social/profile", "PUT", open);
  await person("ana", "ben", "block");
  await refused(/isn't on Social/, "ben", "social/users/[handle]", "GET", undefined, { handle: "ana" });
  await refused(/isn't on Social/, "ana", "social/users/[handle]", "GET", undefined, { handle: "ben" });
  assert.equal((await feed("ben", "everyone")).length, 0);
  assert.deepEqual((await lib("ben")).map((w) => w.title), ["Quick one"]);
  assert.deepEqual((await okay("ben", "social/people", "GET", undefined, {}, "?q=ana")).people, []);
  assert.equal((await okay("ana", "social/people", "GET", undefined, {}, "?list=blocked")).people[0].handle, "ben");
  await person("ana", "ben", "unblock");
  assert.equal((await seeProfile("ben", "ana")).person.relation, "none");

  /* ---- Feed pages: every item once ---- */
  for (let i = 0; i < 24; i++) await act(`apple-w${i}`, ago(3 + i), "18:00:00", "walking", `Walk ${i}`);
  const first = await okay("cat", "social/feed", "GET", undefined, {}, "?scope=everyone");
  const second = await okay("cat", "social/feed", "GET", undefined, {}, `?scope=everyone&before=${encodeURIComponent(first.next)}`);
  const keys = [...first.items, ...second.items].map((i: { key: string }) => i.key);
  assert.equal(new Set(keys).size, keys.length);
  assert.equal(first.items.length, 20);
  assert.equal(second.next, null);

  /* ---- The feed by day: many small walks are one post, and it takes one thumbs up ---- */
  const days = async (who: string, before?: string) => shared.feedDaysResponseSchema.parse(await okay(who, "social/feed", "GET", undefined, {}, `?scope=everyone&by=day${before ? `&before=${encodeURIComponent(before)}` : ""}`));
  for (let i = 0; i < 9; i++) await act(`apple-tiny${i}`, ago(2), `1${i}:00:00`, "walking", "Walking", 6);
  const d1 = await days("cat");
  const d2 = d1.next ? await days("cat", d1.next) : { days: [], next: null };
  const posts = [...d1.days, ...d2.days];
  assert.equal(new Set(posts.map((d) => `${d.owner.handle}/${d.key}`)).size, posts.length);
  const spam = posts.filter((d) => d.date === ago(2));
  assert.equal(spam.length, 1);
  const walks = shared.feedLines(spam[0].sessions).find((l) => l.count >= 9);
  assert.ok(walks, "nine walks are one line");

  /* ---- Your own history: a day's walks are one row, real sessions stand alone, nothing is lost ---- */
  {
    const a = (activityId: string, date: string, type: string, min: number, at = "10:00") => ({ activityId, date, startTimeLocal: `${date}T${at}:00`, name: type, type, durationSec: min * 60, distanceM: 500, calories: 20 });
    const got = shared.groupActivities([a("w1", "2026-05-02", "walking", 45, "18:00"), a("w2", "2026-05-02", "casual_walking", 5, "08:00"), a("r1", "2026-05-02", "running", 30), a("r2", "2026-05-02", "running", 25), a("c1", "2026-05-02", "cycling", 6), a("c2", "2026-05-02", "cycling", 7), a("w3", "2026-05-03", "walking", 5)]);
    assert.deepEqual(got.map((g) => [g.title, g.items.map((i) => i.activityId).join()]), [["walking", "w3"], ["running", "r1"], ["running", "r2"], ["Cycling, 2 times", "c1,c2"], ["Walking, 2 times", "w2,w1"]]);
    const split = shared.splitWalks([...got.flatMap((g) => g.items), a("w4", "2026-05-04", "walking", 5)]);
    assert.deepEqual([split.workouts.length, split.walks.map((w) => [w.from, w.title, w.days.length])], [3, [["2026-05-04", "1 walk", 1], ["2026-04-27", "3 walks", 2]]]);
    assert.deepEqual([got[4].durationSec, got[4].distanceM, got[4].calories], [3000, 1000, 40]);
  }
  await okay("cat", "social/like", "POST", { owner: "ana", key: spam[0].key, on: true });
  assert.deepEqual([(await days("cat")).days.find((d) => d.key === spam[0].key)?.liked, (await days("ana")).days.find((d) => d.key === spam[0].key)?.likes], [true, 2]); // Ben liked the run in it earlier
  await refused(/not found/i, "cat", "social/like", "POST", { owner: "ana", key: "d:2020-01-01", on: true });

  /* ---- Weekly goals: rest days cost nothing, over budget doesn't count, a first choice starts now ---- */
  const mon = shared.mondayOf(today);
  const fact = (i: number, x: Partial<import("@legymdary/shared").DayFacts> = {}) => ({ date: shared.addDaysStr("2027-03-01", i), active: false, logged: false, meals: 0, onBudget: false, ...x });
  const three = shared.scoreWeek(new Map([0, 2, 4].map((i) => [fact(i).date, fact(i, { active: true })])), "2027-03-01", shared.DEFAULT_GOALS, "2027-03-07");
  const daily = shared.scoreWeek(new Map([0, 1, 2, 3, 4, 5, 6].map((i) => [fact(i).date, fact(i, { active: true })])), "2027-03-01", shared.DEFAULT_GOALS, "2027-03-07");
  const five = shared.scoreWeek(new Map([0, 1, 2, 3, 4].map((i) => [fact(i).date, fact(i, { active: true })])), "2027-03-01", shared.DEFAULT_GOALS, "2027-03-07");
  assert.ok(three.hit.move && !three.hit.food);
  assert.ok(daily.points <= five.points, "no points for skipping rest");
  const wk = async (who: string) => shared.weekResponseSchema.parse(await okay(who, "week"));
  assert.deepEqual((await wk("ana")).goals.map((g) => g.target), [3, 5, 4]);
  await okay("ana", "week", "PUT", { move: 2, food: 3, balance: 2 });
  assert.deepEqual((await wk("ana")).goals.map((g) => g.target), [2, 3, 2]);
  await okay("ana", "week", "PUT", { move: 5, food: 3, balance: 2 });
  const w2 = await wk("ana");
  assert.deepEqual([w2.goals[0].target, w2.nextGoals?.move, w2.from], [2, 5, mon]);
  assert.equal((await call("ana", "week", "PUT", { move: 7, food: 3, balance: 2 })).status, 400);

  /* ---- Badges: earned from data, shown once, only on profiles that turned them on ---- */
  const won = shared.badgesResponseSchema.parse(await okay("ana", "badges"));
  assert.ok(won.earned.length > 0 && won.earned.every((b) => shared.badgeById(b.id)));
  assert.ok(w2.badges.fresh.length > 0);
  await okay("ana", "badges", "POST", { ids: w2.badges.fresh });
  assert.deepEqual((await wk("ana")).badges.fresh, []);
  assert.equal((await call("ana", "badges", "POST", { ids: ["nope-1"] })).status, 400);
  assert.ok(!(await seeProfile("cat", "ana")).badges?.length);
  await okay("ana", "social/profile", "PUT", { ...open, showBadges: true });
  assert.equal((await seeProfile("cat", "ana")).badges?.length, won.earned.length);
  const old = await okay("ana", "social/profile", "PUT", open).then(() => okay("ana", "social/profile"));
  assert.equal(old.profile.showBadges, true, "an older phone app doesn't switch badges off");

  /* ---- Leaderboard: only who joined, blocks hide, country is optional, nothing private ---- */
  const board = async (who: string, scope: string) => shared.boardResponseSchema.parse(await okay(who, "social/leaderboard", "GET", undefined, {}, `?scope=${scope}`));
  assert.equal((await board("ben", "global")).rows.length, 0);
  await okay("ana", "social/leaderboard", "PUT", { on: true, country: "SG" });
  await okay("ben", "social/leaderboard", "PUT", { on: true, country: null });
  assert.equal((await call("ben", "social/leaderboard", "PUT", { on: true, country: "XX" })).status, 400);
  assert.deepEqual((await board("ben", "global")).rows.map((r) => r.handle), ["ana", "ben"]);
  assert.ok(!(await board("ben", "friends")).rows.some((r) => r.handle === "ana"), "not followed, not a friend");
  await person("ben", "ana", "follow");
  assert.ok((await board("ben", "friends")).rows.some((r) => r.handle === "ana"));
  assert.deepEqual((await board("ana", "country")).rows.map((r) => r.handle), ["ana"]);
  assert.equal((await board("ben", "country")).rows.length, 0);
  const seenBoard = JSON.stringify((await call("ben", "social/leaderboard", "GET", undefined, {}, "?scope=global")).json);
  for (const secret of ["userId", "@example.test", "kcal", "calories", "weight"]) assert.ok(!seenBoard.includes(secret), `leaderboard leaks ${secret}`);
  await person("ana", "ben", "block");
  assert.deepEqual((await board("ben", "global")).rows.map((r) => r.handle), ["ben"]);
  await person("ana", "ben", "unblock");
  await okay("ana", "social/leaderboard", "PUT", { on: false, country: null });
  assert.ok(!(await board("ben", "global")).rows.some((r) => r.handle === "ana"));

  /* ---- Watch prompts ---- */
  const prompts = async () => shared.watchLinksResponseSchema.parse(await okay("ana", "watch-links")).prompts;
  assert.equal((await prompts()).length, 0, "walks are not asked about");
  await act("apple-gym1", ago(1), "18:00:00", "traditional_strength_training", "Strength Training");
  let ask = await prompts();
  assert.deepEqual([ask.length, ask[0].activity.activityId, ask[0].candidates.map((c) => [c.name, c.exercises, c.sets])], [1, "apple-gym1", [["Push Day", 2, 4]]]);
  await okay("ana", "watch-links", "POST", { action: "link", activityId: "apple-gym1", workoutId: push });
  assert.equal((await prompts()).length, 0);
  await refused(/already linked/, "ana", "watch-links", "POST", { action: "link", activityId: "apple-w1", workoutId: push });
  await refused(/not found/i, "ben", "watch-links", "POST", { action: "link", activityId: "apple-w1", workoutId: bens });
  await okay("ana", "watch-links", "POST", { action: "unlink", workoutId: push });
  assert.equal((await prompts()).length, 0, "taken apart on purpose: not asked again");
  // Nothing logged: asks what it was, and opens a workout for it.
  await act("apple-gym2", ago(4), "18:00:00", "traditional_strength_training", "Strength Training");
  ask = await prompts();
  assert.deepEqual([ask[0].activity.activityId, ask[0].candidates], ["apple-gym2", []]);
  const log = await okay("ana", "activities/[id]/workout", "POST", {}, { id: "apple-gym2" });
  const [lw] = await db.select().from(s.workouts).where(eq(s.workouts.id, log.id));
  assert.deepEqual([lw.date, lw.garminActivityId, lw.finishedAt], [ago(4), "apple-gym2", null]);
  assert.equal((await prompts()).length, 0);
  await db.delete(s.workouts).where(eq(s.workouts.id, log.id));
  assert.equal((await prompts()).length, 1);
  await okay("ana", "watch-links", "POST", { action: "dismiss", activityId: "apple-gym2" });
  assert.equal((await prompts()).length, 0);
  // Logged live while the watch ran: linked on finish without asking, but only for a real overlap.
  const { finishWorkout } = await import("@/lib/services/workouts");
  const now = shared.localDateMinutes(new Date(), TZ);
  const start = new Date(Date.now() - Math.min(30, now.minutes) * 60_000);
  const hh = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}:00`;
  const live = await gym("ana", today, "Live legs", { start, end: null });
  await act("apple-live", today, hh(Math.max(0, now.minutes - 25)), "traditional_strength_training", "Strength Training", 24);
  await okay("ana", "watch-links");
  await finishWorkout("ana", live);
  const [lv] = await db.select().from(s.workouts).where(eq(s.workouts.id, live));
  assert.equal(lv.garminActivityId, now.minutes >= 1 ? "apple-live" : lv.garminActivityId);

  /* ---- Recap: no weekly one; the year opens in December and holds more ---- */
  const { recapRange, buildRecap } = await import("@/lib/recap");
  const { recapCards, shareCards } = await import("@/lib/services/share-cards");
  assert.equal((await okay("ana", "recap", "GET", undefined, {}, "?p=week")).range.period, "month", "old apps asking for a week get the month");
  assert.deepEqual([shared.recapYear("2026-11-30"), shared.recapYear("2026-12-01"), shared.recapYear("2027-01-02")], [{ year: 2025, next: 2026 }, { year: 2026, next: null }, { year: 2026, next: 2027 }]);
  assert.equal(recapRange("year", "2026-06-01", "2026-06-01").label, "2025", "a link can't open the year early");
  for (let m = 1; m <= 12; m++)
    for (const d of [3, 5, 8, 12, 15, 19, 22]) {
      const date = `2024-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      await gym("ana", date, "Push Day", { start: new Date(`${date}T10:00:00Z`), end: new Date(`${date}T11:00:00Z`) });
      await db.insert(s.garminDaily).values({ userId: "ana", date, steps: 8000 + m * 200, sleepSeconds: 25000 + m * 100 });
    }
  const names = [{ date: "2024-03-03", name: "Rice bowl", calories: 700 }];
  (globalThis as { __smokeHeaders?: unknown }).__smokeHeaders = { "x-timezone": TZ, authorization: `Bearer ${tokens.ana}` };
  const month = await buildRecap("ana", recapRange("month", "2024-12-10"), "2024-12-10", names);
  const year = await buildRecap("ana", recapRange("year", "2024-12-31"), "2024-12-31", names);
  const [mc, yc] = [recapCards(month), recapCards(year)];
  assert.ok(mc.length >= 6, `month has ${mc.length}`);
  assert.ok(yc.length >= mc.length + 6, `year ${yc.length} vs month ${mc.length}`);
  assert.ok(year.extras.some((c) => c.id === "volume" && c.bars?.length === 12));
  assert.equal(new Set(yc.map((c) => c.id)).size, yc.length, "card ids are unique");

  /* ---- Share cards: own data only, and every template lays out inside the picture ---- */
  for (const q of ["?kind=streaks", `?kind=workout&id=${push}`, "?kind=activity&id=apple-run1", "?kind=recap&p=month", "?kind=recap&p=year"]) {
    const r = await call("ana", "share-cards", "GET", undefined, {}, q);
    if (r.status !== 200) assert.match(q, /recap/, `${q} ${JSON.stringify(r.json)}`);
    else shared.shareCardsResponseSchema.parse(r.json);
  }
  await refused(/Nothing to share/, "ben", "share-cards", "GET", undefined, {}, `?kind=workout&id=${push}`);
  await refused(/Nothing to share/, "ben", "share-cards", "GET", undefined, {}, "?kind=activity&id=apple-run1");
  const streaks = (await okay("ana", "share-cards", "GET", undefined, {}, "?kind=streaks")).cards;
  const workout = (await okay("ana", "share-cards", "GET", undefined, {}, `?kind=workout&id=${push}`)).cards;
  const long = shared.shareCardSchema.parse({ ...workout[0], id: "long", title: "Chest, shoulders and an unreasonable amount of triceps, supersets included", list: Array.from({ length: 14 }, (_, i) => ({ label: `Single-arm half-kneeling landmine press ${i}`, value: "102.5 kg × 12" })) });
  const cjk = shared.shareCardSchema.parse({ ...workout[0], id: "cjk", title: "臥推與肩推訓練日 💪", eyebrow: "週一" });
  const [mine] = shared.badgesResponseSchema.parse(await okay("ana", "badges")).earned;
  const badge = (await okay("ana", "share-cards", "GET", undefined, {}, `?kind=badge&id=${mine.id}`)).cards;
  assert.equal(badge[0].badge, mine.id);
  await refused(/Nothing to share/, "cat", "share-cards", "GET", undefined, {}, "?kind=badge&id=move-52");
  // The checklist: what is unticked is gone, extras come in, and your own text lands where you put it.
  {
    const c = shared.shareCardSchema.parse(workout[0]);
    const { options, start } = shared.shareOptions(c);
    const words = (show: string[] | null, texts: import("@legymdary/shared").ShareText[] = []) => shared.layoutShareCard(c, { ...shared.DEFAULT_DESIGN, show, texts });
    const all = (l: ReturnType<typeof words>) => l.nodes.flatMap((n) => (n.t === "text" ? [n.text] : [])).join(" ");
    const extra = options.find((o) => !start.includes(o.key))!;
    assert.ok(!all(words(null)).includes(extra.label.toLowerCase()) && all(words([extra.key])).toLowerCase().includes(extra.label.toLowerCase()));
    assert.ok(!all(words(["s0"])).includes(c.hero!.value));
    const l = words(null, [{ ...shared.newText("a"), text: "Rest days count too", x: 0.5, y: 0.5, block: true }, { ...shared.newText("b"), text: "x".repeat(60), x: 1, y: 1, size: 260 }]);
    assert.ok(all(l).includes("Rest"));
    assert.ok(l.boxes.every((b) => b.x >= 0 && b.y >= 0 && b.x + b.w <= l.w && b.y + b.h <= l.h), JSON.stringify(l.boxes));
    assert.ok(Math.abs(l.boxes[0].x + l.boxes[0].w / 2 - l.w / 2) < 2);
  }
  // Everything the watch measured can be picked, once each, under headings; the picture starts as before and holds six.
  {
    await db.insert(s.garminActivities).values({ userId: "ana", activityId: "991", date: "2023-05-04", startTimeLocal: "2023-05-04 19:38:00", name: "Strength", type: "strength_training", durationSec: 2804, calories: 232, avgHr: 106 });
    await db.insert(s.garminRaw).values({ userId: "ana", dataset: "activities", key: "991", date: "2023-05-04", payload: JSON.stringify({ activityName: "Strength", activityType: { typeKey: "strength_training" }, duration: 2804, movingDuration: 2200, startTimeLocal: "2023-05-04 19:38:00", calories: 232, averageHR: 106, maxHR: 152, hrTimeInZone_1: 1356, hrTimeInZone_2: 470, hrTimeInZone_3: 130, hrTimeInZone_4: 0, hrTimeInZone_5: 0, aerobicTrainingEffect: 1.6, anaerobicTrainingEffect: 0.8, activityTrainingLoad: 22, trainingEffectLabel: "AEROBIC_BASE", differenceBodyBattery: -4, moderateIntensityMinutes: 28, vigorousIntensityMinutes: 6, waterEstimated: 496 }) });
    const [c] = shared.shareCardsResponseSchema.parse(await shareCards("ana", { kind: "activity", id: "991", period: "month" }, today)).cards;
    const { options, start } = shared.shareOptions(c);
    const val = (l: string) => options.find((o) => o.label === l)?.value;
    assert.deepEqual([val("Highest heart rate"), val("Training load"), val("Body Battery"), val("Main benefit"), val("Endurance effect"), val("Zone 1, warm-up"), val("Zone 4, threshold")], ["152", "22", "−4", "Aerobic base", "1.6 / 5", "22:36", undefined]);
    assert.ok(options.length >= 20, `${options.length} options`);
    assert.equal(new Set(options.map((o) => o.label)).size, options.length, "no number is offered twice");
    assert.deepEqual(start, ["hero", "s0"]);
    const heads = shared.groupedOptions(options).map((g) => g.title);
    assert.equal(new Set(heads).size, heads.length);
    const nums = options.filter((o) => /^s\d/.test(o.key)).slice(0, shared.MAX_STATS);
    assert.equal(shared.statsTicked(["hero", "zones", ...nums.map((o) => o.key)]), 6);
    for (const template of Object.keys(shared.SHARE_TEMPLATES) as (keyof typeof shared.SHARE_TEMPLATES)[])
      for (const format of Object.keys(shared.SHARE_FORMATS) as (keyof typeof shared.SHARE_FORMATS)[]) {
        const l = shared.layoutShareCard(c, { ...shared.DEFAULT_DESIGN, template, format, show: ["hero", "zones", ...nums.map((o) => o.key)] });
        const text = l.nodes.flatMap((n) => (n.t === "text" ? [n.text] : []));
        for (const n of nums) assert.ok(text.includes(n.value), `${template} ${format} leaves out ${n.label}`);
        for (const n of l.nodes) if (n.t === "text") assert.ok(n.y <= l.h && n.y > 0, `${template} ${format} ${n.text}`);
      }
  }
  // Real-life comparisons: true to size, off until ticked, two at most, and on every design.
  {
    const say = (m: Parameters<typeof shared.comparisons>[0]) => shared.comparisons(m).map((x) => x.text);
    assert.equal(say({ volumeKg: 4162 })[0], "Lifted about the weight of an Asian elephant");
    assert.ok(say({ meters: 42195 }).includes("Covered about a marathon") && say({ meters: 1500, swim: true }).includes("Swam about 30 Olympic pool lengths"));
    assert.deepEqual(say({}), []);
    for (let v = 100; v < 60_000; v += 37) assert.ok(say({ volumeKg: v }).length, `${v} kg has a comparison`);
    for (const x of shared.comparisons({ volumeKg: 4162, heaviestKg: 69, meters: 5020, climbM: 640, topKmh: 52, minutes: 95, kcal: 900, watts: 180, avgHr: 140 })) assert.ok(shared.compareIcon(x.icon) && !/NaN|undefined/.test(x.text + x.note), x.text);
    const c = shared.shareCardSchema.parse(workout[0]);
    assert.ok(c.compare!.length, "a workout has comparisons");
    const { options, start } = shared.shareOptions(c);
    const keys = options.filter((o) => o.group === shared.COMPARE_GROUP).map((o) => o.key);
    assert.ok(keys.length && !start.some((k) => keys.includes(k)));
    assert.ok(shared.optionFull(["c0", "c1"], "c2") && !shared.optionFull(["c0", "c1"], "c1") && !shared.optionFull(["c0", "c1"], "s4"));
    const two = [{ icon: "elephant", text: "Lifted about the weight of 14 concert grand pianos", note: "" }, { icon: "heart", text: "About 13,300 heartbeats. A hummingbird does that in 11 minutes", note: "" }];
    const nums = options.filter((o) => /^s\d/.test(o.key)).slice(0, shared.MAX_STATS).map((o) => o.key);
    for (const card of [c, long])
      for (const template of Object.keys(shared.SHARE_TEMPLATES) as (keyof typeof shared.SHARE_TEMPLATES)[])
        for (const format of Object.keys(shared.SHARE_FORMATS) as (keyof typeof shared.SHARE_FORMATS)[])
          for (const type of Object.keys(shared.SHARE_TYPES) as (keyof typeof shared.SHARE_TYPES)[])
            for (const align of ["left", "center"] as const) {
              const l = shared.layoutShareCard({ ...card, compare: two }, { ...shared.DEFAULT_DESIGN, template, format, type, align, show: ["hero", "list", "c0", "c1", ...nums] });
              const at = `${card.id} ${template} ${format} ${type} ${align}`;
              assert.equal(l.nodes.filter((n) => n.t === "path" && n.box === 24).length, 2, `${at}: both pictures`);
              assert.ok(/hummingbird/i.test(l.nodes.flatMap((n) => (n.t === "text" ? [n.text] : [])).join(" ")), at);
              for (const n of l.nodes) if (n.t === "text") assert.ok(n.x >= 30 && n.x <= l.w - 30 && n.y >= 30 && n.y <= l.h - 24, `${at}: "${n.text}" ${Math.round(n.x)},${Math.round(n.y)}`);
            }
  }
  // The newest workout or activity is one tap from a picture, and older ones can be picked.
  {
    const got = await shareCards("ana", { kind: "latest", id: null, period: "month" }, today);
    const recent = got.recent!;
    assert.ok(recent.length > 1 && recent.length <= 20);
    assert.deepEqual(recent.map((r) => r.date), recent.map((r) => r.date).sort().reverse());
    assert.equal(got.id, recent[0].id);
    for (const r of recent.slice(0, 6)) assert.ok((await shareCards("ana", { kind: r.kind, id: r.id, period: "month" }, today)).cards.length, `${r.kind} ${r.id} opens`);
    const linked = (await db.select().from(s.workouts).where(eq(s.workouts.userId, "ana"))).map((w) => w.garminActivityId).filter(Boolean);
    assert.ok(!recent.some((r) => r.kind === "activity" && linked.includes(r.id)), "a linked pair is listed once");
    await assert.rejects(shareCards("new", { kind: "latest", id: null, period: "month" }, today));
  }

  // Each design places your images itself, and a change stays on that design.
  {
    const pics = [shared.newImage("i1", { w: 1200, h: 800 }), shared.newImage("i2", { w: 800, h: 1200 })];
    const on = (n: number, places?: import("../packages/shared/src/index").Places) => shared.arrange(workout[0], { ...shared.DEFAULT_DESIGN, ...shared.SHARE_PRESETS[n].set, palette: shared.SHARE_PRESETS[n].set.palette ?? "carbon", images: pics, texts: [shared.newText("t1")] } as import("../packages/shared/src/index").ShareDesign, places);
    const spots = new Set(shared.SHARE_PRESETS.map((_, n) => JSON.stringify(on(n).images.map((i) => [i.x, i.y, i.size]))));
    assert.ok(spots.size > 3, `designs differ (${spots.size})`);
    const moved = on(0, { i1: { x: 0.2, y: 0.9, size: 0.3, tilt: 20, z: 5 } });
    assert.deepEqual(moved.images.map((i) => i.id), ["i2", "i1"]);
    assert.equal(moved.images[1].tilt, 20);
    assert.equal(pics[0].tilt, 0);

    // Fingers: a pinch doubles, a quarter turn tilts, a corner pulls, a swipe beside it changes design.
    const design = on(0, { i1: { x: 0.5, y: 0.5, size: 0.3 } });
    const layout = shared.layoutShareCard(workout[0], design);
    const calls: { id: string; to: import("../packages/shared/src/index").Spot }[] = [];
    let picked: string | null = null;
    let swiped = 0;
    const g = shared.stickerGesture(() => ({ layout, design, picked, background: false, scale: 3 }), { pick: (id) => (picked = id), item: (id, to) => calls.push({ id, to }), background: () => {}, swipe: (by) => (swiped = by) });
    const [cx, cy] = [layout.w / 2, layout.h / 2];
    g.down([{ x: cx, y: cy }]);
    assert.equal(picked, "i1");
    g.down([{ x: cx - 50, y: cy }, { x: cx + 50, y: cy }]);
    g.move([{ x: cx, y: cy - 100 }, { x: cx, y: cy + 100 }]);
    let to = calls.at(-1)!.to;
    assert.ok(Math.abs(to.size - 0.6) < 0.001 && to.tilt === 90 && Math.abs(to.x - 0.5) < 0.001);
    g.down([]);
    const b = layout.boxes.find((x) => x.id === "i1")!;
    g.down([{ x: b.x + b.w, y: b.y + b.h }]);
    g.move([{ x: b.x + b.w * 1.25, y: b.y + b.h * 1.25 }]);
    to = calls.at(-1)!.to;
    assert.ok(Math.abs(to.size - 0.45) < 0.001 && to.tilt === 0 && to.x === 0.5);
    g.down([]);
    const empty = Array.from({ length: 60 }, (_, i) => ({ x: 20, y: i * 30 })).find((p) => !shared.hitBox(layout.boxes, p, 30))!;
    g.down([empty]);
    g.move([{ x: empty.x - 200, y: empty.y }]);
    g.down([]);
    assert.equal(swiped, 1);
    assert.equal(picked, null);
  }

  // Your own images: in proportion, under your text, tilted with their handle, on every design.
  {
    const pic = shared.newImage("i1", { w: 1200, h: 800 });
    const texts = [{ ...shared.newText("a"), text: "On top" }];
    for (const { set } of shared.SHARE_PRESETS)
      for (const shape of Object.keys(shared.IMAGE_SHAPES) as (keyof typeof shared.IMAGE_SHAPES)[]) {
        const l = shared.layoutShareCard(workout[0], { ...shared.DEFAULT_DESIGN, ...set, palette: "carbon", texts, images: [{ ...pic, shape, tilt: 12, x: 0.25, y: 0.5 }] });
        const at = l.nodes.findIndex((n) => n.t === "photo" && n.src === "i1");
        const n = l.nodes[at] as Extract<import("@legymdary/shared").ShareNode, { t: "photo" }>;
        assert.ok(at > 0 && at < l.nodes.findIndex((x) => x.t === "text" && x.text === "On top"));
        assert.ok(Math.abs(n.iw / n.ih - 1.5) < 0.001 && n.ix <= n.x + 0.01 && n.ix + n.iw >= n.x + n.w - 0.01, "never stretched, always fills its shape");
        assert.equal(n.turn?.[0], 12);
        assert.deepEqual([l.boxes[0].id, l.boxes[0].tilt, l.boxes[1].id], ["i1", 12, "a"]);
        assert.ok(Math.abs(l.boxes[0].x + l.boxes[0].w / 2 - l.w * 0.25) < 1);
      }
  }
  // Someone new gets the club, never a row of zeros.
  {
    const { getWeek } = await import("@/lib/services/week");
    await db.insert(s.users).values({ id: "new", email: "new@test.local" });
    const w = await getWeek("new", today);
    assert.deepEqual(w.badges.fresh, ["club-1"]);
    const cards = (await shareCards("new", { kind: "streaks", id: null, period: "month" }, today)).cards;
    assert.deepEqual(cards.map((c) => [c.id, c.badge]), [["club", "club-1"]]);
    assert.ok(won.earned.some((b) => b.id === "club-1"), "people from before get it too");
    assert.ok(!streaks.some((c: { id: string }) => c.id === "club"), "past the first goal week it is only on the badge");
    await db.delete(s.users).where(eq(s.users.id, "new"));
  }
  // Every kind of workout an app can send gets the design drawn for it.
  {
    assert.equal(shared.shareCardSchema.parse(workout[0]).sport, "strength");
    const [first, ...rest] = shared.presetsFor(workout[0]);
    assert.deepEqual([first.label, rest.length], ["Strength", shared.SHARE_PRESETS.length]);
    assert.equal(shared.presetsFor(yc[0]), shared.SHARE_PRESETS);
    const is: Record<string, string> = {
      swimming: "lap_swimming swimming water_fitness", openwater: "open_water_swimming", pickleball: "pickleball", padel: "padel paddle_tennis", tennis: "tennis tennis_v2", tabletennis: "table_tennis", badminton: "badminton", squash: "squash racquetball", basketball: "basketball",
      americanfootball: "american_football football_american", rugby: "rugby australian_football football_australian", soccer: "soccer", baseball: "baseball softball", cricket: "cricket", volleyball: "volleyball beach_volleyball", handball: "handball", lacrosse: "lacrosse", hockey: "hockey ice_hockey roller_hockey", curling: "curling", golf: "golf", bowling: "bowling",
      boxing: "boxing", kickboxing: "kickboxing", wrestling: "wrestling", fencing: "fencing", martialarts: "martial_arts mixed_martial_arts", taichi: "tai_chi", breathing: "breathwork guided_breathing mind_and_body meditation", pilates: "pilates", barre: "barre", yoga: "yoga", stretching: "flexibility cooldown preparation_and_recovery stretching", gymnastics: "gymnastics calisthenics", dance: "dance social_dance cardio_dance dancing dance_inspired_training",
      climbing: "climbing rock_climbing indoor_climbing bouldering mountaineering", stairs: "stairs stair_climbing floor_climbing step_training", elliptical: "elliptical", jumprope: "jump_rope", hiit: "hiit high_intensity_interval_training mixed_metabolic_cardio_training boot_camp", functional: "functional_strength_training core_training cross_training exercise_class", strength: "strength_training traditional_strength_training weightlifting",
      cycling: "cycling road_biking e_bike_fitness biking", mountainbiking: "mountain_biking gravel_cycling bmx", indoorcycling: "indoor_cycling biking_stationary virtual_ride hand_cycling", motorsport: "motorcycling motor_sports", equestrian: "equestrian_sports horseback_riding", rowing: "rowing indoor_rowing rowing_machine", paddling: "paddling paddle_sports kayaking stand_up_paddleboarding", sailing: "sailing", surfing: "surfing surfing_sports kiteboarding windsurfing", waterpolo: "water_polo", watersports: "water_sports", diving: "underwater_diving scuba_diving",
      skiing: "skiing downhill_skiing resort_skiing snow_sports", crosscountryski: "cross_country_skiing backcountry_skiing", snowboarding: "snowboarding", snowshoeing: "snowshoeing", skating: "ice_skating", rollerskating: "skating_sports inline_skating skating", frisbee: "disc_sports disc_golf frisbee_disc", archery: "archery hunting", fishing: "fishing", paragliding: "paragliding", wheelchair: "wheelchair wheelchair_walk_pace wheelchair_run_pace", gaming: "fitness_gaming play",
      running: "running street_running", treadmill: "treadmill_running", trailrunning: "trail_running", trackandfield: "track_and_field", triathlon: "swim_bike_run multi_sport transition", walking: "walking casual_walking", hiking: "hiking", cardio: "cardio mixed_cardio indoor_cardio", housework: "gardening house_work", other: "other",
    };
    for (const [key, types] of Object.entries(is)) for (const t of types.split(" ")) assert.equal(shared.sportOf(t), key, t);
    assert.deepEqual(shared.SPORT_KEYS.filter((k) => !(k in is)), [], "every sport is reached by some type");
    assert.equal(shared.sportOf("other", "Pickleball with Sam"), "pickleball");
    assert.equal(shared.sportOf("Pickup skills"), "other");
    assert.equal(new Set(shared.SPORT_KEYS.map((k) => shared.SPORTS[k].label)).size, shared.SPORT_KEYS.length);
    // The illustrations belong to a sport, and other colours leave none of their own behind.
    for (const [key, art] of Object.entries(shared.SPORT_ART)) {
      assert.ok(shared.isSport(key) && art.length > 20 && art[0].place, key);
      const own = shared.sportScene(key, shared.SPORTS[key].c, 1080, 1000, false);
      const tinted = shared.sportScene(key, shared.SPORTS[key].c, 1080, 1000, false, ["#0a0a0a", "#8a8a8a", "#f0f0f0"]);
      assert.equal(own.length, tinted.length);
      for (const n of tinted) if (n.t === "path" && n.fill !== "none") assert.ok(/^#(..)\1\1$/.test(n.fill), `${key}: ${n.fill}`);
    }
    for (const sport of shared.SPORT_KEYS)
      for (const format of Object.keys(shared.SHARE_FORMATS) as (keyof typeof shared.SHARE_FORMATS)[]) {
        const l = shared.layoutShareCard({ ...workout[0], sport }, { ...shared.DEFAULT_DESIGN, ...shared.lookOf(shared.presetsFor({ ...workout[0], sport })[0], workout[0]), format });
        const pic = shared.arrange({ ...workout[0], sport }, { ...shared.DEFAULT_DESIGN, template: "sport", format, sport, images: [shared.newImage("i1", { w: 1200, h: 800 })] });
        if (format === "story") {
          const placed = shared.layoutShareCard({ ...workout[0], sport }, pic).boxes[0];
          assert.ok(l.nodes.every((n) => n.t !== "text" || n.y - n.size > placed.y + placed.h - 30), `${sport}: an added image stays off the words`);
        }
        for (const n of l.nodes) {
          if (n.t === "path") assert.ok(!/NaN|undefined|e-/.test(n.d), `${sport} ${format}: ${n.d}`);
          if (n.t === "text") assert.ok(n.x >= 30 && n.x <= l.w - 30 && n.y >= 30 && n.y <= l.h - 24, `${sport} ${format}: ${n.text}`);
        }
      }
  }
  assert.ok(shared.SHARE_PRESETS.length >= 10);
  const full = { ...workout[0], id: "all", more: undefined, stats: [...workout[0].stats, ...(workout[0].more ?? [])] };
  let laid = 0;
  for (const card of [...yc, ...streaks, ...workout, ...badge, full, long, cjk])
    for (const template of Object.keys(shared.SHARE_TEMPLATES) as (keyof typeof shared.SHARE_TEMPLATES)[])
      for (const format of Object.keys(shared.SHARE_FORMATS) as (keyof typeof shared.SHARE_FORMATS)[])
        for (const type of Object.keys(shared.SHARE_TYPES) as (keyof typeof shared.SHARE_TYPES)[])
          for (const align of ["left", "center"] as const) {
            const l = shared.layoutShareCard(card, { ...shared.DEFAULT_DESIGN, template, format, type, align, handle: "ana.lifts" });
            laid++;
            for (const n of l.nodes) {
              if (n.t !== "text") continue;
              const at = `${card.id} ${template} ${format} ${type} ${align}: "${n.text}" at ${Math.round(n.x)},${Math.round(n.y)}`;
              assert.ok(Number.isFinite(n.x) && Number.isFinite(n.y) && n.size > 8, at);
              assert.ok(n.x >= 30 && n.x <= l.w - 30 && n.y >= 30 && n.y <= l.h - 24, `outside the picture: ${at}`);
            }
          }
  console.log(`laid out ${laid} share images from ${yc.length} year cards (${mc.length} for a month)`);

  /* ---- Starter workouts: seeding twice adds them once, the account is not a suggestion, and they start like any other ---- */
  const starter = await import("@/db/starter-workouts");
  const built = [...new Map(starter.STARTER_WORKOUTS.flatMap((w) => w.items.map((i) => [i[0], { name: i[0], muscleGroup: "Any", equipment: "Any" }]))).values()].filter((e) => e.name !== "Barbell Bench Press");
  await db.insert(s.exercises).values(built);
  await starter.seedStarterWorkouts(db);
  await starter.seedStarterWorkouts(db);
  const ready = (await lib("cat")).filter((w) => w.author.handle === "oneup");
  assert.equal(ready.length, starter.STARTER_WORKOUTS.length);
  assert.ok(ready.every((w) => w.likes === 0 && w.exercises.length >= 4));
  const find = async (q: string) => (await okay("cat", "social/people", "GET", undefined, {}, `?q=${q}`)).people.map((p: { handle: string }) => p.handle);
  assert.ok(!(await find("")).includes("oneup") && (await find("oneup")).includes("oneup"));
  await okay("cat", "social/workouts/[id]/start", "POST", {}, { id: String(ready[0].id) });
  const invite = shared.shareCardsResponseSchema.parse(await okay("cat", "share-cards", "GET", undefined, {}, "?kind=invite"));
  assert.ok(invite.cards.length && invite.cards.every((c) => c.hero?.value === `@${invite.handle}`));
  await db.delete(s.users).where(eq(s.users.id, starter.STARTER_USER_ID));

  /* ---- Leaving takes the social side and leaves the training ---- */
  await okay("ana", "social/profile", "DELETE");
  assert.equal((await okay("ana", "social/profile")).profile, null);
  assert.equal((await feed("cat", "everyone")).length, 0);
  assert.deepEqual((await lib("ben")).map((w) => w.title), ["Quick one"]);
  assert.ok((await db.$count(s.workouts, eq(s.workouts.userId, "ana"))) > 80);
  console.log("social API: all checks passed");
}

main().then(
  () => process.exit(0),
  (e) => {
    console.error(e);
    process.exit(1);
  },
);
