# One Up: every analysis, how it works, and its thresholds

This document lists everything the app works out from your data. For each
one it covers what you see, which inputs it uses, how it is calculated, the
exact thresholds, and whether **code** or **AI** does the work.

`docs/analysis-plan.md` is the original design and research behind the
recovery maths. This document describes what the code does today.

---

## 1. The short answer: coded rules vs AI

**Almost everything is coded rules.** Every score, threshold, target,
colour and verdict comes from plain code: the same inputs always give
the same answer. That keeps it free to run, instant, testable and
explainable.

AI (Claude) is used in only four places, and never for arithmetic:

| AI feature | What the AI does | What stays coded |
|---|---|---|
| **Meal estimate** (photo or text) | Recognises the food and portions, and estimates calories, protein, carbs, fat, fiber, added sugar, processing level and "is it a drink" per item. It shows its reference values and arithmetic. | Meal quality score, totals, budgets, targets, every colour |
| **Body-scan reading** (InBody sheet or app screenshot) | Reads the printed numbers (weight, muscle, fat, segments) off the image. You review them before saving. | Every comparison, verdict and advice from the scan |
| **Coach's brief** (Insights) | Turns the computed day card into a short written brief. | Every number in it. The prompt forbids computing or inventing values. |
| **Ask about your day** (Insights Q&A) | Answers a question using only the day card. | Same as the brief |

**Oura data never goes to AI.** For any user with Oura data, the coach's brief
and answers receive only self-logged data (food, gym, weigh-ins, scans, plan);
every watch and ring value is removed first (`cardForAi`). This follows Oura's
API agreement, and stays so until Oura gives written consent (`OURA_AI_CONSENT`).

Models: Claude Haiku 5.5 first, with Claude Sonnet 5.5 as a backup if Haiku
fails or refuses. Both can be changed with environment variables. Effort is
"low" to keep cost down. Every call's tokens and estimated cost are logged in
the `ai_usage` table (`lib/ai/structured.ts`, `lib/food-ai.ts`).

| AI limit per user | Value |
|---|---|
| Meal estimates | 8 a minute, 60 a day (`MEAL_AI_DAILY_LIMIT`) |
| Coach's brief | 12 a day |
| Questions | 30 a day |
| Body-scan reads | 20 a day |

---

## 2. Where the data comes from

| Source | What it gives | How it arrives |
|---|---|---|
| **Garmin** | Sleep (stages, score, need), HRV, resting HR, Body Battery, stress, steps, calories burned, activities | Garmin cloud API, synced in the background (at most once every 10 minutes) |
| **Oura** | Sleep, HRV, resting HR, readiness, activity | Oura cloud API, synced in the background |
| **Apple Health** | Steps, calories, resting HR, sleep, weight, workouts | The iPhone app reads it when you tap Sync now. The web app accepts an export file upload. |
| **Health Connect** | The same as Apple Health, on Android | The Android app reads it when you tap Sync now |
| **You** | Meals, skipped meals, workouts and sets, weigh-ins, measurements, body scans, goals | Logged in the app |

**When two devices report the same thing** (`lib/sources.ts`): each
device's numbers are stored separately. You can pick a device per category
(sleep, recovery, activity, workouts). On "Auto" the order is
Garmin → Oura → Apple Health → Health Connect. For each day the first device
in that order with data wins, and the next one fills gaps. Stress and Body
Battery always come from Garmin, because only Garmin measures them.

**The day row** (`lib/analysis/extract.ts`): every analysis below reads one
merged row per day. Each row combines that day's wearable numbers, food
totals, meal times, skipped meals, strength sets and volume, and body stats.
Sleep is dated by the morning it ended.

---

## 3. Recovery (Home rings, Insights)

### 3.1 Personal baselines (used by most recovery maths)

- **What:** your "usual" for HRV, resting HR, breathing rate and so on.
- **How:** the mean and standard deviation of the **previous 28 days**, not
  counting the day itself.
- **Minimum data:** at least **10 days** with a value; before that there is
  no baseline.
- **z-score:** how far today is from usual, measured in standard deviations
  and capped at ±3.
- **File:** `lib/analysis/metrics.ts` (`baselineAt`, `zScore`).

### 3.2 Readiness score (0 to 100), coded

Shown in the Readiness ring and on the Insights hero card. It's a weighted
average of up to seven contributors. Each contributor's score (0 to 100) is
read off a curve. Between the listed points it moves in a straight line, and
beyond the ends it stays at the end value.

| Contributor | Weight | Input | Curve (input → score) |
|---|---|---|---|
| **HRV** | 30 | Last night's HRV as a z-score vs your 28-day baseline | −3 → 0, −2 → 30, −1 → 75, −0.25 → 100, up to +2.5 → 100, +3 → 85. A very unusual spike gets a mild penalty. |
| **Resting HR** | 20 | Sleeping average HR (or resting HR) as a z-score | +0.25 or lower → 100, +1 → 75, +2 → 30, +3 → 0. Higher than usual is worse. |
| **Sleep** | 20 | Sleep score, if available | 40 → 0, 60 → 55, 80 or more → 100 |
| | | Otherwise, hours as a share of sleep need | 60% → 0, 80% → 60, 95% or more → 100 |
| **Body Battery** | 15 | Garmin Body Battery at wake | 20 → 0, 40 → 45, 60 → 80, 80 or more → 100 |
| **Sleep balance** | 10 | Sleep debt over 7 nights (3.3) | 0 h → 100, 2 h → 80, 5 h → 30, 8 h → 0 |
| **Load balance** | 10 | Acute : chronic training load ratio up to yesterday (3.4) | under 0.6 → 70; 0.6 to 1.3 → 100; 1.3 to 1.5 → 100 down to 40; 1.5 to 1.8 → 40 down to 0 |
| **Breathing** | 10 | Breathing rate z-score and lowest SpO2 | 0 if breathing rate is more than 2 SD above usual or SpO2 dips below 88%; otherwise 100 |

- **Missing contributors:** a contributor without data is left out, and
  the weights are re-balanced over the ones present. There's no score at all
  unless HRV, resting HR or sleep is available.
- **Bands:**

  | Score | Band | Label |
  |---|---|---|
  | 70 or more | push | "Ready to push" |
  | 45 to 69 | normal | "Train as planned" |
  | under 45 | easy | "Take it easy" |

- **Confidence:**
  - **High:** HRV, resting HR and sleep are all present, and the present
    weights add up to 80 or more.
  - **Medium:** two of those three are present.
  - **Low:** otherwise.
- **Word under the ring** (`toneWord`):

  | Score | Word |
  |---|---|
  | 85 or more | Optimal |
  | 70 to 84 | Good |
  | 50 to 69 | Fair |
  | under 50 | Pay attention |

- **Ring colour:**

  | Score | Colour |
  |---|---|
  | 75 or more | Accent |
  | 50 to 74 | Neutral |
  | under 50 | Amber |

- **File:** `lib/analysis/metrics.ts` (`readinessAt`)

### 3.3 Sleep need, sleep debt and consistency, coded

- **Sleep need:**
  - Garmin's own sleep need when it's between 4 and 12 hours.
  - Otherwise **7.5 h**.
- **Sleep debt:**
  - The sum of (need − slept) over the last **7 nights**, never below 0.
  - Needs at least **3 nights** of data.
- **Bedtime consistency:**
  - The standard deviation of bed and wake times over 7 nights.
  - Needs at least 4 nights.
  - The coach brief mentions it when bedtime varies by more than 60 minutes.

### 3.4 Training load, load balance and strain, coded

- **Daily load:**
  - Garmin's activity training load, plus strength volume ÷ 100.
  - So 10,000 kg·reps of lifting counts as 100.
- **Load balance:**
  - The acute load (7-day exponentially weighted average) divided by the
    chronic load (28-day exponentially weighted average).
  - It starts only 27 days after your training data begins, so a short
    history can't fake a spike.
- **Strain (0 to 21)**, in the style of WHOOP:
  - `21 × (1 − e^(−load / k))`.
  - `k` is chosen so that your own 90th-percentile day over the last 90 days
    scores about **16**.
  - Before 5 training days, that 90th percentile defaults to a load of 150.
- **Flag:** a load ratio above **1.5** raises the warning "Training jumped
  to X× your usual load".

### 3.5 Morning sleep summary, coded

This is the "Last night" card on Home and Insights, built in
`lib/analysis/sleep.ts`. It makes no AI call, so it's instant.

- **Verdict:**
  - Garmin's own rating when it has one.
  - Otherwise from the score: **90 or more excellent**, **80 to 89 good**,
    **60 to 79 fair**, **under 60 poor**.
  - Without a score, from the share of sleep need: **95% or more good**,
    **80% or more fair**, otherwise poor.
- **Stages:**
  - Deep sleep is typically **13 to 23%** of sleep, and REM **20 to 25%**.
  - Below the range is "low", above it is "high".
- **Efficiency:** time asleep ÷ time in bed.
- **"Vs your usual":** compares with the average of the previous 14 nights
  (needs at least 5). A difference under 3 points counts as "about the same".
- **What helped (good drivers):**
  - Met your sleep need.
  - Deep sleep 17% or more.
  - REM 20% or more.
  - Awake 15 minutes or less.
  - Bedtime within 20 minutes of usual.
  - HRV at or above usual.
  - Body Battery gained 60 or more overnight.
- **What hurt (bad drivers):**
  - Sleep **45 minutes or more** short of need.
  - Deep or REM sleep below the typical range.
  - Awake **40 minutes or more**.
  - Bedtime **45 minutes or more** later than usual.
  - HRV below **85%** of usual.
  - Resting HR **5 bpm or more** above usual.
  - SpO2 below **88%**.
  - Body Battery gained under **30** despite 6.5 hours or more of sleep.
- **Driver limits:** up to 4 bad drivers are shown, and 1 or 2 good ones.
- **Tip:** the first of these that applies is used:
  1. Sleep debt is 2 h or more: suggest a bedtime 30 minutes earlier than
     usual.
  2. Bedtime was 45 minutes or more late: aim for your usual bedtime.
  3. Deep sleep was low: finish dinner 3 hours before bed.
  4. Awake 40 minutes or more: keep the room dark and cool, and avoid
     caffeine after 2 pm.
  5. A good night: keep the same bedtime.

### 3.6 Watch-outs (flags), coded

Shown under Insights and given to the coach brief.

| Flag | Rule |
|---|---|
| HRV suppressed | HRV more than 1 SD below usual for **3 or more days in a row** |
| Load spike | Load ratio above **1.5** |
| Possible illness | Breathing rate **and** resting HR both more than **1.5 SD** above usual |
| Low oxygen | Lowest overnight SpO2 below **88%** (suggests seeing a doctor if it repeats) |
| Low recharge | Body Battery at wake below **35** |
| Poor recharge despite sleep | 7 h or more of sleep but under **30** Body Battery gained |
| Drained yesterday | Body Battery hit **5 or lower** yesterday |
| Sleep debt | **5 h or more** over the week |
| Patchy food log | Fewer than **4 of the last 5 to 7 days** fully logged |
| Low protein | Under **80%** of the protein target on **4 or more** of the last 7 days |

### 3.7 Personal patterns, coded statistics

These are associations found in your own history. Each candidate pair below
is tested with a **Spearman rank correlation**. Most compare one day with
the following night or morning.

- **The pairs tested:**
  - Late last meal vs sleep score.
  - Calories vs sleep score.
  - Alcohol vs next-night HRV.
  - Training load vs next-night HRV.
  - Stress minutes vs next-morning Body Battery.
  - Training load vs next-morning Body Battery.
  - Alcohol vs Body Battery.
  - Protein vs sleep.
  - Steps vs sleep.
  - Sleep length vs daytime stress.
  - Sleep length vs calories eaten.
- **Shown only when** all of these hold:
  - At least **12 paired days** (for yes/no inputs like alcohol, at least 4
    days on each side).
  - |rho| is **0.35 or more**.
  - p is **under 0.05**.
- **Limit:** the 4 strongest are shown.
- **Wording:** always "goes with", never "causes".

### 3.8 Which night Home and Insights show, coded

`lib/services/home-recovery.ts` (`recoveryDay`):

- **Normally:** today's night.
- **Early morning:** yesterday's night stands in only while today's sync
  hasn't arrived yet.
- **Never:** an older night shown as if it were current.

When there's no night, a shared message (`noNightMessage`) says why:
- No device connected.
- "Nothing synced today yet", with how each device syncs.
- "No sleep recorded last night", when it synced but you didn't wear it to
  bed.

### 3.9 A second, simpler readiness (legacy), coded

`packages/shared/src/energy.ts` (`readiness`) votes on four signals:

| Signal | Good | Poor |
|---|---|---|
| Sleep score | 80 or more | under 60 |
| Sleep hours (when there's no score) | 7 or more | under 6 |
| Garmin HRV status | "Balanced" | low or unbalanced |
| Body Battery high | 70 or more | under 40 |
| Resting HR vs baseline | +1 bpm or less | +5 bpm or more |

- **Result:** average vote of **0.5 or more** gives "push", **−0.34 or
  lower** gives "easy", anything in between is "normal".
- **Where it's used today:**
  - The workout plan's "low readiness → lighter session" (5.1).
  - The `readiness` field of the mobile Today API.
- **Known gap:** see section 9.

---

## 4. Food and goals

### 4.1 "Fully logged" day, coded

A day counts as fully logged with **2 or more meals (skipped meals count)**,
or **1,000 kcal or more**. Anything that compares what you ate with what you
burned only uses fully-logged days, so a forgotten log isn't read as a
huge deficit.

### 4.2 Calorie and macro plan, coded

`packages/shared/src/nutrition.ts` (`computePlan`).

- **BMR (calories your body burns at rest):**
  - **Katch-McArdle**, `370 + 21.6 × lean mass`, when body fat is known.
  - Otherwise **Mifflin-St Jeor**, which needs sex, age and height.
- **Maintenance (TDEE):** the first of these that's available:
  1. Measured from your data (4.3).
  2. Garmin's average burn.
  3. BMR × activity factor:

     | Activity level | Factor |
     |---|---|
     | Sedentary | 1.2 |
     | Light | 1.375 |
     | Moderate | 1.55 |
     | Very active | 1.725 |
     | Athlete | 1.9 |

- **Direction:** lose or gain if the goal weight is more than 0.25 kg away;
  otherwise maintain. A body-fat goal sets the goal weight on the assumption
  that you keep your lean mass.
- **Pace:**

  | | Losing | Gaining |
  |---|---|---|
  | Default | 0.5% of body weight a week | 0.25% a week |
  | Cap | **1% a week** | **0.5% a week** |

  - A goal date sets the pace. If that needs more than the cap, it's flagged
    "too soon" and the cap is used.
  - The three pace options are Relaxed, Balanced and Aggressive:

    | | Relaxed | Balanced | Aggressive |
    |---|---|---|---|
    | Losing | 0.25% a week | 0.5% a week | 0.85% a week |
    | Gaining | 0.1% a week | 0.25% a week | 0.4% a week |

- **Calories:**
  - TDEE ± (weekly rate × **7,700 kcal per kg** ÷ 7).
  - **Safety floor:** never below your BMR, or **1,200 kcal** (women) /
    **1,500 kcal** (men). Hitting the floor slows the stated arrival date.
- **Macros:**
  - **Protein:** 2.0 g/kg when losing, 1.8 g/kg otherwise, capped at 2.6 g
    per kg of lean mass.
  - **Fat:** the larger of 25% of calories and 0.6 g/kg.
  - **Carbs:** whatever calories are left.
  - **No weight logged:** a 25 / 30 / 45 % split of calories for protein,
    fat and carbs.

### 4.3 Measured maintenance ("adaptive TDEE"), coded

- **Formula:** maintenance = average daily intake − (weight trend in kg/day
  × 7,700).
- **Inputs:** the weight trend is a least-squares line through weigh-ins
  over the last 28 days. Intake uses fully-logged days only.
- **Requirements:**
  - At least **10 fully-logged days**.
  - At least **4 weigh-ins** spanning **14 days or more**.
  - The result must be between 1,200 and 5,000 kcal. Anything else points to
    logging gaps and is ignored.
- **Garmin maintenance:** the average total burn over the last 14 days,
  counting only days over 800 kcal. Needs at least 5 such days.
- **File:** `packages/shared/src/energy.ts`

### 4.4 Target reviews, coded

`lib/review.ts`: the calorie target only moves at a review, not day by day.

- **Cadence:**
  - **Weekly** (Monday) or **monthly** (the 1st).
  - The review uses averages: the weight trend line, burn averaged over
    weeks, and fully-logged intake.
- **No change when:**
  - Fewer than **4 logged days** in the week (14 in the month).
  - The goal is younger than **14 days**.
  - The new value is within **50 kcal** of the current target.
- **How changes apply:**
  - **Steady:** you choose Keep or Update.
  - **Adaptive:** applied automatically, at most **100 kcal** per review.

### 4.5 Activity bonus, coded

- **When:** today's Garmin active burn is more than 50 kcal above your
  recent average.
- **Amount:** **half** of the extra is added to today's target, because
  watch estimates run high. It goes on as carbs and is capped at
  **600 kcal**. It's never negative, since the burn keeps rising until
  midnight.
- **Big-burn popup:** the same "half back" rule, but only from **250 kcal**
  above usual.

### 4.6 Meal budgets, coded

- **Shares:** the day's target is split breakfast 25%, lunch 35%, dinner 30%
  and snack 10%.
- **Skipped meals:** a skipped meal's share moves to the others in
  proportion, so the budgets always add up to the target.
- **Guessing the meal type from the time:**

  | Time | Meal type |
  |---|---|
  | 04:00 to 10:59 | Breakfast |
  | 11:00 to 14:59 | Lunch |
  | 17:00 to 21:59 | Dinner |
  | Anything else | Snack |

### 4.7 Macro status text, coded

| Macro | Result | Text |
|---|---|---|
| Protein | 95% of target or more | "goal hit" |
| Protein | otherwise | "N g to go" |
| Carbs and fat | over 110% | "N g over" |
| Carbs and fat | 90 to 110% | "on target" |
| Carbs and fat | under 90% | "N g left" |

### 4.8 Food ring colour (Home), coded

`packages/shared/src/food-tone.ts`: eaten as a % of today's target.

| | Before 20:00 | From 20:00 (local time) |
|---|---|---|
| Under 50% | accent | **red** (way too little) |
| 50 to 75% | accent | **amber** |
| 75 to 105% | accent | accent |
| 105 to 115% | **amber** | **amber** |
| Over 115% | **red** | **red** |

Being under target during the day is normal, so it's only flagged in the
evening.

### 4.9 Calorie balance (week, month, year), coded

`packages/shared/src/balance.ts`.

- **Balance:** eaten − burned over complete, fully-logged days.
- **Burn:** watch burn, used only when over 800 kcal. Otherwise the plan's
  maintenance, which is marked as an estimate.
- **Estimated weight change:** balance ÷ 7,700. It's shown next to what the
  scale's trend line did.

### 4.10 Popups (nudges), coded

`packages/shared/src/nudges.ts`. At most one is shown at a time.

1. **Big burn:**
   - When: active burn **250 kcal or more** above usual.
   - Shows: the calories "earned", which is half the extra, capped at 600.
2. **Off track:**
   - When: **3 or more of the last 4 to 5** logged days were over target by
     **10% or more** (under by 10% or more when gaining).
   - Only when losing if activity was at or below usual.
3. **On track** (at most once a week):
   - When: the 7-day balance points the right way by more than **500 kcal**
     and the scale agrees (or is flat within 0.05 kg a week). Needs at least
     4 counted days.
- **Target streak:** days in a row, ending yesterday, that were fully logged
  and within target:

  | Goal | Within target means |
  |---|---|
  | Losing | at most 5% over |
  | Gaining | at most 5% under |
  | Maintaining | within ±10% |

### 4.11 Meal quality, coded (the inputs come from AI)

`packages/shared/src/meal-quality.ts`.

- **Inputs:** fiber, added sugar and processing level come from the AI meal
  estimate. The scoring itself is code.
- **Nutrient levels:** each of six nutrients is rated low, moderate or
  high, relative to the meal's size:

  | Nutrient | Moderate from | High from |
  |---|---|---|
  | Protein (share of calories) | 15% | 25% (or 30 g or more) |
  | Fiber (per 500 kcal) | 3 g | 7 g |
  | Added sugar (share of calories, WHO guidance) | 5% | 10% |
  | Fat (share of calories) | 25% | 40% |
  | Carbs (share of calories) | 35% | 55% |
  | Processing (NOVA, 1 to 4) | 3, processed | 4, ultra-processed (1 or 2 is low) |

  Processing is the calorie-weighted average across the meal's items,
  rounded towards the more processed level.
- **Score:** start at **55**, then add or subtract:

  | Nutrient | Low | Moderate | High |
  |---|---|---|---|
  | Protein | −10 | +5 | +15 |
  | Fiber | −5 | +5 | +15 |
  | Processing | +15 | 0 | −20 |
  | Added sugar | +5 | −5 | −20 |
  | Fat | | | −10 |
  | Carbs | | | −5, unless fiber is moderate or high |

- **Bands:**

  | Score | Band |
  |---|---|
  | 80 or more | **Nutritious** |
  | 60 to 79 | **Good** |
  | 40 to 59 | **Fair** |
  | under 40 | **Limited** |

- **Not scored:** drinks under 15 kcal, such as water or black coffee.

### 4.12 Meal timing and regularity, coded

`mealRegularity` in `packages/shared/src/meal-quality.ts`.

- **Days used:** only days with **2 or more real, timed meals** (30 kcal or
  more each). Meals whose time was guessed are left out.
- **Calibrating:** shown until there are **5** such days.
- **Spread:** a robust spread of first and last meal times (median absolute
  deviation × 1.4826), so one odd day doesn't swing it.
- **Score:** `100 × (180 − spread) / 160`, clamped to 0 to 100.

  | Score | Label |
  |---|---|
  | 80 or more | Very regular |
  | 60 to 79 | Regular |
  | 40 to 59 | Somewhat irregular |
  | under 40 | Irregular |

- **Verdicts:**

  | Measure | Good | OK | Watch |
  |---|---|---|---|
  | First and last meal spread | 30 min or less, "Steady" | 60 min or less, "Shifts a little" | more, "Varies a lot" |
  | Eating window | 12 h or less | up to 14 h, "A long day" | over 14 h, "Very long" |
  | Late meals (21:00 or later) | none | up to 15% of days, "Now and then" | more, "Often" |

- **Sleep link:** compares the next night's sleep score after late days with
  other days. Needs at least 2 late days and 3 other days, and shows when
  the difference is 4 points or more.
- **Actions:** up to 2 concrete suggestions, such as "Try having it around
  08:00 every day" or "Aim to finish around 19:30".

### 4.13 Home "Today" guide, coded

- **Uses:** protein left, the weekly workout goal (**3 active days**; a day
  counts with sets logged or 15 minutes or more of watch activity), sleep
  debt of 2 h or more, a weigh-in within 7 days, and the latest scan change.
- **Output:** the next useful action based on the time of day.

---

## 5. Training

### 5.1 Recommended session and progressive overload, coded

`packages/shared/src/training/program.ts`.

- **Split:** from how many days a week you train. That's set on the Train
  tab, or worked out from the last 4 weeks:

  | Days a week | Split |
  |---|---|
  | 2 to 3 | Full body A/B |
  | 4 | Upper/lower |
  | 5 to 6 | Push/pull/legs |

  Today's session is the next one after the last planned session you did.
- **Exercises:** each slot lists options, and exercises you've done recently
  are preferred.
- **Sets and reps:**
  - Compound lifts **6 to 10 reps**, isolation **10 to 15**.
  - Compound lifts get 3 sets (4 when gaining). Isolation gets 3.
- **Progression:**
  - Every set at the top of the range: add **2.5 kg**, or **2 kg** on
    dumbbells.
  - Otherwise: same weight, one more rep.
  - New exercise: "pick a weight you could lift 2 more times".
- **Low readiness:** **one set fewer** per exercise (minimum 2), and stop
  3 reps short of failure. Uses the simple readiness in 3.9.

### 5.2 Personal records, coded

- **Estimated 1RM:** Epley formula, `weight × (1 + reps/30)`. A single rep
  counts as is.
- **PR:** a set is a PR when its estimated 1RM beats your best so far for
  that exercise. Warm-up sets are ignored.

### 5.3 Streaks and the consistency calendar, coded

`packages/shared/src/streaks.ts`.

- **Food streak:** days in a row with a meal or skipped meal logged. Today
  only breaks it once the day is over.
  - Milestones: 3, 7, 14, 21, 30, 50, 75, 100, 150, 200 and 365 days.
- **Week streak:** weeks in a row with **3 or more active days**.
  - Milestones: 2, 4, 8, 12, 16, 26 and 52 weeks.

### 5.4 Exercise animations and how-to guides, static content

These are written content and movement patterns in code. There's no
analysis and no AI.

---

## 6. Body

### 6.1 Weight trend, coded

- **Trend:** a least-squares line through weigh-ins, in kg per week.
- **Where it's shown:** the Goal page uses the last 28 days, and needs at
  least 3 weigh-ins.
- **Why:** it's used instead of the last weigh-in so that daily water swings
  don't mislead.

### 6.2 Body-scan comparison, coded (the numbers come from AI)

`packages/shared/src/body-scan.ts`.

- **Change between scans:**
  - Muscle counts as up or down at **±0.3 kg**, fat at **±0.5 kg**.
  - The combination gives one verdict, for example "Gained muscle and lost
    fat" (good) or "Lost muscle and gained fat" (bad).
- **Segment advice:**
  - Legs **8 or more points** behind arms: train legs first.
  - Leg lean mass under 100% of ideal.
  - One leg **3% or more** lighter, or one arm **5% or more** lighter:
    single-side work.

---

## 7. Recaps and timeline, coded

- **Week, month and year recaps** (`lib/recap.ts`):
  - Training totals (sessions, volume, calories burned) vs the period
    before, the best PR, the biggest meal, average sleep and the best
    night, steps and the best step day, Body Battery and weight change.
  - Plain numbers and template sentences, with no AI.
- **Day timeline** (`lib/services/timeline.ts`):
  - Orders sleep, meals, skipped meals, gym sessions, watch activities and
    weigh-ins from morning to night.
  - A gym session recorded on the watch is merged into one event.
  - Guessed times are marked "about".
  - Sections are Morning (before 12:00), Afternoon (12:00 to 18:00) and
    Night.

---

## 8. The AI features in detail

### 8.1 Meal estimate

Files: `lib/food-ai.ts` and `lib/services/food.ts`.

- **Input:**
  - A photo (a JPEG up to 1024 px, about 1,000 image tokens) and/or a
    description.
  - The description wins over the photo, for brand, portion or "only ate
    half".
- **Output, per item:**
  - Name and portion.
  - Reference value and source (for example USDA).
  - How the amount was judged, and the arithmetic.
  - Assumptions about preparation and oil.
  - Calories, protein, carbs, fat, fiber and added sugar.
  - Processing level (NOVA) and whether it's a drink.
  - For the whole meal: a short "what this does for you" line, a confidence
    level and notes.
- **Code then:**
  - Scales items by the amount eaten.
  - Scores meal quality (4.11).
  - Works out budgets and targets.
- **You can edit everything.** Edited meals are marked as edited.

### 8.2 Body-scan reading

File: `lib/body-scan-ai.ts`.

- Reads the InBody metrics shown on the sheet or screenshot, including
  history charts with several dates.
- Only metrics actually printed are returned. You review them before saving.

### 8.3 Coach's brief and Q&A

File: `lib/analysis/report.ts`.

- **Input:** the computed **day card** (JSON). It contains readiness with
  its contributors, the sleep summary, last night, yesterday's strain and
  food, plan targets, flags, patterns, Body Battery and body composition.
- **Prompt rules:**
  - Use only numbers in the card, and never compute or invent values.
  - Compare with your usual values.
  - Stay under 110 words.
  - Follow the readiness band.
  - A load ratio above 1.5 means a lighter day.
  - Patterns are "associated with", never causes.
  - No diagnoses.
  - Write in a plain trainer's voice.
- **Output fields:** headline, 2 to 4 standouts, training, nutrition,
  recovery, watch-outs and one pattern.
- **Storage:** saved per day, so it's generated once and costs nothing to
  re-open.
- **Q&A:** uses the same card with a question, and says what data is
  missing when the card can't answer it.

---

## 9. Known gaps and calibration notes

1. **Two readiness models.**
   - Home and Insights use the full score (3.2).
   - The workout plan's "lighter session" and the mobile Today API's
     `readiness` field use the simpler vote (3.9).
   - They can disagree.
   - Suggested fix: drive the workout plan from the full score's band.
2. **Thresholds aren't yet calibrated on real data.**
   - The readiness curves and weights, the strain constant and the flag
     cut-offs come from published methods (Oura, WHOOP, Garmin) and
     judgement.
   - `docs/analysis-plan.md` lists the calibration still to do.
3. **Body Battery is Garmin-only.** Oura, Apple Health and Health Connect
   users get readiness without that contributor (the weights re-balance).
4. **The phone health sync is manual.** Apple Health and Health Connect only
   update when Sync now is tapped. Insights says so, but an automatic sync
   when the app opens would keep scores fresh.
5. **The "fully logged" rule is loose.** Two meals, or 1,000 kcal or more,
   can still miss a dinner. Balance and adaptive maintenance take averages
   over many days, which limits the damage.
6. **The strain default.** With fewer than 5 training days, strain assumes a
   90th-percentile load of 150, so early strain numbers are rough.
7. **AI estimates are estimates.** Food values depend on recognising the
   portion. The confidence level and the editable items are there for this.

---

## 10. File map

| Area | File |
|---|---|
| Day rows (data merge per day) | `lib/analysis/extract.ts` |
| Readiness, load, strain, flags, patterns | `lib/analysis/metrics.ts` |
| Sleep summary | `lib/analysis/sleep.ts` |
| Day card, trends, which day to show | `lib/analysis/service.ts`, `lib/services/home-recovery.ts` |
| Coach brief and Q&A (AI) | `lib/analysis/report.ts`, `lib/ai/structured.ts` |
| Plan, BMR, macros, budgets | `packages/shared/src/nutrition.ts` |
| Maintenance, activity bonus, simple readiness | `packages/shared/src/energy.ts` |
| Target reviews | `lib/review.ts` |
| Balance, nudges, streaks | `packages/shared/src/balance.ts`, `nudges.ts`, `streaks.ts` |
| Meal quality and timing | `packages/shared/src/meal-quality.ts` |
| Food ring colour | `packages/shared/src/food-tone.ts` |
| Meal estimate (AI) | `lib/food-ai.ts`, `lib/services/food.ts` |
| Body scans (AI read + coded compare) | `lib/body-scan-ai.ts`, `packages/shared/src/body-scan.ts` |
| Workout plan, PRs | `packages/shared/src/training/program.ts`, `lib/services/workouts.ts` |
| Device priority | `lib/sources.ts`, `packages/shared/src/sources-shared.ts` |
| Recaps, timeline | `lib/recap.ts`, `lib/services/timeline.ts` |
