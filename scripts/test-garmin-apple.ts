/**
 * End to end, with a fake Garmin server and a THROWAWAY database: connect Garmin through
 * /api/v1/garmin when Apple Health already has the same days (as when Garmin Connect writes
 * into Apple Health), and check nothing shows twice.
 *
 *   npm run test:garmin
 */
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DIRECT_SYNC } from "@legymdary/shared";

const dir = mkdtempSync(join(tmpdir(), "legymdary-garmin-"));
process.env.DATABASE_URL = `file:${join(dir, "e2e.db")}`;
process.env.DATABASE_AUTH_TOKEN = "";
process.env.AUTH_SECRET ||= "e2e-test-secret";
const PORT = 3999;
process.env.GARMIN_API_BASE = `http://127.0.0.1:${PORT}`;

const pad = (n: number) => String(n).padStart(2, "0");
const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const daysAgo = (n: number) => ymd(new Date(Date.now() - n * 86_400_000));
const D1 = daysAgo(2); // both apps, and a run in both
const D2 = daysAgo(3); // Apple Health stopped early: Garmin's day is more complete
const D3 = daysAgo(4); // a workout only Apple has

const KEY = "fake-garmin-key-0123456789";
const server = createServer((req, res) => {
  const path = new URL(req.url!, "http://x").pathname;
  const send = (body: unknown, status = 200) => {
    res.writeHead(status, { "content-type": "application/json" });
    res.end(typeof body === "string" ? body : JSON.stringify(body));
  };
  if (path.endsWith("/personal-api-key/token")) {
    return req.headers.authorization === `ApiKey ${KEY}` ? send("fake.token.value") : send({}, 401);
  }
  if (path.endsWith("/dailysummaries")) {
    return send({
      data: [D1, D2].map((calendarDate) => ({
        calendarDate,
        movement: { steps: { value: calendarDate === D1 ? 10200 : 12000 } },
        calories: { burnedResting: 1800, burnedActive: 620, burnedTotal: 2420 },
        heartRate: { restingValue: 52 },
        bodyBattery: { maxValue: 88, minValue: 20 },
      })),
    });
  }
  if (path.includes("/sleep-service/")) return send([{ calendarDate: D1, sleepTimeSeconds: 26000, sleepScores: { overall: { value: 81 } } }]);
  if (path.includes("/hrv-service/")) return send({ hrvSummaries: [{ calendarDate: D1, lastNightAvg: 48, weeklyAvg: 47, status: "BALANCED" }] });
  if (path.includes("/activitylist-service/")) {
    return send([
      { activityId: 555001, activityName: "Evening Run", startTimeLocal: `${D1} 18:00:10`, activityType: { typeKey: "running" }, duration: 3300, calories: 420, averageHR: 141, distance: 8000, activityTrainingLoad: 96 },
    ]);
  }
  if (path.includes("/weight-service/")) return send({ dailyWeightSummaries: [{ summaryDate: D1, latestWeight: { weight: 78.2, bodyFat: 17.1 } }] });
  send({}, 404);
});

type Handler = (req: Request, ctx: never) => Promise<Response>;

async function main() {
  await new Promise<void>((r) => server.listen(PORT, "127.0.0.1", r));
  // Direct Garmin sync is switched off in the app; its code is kept, so keep it working.
  DIRECT_SYNC.garmin = true;
  const { db } = await import("@/db");
  const schema = await import("@/db/schema");
  const { migrate } = await import("drizzle-orm/libsql/migrator");
  await migrate(db, { migrationsFolder: "./drizzle" });
  const userId = "e2e-user";
  await db.insert(schema.users).values({ id: userId, email: "e2e@example.test", name: "E2E" });
  const { createApiToken } = await import("@/lib/api-token");
  const { token } = await createApiToken(userId, "e2e");

  async function call(mod: string, method: string, body?: unknown, query = "") {
    const h: Record<string, string> = { "x-timezone": "Asia/Singapore", authorization: `Bearer ${token}` };
    if (body !== undefined) h["content-type"] = "application/json";
    (globalThis as { __smokeHeaders?: unknown }).__smokeHeaders = h;
    const handlers = (await import(`@/app/api/v1/${mod}/route`)) as Record<string, Handler>;
    const res = await handlers[method](
      new Request(`http://localhost/api/v1/${mod}${query}`, { method, headers: h, body: body !== undefined ? JSON.stringify(body) : undefined }),
      { params: Promise.resolve({}) } as never,
    );
    return { status: res.status, json: await res.json() };
  }
  const activities = async () => (await call("activities", "GET", undefined, "?days=30")).json.activities as { source: string; date: string; name: string }[];
  const { eq } = await import("drizzle-orm");
  const day = async (date: string) =>
    (await db.select().from(schema.garminDaily).where(eq(schema.garminDaily.userId, userId))).find((r) => r.date === date)!;

  /* ---- Apple Health first (it already holds Garmin Connect's copy of the run) ---- */
  const appleDay = (date: string, steps: number, total: number) => ({ date, steps, activeKcal: total - 1800, basalKcal: 1800, exerciseMin: 40, restingHr: 53, hrv: 60, hrvWeekly: 58 });
  const workout = (id: string, date: string, startLocal: string, name: string, type: string) => ({ id, date, startLocal, type, name, durationSec: 3300, kcal: 420, distanceM: 8000, avgHr: 141, maxHr: null, minHr: null, zonesSec: null });
  let r = await call("health/batch", "POST", {
    source: "apple",
    days: [appleDay(D1, 10100, 2400), appleDay(D2, 3000, 1900), appleDay(D3, 8000, 2300)],
    sleep: [],
    body: [{ date: D1, weight: 78.2, bodyFat: null }],
    workouts: [
      workout("apple-run", D1, `${D1} 18:00:00`, "Running", "running"),
      workout("apple-swim", D3, `${D3} 07:00:00`, "Swimming", "lap_swimming"),
    ],
  });
  assert.equal(r.status, 200, JSON.stringify(r.json));
  assert.equal((await activities()).length, 2);

  /* ---- a bad key is refused, a good one connects and imports ---- */
  r = await call("garmin", "POST", { apiKey: "wrong-key-0123456789abcdef" });
  assert.equal(r.status, 400, "bad key");
  assert.match(r.json.error, /rejected/i);
  r = await call("garmin", "POST", { apiKey: KEY });
  assert.equal(r.status, 200, JSON.stringify(r.json));
  assert.equal(r.json.sync.ok, true, JSON.stringify(r.json));

  /* ---- shown once ---- */
  const after = await activities();
  assert.equal(after.length, 2, `activities: ${JSON.stringify(after)}`);
  assert.deepEqual(after.map((a) => `${a.date} ${a.source}`).sort(), [`${D1} garmin`, `${D3} apple`].sort()); // richer Garmin run; Apple-only swim kept
  const d1 = await day(D1);
  assert.equal(d1.steps, 10100, "Apple first when both are about the same");
  assert.equal(d1.totalKcal, 2400);
  assert.equal(d1.sleepScore, 81, "Garmin where only it has data");
  assert.equal(d1.hrvStatus, "BALANCED");
  assert.equal(d1.hrvLastNight, 48, "HRV figures all from one device");
  assert.equal(d1.bodyBatteryHigh, 88);
  const d2 = await day(D2);
  assert.equal(d2.steps, 12000, "Apple's day was incomplete");
  assert.equal(d2.totalKcal, 2420);
  assert.equal((await day(D3)).steps, 8000);
  const weigh = await db.select().from(schema.bodyStats).where(eq(schema.bodyStats.userId, userId));
  assert.equal(weigh.length, 1, "one weigh-in per day");
  assert.equal(weigh[0].bodyFat, 17.1, "Garmin's richer weigh-in");

  /* ---- syncing either side again changes nothing ---- */
  r = await call("garmin/sync", "POST", {});
  assert.equal(r.json.ok, true);
  r = await call("health/batch", "POST", { source: "apple", days: [appleDay(D1, 10100, 2400)], sleep: [], body: [{ date: D1, weight: 78.2, bodyFat: null }], workouts: [workout("apple-run", D1, `${D1} 18:00:00`, "Running", "running")], workoutRange: { from: D1, to: D1 } });
  assert.equal(r.status, 200);
  assert.equal((await activities()).length, 2);
  assert.equal((await db.select().from(schema.bodyStats).where(eq(schema.bodyStats.userId, userId)))[0].bodyFat, 17.1);

  /* ---- status, settings, preference, disconnect ---- */
  r = await call("connections", "GET");
  assert.equal(r.status, 200, JSON.stringify(r.json));
  assert.equal(r.json.garmin.status, "ok");
  assert.equal(r.json.garmin.keyHint, KEY.slice(-4));
  assert.ok(!JSON.stringify(r.json).includes(KEY), "the key never comes back");
  assert.ok(r.json.apple);
  r = await call("home", "GET");
  assert.equal(r.status, 200, JSON.stringify(r.json));
  const { homeResponseSchema, recommendedResponseSchema, connectionsResponseSchema } = await import("@legymdary/shared");
  homeResponseSchema.parse(r.json);
  r = await call("workouts/recommended", "GET");
  assert.equal(r.status, 200, JSON.stringify(r.json));
  recommendedResponseSchema.parse(r.json);
  connectionsResponseSchema.parse((await call("connections", "GET")).json);
  r = await call("garmin", "PATCH", { adjustForActivity: true });
  assert.equal(r.status, 200);
  assert.equal((await call("connections", "GET")).json.garmin.adjustForActivity, true);

  r = await call("connections", "PUT", { sleep: "auto", recovery: "auto", activity: "garmin", workouts: "apple" });
  assert.equal(r.status, 200);
  assert.equal((await day(D1)).steps, 10200, "chosen device wins");
  assert.deepEqual((await activities()).map((a) => a.source), ["apple", "apple"]);

  r = await call("connections", "PUT", { sleep: "auto", recovery: "auto", activity: "auto", workouts: "auto" });
  r = await call("garmin", "DELETE", { deleteData: true });
  assert.equal(r.status, 200);
  r = await call("connections", "GET");
  assert.equal(r.json.garmin, null);
  assert.equal((await activities()).length, 2, "Apple's copy of the run shows again");
  assert.equal((await day(D2)).steps, 3000);

  console.log("garmin + apple health: all checks passed");
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
