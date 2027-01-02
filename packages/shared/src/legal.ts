/* What the consent screens on the web and the phone say. The Terms and Privacy Policy themselves are web pages (lib/legal.ts). */

/** Date of the current Terms and Privacy Policy. Changing it asks everyone to agree again. */
export const LEGAL_VERSION = "2027-01-02";
export const MIN_AGE = 16;

export const CONSENT_COPY = {
  title: "Your data, your call",
  intro: "Agree to all, or pick what you're fine with. Change it any time in Profile.",
  terms: `I'm ${MIN_AGE} or older and I agree to the Terms and the Privacy Policy.`,
  healthTitle: "Keep my health data",
  health: "One Up stores what you log and sync, like workouts, food, weight and sleep. It needs this to work.",
  aiTitle: "Use One Up AI",
  ai: "Reads meal photos and scans, and writes your coach brief. Your photo, description or that day's numbers go to an outside AI company. Optional.",
  agreeAll: "Agree to all",
  agreeSome: "Continue with my choices",
} as const;

/** The fewest people behind any number we share. The Privacy Policy promises it. */
export const SHARE_MIN_PEOPLE = 50;
export const SHARE_MIN_AGE = 18;
/** An optional tick of its own beside the others, and off until they say yes. */
export const SHARE_COPY = {
  title: "Share anonymous stats",
  short: `One Up may sell or share group statistics that include what you log, never anything that identifies you. Optional, for ages ${SHARE_MIN_AGE} and over.`,
  hint: "One Up may sell or share group statistics that include what you log. Never anything that identifies you, and never data from Apple Health, Health Connect, your watch or ring. Off unless you turn it on.",
  tooYoung: `Sharing anonymous stats is only for people aged ${SHARE_MIN_AGE} and over.`,
} as const;

/** The exact error every AI route gives while AI is off, so the apps can offer to turn it on. */
export const AI_OFF = "One Up AI is off. Turn it on in Profile, under Privacy and data.";
export const AI_ASK = {
  title: "Turn on One Up AI?",
  message: "Your photo, description or that day's numbers are sent to an outside AI company that powers One Up AI, to make the estimate or brief. You can turn this off in Profile.",
  action: "Turn on",
} as const;

export const DELETE_ASK = "This deletes your account and everything in it: workouts, food, photos, body and watch data, badges and your Social profile. It can't be undone. Export your data first if you want a copy.";
