import { addDaysStr } from "@legymdary/shared";
import { buildAnalysis, latestDataDate } from "@/lib/analysis/service";
import type { EnergyContext } from "@/lib/energy-data";

/** Names of the connected sleep/recovery sources, for "Garmin is connected but…" messages. */
export function recoverySources(energy: EnergyContext): string[] {
  return [
    energy.garmin && "Garmin",
    energy.oura && "Oura",
    energy.healthConnect && "Health Connect",
    energy.appleHealth && "Apple Health",
  ].filter((s): s is string => !!s);
}

/**
 * Which night Home and Insights show (web and mobile).
 *
 * Today's, normally. The night before only stands in while today's sync
 * hasn't landed; once today's data is in without a night, the watch wasn't
 * worn to bed and `noSleepLastNight` is set. An older night is never shown
 * as if it were current.
 */
export async function recoveryDay(userId: string, energy: EnergyContext, today: string) {
  const todaySynced = energy.garminDays.some((d) => d.date === today);
  const lastNight = await latestDataDate(userId);
  const current = lastNight >= today || (lastNight === addDaysStr(today, -1) && !todaySynced);
  return {
    /** The day to open on. */
    date: current ? lastNight : today,
    /** Newest day with a night of sleep (may be older than `date`). */
    lastNight,
    /** Today's daily data has synced from a watch, ring or phone. */
    todaySynced,
    hasNight: current,
    noSleepLastNight: !current && todaySynced,
  };
}

/** Last night's recovery card for Home (web and mobile): see recoveryDay. */
export async function homeRecovery(
  userId: string,
  energy: EnergyContext,
  today: string,
): Promise<{ card: Awaited<ReturnType<typeof buildAnalysis>>["card"] | null; noSleepLastNight: boolean }> {
  if (!energy.wearable) return { card: null, noSleepLastNight: false };
  const day = await recoveryDay(userId, energy, today);
  return day.hasNight ? { card: (await buildAnalysis(userId, day.lastNight)).card, noSleepLastNight: false } : { card: null, noSleepLastNight: day.noSleepLastNight };
}
