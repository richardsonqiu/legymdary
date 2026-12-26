/**
 * Devices One Up talks to directly, with a key or sign-in of their own. Off: nothing connects or syncs,
 * their screens stay out of the menus, and the stored keys are deleted at the next deploy
 * (scripts/retire-connections.ts). The history they brought in stays. Set to true to bring one back.
 */
export const DIRECT_SYNC: Record<"garmin" | "oura", boolean> = { garmin: false, oura: false };

export const PAUSED_SYNC = {
  title: "Garmin and Oura sync has ended",
  body: "One Up now gets watch and ring data through Apple Health or Health Connect in the phone app. Your history is still here, and your Garmin and Oura keys have been deleted from One Up.",
  error: "Garmin and Oura sync has ended. Use Apple Health or Health Connect in the phone app instead.",
} as const;
