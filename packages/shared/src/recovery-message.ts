import { formatPretty } from "./utils";

/**
 * What to say when a day has no night of sleep (Insights and Home, web and
 * mobile): no device connected, nothing synced yet, or synced without sleep.
 */
export function noNightMessage(o: { date: string; today: string; lastNight: string | null; todaySynced: boolean; sources: string[] }): {
  title: string;
  body: string;
  /** The newest recorded night, when it is older than `date` (offer a link to it). */
  lastNight: string | null;
} {
  const list = o.sources.length > 1 ? `${o.sources.slice(0, -1).join(", ")} and ${o.sources[o.sources.length - 1]}` : (o.sources[0] ?? "");
  const one = o.sources.length === 1;
  const older = o.lastNight && o.lastNight < o.date ? o.lastNight : null;
  if (!o.sources.length) {
    return { title: "No watch or ring connected", body: "Connect Garmin, Oura, Apple Health or Health Connect to see readiness and sleep.", lastNight: null };
  }
  if (o.date !== o.today) {
    return { title: "No sleep recorded this night", body: `Nothing from ${list} for ${formatPretty(o.date)}.`, lastNight: older };
  }
  if (!o.todaySynced) {
    const onlyApple = one && o.sources[0] === "Apple Health";
    return {
      title: "Nothing synced today yet",
      body: onlyApple
        ? "Upload a new Apple Health export to see last night."
        : `${list} ${one ? "is" : "are"} connected, but today's data hasn't arrived. Open ${one ? `the ${list} app` : "their apps"} to sync, then refresh.`,
      lastNight: older,
    };
  }
  return {
    title: "No sleep recorded last night",
    body: `${list} synced today but recorded no sleep. Wear ${one ? "it" : "your watch or ring"} to bed to get Readiness.`,
    lastNight: older,
  };
}
