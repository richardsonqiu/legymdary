import { MIN_AGE, SHARE_MIN_AGE, SHARE_MIN_PEOPLE } from "@legymdary/shared";

/* The Privacy Policy and Terms, in plain words. They must match what the app does: change them with it, and move LEGAL_VERSION on for anything that matters to people. */

/** Who runs One Up. Shown on the legal pages; a missing value shows as "not set yet". */
export const OPERATOR: { name: string | null; email: string | null; country: string | null } = { name: null, email: null, country: null };

export type LegalSection = { id: string; title: string; body: (string | string[])[] };

export const PRIVACY: LegalSection[] = [
  {
    id: "short",
    title: "The short version",
    body: [
      [
        "We keep what you log and sync so the app can show it back to you.",
        "We never sell anything that identifies you. We don't show ads or use trackers.",
        "We may sell or share anonymous group statistics, only from people who say yes. It's off until you turn it on.",
        "Others see only what you choose to share. Every stat starts off.",
        "One Up AI is optional.",
        "You can export your data or delete your account yourself, any time.",
      ],
    ],
  },
  {
    id: "collect",
    title: "What we collect",
    body: [
      [
        "Account: your email, name and a scrambled (hashed) password. With Google sign-in, your name, email and picture from Google.",
        "What you log: workouts, meals and small meal photos, weight, waist, body fat, body scans, goals, sex, birth year, height and activity level.",
        "What you connect: steps, calories, sleep, heart rate, heart rate variability, breathing, blood oxygen, weight, body fat and activities from Apple Health or Health Connect, including what your watch, ring or scale puts there. Only what you allow, and we only read, never write.",
        "Social: your handle, bio, country if you pick one, follows, likes, published workouts, blocks and reports.",
        "Technical: your IP address and email are used to limit repeated sign-in attempts, and our host keeps short-term server logs.",
      ],
      "We don't ask for your phone's location, contacts or advertising ID.",
      "Garmin and Oura: One Up used to connect to them directly. That has ended and we deleted those keys. If you used it, the history it brought in stays until you delete it in Connections or delete your account. Old Garmin activity records can include where an activity started; we never show that to other people.",
    ],
  },
  {
    id: "health",
    title: "Your health data",
    body: [
      "Much of the above is health data: food, body measurements, sleep, heart rate and training. We keep it only because you said yes, and only to run the features you see: your diary, targets, recovery, trends, badges and recaps.",
      "We never sell or share health data about you as a person, use it for ads, or give it to insurers, employers or data brokers. The one thing we may sell or share is the anonymous group statistics below, if you say yes. Data from Apple Health and Health Connect stays out of even those, whatever you choose, and we never write to them or store it in iCloud. You can stop sharing any time in your phone's Apple Health or Health Connect settings.",
      "The app can't work without this data, so to take back your yes, stop sharing in your phone's health settings and delete that data in Connections, or delete your account. This section is also our consumer health data privacy policy for places that ask for one, such as Washington State.",
    ],
  },
  {
    id: "sharing",
    title: "Anonymous statistics, if you say yes",
    body: [
      "We may earn money by selling or sharing statistics about how people train and eat, for example with researchers, gyms or food and sports companies. We do this only with people who said yes, by ticking Share anonymous stats, choosing Agree to all where it is listed, or turning it on in Profile. It's off until then, and saying no changes nothing in the app.",
      [
        `What they are: totals, averages and trends of groups of at least ${SHARE_MIN_PEOPLE} people, such as how many days a week people train.`,
        "What goes in: the workouts, meals and goals you log by hand, with broad facts such as your age group and country.",
        "What never goes in: your name, email, handle, photos, notes, exact weight, location, anything you told One Up AI, and everything from Apple Health, Health Connect, a watch, a ring or a body scan.",
        "Nobody gets a list of people or a row for each person, even with the names taken off. Whoever receives the statistics must agree not to try to identify anyone.",
      ],
      `It's for people aged ${SHARE_MIN_AGE} and over. You can change your mind any time in Profile, under Privacy and data, and we stop counting you from then on. Statistics already made can't be undone, because nobody in them can be picked out. A yes lasts a year, then it's off unless you say yes again.`,
      "As of the date above, we haven't sold or shared any statistics. If the kind of data or the use changes, we'll ask you again first.",
    ],
  },
  {
    id: "ai",
    title: "One Up AI",
    body: [
      "One Up AI runs on technology from an outside AI company. If you turn it on, we send that company:",
      ["Meal estimates: the photo or your description.", "Body scans: the screenshots you pick.", "Coach brief and questions: that day's numbers, such as sleep, food, training and body data, and your question."],
      "We don't send your name or email. The company's business terms say it doesn't train its models on this, and its standard is to delete it within 30 days unless the law or a safety review needs longer. Health data that reached us through Apple Health or Health Connect can be part of that day's numbers. Data we once got directly from Oura is not.",
      "You can turn One Up AI off in Profile, under Privacy and data. Meals can always be typed in by hand.",
    ],
  },
  {
    id: "others",
    title: "What other people see",
    body: [
      "Nothing, until you create a Social profile. Then people on One Up can find your handle, name and bio. Each stat and your activities stay hidden until you turn them on, and with a private account only followers you approve see them.",
      "Workouts you publish and thumbs up you give can be seen by others. Your weights are never published. If you join the weekly challenge, your handle and points show on the leaderboards. An image you share to Instagram or elsewhere follows that app's rules.",
    ],
  },
  {
    id: "companies",
    title: "Companies that help us run it",
    body: [
      [
        "Vercel: hosts the website and app server.",
        "Turso: stores the database.",
        "An outside AI company: powers One Up AI, if you turn it on.",
        "Google: sign-in, if you use it.",
        "Apple Health and Health Connect: pass us the data you allow on your phone. Apple's and Google's own privacy policies cover what they hold.",
      ],
      "They may use the data only to provide their service to us. We may also share data if the law requires it, or to protect someone's safety. If One Up is ever sold or merged, we'll tell you before your data moves, and you can delete it first.",
      "These companies work in several countries, including India, where our server runs, and the United States, so your data may be processed outside your own country.",
    ],
  },
  {
    id: "keep",
    title: "How long we keep it",
    body: [
      "We keep your data while you have an account. When you delete your account, it's removed from our live database right away. Backup copies kept by our database host expire on its own schedule.",
      "Photos you send for an estimate aren't stored in full. Only the small picture saved with the meal is.",
    ],
  },
  {
    id: "rights",
    title: "Your choices and rights",
    body: [
      [
        "See and correct your data in the app.",
        "Export workouts, food, body and watch data as CSV files.",
        "Turn off One Up AI, anonymous statistics, or anything you share on Social.",
        "Stop sharing from Apple Health or Health Connect, and delete what they sent.",
        "Delete your account in Profile, under Privacy and data.",
      ],
      "Depending on where you live, such as the EU, the UK, Singapore or some US states, the law gives you these and other rights, including to object, to limit how we use your data and to complain to your data protection authority. We don't treat you differently for using them.",
      "Where EU or UK law applies, we rely on your consent for health data, AI and anonymous statistics, on our contract with you to run your account, and on our legitimate interest in keeping the service secure.",
    ],
  },
  {
    id: "safe",
    title: "Keeping it safe",
    body: ["Data travels encrypted. Passwords are hashed. No service is perfectly secure. If a breach puts your data at risk, we'll tell you and the authorities as the law requires."],
  },
  {
    id: "cookies",
    title: "Cookies",
    body: ["Only the ones the app needs: to keep you signed in, know your time zone, remember who invited you for a day, and keep your light or dark setting. There are no advertising or analytics cookies."],
  },
  { id: "age", title: "Age", body: [`One Up is for people aged ${MIN_AGE} and over. If you think someone younger has an account, tell us and we'll delete it.`] },
  { id: "changes", title: "Changes", body: ["If we change something that matters, we'll ask you in the app before you carry on. The date at the top shows the latest version."] },
];

export const TERMS: LegalSection[] = [
  {
    id: "short",
    title: "The short version",
    body: [["One Up is a diary and a guide, not a doctor.", "Train within your limits.", "Be decent to other people.", "Your data stays yours."]],
  },
  { id: "who", title: "Who can use it", body: [`You must be ${MIN_AGE} or older. If you're under the age of adulthood where you live, a parent or guardian must agree to these terms too. Keep your password to yourself and give us a real email.`] },
  {
    id: "medical",
    title: "Not medical advice",
    body: [
      "One Up isn't a medical device and doesn't diagnose, treat or prevent anything. Calories, targets, readiness, sleep scores and AI answers are estimates and can be wrong.",
      "Talk to a doctor before you start a new diet or training plan, and don't put off getting help because of something you read here. This matters most if you're pregnant, have a health condition, take medication, or have or have had an eating disorder. If tracking food makes you feel worse, stop and talk to someone you trust. In an emergency, call your local emergency number.",
    ],
  },
  { id: "training", title: "Training is at your own risk", body: ["Exercise can injure you. You decide what to lift, how far to run and when to stop. Workouts published by other people aren't checked by us, so judge whether they suit you. Stop if you feel pain, dizziness or shortness of breath."] },
  { id: "ai", title: "One Up AI", body: ["One Up AI reads meal photos and scans and writes the coach brief. It makes mistakes. Check its numbers before you rely on them, above all for allergies: never use One Up to decide whether food is safe for you."] },
  {
    id: "social",
    title: "Being on Social",
    body: [
      "Don't post anything that is hateful, sexual, violent, harassing, false about a real person, illegal or someone else's. Don't pretend to be someone else, promote starving, purging or drugs, send spam, or cheat the leaderboards.",
      "There is no tolerance for abuse. You can block and report people and workouts in the app. We may remove content or close accounts that break these rules.",
    ],
  },
  { id: "content", title: "Your content", body: ["What you log and post stays yours. You let us store, show and adapt it only to run One Up, such as showing a workout you published to others. That ends when you delete it or your account, except for copies other people already saved to their own diary."] },
  {
    id: "connected",
    title: "Health apps and app stores",
    body: [
      "Connecting Apple Health or Health Connect is up to you, and so is what your watch or ring puts there. Their own terms apply too, and they can change or stop at any time. Apple, Google and the makers of your devices don't sponsor or endorse One Up, and as far as the law allows, neither they nor their suppliers are responsible to you for One Up or for the data shown in it.",
      "If you got the app from Apple or Google, these terms are between you and us, not them. They don't provide support for One Up. Apple and its subsidiaries may enforce these terms as a third party that benefits from them.",
    ],
  },
  { id: "fair", title: "Fair use of the app", body: ["Don't break into it, overload it, scrape it, copy it or use it to harm others. The app, its design and its artwork are ours or our licensors'."] },
  { id: "price", title: "Price", body: ["One Up is free today. If we add paid features, we'll show the price first and you'll only pay if you agree."] },
  { id: "ending", title: "Ending it", body: ["You can delete your account at any time in Profile. We may suspend or close an account that breaks these terms, or stop offering One Up. If we stop, we'll try to give you time to export your data."] },
  {
    id: "liability",
    title: "What we're responsible for",
    body: [
      "One Up is provided as it is. We don't promise that it's always available, accurate or free of errors.",
      "As far as the law allows, we aren't responsible for injuries, lost data or indirect losses from using One Up, and our total responsibility is limited to what you paid us in the last 12 months.",
      "Nothing here limits rights you have by law, or our responsibility for things that can't be limited, such as death or injury caused by our negligence, or fraud.",
    ],
  },
  { id: "changes", title: "Changes", body: ["If we change these terms in a way that matters, we'll ask you to agree in the app. If you don't agree, you can export your data and delete your account."] },
];
