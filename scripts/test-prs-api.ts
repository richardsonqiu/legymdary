/**
 * GET /api/v1/prs against a THROWAWAY local SQLite file seeded with messy, large data,
 * then the phone's schema parse and the row formatting the PRs screen does.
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
  const { prsResponseSchema, formatMedium, kg } = await import("../packages/shared/src/index");


  const userId = "prs-user";
  await db.insert(schema.users).values({ id: userId, email: "prs@example.com", name: "Prs" });
  const names = ["Bench Press", "Squat", "Pull-up (bodyweight)", "Plank (time)", "Ünïcödé 💪 curl", "x".repeat(300), "Row\n\"quoted\" <b>"];
  const exIds: number[] = [];
  for (const n of names) {
    const [e] = await db.insert(schema.exercises).values({ name: n, muscleGroup: "Back", equipment: "Bodyweight" }).returning();
    exIds.push(e.id);
  }
  const dates = ["2026-01-05", "2026-02-10T09:30:00Z", "2026-03-15", "14/03/2026"];
  for (let i = 0; i < 400; i++) {
    const [w] = await db.insert(schema.workouts).values({ userId, name: `W${i}`, date: dates[i % 4] }).returning();
    for (const [k, exId] of exIds.entries()) {
      const [we] = await db.insert(schema.workoutExercises).values({ workoutId: w.id, exerciseId: exId, position: k }).returning();
      const sets = [
        { reps: 8, weight: 60.25 + (i % 7) },
        { reps: 0, weight: 0 }, // time-only / skipped
        { reps: 15, weight: 0 }, // bodyweight reps
        { reps: 5, weight: -20 }, // assisted
        { reps: 1, weight: 100.5 },
        { reps: 12, weight: 1e9 }, // absurd typo
      ];
      await db.insert(schema.sets).values(sets.map((s, p) => ({ workoutExerciseId: we.id, ...s, position: p, isWarmup: p === 0 && k === 0 })));
    }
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
  console.log(`status ${res.status}, ${ms} ms, ${JSON.stringify(json).length} bytes`);
  assert.equal(res.status, 200);

  const parsed = prsResponseSchema.safeParse(json);
  if (!parsed.success) console.log("SCHEMA FAIL", JSON.stringify(parsed.error.issues.slice(0, 3)));
  assert.ok(parsed.success, "schema parse");
  // Real imports can hold a non-ISO workout date. formatMedium throws on it, so apps/mobile/src/progress/Prs.tsx guards it.
  let bad = 0;
  for (const p of parsed.data.prs) {
    assert.doesNotThrow(() => `${kg(p.weight)} ${p.reps} ${kg(p.e1rm)}`, `row ${p.exerciseName.slice(0, 20)}`);
    try {
      formatMedium(p.date);
    } catch {
      bad++;
    }
  }
  console.log(`rows ${parsed.data.prs.length}, rows whose date formatMedium rejects: ${bad}`);
  assert.ok(bad > 0, "seed should include an unformattable date");
  console.log("ok");
}

main().catch((e) => {
  console.error("FAIL", e);
  process.exit(1);
});
