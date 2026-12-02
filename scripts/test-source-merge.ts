/** Run: npm run test:sources. Checks the Apple Health + Garmin "show it once" rules. */
import assert from "node:assert/strict";
import { chooseSession, DAY_GROUPS, dedupeSessions, groupSessions, pickDayRecord, stepTone, type SessionLike } from "../packages/shared/src/index";

const s = (key: string, start: string, over: Partial<SessionLike> = {}): SessionLike => ({
  key, start, durationSec: 3300, distanceM: 8000, calories: 420, avgHr: 140, trainingLoad: null, ...over,
});
const keys = (xs: SessionLike[]) => xs.map((x) => x.key).sort();

// 1. The same run in Apple Health (copied there by Garmin Connect) and from Garmin: shown once, Garmin's richer record.
{
  const apple = s("apple-1", "2026-11-29T18:00:00");
  const garmin = s("1001", "2026-11-29 18:00:12", { trainingLoad: 85 });
  assert.deepEqual(keys(dedupeSessions([apple, garmin], "auto")), ["1001"]);
}
// 2. Equal data: Apple Health first.
{
  assert.deepEqual(keys(dedupeSessions([s("1001", "2026-11-29 18:00:00"), s("apple-1", "2026-11-29T18:00:00")], "auto")), ["apple-1"]);
}
// 3. A session only one app has is kept, even when the other app has one the same day.
{
  const out = dedupeSessions([s("apple-1", "2026-11-29T07:00:00", { durationSec: 1800 }), s("1001", "2026-11-29 18:00:00")], "auto");
  assert.deepEqual(keys(out), ["1001", "apple-1"]);
}
// 4. Starts differ (one app trims the warm-up) but the times overlap.
{
  assert.equal(groupSessions([s("apple-1", "2026-11-29T18:00:00"), s("1001", "2026-11-29 18:12:00", { durationSec: 2700 })]).length, 1);
}
// 5. History imported after travelling: same session, local times a whole time-zone step apart.
{
  assert.equal(groupSessions([s("apple-1", "2026-11-29T21:00:00"), s("1001", "2026-11-29 18:00:20")]).length, 1);
  // …but two different sessions that happen to be hours apart are not merged.
  assert.equal(groupSessions([s("apple-1", "2026-11-29T21:00:00", { distanceM: 5000 }), s("1001", "2026-11-29 18:00:00")]).length, 2);
}
// 6. Two Garmin activities are never merged, even overlapping; spreadsheet rows are never merged.
{
  assert.equal(groupSessions([s("1001", "2026-11-29 18:00:00"), s("1002", "2026-11-29 18:01:00")]).length, 2);
  assert.equal(groupSessions([s("sheet-1", "2026-11-29 18:00:00"), s("1001", "2026-11-29 18:00:00")]).length, 2);
}
// 7. Apple Health can hold two copies itself (watch and Garmin Connect): one is shown.
{
  assert.equal(dedupeSessions([s("apple-1", "2026-11-29T18:00:00"), s("apple-2", "2026-11-29T18:00:40")], "auto").length, 1);
}
// 8. A chosen device wins over data richness.
{
  const g = [s("apple-1", "2026-11-29T18:00:00"), s("1001", "2026-11-29 18:00:00", { trainingLoad: 85 })];
  assert.equal(chooseSession(g, "apple").key, "apple-1");
}
// 9. Day values.
{
  const [energy, steps] = DAY_GROUPS.activity;
  const hrvGroup = DAY_GROUPS.recovery[1];
  const apple: Record<string, unknown> = { source: "apple", steps: 9000, totalKcal: 2400, activeKcal: 600, bmrKcal: 1800, hrvLastNight: 55, hrvWeeklyAvg: 52, hrvStatus: null };
  const garmin: Record<string, unknown> = { source: "garmin", steps: 9400, totalKcal: 2450, activeKcal: 640, bmrKcal: 1810, hrvLastNight: 48, hrvWeeklyAvg: 47, hrvStatus: "BALANCED" };
  assert.equal(pickDayRecord(apple, garmin, steps)!.source, "apple"); // within 10%: Apple first
  assert.equal(pickDayRecord({ ...apple, steps: 2000 }, garmin, steps)!.source, "garmin"); // Apple's day is incomplete
  assert.equal(pickDayRecord({ ...apple, totalKcal: 900 }, garmin, energy)!.source, "garmin");
  assert.equal(pickDayRecord(apple, garmin, hrvGroup)!.source, "garmin"); // more data points
  assert.equal(pickDayRecord({ ...apple, steps: null }, garmin, steps)!.source, "garmin");
  assert.equal(pickDayRecord<Record<string, unknown>>({ source: "apple" }, { source: "garmin" }, steps), null);
}
console.log("source merge: all checks passed");

// 10. Steps ring: no warning early in the day, amber late afternoon, red only late and far behind.
{
  assert.equal(stepTone(5, 8 * 60), "ok");
  assert.equal(stepTone(30, 16 * 60 + 59), "ok");
  assert.equal(stepTone(30, 18 * 60), "behind");
  assert.equal(stepTone(60, 18 * 60), "ok");
  assert.equal(stepTone(60, 21 * 60), "behind");
  assert.equal(stepTone(30, 21 * 60), "farBehind");
  assert.equal(stepTone(80, 22 * 60), "ok");
  assert.equal(stepTone(100, 9 * 60), "done");
  assert.equal(stepTone(10, null), "ok");
  console.log("step tone: all checks passed");
}
