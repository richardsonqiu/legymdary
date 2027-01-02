/**
 * Consent, the AI switch, what the AI may see of Oura data, and deleting an account, over the real
 * /api/v1 handlers with a THROWAWAY database.
 *
 *   npm run test:account
 */
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.DATABASE_URL = `file:${join(mkdtempSync(join(tmpdir(), "legymdary-account-")), "e2e.db")}`;
process.env.DATABASE_AUTH_TOKEN = "";
process.env.AUTH_SECRET ||= "e2e-test-secret";
delete process.env.ANTHROPIC_API_KEY;

type Handler = (req: Request, ctx: never) => Promise<Response>;

async function main() {
  const { db } = await import("@/db");
  const s = await import("@/db/schema");
  const { AI_OFF, LEGAL_VERSION, todayStr } = await import("@legymdary/shared");
  const { migrate } = await import("drizzle-orm/libsql/migrator");
  const { is, sql } = await import("drizzle-orm");
  const { SQLiteTable, getTableConfig } = await import("drizzle-orm/sqlite-core");
  await migrate(db, { migrationsFolder: "./drizzle" });

  async function call(token: string | null, route: string, method: string, body?: unknown) {
    const h: Record<string, string> = { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) };
    (globalThis as { __smokeHeaders?: unknown }).__smokeHeaders = h;
    const mod = (await import(`@/app/api/v1/${route}/route`)) as Record<string, Handler>;
    const res = await mod[method](new Request("http://localhost/x", { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) }), { params: Promise.resolve({}) } as never);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return { status: res.status, json: (await res.json()) as any };
  }
  const signUp = async (email: string, terms?: string) => (await call(null, "auth/signup", "POST", { email, password: "testpass123", terms })).json as { token: string; user: { id: string } };

  /* ---- Consent ---- */
  const ana = await signUp("ana@example.test", LEGAL_VERSION);
  const ben = await signUp("ben@example.test"); // an older phone app
  assert.deepEqual((await call(ana.token, "me", "GET")).json.consent, { terms: true, health: false, ai: null, share: false, version: LEGAL_VERSION });
  assert.deepEqual((await call(ben.token, "me", "GET")).json.consent, { terms: false, health: false, ai: null, share: false, version: LEGAL_VERSION });
  assert.equal((await call(ben.token, "me/consent", "POST", { terms: "1999-01-01" })).json.terms, false, "an old version is not agreement");
  assert.deepEqual((await call(ana.token, "me/consent", "POST", { health: true, ai: false })).json, { terms: true, health: true, ai: false, share: false, version: LEGAL_VERSION });

  /* ---- Anonymous stats: off until a yes, 18 and over, for a year, and never part of agreeing to the rest ---- */
  const share = async (v?: boolean) => (v === undefined ? await call(ana.token, "me", "GET").then((r) => r.json.consent.share) : (await call(ana.token, "me/consent", "POST", { share: v })).json.share);
  assert.equal(await share(true), true);
  await call(ana.token, "me/consent", "POST", { terms: LEGAL_VERSION, health: true });
  assert.equal(await share(), true, "agreeing again to the rest leaves it alone");
  await db.update(s.consents).set({ shareAt: new Date(Date.now() - 366 * 86_400_000) });
  assert.equal(await share(), false, "a yes runs out after a year");
  assert.equal(await share(false), false);
  await db.insert(s.goals).values({ userId: ana.user.id, birthYear: new Date().getFullYear() - 17 });
  assert.match((await call(ana.token, "me/consent", "POST", { share: true })).json.error, /18 and over/);
  assert.equal(await share(), false);
  const all = await call(ana.token, "me/consent", "POST", { terms: LEGAL_VERSION, health: true, ai: true, share: true });
  assert.deepEqual([all.status, all.json.health, all.json.share], [200, true, false], "agree to all keeps the rest when too young to share");
  await call(ana.token, "me/consent", "POST", { ai: false });
  await db.delete(s.goals);

  /* ---- AI off means no request leaves ---- */
  const analyze = (t: string) => call(t, "meals/analyze", "POST", { image: null, hint: "chicken rice" });
  assert.equal((await analyze(ana.token)).json.error, AI_OFF);
  assert.equal((await call(ana.token, "insights/report", "POST", { date: todayStr() })).json.error, AI_OFF);
  assert.notEqual((await analyze(ben.token)).json.error, AI_OFF, "never asked still works, for older apps");
  await call(ana.token, "me/consent", "POST", { ai: true });
  assert.notEqual((await analyze(ana.token)).json.error, AI_OFF);

  /* ---- Oura data never reaches the AI ---- */
  const { cardForAi } = await import("@/lib/analysis/report");
  const { buildAnalysis } = await import("@/lib/analysis/service");
  const today = todayStr();
  await db.insert(s.garminDaily).values({ userId: ana.user.id, date: today, sleepSeconds: 27_000, sleepScore: 81, restingHr: 51, steps: 9123, totalKcal: 2345 });
  await db.insert(s.meals).values({ userId: ana.user.id, date: today, mealType: "lunch", name: "Rice", calories: 700, protein: 40, carbs: 80, fat: 20 });
  const { card } = await buildAnalysis(ana.user.id, today);
  assert.equal(await cardForAi(ana.user.id, card), card, "no ring: the card is untouched");
  await db.insert(s.sourceDaily).values({ userId: ana.user.id, date: today, source: "oura", sleepSeconds: 27_000 });
  const safe = await cardForAi(ana.user.id, card);
  assert.equal(safe.readiness, null);
  assert.ok(Object.values(safe.lastNight).every((v) => v === null));
  assert.equal(safe.yesterday.steps, null);
  assert.deepEqual([safe.trends7d.sleepHours, safe.trends7d.hrv, safe.trends7d.steps, safe.load, safe.patterns, safe.flags], [null, null, null, null, [], []]);
  assert.equal(safe.yesterday.eatenKcal, card.yesterday.eatenKcal);

  /* ---- Garmin and Oura are switched off: no connecting, keys gone, history kept ---- */
  await db.insert(s.garminConnections).values({ userId: ana.user.id, apiKeyEnc: "x", keyHint: "abcd", status: "ok" } as typeof s.garminConnections.$inferInsert);
  await db.insert(s.ouraConnections).values({ userId: ana.user.id, accessTokenEnc: "x", refreshTokenEnc: "x", expiresAt: new Date(), scopes: "" } as typeof s.ouraConnections.$inferInsert);
  assert.match((await call(ana.token, "garmin", "POST", { apiKey: "a".repeat(40) })).json.error, /has ended/);
  assert.equal((await call(ana.token, "garmin/sync", "POST", {})).json.ok, false);
  const links = (await call(ana.token, "connections", "GET")).json;
  assert.deepEqual([links.garmin, links.oura, links.paused], [null, false, ["oura"]]);
  const { execFileSync } = await import("node:child_process");
  const retire = (env: object) => execFileSync("npx", ["tsx", "scripts/retire-connections.ts"], { env: { ...process.env, ...env } });
  retire({ VERCEL: "1", VERCEL_ENV: "preview" });
  assert.equal((await db.select().from(s.garminConnections)).length, 1, "a preview build deletes nothing");
  retire({ VERCEL: "1", VERCEL_ENV: "production" });
  assert.equal((await db.select().from(s.garminConnections)).length + (await db.select().from(s.ouraConnections)).length, 0);
  assert.equal((await db.select().from(s.sourceDaily)).length, 1, "the history stays");

  /* ---- Deleting: something in every table, for both, then one leaves ---- */
  const a = ana.user.id;
  const b = ben.user.id;
  for (const [me, other] of [[a, b], [b, a]]) {
    const [ex] = await db.insert(s.exercises).values({ name: `Own ${me}`, muscleGroup: "Back", equipment: "Cable", isCustom: true, userId: me }).returning();
    const [w] = await db.insert(s.workouts).values({ userId: me, name: "Push", date: today }).returning();
    const [we] = await db.insert(s.workoutExercises).values({ workoutId: w.id, exerciseId: ex.id, position: 0 }).returning();
    await db.insert(s.sets).values({ workoutExerciseId: we.id, position: 0, reps: 5, weight: 50 });
    const [t] = await db.insert(s.templates).values({ userId: me, name: "Mine" }).returning();
    await db.insert(s.templateExercises).values({ templateId: t.id, exerciseId: ex.id, position: 0 } as typeof s.templateExercises.$inferInsert);
    await db.insert(s.profiles).values({ userId: me, handle: `h_${me.slice(0, 8).replace(/-/g, "")}`, displayName: "X" });
    await db.insert(s.follows).values({ followerId: me, followeeId: other, status: "accepted" });
    await db.insert(s.blocks).values({ blockerId: me, blockedId: other });
    await db.insert(s.feedLikes).values({ userId: me, ownerId: other, itemKey: "w:1" });
    const [sw] = await db.insert(s.sharedWorkouts).values({ userId: me, title: "T" }).returning();
    await db.insert(s.sharedWorkoutExercises).values({ sharedWorkoutId: sw.id, name: "Row", muscleGroup: "Back", equipment: "Cable", sets: 3, reps: "8" });
    await db.insert(s.sharedWorkoutLikes).values({ sharedWorkoutId: sw.id, userId: other });
    await db.insert(s.reports).values({ reporterId: me, kind: "profile", targetId: other });
    await db.insert(s.badges).values({ userId: me, badgeId: "club-1", earnedOn: today });
    await db.insert(s.bodyStats).values({ userId: me, date: today, weight: 70 });
    await db.insert(s.rateLimits).values({ key: `test:${me}`, windowStart: 1, count: 1 });
  }
  await call(ana.token, "me/consent", "POST", { health: true });

  assert.equal((await call(ana.token, "me", "DELETE", { confirm: "yes" })).status, 400, "needs the word");
  assert.equal((await call(ana.token, "me", "GET")).status, 200);
  assert.equal((await call(ana.token, "me", "DELETE", { confirm: "DELETE" })).status, 200);
  assert.equal((await call(ana.token, "me", "GET")).status, 401, "the phone is signed out");

  let bens = 0;
  for (const t of Object.values(s) as unknown[]) {
    if (!is(t, SQLiteTable)) continue;
    const { name } = getTableConfig(t);
    const rows = JSON.stringify(await db.all(sql.raw(`select * from "${name}"`)));
    assert.ok(!rows.includes(a) && !rows.includes("ana@example.test"), `${name} still mentions the deleted account: ${rows.slice(0, 300)}`);
    if (rows.includes(b)) bens++;
  }
  // Rows that name no user: only Ben's are left.
  for (const [t, n] of [["sets", 1], ["workout_exercises", 1], ["template_exercises", 1], ["shared_workout_exercises", 1], ["shared_workout_likes", 0], ["workouts", 1]] as const) {
    const [r] = (await db.all(sql.raw(`select count(*) as n from "${t}"`))) as { n: number }[];
    assert.equal(r.n, n, t);
  }
  assert.ok(bens > 8, "the other account is untouched");
  assert.equal((await call(ben.token, "me", "GET")).status, 200);
  assert.ok((await signUp("ana@example.test", LEGAL_VERSION)).token, "the email can be used again");
  console.log("account: all checks passed");
}

void main().then(() => process.exit(0), (e) => {
  console.error(e);
  process.exit(1);
});
