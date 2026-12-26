import { formatPretty } from "./utils";

/**
 * What to say when a day has no night of sleep (Insights and Home, web and
 * mobile): no device connected, nothing synced yet, or synced without sleep.
 */
export function noNightMessage(o: {
  date: string;
  today: string;
  lastNight: string | null;
  todaySynced: boolean;
  sources: string[];
  /** The health store of the phone reading this, when the screen has a button that syncs it. */
  onPhone?: "Apple Health" | "Health Connect";
}): {
  title: string;
  body: string;
  /** The newest recorded night, when it is older than `date` (offer a link to it). */
  lastNight: string | null;
} {
  const list = o.sources.length > 1 ? `${o.sources.slice(0, -1).join(", ")} and ${o.sources[o.sources.length - 1]}` : (o.sources[0] ?? "");
  const one = o.sources.length === 1;
  const older = o.lastNight && o.lastNight < o.date ? o.lastNight : null;
  if (!o.sources.length) {
    return { title: "No watch or ring connected", body: "Connect Apple Health or Health Connect in the One Up phone app to see readiness and sleep.", lastNight: null };
  }
  if (o.date !== o.today) {
    return { title: "No sleep recorded this night", body: `Nothing from ${list} for ${formatPretty(o.date)}.`, lastNight: older };
  }
  if (!o.todaySynced) {
    if (o.onPhone && one && o.sources[0] === o.onPhone) {
      return {
        title: "Nothing synced today yet",
        body:
          o.onPhone === "Apple Health"
            ? "Today's data hasn't arrived from Apple Health. Tap Open Apple Health below (open your watch's own app too, if it has one), then come back. One Up syncs when you return."
            : "Today's data hasn't arrived from Health Connect. Open your watch or fitness app so it writes to Health Connect, then come back and tap Sync.",
        lastNight: older,
      };
    }
    // How each source gets new data: Garmin and Oura sync through their own apps; Apple Health
    // (iPhone) and Health Connect (Android) are read by the One Up phone app when you sync it.
    const how = o.sources.map(
      (src) =>
        ({
          Garmin: "open Garmin Connect to sync your watch",
          Oura: "open the Oura app to sync your ring",
          "Health Connect": "open One Up on your Android phone and sync Health Connect",
          "Apple Health": "open One Up on your iPhone and sync Apple Health (or upload a fresh export)",
        })[src] ?? `sync ${src}`,
    );
    const steps = how.length > 1 ? `${how.slice(0, -1).join(", ")} or ${how[how.length - 1]}` : how[0];
    return {
      title: "Nothing synced today yet",
      body: `${list} ${one ? "is" : "are"} connected, but today's data hasn't arrived. To get it, ${steps}, then refresh.`,
      lastNight: older,
    };
  }
  if (o.onPhone && one && o.sources[0] === o.onPhone) {
    return {
      title: "No sleep for last night",
      body: `${o.onPhone} synced today, but holds no sleep for last night. If you wore your watch or ring, open its app${o.onPhone === "Apple Health" ? " or Apple Health" : ""} so the night is handed over, then come back (tap Sync if it doesn't appear). If you didn't, there is nothing to show for last night.`,
      lastNight: older,
    };
  }
  return {
    title: "No sleep for last night",
    body: `${list} synced today, but there is no sleep for last night. If you wore ${one && o.sources[0] === "Oura" ? "your ring" : "your watch or ring"}, let it finish syncing to your phone, then refresh. If you didn't, there is nothing to show for last night.`,
    lastNight: older,
  };
}
