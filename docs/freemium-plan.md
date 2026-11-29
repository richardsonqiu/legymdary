# One Up freemium plan: Free vs Pro

**Status:** parked. One Up is in beta: everything is open, and the landing
page says "Beta" with no pricing. Come back to this plan after the beta,
once there's real usage data to pick the limits with. Nothing here is built.

**Goal:** a free version people use every day and tell friends about, and a
paid tier that's clearly worth paying for once the habit is formed.

---

## 1. Principles

1. **The daily habit is free.** Logging food and workouts, seeing today's
   rings and keeping streaks must never hit a paywall. If logging is
   annoying for free users, they leave before they ever see the value.
2. **Pay for the "why" and the "what next".** Free tells you *what*
   happened (the numbers). Pro explains *why* (contributors, drivers,
   patterns) and *what to do* (coach brief, adaptive targets, the
   progressive plan).
3. **Pay where it costs us money.** AI calls are cheap per call but scale
   with use. Generous fixed limits for free, near-unlimited for Pro.
4. **Wearables connect for free.** Connecting Garmin or Oura is how people
   discover the app. Gating the connection itself would hurt sign-ups.
   Gate the depth of analysis on that data instead.
5. **Show the locked value, don't hide it.** A free user should see that
   something exists, for example "3 patterns found in your data", with a
   preview and an Upgrade button. Not a missing screen.
6. **Enforce on the server.** Every Pro check also happens in the API and
   server actions, not only in the UI, so the mobile app and the web can't
   be bypassed.

---

## 2. Feature split

✅ = included, ◐ = limited, 🔒 = Pro only.

### Logging (the habit)

| Feature | Free | Pro |
|---|---|---|
| Manual food logging, search, My menu (pinned meals), skip meals | ✅ | ✅ |
| AI meal estimate (photo or text) | ◐ **3 a day** | ✅ fair use (60 a day) |
| Meal photo on the timeline and meal page | ✅ | ✅ |
| Workout logging, sets, live tracker, history | ✅ | ✅ |
| Exercise library with animations and how-to guides | ✅ | ✅ |
| PR detection | ✅ | ✅ |
| Spreadsheet workout import | ✅ | ✅ |
| Weigh-ins and measurements | ✅ | ✅ |

### Today (Home)

| Feature | Free | Pro |
|---|---|---|
| Score rings (Readiness, Sleep, Food, Steps, Battery) | ✅ | ✅ |
| Calorie and macro targets from the plan | ✅ | ✅ |
| Today guide, timeline, streaks, consistency calendar | ✅ | ✅ |
| Popups (big burn, on track, off track) | ✅ | ✅ |
| Morning sleep summary card | ◐ headline and score | ✅ with stages, drivers and tip |

### Insights (the "why")

| Feature | Free | Pro |
|---|---|---|
| Readiness score and band | ✅ | ✅ |
| Readiness contributors (HRV, resting HR, sleep, load, and so on) | ◐ top 1 | ✅ all, with "vs your usual" |
| Watch-outs (illness signal, HRV drop, load spike) | ✅ (safety, always free) | ✅ |
| Personal patterns ("late meals go with lower sleep scores") | 🔒 count and preview only | ✅ |
| 30-day trend charts | ◐ 7 days | ✅ 30 days and all history |
| Coach's brief (AI) | 🔒 one free sample in week 1 | ✅ daily |
| Ask about your day (AI) | 🔒 | ✅ 30 questions a day |

### Food insight

| Feature | Free | Pro |
|---|---|---|
| Meal quality band (Limited, Fair, Good, Nutritious) | ✅ | ✅ |
| Full nutrient breakdown and explainers per meal | ◐ protein and fiber | ✅ all six |
| Meal timing clock and regularity, with tips | 🔒 calibrating view | ✅ |
| Calorie balance week | ✅ | ✅ |
| Calorie balance month and year | 🔒 | ✅ |

### Goals and plan

| Feature | Free | Pro |
|---|---|---|
| Goal weight or body fat, pace, safety floor | ✅ | ✅ |
| Formula maintenance (BMR × activity) | ✅ | ✅ |
| **Adaptive maintenance** (measured from your log and weight) | 🔒 | ✅ |
| **Weekly or monthly target reviews**, with adaptive auto-adjust | 🔒 | ✅ |
| Activity bonus calories from your watch | 🔒 | ✅ |
| Goal date and the three pace options | ✅ | ✅ |

### Training plan

| Feature | Free | Pro |
|---|---|---|
| Recommended session today (split and exercises) | ✅ | ✅ |
| Progressive overload targets (weight and reps from last time) | 🔒 | ✅ |
| Readiness-adjusted session (lighter on low days) | 🔒 | ✅ |

### Devices and body

| Feature | Free | Pro |
|---|---|---|
| Connect devices | ◐ **1 device** | ✅ all, with per-category source choice |
| Body-scan reading (InBody, AI) and comparison | ◐ 1 scan | ✅ unlimited, with segment advice |
| Recaps | ✅ week | ✅ week, month and year |
| Data export (CSV and JSON) | ✅ (your data stays yours) | ✅ |

**Why these lines:**

- **Logging and safety stay free.** Logging is the habit. Watch-outs like
  the illness signal and low SpO2 are a health matter, so they stay free.
- **Pro is the coaching layer.** Contributors, patterns, the AI brief,
  adaptive targets and progressive overload are what turn data into
  decisions. That's the value people pay for in Oura's membership,
  WHOOP and MacroFactor.
- **AI limits are about cost,** but 3 meal estimates a day is enough for a
  free user to love the feature.

---

## 3. Trial and paywall moments

- **14-day Pro trial at sign-up, no card needed.** It lines up with
  calibration: readiness needs about 10 to 14 nights of baseline, and meal
  timing needs 5 logged days. So the trial ends just as the deep insights
  come alive. Show a countdown on Home in the last 3 days.
- **Upgrade prompts:** contextual, at most once a day each, and never during
  logging.
  1. After the 3rd AI meal estimate of the day: "Unlimited estimates with
     Pro".
  2. Opening Patterns: "We found 3 patterns in your data".
  3. A target review with a suggested change: "Pro can adjust this for you
     each week".
  4. The end-of-week recap: "See your month and year".
  5. Logging a set where Pro would suggest +2.5 kg: "Pro tells you when to
     add weight".
- **Existing users:** they keep Pro free for 3 months when this launches.
  It's a thank-you, and it avoids a backlash.

---

## 4. What it costs to serve a user

AI costs below use the price table in `lib/food-ai.ts` (Haiku 5.5 at
$0.10 / $0.50 per million input and output tokens). **Check current pricing
before setting prices.**

| Call | Tokens (about) | Cost per call (about) |
|---|---|---|
| Meal estimate (photo) | 2.5k in, 1.5k out | $0.001 |
| Coach's brief | 3k in, 0.4k out | $0.0005 |
| Question | 3k in, 0.2k out | $0.0004 |
| Body-scan read | 2k in, 0.8k out | $0.0006 |

**A heavy Pro user** (4 meal estimates a day, a daily brief, 2 questions a
day) costs about **$0.15 a month** on Haiku. If calls often fall back to
Sonnet, which costs about 20 times more, that rises to around $1 to $3.
Watch the share of calls that fall back in `ai_usage`. A free user at
3 estimates a day costs about $0.09 a month at most.

**Other costs:** hosting (Vercel and the database), and wearable API terms.
Check the Garmin and Oura developer terms for commercial use before
charging. Garmin's Health/Connect developer programme needs approval for
production use.

**Pricing to test:**

- Pro at about **US$5.99 a month or US$39.99 a year**, with the yearly plan
  pushed as about 45% off.
- Compare with what similar apps charge at launch time: MacroFactor, the
  MyFitnessPal Premium plans, the Oura membership, Strong or Hevy Pro.
- One Up combines food, training and recovery, which supports pricing at the
  higher end of single-purpose apps.
- **Naming:** "Pro" is clearer than "Pro Max". If a third tier is wanted
  later, "Max" could add things that cost real money: a human coach
  check-in, a family or coach plan, or a higher-tier AI model.

---

## 5. How to build it

### 5.1 Data

- **New `entitlements` table:**
  - `userId`, `plan` (free, pro or trial), `source` (stripe, apple, google or
    promo), `expiresAt`, `trialEndsAt`.
  - It's the single source of truth that every check reads.
- **Usage counters:** reuse the existing `rate_limits` table, and make the
  daily AI limits depend on the plan. For example `ai:day:${userId}`
  becomes 3 for free and 60 for Pro.

### 5.2 One shared feature list

`packages/shared/src/plans.ts`:

```ts
export const FEATURES = {
  aiMealEstimate: { free: { perDay: 3 }, pro: { perDay: 60 } },
  coachBrief: { free: false, pro: true },
  patterns: { free: "preview", pro: true },
  adaptiveTargets: { free: false, pro: true },
  devices: { free: 1, pro: Infinity },
  // …
} as const;
export function can(plan: Plan, feature: keyof typeof FEATURES) { /* … */ }
```

- **Web:** server components and actions call `can()` on the server.
- **Mobile:** the API's `/me` returns the plan, so the app can show locks.
  The API refuses gated calls with 402 and `{ upgrade: true }`.

### 5.3 Payments

- **Web: Stripe Checkout** for monthly and yearly plans, the Stripe Customer
  Portal for managing them, and a webhook that updates `entitlements`.
- **iOS and Android: in-app subscriptions** through the App Store and
  Google Play. Apps that sell digital features generally have to use the
  stores' own payment systems; the rules differ by country and change, so
  check the current App Store and Play policies.
- **RevenueCat** is recommended to handle both stores and Stripe in one
  place. It sends one webhook into `entitlements`, so a purchase on the
  phone unlocks Pro on the web and the other way round.

### 5.4 UI

- **Lock badge:** a small "Pro" chip on locked cards, with a blurred
  preview where it helps (Patterns, the full contributors list).
- **Upgrade sheet:** what Pro adds, monthly and yearly prices, the trial
  status, and a restore-purchases button (the app stores require it).
- **Settings:** the current plan, the renewal date and a Manage button.

### 5.5 Rollout steps

1. Add `entitlements` and `can()`; everyone is Pro. Nothing changes for
   users.
2. Add the server checks, with "free" behaviour hidden behind a feature
   flag. Test both plans.
3. Add Stripe on the web, then RevenueCat with the store subscriptions on
   mobile.
4. Add the trial for new sign-ups, plus the 3-month grace period for
   existing users.
5. Turn on the free limits. Measure: trial-to-paid conversion, day-7 and
   day-30 retention of free users, and AI cost per user.

---

## 6. Open decisions

1. **One device free, or all devices free?** One keeps a clear reason to
   upgrade, but someone with a Garmin plus an Oura may find it petty.
   Alternative: all devices free, and per-category source choice in Pro.
2. **3 or 5 free AI meal estimates a day?** 3 covers the main meals. 5 is
   friendlier, and costs a few cents a month more per free user.
3. **Should the coach brief be free once a week** (say Monday) to show what
   it does?
4. **Free with ads?** Not recommended: ads cheapen a calm, private health
   app, and the revenue per user is small.
