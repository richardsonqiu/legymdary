/** Run: npx.cmd tsx scripts/test-parity-api.ts. Parses a sample payload of each new or widened v1 route with its schema. */
import assert from "node:assert/strict";
import {
  balanceResponseSchema,
  bodyScansResponseSchema,
  guideResponseSchema,
  insightsResponseSchema,
  planResponseSchema,
  rhythmResponseSchema,
} from "../packages/shared/src/index";

const D = "2026-12-02";
const meal = { id: 1, name: "Oats", mealType: "breakfast", date: D, minutes: 480, band: "good", calories: 350, estimated: false };
const regularity = {
  days: 6, needed: 5, calibrating: false, score: 82, label: "Steady", firstAvg: 480, firstSd: 12, lastAvg: 1140, lastSd: 20,
  firstRange: [470, 490], lastRange: [1120, 1160], windowAvg: 660, lateDays: 1,
  verdicts: { first: { tone: "good", word: "Steady" }, last: { tone: "ok", word: "Shifts a little" }, window: { tone: "good", word: "Steady" }, late: { tone: "watch", word: "Often late" } },
  sleep: null, actions: ["Eat dinner earlier"], excluded: 0,
};
assert.ok(rhythmResponseSchema.safeParse({ date: D, regularity, day: [meal], week: [meal] }).success, "rhythm");

const bal = (period: string) => ({
  period, from: "2026-11-25", to: D, days: 7, counted: 5, eaten: 10000, burned: 12000, balance: -2000, avgDaily: -400, estimateKg: -0.3,
  scale: { change: -0.2, from: 80, to: 79.8, weighIns: 4 }, vsTarget: -300, vsTargetDays: 5, compareDays: 7, estimatedBurn: false,
  bars: [{ label: "25", value: -300, date: "2026-11-25" }, { label: "26", value: null, date: "2026-11-26" }],
});
const balancePayload = {
  direction: "lose", planDaily: -500,
  balance: { week: bal("week"), month: bal("month"), year: bal("year") },
  verdicts: { week: "Your scale agrees with your food log and burn. Keep going.", month: null, year: null },
};
assert.ok(balanceResponseSchema.safeParse(balancePayload).success, "balance");

const scan = {
  id: 1, date: D, time: null, device: "InBody", score: 78, weight: 80, skeletalMuscle: 35, fatMass: 16, bodyFatPct: 20, bmi: 24, visceralFat: 6,
  waistHip: 0.85, totalBodyWater: 45, protein: 12, mineral: 4, bmr: 1700, smi: 8, segmentalLean: null, segmentalFat: null, bodyType: null, balance: null,
};
assert.ok(bodyScansResponseSchema.safeParse({ scans: [scan], targetBodyFat: null }).success, "body-scans");

const guide = {
  weight: 80, weightDate: D, bodyFat: 20, bodyFatSource: "scan", scan: { date: D, muscleChange: 0.4, fatChange: -0.6, legAdvice: true },
  goalText: "75 kg", eta: "2027-02-01", weeklyRate: 0.5, direction: "lose", targets: { calories: 2200, protein: 150, carbs: 220, fat: 70 }, hasGoal: true,
  totals: [{ date: D, calories: 1000, protein: 60, carbs: 100, fat: 30, count: 2, skipped: 0 }],
  consistency: [{ date: D, sets: 12, garmin: 0, garminMin: 0, meals: 2, skipped: 0, kcal: 1000 }],
  readinessByDate: { [D]: { verdict: "push", headline: "Ready", advice: "Go", signals: [{ label: "HRV", value: "60", tone: "good" }] }, "2026-12-01": null },
  sleepDebtHours: 1.5, garminConnected: true, loggedSlots: ["breakfast"], skippedSlots: [], hasMeal: true, hasWorkout: true, hasScan: true,
};
assert.ok(guideResponseSchema.safeParse(guide).success, "guide");

// Plan: the old shape still parses, and `why` is soft (a malformed one is dropped, not fatal).
const plan = {
  goals: null,
  plan: { missing: [], maintenanceSource: "formula", bmr: 1700, tdee: 2600, goalWeight: 75, direction: "lose", weeklyRate: 0.5, dailyDelta: -500, calorieTarget: 2100, protein: 150, carbs: 200, fat: 70, weeksToGoal: 10, targetDate: null, usingOverride: false },
  targets: null, targetMode: "steady", weight: 80, bodyFat: null,
};
const old = planResponseSchema.safeParse(plan);
assert.ok(old.success && old.data.why === undefined, "plan without why");
const why = { steps: [{ key: "bmr", title: "BMR", value: "1,700", math: "x", tone: "neutral" }], macros: [{ key: "protein", grams: 150, kcal: 600, math: "m", note: "n" }] };
const withWhy = planResponseSchema.safeParse({ ...plan, why });
assert.ok(withWhy.success && withWhy.data.why?.steps.length === 1, "plan with why");
const bad = planResponseSchema.safeParse({ ...plan, why: { steps: "nope" } });
assert.ok(bad.success && bad.data.why === undefined, "plan with malformed why");

// Insights: an old payload (none of the new fields) parses, a widened one keeps them, a malformed one drops only that field.
const insights = {
  date: D, latest: D, today: D, lastNight: D, todaySynced: true, sources: ["Garmin"], hasWearableData: true, readiness: null, sleep: null, sleepDebtHours: null,
  yesterday: { date: "2026-12-01", strain: 5, eatenKcal: 2000, burnedKcal: 2500, netKcal: -500, protein: 100, carbs: 200, fat: 60, meals: 3, skippedMeals: 0, fullyLogged: true, steps: 9000, strengthSets: 10, activities: 1 },
  energy7d: { fullyLoggedDays: 5, avgNetKcal: -300, impliedKgPerWeek: -0.3 }, flags: [], patterns: [], coverage: { sleepDays: 20, hrvDays: 20, loggedDays: 20 }, series: [],
};
const oldIns = insightsResponseSchema.safeParse(insights);
assert.ok(oldIns.success && oldIns.data.sleepSummary === undefined && oldIns.data.yesterday.load === undefined, "insights old payload");
const summary = {
  date: D, hours: 7.5, minutes: 450, needHours: 8, pctOfNeed: 94, score: 80, verdict: "good", headline: "Solid night",
  stages: [{ key: "deep", minutes: 80, pct: 18, typical: [13, 23], status: "ok" }, { key: "awake", minutes: 20, pct: 4, typical: null, status: null }],
  efficiency: 92, awakeMin: 20, awakeCount: 2, restless: null, bed: "23:10", wake: "06:50", bedVsUsualMin: 15, vsUsual: { score: 5, hours: 0.2 },
  recovery: { hrv: 60, hrvUsual: 58, rhr: 52, rhrUsual: 53, bodyBatteryCharged: 70, bodyBatteryWake: 75 }, parts: [{ label: "Duration", rating: "good" }],
  drivers: [{ tone: "good", text: "Early night" }], tip: null, week: [{ date: D, score: 80, hours: 7.5 }], weekAvgScore: 78, prevWeekAvgScore: null,
};
const wide = {
  ...insights,
  yesterday: { ...insights.yesterday, load: 120, strengthVolumeKg: 4000, intensityMinutes: 30, stressAvg: 30, lastMeal: "20:10", alcohol: false, activityList: [{ id: "1", name: "Run", type: "running", min: 40, kcal: 400, load: 80, aerobicTE: 3.1 }] },
  sleepSummary: summary,
  bodyBattery: { wake: 75, usualWake: 70, charged: 70, drainedYesterday: 60, highYesterday: 90, lowYesterday: 20, week: [70, null, 75] },
  bodyComposition: { date: D, daysAgo: 3, weightKg: 80, skeletalMuscleKg: 35, fatMassKg: 16, bodyFatPct: 20, leanMassKg: 64, visceralFatLevel: 6, waistHipRatio: 0.85, bmrKcal: 1700, sincePrevious: null, segmental: null },
  load: { acute: 300, chronic: 280, ratio: 1.07 },
  sleepConsistency: { bedSd: 20, wakeSd: null },
  trends7d: { hrv: { now: 60, usual: 58, dir: "up" } },
};
const wideRes = insightsResponseSchema.safeParse(wide);
assert.ok(wideRes.success && wideRes.data.sleepSummary?.stages.length === 2 && wideRes.data.yesterday.activityList?.length === 1 && wideRes.data.load?.ratio === 1.07, "insights widened");
const badIns = insightsResponseSchema.safeParse({ ...wide, sleepSummary: { hours: "x" }, bodyBattery: 5 });
assert.ok(badIns.success && badIns.data.sleepSummary === undefined && badIns.data.bodyBattery === undefined && badIns.data.load?.acute === 300, "insights malformed soft field");

console.log("parity api schemas ok");
