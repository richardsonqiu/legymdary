/**
 * GET /api/v1/prs against a THROWAWAY local SQLite file seeded with messy data, the phone's schema parse,
 * the date guard, and the client's request timeout. The route must match the old read-every-set reduction.
 * Set PRS_BENCH_SETS=200000 to time a large history.
 *
 *   npx.cmd tsx --import ./scripts/api-smoke-preload.mjs scripts/test-prs-api.ts
 */
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const dir = mkdtempSync(join(tmpdir(), "legymdary-prs-"));
process.env.DATABASE_URL = `file:${join(dir, "prs.db").replace(/\\/g, "/")}`;
process.env.DATABASE_AUTH_TOKEN = "";
process.env.AUTH_SECRET ||= "smoke-test-secret";

async function main() {
  if (!process.env.DATABASE_URL?.startsWith("file:")) throw new Error("refusing: not a local file DB");
  const { db } = await import("@/db");
  const schema = await import("@/db/schema");
  const { migrate } = await import("drizzle-orm/libsql/migrator");
  await migrate(db, { migrationsFolder: "./drizzle" });
  const { prsResponseSchema, formatMedium, formatMediumSafe, kg, createApiClient, ApiClientError } = await import("../packages/shared/src/index");

  const userId = "prs-user";
  await db.insert(schema.users).values({ id: userId, email: "prs@example.com", name: "Prs" });
  const names = ["Bench Press", "Squat", "Pull-up (bodyweight)", "Plank (time)", "\u00dcn\u00efc\u00f6d\u00e9 \u{1F4AA} curl", "x".repeat(300), 'Row\n"quoted" <b>'];
  const exIds: number[] = [];
  for (const n of names) {
    const [e] = await db.insert(schema.exercises).values({ name: n, muscleGroup: "Back", equipment: "Bodyweight" }).returning();
    exIds.push(e.id);
  }
  const sets = [
    { reps: 8, weight: 60.25 },
    { reps: 0, weight: 0 }, // time-only / skipped
    { reps: 15, weight: 0 }, // bodyweight reps
    { reps: 5, weight: -20 }, // assisted
    { reps: 1, weight: 100.5 },
    { reps: 12, weight: 1e9 }, // absurd typo
  ];
  const bench = Number(process.env.PRS_BENCH_SETS) || 0;
  const workoutCount = bench ? Math.ceil(bench / (exIds.length * sets.length)) : 400;
  for (let i = 0; i < workoutCount; i++) {
    const day = new Date(Date.UTC(2021, 0, 1) + (i % 1800) * 86_400_000).toISOString().slice(0, 10);
    // Every 5th workout is a watch-linked one (Garmin activity id), like the owner's.
    const [w] = await db.insert(schema.workouts).values({ userId, name: `W${i}`, date: day, garminActivityId: i % 5 === 0 ? `g${i}` : null }).returning();
    const wes = await db.insert(schema.workoutExercises).values(exIds.map((exerciseId, position) => ({ workoutId: w.id, exerciseId, position }))).returning();
    await db.insert(schema.sets).values(wes.flatMap((we) => sets.map((s, p) => ({ workoutExerciseId: we.id, ...s, weight: s.weight === 60.25 ? 60.25 + (i % 7) : s.weight, position: p, isWarmup: p === 0 }))));
  }

  const { createApiToken } = await import("@/lib/api-token");
  const { token } = await createApiToken(userId, "prs");
  const h = { "x-timezone": "Asia/Singapore", authorization: `Bearer ${token}` };
  (globalThis as { __smokeHeaders?: unknown }).__smokeHeaders = h;
  const { GET } = (await import("@/app/api/v1/prs/route")) as { GET: (r: Request, c: never) => Promise<Response> };
  const t0 = Date.now();
  const res = await GET(new Request("http://localhost/api/v1/prs", { headers: h }), {} as never);
  const ms = Date.now() - t0;
  const json = await res.json();
  const nSets = workoutCount * exIds.length * sets.length;
  console.log(`status ${res.status}, ${nSets} sets, ${ms} ms, ${JSON.stringify(json).length} bytes`);
  assert.equal(res.status, 200);
  if (bench) return;

  // The route must agree with the old way: read every non-warmup set, keep the best e1rm per exercise.
  const { and, eq } = await import("drizzle-orm");
  const { estimate1RM } = await import("../packages/shared/src/index");
  const all = await db
    .select({ exerciseId: schema.workoutExercises.exerciseId, reps: schema.sets.reps, weight: schema.sets.weight })
    .from(schema.sets)
    .innerJoin(schema.workoutExercises, eq(schema.sets.workoutExerciseId, schema.workoutExercises.id))
    .innerJoin(schema.workouts, eq(schema.workoutExercises.workoutId, schema.workouts.id))
    .where(and(eq(schema.sets.isWarmup, false), eq(schema.workouts.userId, userId)));
  const legacy = new Map<number, { e1rm: number; weight: number; reps: number }>();
  for (const r of all) {
    const e1rm = estimate1RM(r.weight, r.reps);
    if (e1rm > 0 && e1rm > (legacy.get(r.exerciseId)?.e1rm ?? 0)) legacy.set(r.exerciseId, { e1rm, weight: r.weight, reps: r.reps });
  }
  const got = (json as { prs: { exerciseId: number; e1rm: number; weight: number; reps: number }[] }).prs;
  assert.equal(got.length, legacy.size, "one row per exercise that has a scorable set");
  for (const p of got) assert.deepEqual({ e1rm: p.e1rm, weight: p.weight, reps: p.reps }, legacy.get(p.exerciseId), `best set of exercise ${p.exerciseId}`);
  assert.ok(got.every((p, i) => i === 0 || got[i - 1].e1rm >= p.e1rm), "best first");

  const parsed = prsResponseSchema.safeParse(json);
  assert.ok(parsed.success, "schema parse");
  for (const p of parsed.data.prs) assert.doesNotThrow(() => `${kg(p.weight)} ${p.reps} ${kg(p.e1rm)}`, `row ${p.exerciseName.slice(0, 20)}`);

  // One bad date among good rows: only that row falls back to its stored text, the rest format normally.
  const rows = [...parsed.data.prs.slice(0, 3).map((p) => p.date), "14/03/2026", ""];
  assert.throws(() => formatMedium("14/03/2026"));
  assert.deepEqual(rows.map(formatMediumSafe).slice(3), ["14/03/2026", "no date"]);
  assert.equal(formatMediumSafe(rows[0]), formatMedium(rows[0]));

  // Zod failure: names the path, code and expected/received type, never the value.
  const secret = "SECRET-VALUE-123";
  const bad = createApiClient({
    baseUrl: "http://x",
    getToken: () => token,
    timeZone: () => "UTC",
    fetch: async () => ({ status: 200, ok: true, json: async () => ({ prs: [{ exerciseId: 1, exerciseName: secret, weight: null }] }) }),
  });
  const err = await bad.prs().then(() => null, (e: unknown) => e);
  assert.ok(err instanceof ApiClientError);
  console.log(err.message);
  assert.match(err.message, /prs\.0\./);
  assert.match(err.message, /invalid_type/);
  assert.ok(!err.message.includes(secret));

  // A request that never answers rejects with a message the Retry screen shows. A slow route gets the long deadline.
  const hang = createApiClient({ baseUrl: "http://x", getToken: () => token, timeZone: () => "UTC", fetch: () => new Promise(() => {}) });
  const realSetTimeout = globalThis.setTimeout;
  const waits: number[] = [];
  globalThis.setTimeout = ((fn: () => void, wait?: number) => (waits.push(wait ?? 0), realSetTimeout(fn, 0))) as typeof setTimeout;
  const t1 = await hang.prs().then(() => null, (e: unknown) => e);
  const t2 = await hang.analyzeMeal({ text: "x" } as never).then(() => null, (e: unknown) => e);
  await hang.connectGarmin("k").then(() => null, () => null); // POST /garmin gets the long deadline too
  globalThis.setTimeout = realSetTimeout;
  assert.ok(t1 instanceof ApiClientError && /took too long/.test(t1.message), "timeout message");
  assert.ok(t2 instanceof ApiClientError && /took too long/.test(t2.message), "timeout message (slow route)");
  assert.deepEqual(waits, [20_000, 120_000, 120_000]);
  assert.match(t1.message, /Try again/);
  assert.match(t2.message, /may have been saved/, "a timed-out write warns it may be saved");
  console.log("ok");
}

main().catch((e) => {
  console.error("FAIL", e);
  process.exit(1);
});
