import type { InsightsResponse } from "@legymdary/shared";
import { buildAnalysis } from "@/lib/analysis/service";
import { getEnergyContext } from "@/lib/energy-data";
import { recoveryDay, recoverySources } from "./home-recovery";
import { userToday } from "@/lib/session";
import { addDaysStr } from "@legymdary/shared";
import { askAboutDay, generateDailyReport, getStoredReport, type Report } from "@/lib/analysis/report";
import { aiRefusal } from "@/lib/consent";
import { rateLimit } from "@/lib/rate-limit";
import { DAY, clip, safeDate, UserError } from "./util";

/** The day card and 30-day series the web Insights page shows, as a compact DTO (the AI brief is not included). */
export async function insightsDto(userId: string, requested: string | null): Promise<InsightsResponse> {
  const today = await userToday();
  // A day further ahead than tomorrow has no data and would scan the whole history for nothing.
  if (requested && requested > addDaysStr(today, 1)) throw new UserError("Invalid date");
  const energy = await getEnergyContext();
  const day = await recoveryDay(userId, energy, today);
  // Open on today, like Home: never an older day as if current.
  const latest = day.date;
  const date = requested ?? latest;
  const { card, series } = await buildAnalysis(userId, date);
  const n = card.lastNight;
  const y = card.yesterday;
  const r = card.readiness;
  return {
    date,
    latest,
    today,
    lastNight: day.lastNight,
    todaySynced: day.todaySynced,
    sources: recoverySources(energy),
    hasWearableData: card.coverage.garminDays + card.coverage.sleepDays + card.coverage.hrvDays > 0,
    readiness: r
      ? {
          score: r.score,
          band: r.band,
          label: r.label,
          confidence: r.confidence,
          contributors: r.contributors.map((c) => ({ label: c.label, score: c.score, detail: c.detail })),
        }
      : null,
    sleep:
      n.sleepHours != null || card.sleep
        ? {
            hours: n.sleepHours,
            needHours: n.sleepNeedHours,
            score: n.sleepScore,
            bedtime: n.bedtime,
            wake: n.wake,
            hrv: n.hrv,
            hrvUsual: n.hrvUsual,
            restingHr: n.restingHr,
            restingHrUsual: n.restingHrUsual,
            bodyBatteryAtWake: n.bodyBatteryAtWake,
            headline: card.sleep?.headline ?? null,
            verdict: card.sleep?.verdict ?? null,
          }
        : null,
    sleepDebtHours: card.sleepDebtHours,
    yesterday: {
      date: y.date,
      strain: y.strain,
      eatenKcal: y.eatenKcal,
      burnedKcal: y.burnedKcal,
      netKcal: y.netKcal,
      protein: y.protein,
      carbs: y.carbs,
      fat: y.fat,
      meals: y.meals,
      skippedMeals: y.skippedMeals,
      fullyLogged: y.fullyLogged,
      steps: y.steps,
      strengthSets: y.strengthSets,
      activities: y.activities.length,
      load: y.load,
      strengthVolumeKg: y.strengthVolumeKg,
      intensityMinutes: y.intensityMinutes,
      stressAvg: y.stressAvg,
      lastMeal: y.lastMeal,
      alcohol: y.alcohol,
      activityList: y.activities,
    },
    sleepSummary: card.sleep,
    bodyBattery: card.bodyBattery,
    bodyComposition: card.bodyComposition,
    load: card.load,
    sleepConsistency: card.sleepConsistency,
    trends7d: card.trends7d,
    energy7d: card.energy7d,
    flags: card.flags,
    patterns: card.patterns.map((p) => p.text),
    coverage: { sleepDays: card.coverage.sleepDays, hrvDays: card.coverage.hrvDays, loggedDays: card.coverage.loggedDays },
    series: series.map((s) => ({ date: s.date, readiness: s.readiness, hrv: s.hrv, rhr: s.rhr, sleepHours: s.sleepHours, eaten: s.eaten, burned: s.burned })),
  };
}

/** The stored AI brief for a day, or null when none was made yet. */
export async function storedReport(userId: string, date: string): Promise<{ report: Report; model: string; createdAt: string } | null> {
  const r = await getStoredReport(userId, safeDate(date));
  return r ? { report: r.report, model: r.model, createdAt: new Date(r.createdAt).toISOString() } : null;
}

/** Makes (or remakes) the AI brief for a day. 12 per day per user, shared by the web and the phone. */
export async function makeReport(userId: string, date: string): Promise<{ ok: true; report: Report; model: string } | { ok: false; error: string }> {
  const off = await aiRefusal(userId);
  if (off) return { ok: false, error: off };
  const limit = await rateLimit(`ai:report:${userId}`, 12, DAY);
  if (!limit.ok) return { ok: false, error: "Daily report limit reached. Try again tomorrow." };
  return generateDailyReport(userId, safeDate(date));
}

/** Answers a question about one day from its day card. 30 per day per user. */
export async function askDay(userId: string, date: string, question: string): Promise<{ ok: true; answer: string } | { ok: false; error: string }> {
  const q = clip(question, 500);
  if (q.length < 3) return { ok: false, error: "Type a question first." };
  const off = await aiRefusal(userId);
  if (off) return { ok: false, error: off };
  const limit = await rateLimit(`ai:qa:${userId}`, 30, DAY);
  if (!limit.ok) return { ok: false, error: "Question limit reached for today." };
  return askAboutDay(userId, safeDate(date), q);
}
