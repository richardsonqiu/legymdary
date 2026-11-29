/**
 * "How it's computed" pages: every calculation step by step, with a worked
 * example whose numbers come from the app's real functions (examples.mjs).
 */
import { computePlan } from "@legymdary/shared";
import * as E from "./examples.mjs";
import { C, page } from "./shared.mjs";

const FOOT = "Analysis reference · how it's computed";
const f = (n, d = 0) => (n == null ? "–" : Number(n).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d }));
const clock = (m) => `${String(Math.floor((((m % 1440) + 1440) % 1440) / 60)).padStart(2, "0")}:${String(Math.round(((m % 60) + 60) % 60)).padStart(2, "0")}`;

const card = (id, title, body, style = "") => `<div class="card" style="${style}"><span class="id">${id}</span><h3 style="margin-bottom:2.5mm">${title}</h3>${body}</div>`;
const head = (eyebrow, title, line) => `<div><div class="eyebrow">How it's computed · ${eyebrow}</div><h2 style="margin-top:1.5mm">${title}</h2>${line ? `<p style="margin-top:1mm">${line}</p>` : ""}</div>`;
/** Numbered steps; each step is [text, formula?]. */
const steps = (list) =>
  `<ol style="margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:1.8mm">${list
    .map(
      ([t, fm], i) =>
        `<li class="row" style="gap:2.5mm;align-items:flex-start"><span style="flex-shrink:0;width:5mm;height:5mm;border-radius:50%;background:${C.citron};font-size:7.5pt;font-weight:700;display:flex;align-items:center;justify-content:center">${i + 1}</span><div style="font-size:8.8pt;line-height:1.4">${t}${fm ? `<div class="fx">${fm}</div>` : ""}</div></li>`,
    )
    .join("")}</ol>`;
const ex = (rows, cols = null) =>
  `<table class="ex">${cols ? `<tr>${cols.map((c) => `<th>${c}</th>`).join("")}</tr>` : ""}${rows.map((r) => `<tr>${r.map((c, i) => `<td${i === r.length - 1 && !cols ? ' style="text-align:right;font-weight:600"' : ""}>${c}</td>`).join("")}</tr>`).join("")}</table>`;
const split = (a, b) => `<div class="grid2" style="gap:4mm;align-items:start"><div>${a}</div><div style="background:#F7F6EE;border-radius:10px;padding:3mm"><div class="eyebrow" style="font-size:7pt;margin-bottom:1.5mm">Worked example</div>${b}</div></div>`;

/* ================= Recovery ================= */
const R = E.readiness;
const rx1 = page(
  `${head("Recovery", "Readiness, step by step", "Example: a rough night after a hard week. All numbers below were computed by the app's own code.")}
  ${card("RX1", "Your usual, and how far today is from it", split(
    steps([
      ["Take the <b>previous 28 days</b> (not today). Keep the days that have a value. Fewer than 10? No baseline, the signal is skipped."],
      ["Mean and spread (sample standard deviation):", "mean = Σx ÷ n &nbsp;·&nbsp; sd = √( Σ(x − mean)² ÷ (n − 1) )"],
      ["If the spread is 0, use 5% of the mean so nothing divides by zero."],
      ["How far today is, in spreads, capped at ±3:", "z = clamp( (today − mean) ÷ sd, −3, +3 )"],
    ]),
    ex([
      ["HRV days used", f(R.hrv.n)],
      ["HRV mean", `${f(R.hrv.mean, 1)} ms`],
      ["HRV spread", `${f(R.hrv.sd, 1)} ms`],
      ["Today's HRV", `${R.hrv.today} ms`],
      ["z = (49 − 55.5) ÷ 5.1", f(R.hrv.z, 2)],
      ["Resting HR (sleeping avg)", `${R.rhr.today} vs ${f(R.rhr.mean, 1)} bpm`],
      ["Resting HR z", `+${f(R.rhr.z, 2)}`],
    ]),
  ))}
  ${card("RX2", "Turning a value into points (0–100)", split(
    steps([
      ["Each signal has a curve: a list of (input, points) corners."],
      ["Below the first corner or above the last, points stay flat."],
      ["Between two corners, draw a straight line:", "points = y₀ + (x − x₀) ÷ (x₁ − x₀) × (y₁ − y₀)"],
    ]),
    `<p style="color:${C.carbon};font-size:8.8pt">HRV z = −1.27 sits between corners (−2, 30) and (−1, 75):</p><div class="fx">30 + (−1.27 + 2) ÷ 1 × (75 − 30) = <b>63</b></div><p style="color:${C.carbon};font-size:8.8pt;margin-top:2mm">Resting HR z = +1.44 sits between (1, 75) and (2, 30):</p><div class="fx">75 + (1.44 − 1) × (30 − 75) = <b>55</b></div>`,
  ))}
  ${card("RX3", "Adding it up", `${ex(
    R.rows.map((r) => [r.label, r.detail, f(r.points), f(r.raw), `${f(r.share * 100)}%`, f(r.contrib, 1)]),
    ["Signal", "Today", "Points", "Weight", "Share", "Points × share"],
  )}
    <div class="row" style="justify-content:space-between;margin-top:2.5mm;gap:4mm">
      <div class="fx" style="flex:1">score = Σ(points × weight) ÷ Σweight = Σ(points × share) → round</div>
      <div style="text-align:right"><div style="font-size:24pt;font-weight:600;line-height:1">${R.score}</div><div class="small">${R.label} · ${R.confidence} confidence</div></div>
    </div>
    <p style="margin-top:2mm">Weights add to ${R.rawSum} when all seven signals are present, so each is divided by ${R.rawSum}. With fewer signals the shares grow. The app shows the share (%) next to each signal.</p>`)}`,
  { foot: FOOT },
);

const D = E.debt;
const L = E.load;
const rx2 = page(
  `${head("Recovery", "Sleep debt, training load and strain")}
  ${card("RX4", "Sleep need and debt", split(
    steps([
      ["Need per night: Garmin's sleep need if it's between 4 and 12 h, otherwise <b>7.5 h</b>."],
      ["For each of the last 7 nights with sleep data:", "gap = need − slept"],
      ["Add the gaps. Needs at least 3 nights. Never below 0:", "debt = max(0, Σ gap)"],
    ]),
    ex([...D.nights.map((n) => [n.date.slice(5), `${f(n.need, 1)} h`, `${f(n.slept, 1)} h`, `${n.gap >= 0 ? "+" : ""}${f(n.gap, 1)} h`]), ["<b>Debt</b>", "", "", `<b>${f(D.total, 1)} h</b>`]], ["Night", "Need", "Slept", "Gap"]),
  ))}
  ${card("RX5", "Daily load and load balance", split(
    steps([
      ["Cardio load per activity: Garmin's training load. If missing, TRIMP from heart-rate zones:", "TRIMP = Σ minutes in zone z × z &nbsp;(z = 1…5)"],
      ["Strength from the app: working sets only.", "volume = Σ kg × reps"],
      ["One number per day:", "load = cardio + volume ÷ 100"],
      ["Two running averages (exponential), starting from the mean of the first 7 days:", "acute: α = 2/8 = 0.25 · chronic: α = 2/29 ≈ 0.069<br/>avg = α × load + (1 − α) × avg"],
      ["Needs 28 days since your first training. Uses days <b>up to yesterday</b>:", "ratio = acute ÷ chronic &nbsp;(only if chronic &gt; 1)"],
    ]),
    `${ex(L.lastWeek.map((d) => [d.date.slice(5), f(d.cardio), f(d.volume), f(d.load)]), ["Day", "Cardio", "kg×reps", "Load"])}
     <div class="fx" style="margin-top:2mm">acute ${f(L.acute, 1)} ÷ chronic ${f(L.chronic, 1)} = <b>${L.ratio}×</b> → 100 points (0.6–1.3 is the sweet spot)</div>`,
  ))}`,
  { foot: FOOT },
);

const S = E.sleep;
const P = E.pattern;
const scatter = (() => {
  const W = 200, H = 110, xs = P.pairs.map((p) => p.x), ys = P.pairs.map((p) => p.y);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const X = (v) => 18 + ((v - x0) / (x1 - x0)) * (W - 26), Y = (v) => 8 + (1 - (v - y0) / (y1 - y0)) * (H - 26);
  return `<svg width="100%" viewBox="0 0 ${W} ${H}"><line x1="18" x2="${W - 6}" y1="${H - 18}" y2="${H - 18}" stroke="${C.line}"/>${P.pairs.map((p) => `<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="2.6" fill="${C.olive}" opacity=".75"/>`).join("")}<text x="${W / 2}" y="${H - 5}" font-size="7.5" text-anchor="middle" fill="${C.muted}">last meal ${clock(x0)} → ${clock(x1)}</text><text x="10" y="${H / 2}" font-size="7.5" fill="${C.muted}" transform="rotate(-90 10 ${H / 2})" text-anchor="middle">sleep score</text></svg>`;
})();
const rx3 = page(
  `${head("Recovery", "Strain and last night’s summary")}
  ${card("RX6", "Strain (0–21)", split(
    steps([
      ["Take the last 90 days with any load, sort them, pick the 90th percentile (P90). Fewer than 5 days: P90 = 150."],
      ["Choose k so that a P90 day scores 16 (minimum 40):", "k = max(40, P90 ÷ −ln(1 − 16/21))"],
      ["Strain grows fast at first, then flattens near 21:", "strain = 21 × (1 − e<sup>−load ÷ k</sup>)"],
    ]),
    ex([
      ["Your P90 load", f(L.strain.p90, 1)],
      ["k = 214.5 ÷ 1.435", f(L.strain.k, 1)],
      ["Yesterday's load", f(L.strain.load)],
      ["21 × (1 − e^(−175 ÷ 149.5))", f(L.strain.value, 1)],
    ]),
  ))}
  ${card("RX7", "The morning sleep summary", split(
    steps([
      ["Share of need:", "slept ÷ need × 100"],
      ["Stages as a share of time asleep; awake as a share of time in bed. Compare deep (13–23%) and REM (20–25%)."],
      ["Efficiency:", "asleep ÷ (asleep + awake) × 100"],
      ["Your usual: average score and hours of the previous 14 nights (5+ needed). Usual bedtime: the 14-night baseline (5+)."],
      ["Check every driver rule (R7), sort by importance, keep up to 4 bad and 1–2 good."],
      ["Pick the first tip that applies (R8). For sleep debt:", "bed by = usual bedtime − 30 min"],
    ]),
    `${ex([
      ["Slept / need", `6 h 18 min / 8 h = ${S.pctOfNeed}%`],
      ["Deep / REM", `${S.stages.find((s) => s.key === "deep").pct}% (low) / ${S.stages.find((s) => s.key === "rem").pct}%`],
      ["Efficiency", `${S.efficiency}%`],
      ["Verdict", `score ${S.score} → ${S.verdict}`],
    ])}
    <p style="color:${C.carbon};font-size:8.5pt;margin-top:2mm"><b>Headline:</b> ${S.headline}</p>
    <div style="margin-top:1.5mm">${S.drivers.map((d) => `<span class="chip ${d.tone === "good" ? "good" : "bad"}">${d.text}</span>`).join("")}</div>
    <p style="color:${C.carbon};font-size:8.5pt;margin-top:1.5mm"><b>Tip:</b> ${S.tip}</p>`,
  ))}`,
  { foot: FOOT },
);
const rx3b = page(
  `${head("Recovery", "Patterns and watch-outs")}
  ${card("RX8", "Personal patterns: is the link real?", split(
    steps([
      ["Pair each day's input with the next night's result (lag 1). Need 12+ pairs (yes/no inputs: 4+ days on each side)."],
      ["Rank both lists (ties share the average rank)."],
      ["Spearman ρ: the correlation of the ranks.", "ρ = Σ(rx − r̄x)(ry − r̄y) ÷ √(Σ(rx − r̄x)² · Σ(ry − r̄y)²)"],
      ["Chance check with Fisher's z:", "z = atanh(ρ) × √(n − 3) &nbsp;·&nbsp; p = 2 × (1 − Φ(|z|))"],
      ["Keep it if |ρ| ≥ 0.35 <b>and</b> p &lt; 0.05. Show the 4 strongest."],
    ]),
    `${scatter}${ex([
      ["Pairs (n)", f(P.n)],
      ["ρ", f(P.rho, 2)],
      ["z = atanh(−0.46) × √21", f(P.z, 2)],
      ["p", f(P.p, 3)],
      ["Shown?", Math.abs(P.rho) >= 0.35 && P.p < 0.05 ? "Yes" : "No"],
    ])}<p style="color:${C.carbon};font-size:8.5pt;margin-top:1.5mm">"Later last meals go with lower sleep scores (${P.n} days)"</p>`,
  ))}
  ${card("RX9", "Watch-outs on this example day", `<p>Every rule in R13 is checked each morning. Here only one fires:</p><div style="margin-top:1.5mm">${E.flags.map((x) => `<span class="chip bad">⚠ ${x.text}</span>`).join("")}</div>`)}`,
  { foot: FOOT },
);

/* ================= Food and goals ================= */
const PL = E.plan;
const PM = E.planMifflin;
const pr = E.person;
const lean = pr.weight * (1 - pr.bodyFat / 100);
const fx1 = page(
  `${head("Food and goals", "Your calorie target, step by step", `Example: man, 30, 178 cm, 82 kg, 22% body fat, trains 3–5 days a week ("moderate"), goal 76 kg, default pace.`)}
  ${card("FX1", "1 · Resting burn (BMR)", split(
    steps([
      ["Body fat known → Katch-McArdle (uses lean mass):", "lean = weight × (1 − body fat%) · BMR = 370 + 21.6 × lean"],
      ["Otherwise → Mifflin-St Jeor:", "BMR = 10 × kg + 6.25 × cm − 5 × age + 5 (men) / −161 (women)"],
    ]),
    ex([
      ["Lean mass = 82 × 0.78", `${f(lean, 1)} kg`],
      ["Katch: 370 + 21.6 × 63.96 = 1,751.5", `<b>${f(PL.bmr)} kcal</b>`],
      ["(Mifflin, if no body fat)", `${f(PM.bmr)} kcal`],
    ]),
  ))}
  ${card("FX2", "2 · Maintenance, pace and target", split(
    steps([
      ["Maintenance (TDEE) = BMR × activity factor, unless a measured value exists (FX5).", "moderate = 1.55"],
      ["Direction: lose if goal is more than 0.25 kg below. Default pace when losing: 0.5% of weight a week (cap 1%)."],
      ["Daily change:", "delta = −rate × 7,700 ÷ 7"],
      ["Target, with a floor:", "target = TDEE + delta, never below max(BMR, 1,500 men / 1,200 women)"],
      ["Time to goal (at the pace the target really gives):", "weeks = |goal − weight| ÷ rate"],
    ]),
    ex([
      ["TDEE = 1,751.5 × 1.55 = 2,714.8 → round 10", `${f(PL.tdee)} kcal`],
      ["Rate = 82 × 0.5%", `${f(PL.weeklyRate, 2)} kg / week`],
      ["Delta = −0.41 × 7,700 ÷ 7", `${f(PL.dailyDelta)} kcal`],
      ["Target = 2,714.8 − 451 = 2,263.8 → round 10", `<b>${f(PL.calorieTarget)} kcal</b>`],
      ["Floor (max(1,752, 1,500))", `${f(Math.max(PL.bmr, 1500))}: not hit`],
      ["Weeks to 76 kg = 6 ÷ 0.413", f(PL.weeksToGoal, 1)],
    ]),
  ))}
  <div class="grid2">
    ${card("FX3", "3 · Macros", `${steps([
      ["Protein: 2.0 g/kg losing (1.8 otherwise), capped at 2.6 g per kg lean.", "min(82 × 2.0, 63.96 × 2.6) = min(164, 166.3) = 164"],
      ["Fat: the larger of 25% of calories or 0.6 g/kg.", "max(2,260 × 0.25 ÷ 9, 82 × 0.6) = max(62.8, 49.2) = 62.8"],
      ["Carbs: what's left.", "(2,260 − 164 × 4 − 62.8 × 9) ÷ 4 = 259.8"],
      ["Then each is rounded to the nearest 5 g: <b>165 g protein, 65 g fat, 260 g carbs</b>."],
    ])}`)}
    ${card("FX4", "Pace options", ex(E.paces.map((p) => [p.label, `${f(p.weeklyRate, 2)} kg/wk`, `${f(p.calories)} kcal`, p.eta ?? "–"]), ["Pace", "Rate", "Target", "Arrives"]))}
  </div>`,
  { foot: FOOT },
);

const M = E.measured;
const rv = (() => {
  const current = E.planMeasured.calorieTarget;
  const trendWeight = 80.9;
  const sug = computePlan({ ...pr, weight: trendWeight, maintenance: { kcal: M.result.kcal, source: "measured" } }).calorieTarget;
  const diff = sug - current;
  return { current, trendWeight, sug, diff, applied: current + Math.max(-100, Math.min(100, diff)) };
})();
const fx2 = page(
  `${head("Food and goals", "Real-data maintenance and target reviews")}
  ${card("FX5", "Measured maintenance (\"targets that learn\")", split(
    steps([
      ["Last 28 days. Use only fully logged days (2+ meals or skips, or 1,000+ kcal). Need 10+ such days."],
      ["Weigh-ins in the same 28 days: 4+ spanning 14+ days. Fit a straight line (least squares):", "slope = Σ(x − x̄)(y − ȳ) ÷ Σ(x − x̄)² &nbsp;(kg per day)"],
      ["What you ate, minus what the scale says that food did:", "maintenance = avg intake − slope × 7,700"],
      ["Rejected if outside 1,200–5,000 (points to logging gaps). Rounded to 10."],
    ]),
    ex([
      ["Logged days", f(M.result.loggedDays)],
      ["Average intake", `${f(M.result.avgIntake)} kcal`],
      ["Weigh-ins", f(M.result.weighIns)],
      ["Trend", `${f(M.result.trendKgPerWeek, 2)} kg / week`],
      ["2,238 − (−0.412 ÷ 7 × 7,700)", `<b>${f(M.result.kcal)} kcal</b>`],
      ["New target (replaces formula 2,710)", `${f(E.planMeasured.calorieTarget)} kcal`],
    ]),
  ))}
  ${card("FX6", "Weekly target review", split(
    steps([
      ["Every Monday (or the 1st): intake from the last 7 days (28 monthly), burn from 14 days (28), weigh-ins from 21 days (35)."],
      ["Today's point on the weight trend line replaces the last weigh-in. Re-run the plan (FX2) with it."],
      ["Decide:", "goal &lt; 14 days old → too early · logged &lt; 4 (14) → not enough data · |new − current| &lt; 50 → no change · adaptive → apply, max ±100 · steady → ask you"],
    ]),
    ex([
      ["Current target", `${f(rv.current)} kcal`],
      ["Trend weight today", `${rv.trendWeight} kg`],
      ["Plan re-run → suggested", `${f(rv.sug)} kcal`],
      ["Difference", `${f(rv.diff)} kcal`],
      ["Adaptive: capped at ±100", `<b>${f(rv.applied)} kcal</b>`],
    ]),
  ))}`,
  { foot: FOOT },
);
const fx2b = page(
  `${head("Food and goals", "Daily extras: bonus, budgets, ring colour, balance")}
  <div class="grid2">
    ${card("FX7", "Activity bonus", `${steps([["extra = today's active burn − your 14-day average"], ["If extra &gt; 50:", "bonus = min(600, round(extra × 0.5 ÷ 10) × 10)"], ["The bonus goes to carbs:", "carbs += round(bonus ÷ 4 ÷ 5) × 5"]])}${ex(E.bonus.map((b) => [`${f(b.active)} vs ${f(b.avg)}`, `${f(b.bonus)} kcal`]), ["Active vs usual", "Bonus"])}`)}
    ${card("FX8", "Meal budgets with a skip", `${steps([["Shares: breakfast 25, lunch 35, dinner 30, snack 10%."], ["Skipped slots release their share; the rest grow in proportion:", "budget = target × share ÷ Σ shares still active"]])}${ex(E.budgets.slots.map((s) => [s.type, s.skipped ? "skipped" : `${f(s.budget)} kcal`]), ["2,000 kcal day", "Budget"])}<p class="small" style="margin-top:1mm">Breakfast skipped: 500 kcal freed, ÷ 0.75 spreads it.</p>`)}
  </div>
  <div class="grid2">
    ${card("FX9", "Food ring colour", `${steps([["pct = eaten ÷ (target + bonus) × 100"], ["Over: 105% amber, 115% red, any time. Under (from 20:00 local): below 75% amber, below 50% red."]])}${ex(E.tones.map((t) => [`${t.pct}% at ${clock(t.min)}`, { ok: "accent", under: "amber", wayUnder: "red", over: "amber", wayOver: "red" }[t.tone]]))}`)}
    ${card("FX10", "Calorie balance (week, month, year)", `${steps([["Complete days only (up to yesterday), fully logged."], ["Burn: watch total if over 800 kcal, else the plan's maintenance (marked as an estimate)."], ["balance = Σ(eaten − burned) · estimate kg = balance ÷ 7,700"]])}<div class="fx" style="margin-top:2mm">6 days: 13,200 eaten − 15,900 burned = −2,700 kcal → −0.35 kg</div>`)}
  </div>`,
  { foot: FOOT },
);

const MQ = E.meal;
const nut = (k) => MQ.q.nutrients.find((n) => n.key === k);
const POINTS = { protein: { low: -10, moderate: 5, high: 15 }, fiber: { low: -5, moderate: 5, high: 15 }, processing: { low: 15, moderate: 0, high: -20 }, sugar: { low: 5, moderate: -5, high: -20 }, fat: { low: 0, moderate: 0, high: -10 }, carbs: { low: 0, moderate: 0, high: -5 } };
const procAvg = (2 * 500 + 4 * 150) / 650;
const T = E.timing;
const firsts = T.times.map(([a]) => a);
const med = (a) => { const s = [...a].sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const fMed = med(firsts);
const devs = firsts.map((x) => Math.abs(x - fMed));
const fx3 = page(
  `${head("Food and goals", "Meal quality and meal timing, step by step")}
  ${card("FX11", "Meal quality score", split(
    steps([
      ["Shares of calories: protein ×4, carbs ×4, fat ×9, added sugar ×4, divided by meal calories."],
      ["Fiber per 500 kcal: fiber ÷ kcal × 500. Protein of 30 g or more is always \"high\"."],
      ["Processing: calorie-weighted average of the items, leaning up:", `level = floor(avg + 0.6), e.g. rice (2, 500 kcal) + sausage (4, 150 kcal) → (2×500 + 4×150) ÷ 650 = ${procAvg.toFixed(2)} → floor(${(procAvg + 0.6).toFixed(2)}) = ${Math.floor(procAvg + 0.6)}`],
      ["Each share gets low / moderate / high from its two cut-offs (F13), then points (F11)."],
      ["Start at 55, add the points, clamp 0–100, pick the band."],
    ]),
    `<p style="color:${C.carbon};font-size:8.5pt">Chicken rice: 650 kcal, 32 g protein, 85 g carbs, 21 g fat, 3 g fiber, 4 g sugar, simply prepared.</p>${ex(
      ["protein", "fiber", "processing", "sugar", "fat", "carbs"].map((k) => [nut(k).label, nut(k).detail ?? "", nut(k).level, `${POINTS[k][nut(k).level] > 0 ? "+" : ""}${POINTS[k][nut(k).level]}`]),
      ["", "Value", "Level", "Pts"],
    )}<div class="fx" style="margin-top:1.5mm">55 + 15 − 5 + 15 + 5 + 0 + 0 = <b>${MQ.q.score}</b> → ${MQ.q.band}</div>`,
  ))}
  ${card("FX12", "Meal timing regularity", split(
    steps([
      ["Last 14 finished days with 2+ real (not guessed) meal times of 30+ kcal. Need 5 days."],
      ["For first meals and for last meals separately: median, then the robust spread:", "spread = median(|t − median|) × 1.4826"],
      ["Average the two spreads, then score:", "score = clamp(100 × (180 − spread) ÷ 160, 0, 100)"],
      ["Usual range = 20th to 80th percentile. Window = median(last − first). Late = last meal at 21:00+."],
      ["Actions (max 2): steady the meal that varies most, finish earlier if late often, shorten a 14 h+ window."],
    ]),
    `${ex(T.times.map(([a, b], i) => [`Day ${i + 1}`, clock(a), clock(b)]), ["", "First", "Last"])}
     ${ex([
       ["First: median", clock(fMed)],
       ["|t − median| → median × 1.4826", `${f(med(devs))} × 1.4826 = ${T.result.firstSd} min`],
       ["Last: median, spread", `${clock(T.result.lastAvg)}, ${T.result.lastSd} min`],
       ["Spread avg → score", `${f((T.result.firstSd + T.result.lastSd) / 2, 1)} → <b>${T.result.score}</b> (${T.result.label})`],
       ["Late days", `${T.result.lateDays} of ${T.result.days} → ${T.result.verdicts.late.word}`],
     ])}<p style="color:${C.carbon};font-size:8.5pt;margin-top:1.5mm"><b>Action:</b> ${T.result.actions[0]}</p>`,
  ))}`,
  { foot: FOOT },
);

/* ================= Training and body ================= */
const SE = E.session;
const tx1 = page(
  `${head("Training and body", "Today's session, records, scans and weight trend")}
  ${card("TX1", "Today's session", split(
    steps([
      ["Days a week: your setting, else sessions in the last 28 days ÷ 4 (2 to 6)."],
      ["Split: 2–3 full body, 4 upper/lower, 5–6 push/pull/legs. Next session = the one after your last planned session."],
      ["Each slot: first option you did in the last 90 days, else the first in your library."],
      ["Sets: compound 3 (4 when gaining), isolation 3. Low readiness (\"easy\"): −1 set, min 2."],
      ["Weight from your last session of that exercise:", "every set at top of range → + 2.5 kg (dumbbells 2) · else same weight, + 1 rep"],
    ]),
    `${ex(SE.exercises.map((e) => [e.name, `${e.sets} × ${e.reps}`, e.weight != null ? `${e.weight} kg` : "–", e.progression]), ["Exercise", "Sets", "Weight", "Why"])}<p class="small" style="margin-top:1mm">Bench last time: 60 kg × 10, 10, 10 (top of 6–10) → 62.5 kg. Row: 50 kg × 10, 9, 8 → stay at 50. On an "easy" day every exercise drops to ${E.sessionEasy.exercises[0].sets} sets.</p>`,
  ))}
  <div class="grid2">
    ${card("TX2", "Estimated 1RM and PRs", `${steps([["Estimated one-rep max (Epley):", "1RM = weight × (1 + reps ÷ 30), a single rep counts as is"], ["A new set is a PR if its 1RM beats your best for that exercise. Warm-ups skipped."]])}${ex(E.e1rm.map((x) => [`${x.w} kg × ${x.r}`, `${f(x.e, 1)} kg`]))}`)}
    ${card("TX3", "Weight trend", `${steps([["Least-squares line through weigh-ins of the last 28 days (3+ needed)."], ["Slope × 7 = kg per week. Not the last weigh-in, so water swings don't mislead."]])}${ex([["Weigh-ins", f(E.trend.points.length)], ["First → last", `${E.trend.points[0].weight} → ${E.trend.points.at(-1).weight} kg`], ["Trend", `<b>${f(E.trend.perWeek, 2)} kg / week</b>`]])}`)}
  </div>
  ${card("TX4", "Body-scan change", split(
    steps([
      ["Difference in skeletal muscle and in fat mass between two scans."],
      ["Muscle counts as up/down at ±0.3 kg, fat at ±0.5 kg."],
      ["The pair picks one of nine verdicts (B1)."],
    ]),
    ex([
      ["Muscle", `${E.scan.a.skeletalMuscle} → ${E.scan.b.skeletalMuscle} kg (+${E.scan.change.muscle})`],
      ["Fat", `${E.scan.a.fatMass} → ${E.scan.b.fatMass} kg (${E.scan.change.fat})`],
      ["Verdict", `<b>${E.scan.change.verdict.text}</b>`],
    ]),
  ))}`,
  { foot: FOOT },
);

/* ================= AI ================= */
const flow = (items) => `<div class="flow" style="flex-wrap:nowrap">${items.map((t, i) => `${i ? '<div class="arrow">→</div>' : ""}<div style="flex:1;border:1px solid ${C.line};border-radius:10px;padding:2.2mm;font-size:7.8pt;text-align:center;background:${t[1] === "ai" ? C.citron : C.card}">${t[0]}</div>`).join("")}</div>`;
const ax1 = page(
  `${head("AI", "What happens on each AI call")}
  ${card("AX1", "Meal estimate", `${flow([["Phone or web shrinks the photo to ≤ 1024 px JPEG"], ["Limits: 8 a minute, 60 a day"], ["Haiku 5.5 reads photo + your words", "ai"], ["Schema check: every field typed"], ["Refused or broken? Retry once on Sonnet 5.5", "ai"], ["Code scales by amount eaten, scores quality"]])}
    <div style="margin-top:3mm"></div>${steps([
      ["The model must return, per item: name, portion, a reference value with its source, how the amount was judged, the arithmetic, assumptions, kcal, protein, carbs, fat, fiber, added sugar, processing (NOVA) and whether it's a drink."],
      ["Your description wins over the photo (brand, portion, \"ate half\")."],
      ["Amount eaten: each item keeps its full-portion numbers; shown values = full × amount (½, 1½, …)."],
    ])}`)}
  ${card("AX2", "Coach's brief and questions", `${flow([["Code builds the day card (JSON): readiness, sleep, load, food, plan, flags, patterns, scan"], ["Rules in the prompt: only card numbers, no maths, under 110 words", "ai"], ["Typed answer: headline, standouts, training, food, recovery, watch-outs, pattern"], ["Saved per day: opening it again is free"]])}
    <p style="margin-top:2mm">Questions use the same card plus your question, and must say which data is missing rather than guess.</p>`)}
  ${card("AX3", "Cost of a call", split(
    steps([["Every call logs its tokens in ai_usage, then:", "cost = (input tokens × input price + output tokens × output price) ÷ 1,000,000"], ["Prices come from the table in the code (check them before launch)."]]),
    ex([
      ["Meal photo: 2,500 in × $0.10", "$0.00025"],
      ["+ 1,500 out × $0.50", "$0.00075"],
      ["Total per estimate", "<b>≈ $0.001</b>"],
      ["Same call on Sonnet ($2 / $10)", "≈ $0.02"],
    ]),
  ))}`,
  { foot: FOOT },
);

export const detailPages = { recovery: [rx1, rx2, rx3, rx3b], food: [fx1, fx2, fx2b, fx3], training: [tx1], ai: [ax1] };
export const DETAIL_CSS = `
.fx { font-family: ui-monospace, "SF Mono", Menlo, monospace; font-size: 7.8pt; background: #F1F0E8; border-radius: 6px; padding: 1.3mm 2mm; margin-top: 1mm; color: ${C.carbon}; line-height: 1.45; }
table.ex { font-size: 8pt; }
table.ex td, table.ex th { padding: 1mm 1.6mm; }
`;
