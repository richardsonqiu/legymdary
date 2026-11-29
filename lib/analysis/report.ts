import { plainText } from "@legymdary/shared";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { dailyReports, ouraConnections, sourceDaily } from "@/db/schema";
import { structuredCall } from "@/lib/ai/structured";
import { buildAnalysis, type DayCard } from "@/lib/analysis/service";

/**
 * Server-only. Turns a computed day card into a short coaching report.
 * The model never does arithmetic — every number comes from the card.
 */

const MODELS = [
  process.env.INSIGHTS_AI_MODEL || "claude-haiku-5-5",
  process.env.INSIGHTS_AI_BACKUP_MODEL ?? "claude-sonnet-5-5",
];

export const ReportSchema = z.object({
  headline: z.string().describe("One sentence summing up today, mentioning the readiness band if available."),
  standouts: z
    .array(z.string())
    .describe("2-4 short bullets on what stood out, each citing numbers vs the user's usual from the card."),
  training: z.string().describe("Today's training guidance (intensity + suggested session type), 1-2 sentences."),
  nutrition: z.string().describe("Today's nutrition guidance using the plan targets, 1-2 sentences."),
  recovery: z.string().describe("Sleep/recovery guidance for tonight, 1-2 sentences."),
  watchouts: z.array(z.string()).describe("0-3 items, only from the card's flags or clear red signals; empty if none."),
  pattern: z.string().nullable().describe("The most useful personal pattern from the card, phrased as an association, or null."),
});
export type Report = z.infer<typeof ReportSchema>;

const SYSTEM = `You are the coach inside One Up, a personal gym and nutrition diary. Each morning you receive a "day card": numbers already computed from the user's Garmin watch (sleep, HRV, resting HR, Body Battery, activities), their food log, strength workouts and their goal plan. Write today's brief.

How to write:
- This is general fitness and wellness guidance, not medical advice.
- Use ONLY numbers and facts present in the card. Never compute, estimate or invent values. If something is null or missing, don't mention it.
- Compare to the user's own usual values (the card gives "usual" / baselines) rather than population norms.
- Be specific and practical. No jargon without a short explanation. Total under 110 words. Each field is one or two short sentences.
- Readiness bands: "push" → a hard session or PR attempt is reasonable; "normal" → train as planned; "easy" → keep intensity moderate, technique/mobility, prioritise sleep and food.
- If load.ratio > 1.5, advise a lighter day regardless of readiness; if < 0.8 for a while, note training could ramp up gradually.
- Nutrition: anchor to plan targets (calories, protein). If yesterday wasn't fully logged, say insights are limited rather than judging intake.
- bodyBattery is Garmin's 0 to 100 energy meter. "wake" is the level when the user woke (75+ is a good recharge, below 40 is low) and "usualWake" is their normal. "charged" is what the night added. If wake is below usualWake by 10 or more, say recovery was weaker than normal and keep training lighter. Mention it only when it adds something beyond readiness.
- sleep is a ready-made summary of last night: score, stages vs typical ranges, awake time, bedtime vs usual, what helped and hurt (drivers) and a tip. Use it for the recovery line and say what mattered most, with the number. Do not repeat every driver.
- skippedMeals is how many meals the user chose to skip yesterday. That is a decision, not missing data: do not say the log is incomplete because of it, and do not tell them to eat more just because they skipped.
- Recovery: if sleepDebtHours ≥ 2, suggest an earlier bedtime; mention bedtime consistency if sleepConsistency.bedSd > 60.
- bodyComposition is the latest InBody-style scan (daysAgo tells how fresh). Use it to steer advice: if sincePrevious shows muscle loss with fat gain, prioritise protein and progressive strength training over extra cardio; if segmental.advice mentions legs, suggest lower-body emphasis; never restate scan numbers as if measured today.
- Patterns are correlations from the user's own history: say "is associated with", never claim causation.
- Health: no diagnoses. Only for repeated low SpO2 or a strong illness signal in flags, suggest seeing a doctor.
- If wearableDataExcluded is true, the user's watch and ring data was withheld for privacy. Base the brief on food, training, weight and plan only, don't guess sleep or recovery, and keep the recovery line to general advice.
Voice: write like a good trainer texting a client. Short, plain sentences. Everyday words. No em dashes, no semicolons, no filler ("it's worth noting", "overall", "remember that"), no pep talk. Say the number, then what to do.`;

/**
 * Oura's API agreement forbids sending Oura data to AI models without Oura's
 * prior written consent. Until that consent exists (OURA_AI_CONSENT=true),
 * a user with any Oura data gets AI briefs built only from what they logged
 * themselves (food, gym sessions, weigh-ins, scans, plan). All watch and ring
 * numbers are removed, because after merging we can't always tell which
 * device a value came from.
 */
export async function usesOura(userId: string): Promise<boolean> {
  const [c] = await db.select({ u: ouraConnections.userId }).from(ouraConnections).where(eq(ouraConnections.userId, userId)).limit(1);
  if (c) return true;
  const [d] = await db.select({ u: sourceDaily.userId }).from(sourceDaily).where(and(eq(sourceDaily.userId, userId), eq(sourceDaily.source, "oura"))).limit(1);
  return !!d;
}

export type AiCard = DayCard & { wearableDataExcluded?: boolean };

/** The day card with every wearable-derived value removed (see usesOura). */
export function withoutWearables(card: DayCard): AiCard {
  const y = card.yesterday;
  return {
    ...card,
    readiness: null,
    lastNight: {
      ...card.lastNight,
      sleepHours: null, sleepScore: null, deepPct: null, remPct: null, awakeMin: null, bedtime: null, wake: null, hrv: null, hrvUsual: null,
      hrvStatus: null, restingHr: null, restingHrUsual: null, respiration: null, spo2Low: null, sleepStress: null, bodyBatteryAtWake: null,
    },
    sleep: null,
    bodyBattery: null,
    sleepDebtHours: null,
    sleepConsistency: null,
    yesterday: { ...y, strain: 0, load: 0, activities: [], steps: null, intensityMinutes: null, stressAvg: null, burnedKcal: null, netKcal: null },
    load: null,
    trends7d: { weight: card.trends7d.weight, intakeKcal: card.trends7d.intakeKcal } as DayCard["trends7d"],
    energy7d: { ...card.energy7d, avgNetKcal: null, impliedKgPerWeek: null },
    plan: { ...card.plan, vo2max: null },
    patterns: [],
    flags: card.flags.filter((f) => /food|protein|logged/i.test(f.text)),
    coverage: { ...card.coverage, garminDays: 0, hrvDays: 0, sleepDays: 0 },
    wearableDataExcluded: true,
  };
}

/** The card the AI may see for this user. */
export async function cardForAi(userId: string, card: DayCard): Promise<AiCard> {
  if (process.env.OURA_AI_CONSENT === "true") return card;
  return (await usesOura(userId)) ? withoutWearables(card) : card;
}

export async function getStoredReport(userId: string, date: string) {
  const [row] = await db
    .select()
    .from(dailyReports)
    .where(and(eq(dailyReports.userId, userId), eq(dailyReports.date, date)))
    .limit(1);
  if (!row) return null;
  return { report: plainText(JSON.parse(row.report) as Report), model: row.model, createdAt: row.createdAt };
}

/** Generates (or regenerates) and stores the report for a day. */
export async function generateDailyReport(
  userId: string,
  date: string,
): Promise<{ ok: true; report: Report; model: string } | { ok: false; error: string }> {
  const card = await cardForAi(userId, (await buildAnalysis(userId, date)).card);
  if (!card.readiness && card.lastNight.sleepHours == null && card.yesterday.meals === 0 && card.yesterday.load === 0) {
    return { ok: false, error: "Not enough data for this day yet. Sync Garmin or log a meal first." };
  }
  const res = await structuredCall({
    userId,
    feature: "daily_report",
    schema: ReportSchema,
    system: SYSTEM,
    user: `Today's day card (JSON):\n${JSON.stringify(card)}`,
    models: MODELS,
    effort: "low",
  });
  if (!res.ok) return res;
  const vals = { card: JSON.stringify(card), report: JSON.stringify(res.data), model: res.model, createdAt: new Date() };
  await db
    .insert(dailyReports)
    .values({ userId, date, ...vals })
    .onConflictDoUpdate({ target: [dailyReports.userId, dailyReports.date], set: vals });
  return { ok: true, report: res.data, model: res.model };
}

export const AnswerSchema = z.object({
  answer: z.string().describe("A direct, concise answer (under ~150 words) grounded in the card."),
});

const QA_SYSTEM = `${SYSTEM}

Now answer the user's question about this day using only the card. If the card doesn't contain what's needed, say what data is missing and how to get it (e.g. sync Garmin, log meals).`;

export async function askAboutDay(
  userId: string,
  date: string,
  question: string,
  card?: DayCard,
): Promise<{ ok: true; answer: string } | { ok: false; error: string }> {
  const c = await cardForAi(userId, card ?? (await buildAnalysis(userId, date)).card);
  const res = await structuredCall({
    userId,
    feature: "daily_qa",
    schema: AnswerSchema,
    system: QA_SYSTEM,
    user: `Day card (JSON):\n${JSON.stringify(c)}\n\nQuestion: ${question}`,
    models: MODELS,
    effort: "low",
  });
  return res.ok ? { ok: true, answer: res.data.answer } : res;
}
