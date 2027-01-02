/* What the consent screens on the web and the phone say. The Terms and Privacy Policy themselves are web pages (lib/legal.ts). */

/** Date of the current Terms and Privacy Policy. Changing it asks everyone to agree again. */
export const LEGAL_VERSION = "2027-01-02";
export const MIN_AGE = 16;

export const CONSENT_COPY = {
  title: "Your data, your call",
  intro: "Two quick choices before you start. You can change your mind any time in Profile.",
  terms: `I'm ${MIN_AGE} or older and I agree to the Terms and the Privacy Policy.`,
  healthTitle: "Keep my health data",
  health: "One Up stores what you log and sync: workouts, food, weight, sleep and heart rate. It needs this to work. We never sell anything that identifies you, and never use your health data for ads.",
  aiTitle: "Use One Up AI",
  ai: "Reads your meal photos and scans, and writes your coach brief. For this, the photo, your description or that day's numbers are sent to an outside AI company that powers it. Optional.",
} as const;

/** The fewest people behind any number we share. The Privacy Policy promises it. */
export const SHARE_MIN_PEOPLE = 50;
export const SHARE_MIN_AGE = 18;
/** Asked on its own after the rest, and off until they say yes. */
export const SHARE_COPY = {
  title: "Share anonymous stats",
  ask: "Help fund One Up?",
  body: "If you say yes, One Up may sell or share group statistics that include what you log, such as how often people train. You can't be picked out of them.",
  points: [
    "Never your name, email, photos or anything that points to you",
    `Only totals and averages of ${SHARE_MIN_PEOPLE} people or more`,
    "Never data from Apple Health, Health Connect, your watch or ring",
    "One Up works the same either way",
  ],
  hint: "One Up may sell or share group statistics that include what you log. Never anything that identifies you, and never data from Apple Health, Health Connect, your watch or ring. Off unless you turn it on.",
  yes: "Yes, share",
  no: "No thanks",
  more: "More information",
  foot: `For people aged ${SHARE_MIN_AGE} and over. Change it any time in Profile, under Privacy and data. A yes lasts a year, then turns itself off.`,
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
