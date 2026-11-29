/** Run: npx.cmd tsx scripts/test-health-batch.ts. Checks the phone-to-server health batch mapping. */
process.env.TZ = "Asia/Singapore";
import assert from "node:assert/strict";
import { buildBatchRequests, emptyRawHealth, hasRealData, healthBatchRequestSchema, healthTypeLabel } from "../packages/shared/src/index";

const FROM = "2026-11-18";
const TO = "2026-11-21";

// 1. A night and a nap that end on the same day make ONE sleep row, and it passes the server schema.
{
  const raw = emptyRawHealth();
  raw.sleep = [
    { start: "2026-11-19T23:00:00+08:00", end: "2026-11-20T07:00:00+08:00", stage: "asleep" },
    { start: "2026-11-20T14:00:00+08:00", end: "2026-11-20T15:00:00+08:00", stage: "asleep" },
  ];
  const [req] = buildBatchRequests(raw, "apple", FROM, TO);
  assert.equal(req.sleep.length, 1);
  assert.equal(req.sleep[0].date, "2026-11-20");
  assert.equal(req.sleep[0].asleepSec, 9 * 3600);
  assert.equal(new Set(req.sleep.map((s) => s.date)).size, req.sleep.length);
  assert.ok(healthBatchRequestSchema.safeParse(req).success);
}

// 2. workoutRange only when at least one workout was read.
{
  const raw = emptyRawHealth();
  raw.steps = [{ start: "2026-11-20T00:00:00+08:00", value: 1000 }];
  assert.equal(buildBatchRequests(raw, "health_connect", FROM, TO).at(-1)!.workoutRange, undefined);
  raw.workouts = [{ id: "3d366e60-4f7c-4f72-b0ce-479ea19279b8", start: "2026-11-20T18:00:00+08:00", end: "2026-11-20T19:00:00+08:00", activity: "Running", kcal: 300, distanceM: 5000 }];
  const last = buildBatchRequests(raw, "health_connect", FROM, TO).at(-1)!;
  assert.deepEqual(last.workoutRange, { from: FROM, to: TO });
  assert.ok(last.workouts[0].id.startsWith("hc-"));
  assert.ok(healthBatchRequestSchema.safeParse(last).success);
}

// 3. Health Connect fills days without records with a default basal rate; only days with a data origin count.
{
  const days = [
    { startTime: "2026-11-19T00:00:00", result: { dataOrigins: [], BASAL: 1600 } },
    { startTime: "2026-11-20T00:00:00", result: { dataOrigins: ["com.fitbit"], BASAL: 1700 } },
    { startTime: "2026-11-21T00:00:00", result: {} },
  ];
  assert.deepEqual(days.filter((d) => hasRealData(d.result)).map((d) => d.startTime), ["2026-11-20T00:00:00"]);
  assert.equal(hasRealData(undefined), false);
}

// 4. Missing-permission names are plain words; unknown types pass through.
assert.equal(healthTypeLabel("SleepSession"), "Sleep");
assert.equal(healthTypeLabel("Weight"), "Weight");
assert.equal(healthTypeLabel("Mystery"), "Mystery");
// 4. HealthKit workouts get the export upload's id, so the phone and the zip store a workout once.
{
  const raw = emptyRawHealth();
  raw.workouts = [
    { id: "3D366E60-4F7C-4F72-B0CE-479EA19279B8", start: "2026-11-20T18:00:00+08:00", end: "2026-11-20T19:00:00+08:00", activity: "Running", kcal: 300, distanceM: 5000 },
    { id: "AAAAAAAA-4F7C-4F72-B0CE-479EA19279B8", start: "2026-11-20T18:00:00+08:00", end: "2026-11-20T18:30:00+08:00", activity: "Walking", kcal: 80, distanceM: null },
  ];
  raw.heartRate = [
    { start: "2026-11-20T17:30:00+08:00", value: 60 }, // before the workout: ignored
    { start: "2026-11-20T18:10:00+08:00", value: 120 },
    { start: "2026-11-20T18:40:00+08:00", value: 160 },
  ];
  const last = buildBatchRequests(raw, "apple", FROM, TO).at(-1)!;
  assert.deepEqual(last.workouts.map((w) => w.id), ["apple-20261120-180000", "apple-20261120-180000-2"]);
  const run = last.workouts.find((w) => w.name.includes("Run"))!;
  assert.equal(run.avgHr, 140);
  assert.equal(run.maxHr, 160);
  assert.equal(run.minHr, 120);
  assert.ok(healthBatchRequestSchema.safeParse(last).success);
}

// 5. Exercise minutes per day; night vitals and night HRV like the export upload.
{
  const raw = emptyRawHealth();
  raw.exerciseMin = [
    { start: "2026-11-20T08:00:00+08:00", value: 20 },
    { start: "2026-11-20T18:00:00+08:00", value: 25 },
  ];
  raw.sleep = [{ start: "2026-11-19T23:00:00+08:00", end: "2026-11-20T07:00:00+08:00", stage: "asleep" }];
  raw.heartRate = [{ start: "2026-11-20T02:00:00+08:00", value: 50 }, { start: "2026-11-20T03:00:00+08:00", value: 54 }];
  raw.respiratoryRate = [{ start: "2026-11-20T02:00:00+08:00", value: 14.2 }];
  raw.spo2 = [{ start: "2026-11-20T02:00:00+08:00", value: 0.97 }, { start: "2026-11-20T04:00:00+08:00", value: 0.93 }];
  raw.hrv = [
    { start: "2026-11-20T07:10:00+08:00", value: 60 }, // just after waking: the night's HRV
    { start: "2026-11-20T15:00:00+08:00", value: 30 }, // daytime reading is not used when a night has one
  ];
  const [req] = buildBatchRequests(raw, "apple", FROM, TO);
  const day = req.days.find((d) => d.date === "2026-11-20")!;
  assert.equal(day.exerciseMin, 45);
  assert.equal(day.hrv, 60);
  const night = req.sleep[0];
  assert.equal(night.avgHr, 52);
  assert.equal(night.respiration, 14.2);
  assert.equal(night.spo2Avg, 95);
  assert.equal(night.spo2Low, 93);
  assert.ok(healthBatchRequestSchema.safeParse(req).success);
}

// 6. Weekly HRV once three days have a value.
{
  const raw = emptyRawHealth();
  raw.hrv = [
    { start: "2026-11-18T12:00:00+08:00", value: 40 },
    { start: "2026-11-19T12:00:00+08:00", value: 50 },
    { start: "2026-11-20T12:00:00+08:00", value: 60 },
  ];
  const [req] = buildBatchRequests(raw, "apple", FROM, TO);
  assert.equal(req.days.find((d) => d.date === "2026-11-19")!.hrvWeekly, null);
  assert.equal(req.days.find((d) => d.date === "2026-11-20")!.hrvWeekly, 50);
}

console.log("health batch tests passed");
