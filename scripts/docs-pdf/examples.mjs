/**
 * Worked examples for the analysis PDF, computed with the app's real
 * functions on made-up sample data (run with tsx so the TypeScript imports
 * work). Every number in the "How it's computed" pages comes from here.
 */
import { baselineAt, loadBalance, readinessAt, sleepDebtHours, strain, zScore, dailyLoad, flagsAt } from "../../lib/analysis/metrics.ts";
import { buildSleepSummary } from "../../lib/analysis/sleep.ts";
import {
  activityBonus,
  compareScans,
  computePlan,
  estimate1RM,
  foodTone,
  mealBudgets,
  mealQuality,
  mealRegularity,
  measuredMaintenance,
  paceOptions,
  recommendSession,
  weightTrendPerWeek,
} from "@legymdary/shared";

// Deterministic "random" so the examples never change between renders.
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) - 0.5;
const addDays = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);

const TODAY = "2026-11-29";
const N = 40;
const blank = (date) => ({
  date, sleepSec: null, sleepScore: null, sleepQualifier: null, sleepParts: [], restlessMoments: null, deepSec: null, remSec: null, lightSec: null, awakeSec: null,
  awakeCount: null, sleepNeedMin: null, bedtimeMin: null, wakeMin: null, sleepRespiration: null, sleepSpo2Avg: null, sleepSpo2Low: null, sleepStress: null, sleepAvgHr: null,
  hrv: null, hrvWeekly: null, hrvStatus: null, hrvBalancedLow: null, hrvBalancedHigh: null, rhr: null, stressAvg: null, highStressMin: null, bbHigh: null, bbLow: null,
  bbWake: null, bbCharged: null, bbDrained: null, steps: null, intensityMin: null, activeKcal: null, totalKcal: null, respirationAvg: null, activities: [], cardioLoad: null,
  strengthVolume: 0, strengthSets: 0, vo2max: null, intakeKcal: 0, protein: 0, carbs: 0, fat: 0, mealCount: 0, skippedCount: 0, lastMealMin: null, alcohol: false, weight: null, bodyFat: null,
});

const rows = Array.from({ length: N }, (_, k) => {
  const date = addDays(TODAY, k - (N - 1));
  const r = blank(date);
  const late = k >= N - 7; // the last week trains harder
  r.hrv = Math.round(56 + rnd() * 18);
  r.sleepAvgHr = Math.round((52 + rnd() * 6) * 10) / 10;
  r.sleepSec = Math.round((7.3 + rnd() * 1.0) * 3600);
  r.sleepNeedMin = 480;
  r.sleepScore = Math.round(78 + rnd() * 14);
  r.deepSec = Math.round(r.sleepSec * (0.17 + rnd() * 0.04));
  r.remSec = Math.round(r.sleepSec * (0.22 + rnd() * 0.04));
  r.lightSec = r.sleepSec - r.deepSec - r.remSec;
  r.awakeSec = Math.round((20 + rnd() * 16) * 60);
  r.bedtimeMin = Math.round(-45 + rnd() * 40);
  r.wakeMin = r.bedtimeMin + Math.round(r.sleepSec / 60 + r.awakeSec / 60);
  r.sleepRespiration = Math.round((14 + rnd() * 0.6) * 10) / 10;
  r.bbWake = Math.round(72 + rnd() * 16);
  r.bbCharged = Math.round(58 + rnd() * 16);
  r.cardioLoad = k % 2 === 0 ? Math.round((late ? 160 : 110) + rnd() * 40) : 0;
  r.strengthSets = k % 3 === 0 ? 18 : 0;
  r.strengthVolume = r.strengthSets ? Math.round(9000 + rnd() * 3000) : 0;
  r.intakeKcal = Math.round(2150 + rnd() * 400);
  r.mealCount = 3;
  r.protein = Math.round(140 + rnd() * 30);
  return r;
});
// Today: a rougher night.
const t = rows[N - 1];
Object.assign(t, { hrv: 49, sleepAvgHr: 54.6, sleepSec: Math.round(6.3 * 3600), sleepScore: 68, bbWake: 52, bbCharged: 34, bedtimeMin: 38, awakeSec: 42 * 60 });
t.deepSec = Math.round(t.sleepSec * 0.12);
t.remSec = Math.round(t.sleepSec * 0.21);
t.lightSec = t.sleepSec - t.deepSec - t.remSec;
t.wakeMin = t.bedtimeMin + Math.round(t.sleepSec / 60 + t.awakeSec / 60);
const I = N - 1;

/* ---------- Recovery ---------- */
const WEIGHTS = { hrv: 30, rhr: 20, sleep: 20, battery: 15, sleepBalance: 10, loadBalance: 10, breathing: 10 };
const hb = baselineAt(rows, I, "hrv");
const rb = baselineAt(rows, I, "sleepAvgHr");
const ready = readinessAt(rows, I);
const rawSum = ready.contributors.reduce((a, c) => a + WEIGHTS[c.key], 0);
export const readiness = {
  hrv: { today: t.hrv, mean: hb.mean, sd: hb.sd, n: hb.n, z: zScore(t.hrv, hb) },
  rhr: { today: t.sleepAvgHr, mean: rb.mean, sd: rb.sd, z: zScore(t.sleepAvgHr, rb) },
  rows: ready.contributors.map((c) => ({ label: c.label, detail: c.detail, points: c.score, raw: WEIGHTS[c.key], share: WEIGHTS[c.key] / rawSum, contrib: (c.score * WEIGHTS[c.key]) / rawSum })),
  rawSum,
  score: ready.score,
  label: ready.label,
  band: ready.band,
  confidence: ready.confidence,
};

const week = rows.slice(I - 6, I + 1);
export const debt = {
  nights: week.map((r) => ({ date: r.date, need: r.sleepNeedMin / 60, slept: r.sleepSec / 3600, gap: r.sleepNeedMin / 60 - r.sleepSec / 3600 })),
  total: sleepDebtHours(rows, I),
};

const lb = loadBalance(rows, I - 1);
const loads = rows.slice(Math.max(0, I - 1 - 90), I).map(dailyLoad).filter((l) => l > 0).sort((a, b) => a - b);
const p90 = loads.length >= 5 ? loads[Math.floor(loads.length * 0.9) - 1] ?? loads[loads.length - 1] : 150;
const k = Math.max(40, p90 / -Math.log(1 - 16 / 21));
const y = rows[I - 1];
export const load = {
  lastWeek: rows.slice(I - 7, I).map((r) => ({ date: r.date, cardio: r.cardioLoad, volume: r.strengthVolume, load: dailyLoad(r) })),
  acute: lb.acute,
  chronic: lb.chronic,
  ratio: lb.ratio,
  strain: { load: dailyLoad(y), p90, k, value: strain(rows, I - 1) },
};

export const sleep = buildSleepSummary(rows, I);
export const flags = flagsAt(rows, I, { proteinTarget: 165 });

/* Patterns: Spearman on a small sample (late last meal vs next-night sleep score). */
const pairs = Array.from({ length: 24 }, (_, j) => {
  const last = 18 * 60 + Math.round((j % 8) * 25 + rnd() * 40);
  return { x: last, y: Math.round(86 - (last - 18 * 60) * 0.05 + rnd() * 24) };
});
const ranks = (xs) => {
  const idx = xs.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]);
  const r = new Array(xs.length);
  for (let q = 0; q < idx.length; ) {
    let e = q;
    while (e + 1 < idx.length && idx[e + 1][0] === idx[q][0]) e++;
    for (let s = q; s <= e; s++) r[idx[s][1]] = (q + e) / 2 + 1;
    q = e + 1;
  }
  return r;
};
const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
const pearson = (a, b) => {
  const ma = mean(a), mb = mean(b);
  let num = 0, da = 0, db = 0;
  for (let i = 0; i < a.length; i++) { num += (a[i] - ma) * (b[i] - mb); da += (a[i] - ma) ** 2; db += (b[i] - mb) ** 2; }
  return num / Math.sqrt(da * db);
};
const phi = (x) => {
  const tt = 1 / (1 + 0.2316419 * Math.abs(x));
  const d = 0.3989423 * Math.exp((-x * x) / 2);
  const p = d * tt * (0.3193815 + tt * (-0.3565638 + tt * (1.781478 + tt * (-1.821256 + tt * 1.330274))));
  return x > 0 ? 1 - p : p;
};
const rx = ranks(pairs.map((p) => p.x)), ry = ranks(pairs.map((p) => p.y));
const rho = pearson(rx, ry);
const zf = Math.atanh(rho) * Math.sqrt(pairs.length - 3);
export const pattern = { pairs, rx, ry, rho, z: zf, p: 2 * (1 - phi(Math.abs(zf))), n: pairs.length };

/* ---------- Food and goals ---------- */
export const person = { sex: "male", age: 30, heightCm: 178, activityLevel: "moderate", weight: 82, bodyFat: 22, targetWeight: 76, targetBodyFat: null, weeklyRate: null, calorieOverride: null, maintenance: null, targetDate: null, today: TODAY };
export const plan = computePlan(person);
export const planMifflin = computePlan({ ...person, bodyFat: null });
export const paces = paceOptions(person);

const intake = Array.from({ length: 28 }, (_, j) => ({ date: addDays(TODAY, j - 28), calories: Math.round(2250 + rnd() * 500), count: 3, skipped: 0 }));
const weights = Array.from({ length: 9 }, (_, j) => ({ date: addDays(TODAY, -27 + j * 3), weight: Math.round((82.6 - j * 3 * (0.35 / 7) + rnd() * 0.5) * 10) / 10 }));
export const measured = { intake, weights, result: measuredMaintenance(intake, weights, TODAY) };
export const planMeasured = computePlan({ ...person, maintenance: measured.result ? { kcal: measured.result.kcal, source: "measured" } : null });

export const bonus = [
  [450, 450],
  [480, 450],
  [780, 450],
  [1900, 450],
].map(([a, avg]) => ({ active: a, avg, bonus: activityBonus(a, avg) }));
export const budgets = mealBudgets(2000, { lunch: 640 }, ["breakfast"]);
export const tones = [
  [23, 12 * 60 + 15],
  [23, 21 * 60],
  [62, 21 * 60],
  [82, 21 * 60],
  [110, 13 * 60],
  [130, 13 * 60],
].map(([pct, min]) => ({ pct, min, tone: foodTone(pct, min) }));

export const meal = { input: { calories: 650, protein: 32, carbs: 85, fat: 21, fiber: 3, sugar: 4, processing: 2 } };
meal.q = mealQuality(meal.input);

const times = [
  [7 * 60 + 40, 19 * 60 + 30],
  [8 * 60 + 5, 20 * 60 + 10],
  [7 * 60 + 55, 19 * 60 + 45],
  [9 * 60 + 30, 21 * 60 + 40],
  [7 * 60 + 50, 19 * 60 + 20],
  [10 * 60 + 15, 22 * 60 + 5],
  [8 * 60 + 0, 19 * 60 + 55],
];
const timed = times.flatMap(([f, l], j) => {
  const date = addDays(TODAY, j - 7);
  return [
    { date, minutes: f, band: null, calories: 450 },
    { date, minutes: 13 * 60, band: null, calories: 650 },
    { date, minutes: l, band: null, calories: 700 },
  ];
});
export const timing = { times, result: mealRegularity(timed, { today: TODAY }) };

/* ---------- Training and body ---------- */
const library = [
  { id: 1, name: "Back Squat", muscleGroup: "Legs", equipment: "Barbell" },
  { id: 2, name: "Barbell Bench Press", muscleGroup: "Chest", equipment: "Barbell" },
  { id: 3, name: "Barbell Row", muscleGroup: "Back", equipment: "Barbell" },
  { id: 4, name: "Romanian Deadlift", muscleGroup: "Legs", equipment: "Barbell" },
  { id: 5, name: "Lateral Raise", muscleGroup: "Shoulders", equipment: "Dumbbell" },
  { id: 6, name: "Plank", muscleGroup: "Core", equipment: "Bodyweight" },
];
const history = {
  recent: [],
  sessionsLast28: 12,
  last: {
    2: { date: "2026-11-26", sets: [{ weight: 60, reps: 10 }, { weight: 60, reps: 10 }, { weight: 60, reps: 10 }] },
    3: { date: "2026-11-26", sets: [{ weight: 50, reps: 10 }, { weight: 50, reps: 9 }, { weight: 50, reps: 8 }] },
  },
  usedRecently: new Set([1, 2, 3]),
};
export const session = recommendSession({ library, history, trainingDays: null, direction: "lose", readiness: "normal" });
export const sessionEasy = recommendSession({ library, history, trainingDays: null, direction: "lose", readiness: "easy" });
export const e1rm = [[100, 5], [100, 1], [80, 10]].map(([w, r]) => ({ w, r, e: estimate1RM(w, r) }));

const scanA = { skeletalMuscle: 34.2, fatMass: 18.9, weight: 82.4, bodyFatPct: 22.9 };
const scanB = { skeletalMuscle: 34.7, fatMass: 17.6, weight: 81.6, bodyFatPct: 21.6 };
export const scan = { a: scanA, b: scanB, change: compareScans({ ...scanA, date: "2026-10-01" }, { ...scanB, date: "2026-11-26" }) };
export const trend = { points: weights, perWeek: weightTrendPerWeek(weights.map((w) => ({ day: (Date.parse(w.date) - Date.parse(weights[0].date)) / 86400000, weight: w.weight }))) };
