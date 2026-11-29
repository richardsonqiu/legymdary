import { C, IMG, badge, curve, doc, logo, page, zoneBar } from "./shared.mjs";
import { DETAIL_CSS, detailPages } from "./detail.mjs";

const FOOT = "Analysis reference · for review";
const card = (id, title, kind, body, style = "") =>
  `<div class="card" style="${style}"><span class="id">${id}</span><div class="row" style="gap:2.5mm;margin-bottom:2.5mm">${kind ? badge(kind) : ""}<h3>${title}</h3></div>${body}</div>`;
const mini = (title, svg, note = "") => `<div><div style="font-size:8.5pt;font-weight:600;margin-bottom:1mm">${title}</div>${svg}${note ? `<div class="small">${note}</div>` : ""}</div>`;
const sectionHead = (eyebrow, title, line, img, pos = "center") =>
  `<div class="photo" style="height:46mm;background-image:url(${IMG(img)});background-position:${pos};padding:6mm;display:flex;flex-direction:column;justify-content:flex-end;color:${C.paper}"><div class="eyebrow" style="color:${C.citron}">${eyebrow}</div><h1 style="font-size:24pt;margin-top:1.5mm">${title}</h1><div style="font-size:10pt;opacity:.85;margin-top:1mm">${line}</div></div>`;

/* ---------------- Cover ---------------- */
const cover = `<section class="page" style="padding:0;background:${C.carbon}">
  <div class="photo" style="position:absolute;inset:0;border-radius:0;background-image:url(${IMG("breathing")});background-position:center 30%"></div>
  <div style="position:relative;z-index:2;padding:18mm 16mm;height:100%;display:flex;flex-direction:column;justify-content:space-between;color:${C.paper}">
    <div class="row" style="justify-content:space-between">${logo(26, C.paper, C.citron)}<span class="badge" style="background:${C.citron};color:${C.carbon}">Beta · for review</span></div>
    <div>
      <div class="eyebrow" style="color:${C.citron}">Analysis reference</div>
      <h1 style="font-size:40pt;margin-top:3mm">How One Up<br/>reads your data</h1>
      <p style="color:#E6E6DF;font-size:12pt;margin-top:4mm;max-width:130mm">Every score, target and colour in the app: what it uses, how it is worked out, and where the lines are drawn.</p>
      <div class="row" style="margin-top:8mm;gap:6mm">
        <div><div class="big" style="color:${C.citron}">30+</div><div style="font-size:9pt;color:#E6E6DF">analyses, all coded rules</div></div>
        <div><div class="big" style="color:${C.citron}">4</div><div style="font-size:9pt;color:#E6E6DF">places AI is used, never for maths</div></div>
      </div>
      <p style="color:#E6E6DF;font-size:9.5pt;margin-top:8mm">Each section has a short visual summary, then <b>“How it’s computed”</b> pages with every formula and a worked example. The examples were produced by running the app’s own code on sample data.</p>
      <p style="color:#BDBDB6;font-size:8.5pt;margin-top:4mm">How to comment: every block has a code in its corner (R1, RX3, F5…). Refer to it, e.g. "F5: start the evening at 19:00".</p>
    </div>
  </div>
</section>`;

/* ---------------- Overview ---------------- */
const box = (t, s, bg = C.card, ink = C.carbon) => `<div style="flex:1;background:${bg};color:${ink};border:1px solid ${C.line};border-radius:12px;padding:3mm;text-align:center"><div style="font-weight:600;font-size:9.5pt">${t}</div><div style="font-size:7.5pt;opacity:.75;margin-top:.8mm">${s}</div></div>`;
const overview = page(
  `<div><div class="eyebrow">Overview</div><h2 style="margin-top:1.5mm">From your watch and your log to one clear day</h2></div>
  <div class="card"><span class="id">O1</span>
    <div class="flow">
      <div style="display:flex;flex-direction:column;gap:1.5mm;flex:1.1">
        ${["Garmin", "Oura", "Apple Health", "Health Connect", "You: meals, sets, weigh-ins"].map((s) => `<div class="chip" style="margin:0;text-align:center">${s}</div>`).join("")}
      </div>
      <div class="arrow">→</div>
      ${box("Pick a source", "Your choice per category, else Garmin → Oura → Apple → Health Connect")}
      <div class="arrow">→</div>
      ${box("One row per day", "Sleep, recovery, activity, food, sets, body")}
      <div class="arrow">→</div>
      <div style="flex:1.3;display:flex;flex-direction:column;gap:2mm">
        ${box("⚙ Coded rules", "Every score, target, colour and verdict", C.carbon, C.paper)}
        ${box("✦ AI", "Reads photos and scans · writes the brief", C.citron)}
      </div>
    </div>
  </div>
  <div class="grid2">
    ${card("O2", "Coded rules do the maths", "code", `<p>Same inputs, same answer. Free to run, instant, testable. Compared with <b>your own usual</b> (last 28 days), not population averages.</p>
      <div style="margin-top:2.5mm">${["Readiness", "Sleep summary", "Strain", "Watch-outs", "Patterns", "Calorie plan", "Maintenance", "Target reviews", "Food ring", "Meal quality", "Meal timing", "Popups", "Workout plan", "PRs", "Streaks", "Scan verdicts", "Recaps", "Timeline"].map((t) => `<span class="chip">${t}</span>`).join("")}</div>`)}
    ${card("O3", "AI only reads and writes", "ai", `<table>
      <tr><th>Reads</th><td>Meal photo or text → items and nutrients</td></tr>
      <tr><th></th><td>InBody sheet → the printed numbers</td></tr>
      <tr><th>Writes</th><td>Coach's brief, from computed numbers</td></tr>
      <tr><th></th><td>Answers to your questions about a day</td></tr></table>
      <p style="margin-top:2mm">Haiku 5.5 first, Sonnet 5.5 as backup. The prompt forbids computing or inventing numbers.</p>`)}
  </div>
  <div class="card"><span class="id">O4</span><h3>Your "usual" (baseline)</h3>
    <div class="row" style="margin-top:2mm;gap:6mm">
      <svg width="58%" viewBox="0 0 300 70" style="flex-shrink:0">${Array.from({ length: 28 }, (_, i) => `<rect x="${i * 9}" y="${30 - Math.sin(i / 2) * 8 - (i % 3) * 3}" width="6" height="${20 + Math.sin(i / 2) * 8 + (i % 3) * 3}" rx="1.5" fill="${C.line}"/>`).join("")}<rect x="252" y="12" width="6" height="38" rx="1.5" fill="${C.olive}"/><line x1="0" x2="250" y1="36" y2="36" stroke="${C.carbon}" stroke-dasharray="3 3"/><text x="0" y="66" font-size="8" fill="${C.muted}">previous 28 days → mean and spread</text><text x="244" y="66" font-size="8" fill="${C.olive}" font-weight="600">today</text></svg>
      <p>Today is scored by how many "spreads" (standard deviations) it sits from your usual. <b>Needs 10 days</b> of data before it counts. Capped at ±3.</p>
    </div>
  </div>`,
  { foot: FOOT },
);

/* ---------------- Recovery 1: readiness ---------------- */
const weights = [
  ["HRV", 30, C.olive],
  ["Resting HR", 20, "#A3A04A"],
  ["Sleep", 20, "#C1BE6A"],
  ["Body Battery", 15, C.citron],
  ["Sleep balance", 10, "#E9E6B0"],
  ["Load", 10, "#D8D8D0"],
  ["Breathing", 10, "#E8E8E2"],
];
const total = weights.reduce((a, w) => a + w[1], 0);
let acc = 0;
const wbar = `<svg width="100%" height="44" viewBox="0 0 520 44">${weights
  .map(([n, v, c]) => {
    const x = (acc / total) * 520;
    const wd = (v / total) * 520;
    acc += v;
    return `<rect x="${x}" y="0" width="${wd - 2}" height="22" rx="4" fill="${c}"/><text x="${x + wd / 2}" y="14.5" font-size="10" font-weight="700" text-anchor="middle" fill="${C.carbon}">${v}</text><text x="${x + wd / 2}" y="37" font-size="8.5" text-anchor="middle" fill="${C.muted}">${n}</text>`;
  })
  .join("")}</svg>`;
const recovery1 = page(
  `${sectionHead("Recovery", "Readiness", "One 0–100 score each morning, from up to seven signals.", "sleep", "center 60%")}
  ${card("R1", "The mix", "code", `${wbar}<p style="margin-top:1.5mm">Weights shown. Missing signals drop out and the rest are re-balanced. No score without HRV, resting HR or sleep.</p>`)}
  ${card("R2", "How each signal turns into points", "code", `<div class="grid3" style="gap:3mm">
    ${mini("HRV vs usual (spreads)", curve([[-3, 0], [-2, 30], [-1, 75], [-0.25, 100], [2.5, 100], [3, 85]], { xs: [-3, 3], w: 160, labels: [-3, -2, -1, 0, 2.5, 3] }), "Below usual costs fast. A big spike costs a little.")}
    ${mini("Resting HR vs usual", curve([[0.25, 100], [1, 75], [2, 30], [3, 0]], { xs: [-1, 3], w: 160, labels: [0.25, 1, 2, 3] }), "Higher than usual is worse.")}
    ${mini("Sleep score", curve([[40, 0], [60, 55], [80, 100]], { xs: [30, 100], w: 160 }), "No score? Hours vs need: 60% → 0, 95% → 100.")}
    ${mini("Body Battery at wake", curve([[20, 0], [40, 45], [60, 80], [80, 100]], { xs: [0, 100], w: 160 }), "Garmin only.")}
    ${mini("Sleep debt, 7 nights (h)", curve([[0, 100], [2, 80], [5, 30], [8, 0]], { xs: [0, 9], w: 160 }))}
    ${mini("Load this week vs usual (×)", curve([[0.59, 70], [0.6, 100], [1.3, 100], [1.5, 40], [1.8, 0]], { xs: [0.3, 2], w: 160, labels: [0.6, 1.3, 1.5, 1.8] }), "Breathing: 0 if rate is 2+ spreads high or SpO2 &lt; 88%, else 100.")}
  </div>`)}
  <div class="grid2">
    ${card("R3", "Bands", "code", `${zoneBar([{ to: 45, color: "#F1D9A8", label: "Take it easy" }, { to: 70, color: C.line, label: "Train as planned" }, { to: 100, color: C.citron, label: "Ready to push" }], { domain: [0, 100], ticks: [0, 45, 70, 100], w: 250 })}`)}
    ${card("R4", "Confidence", "code", `<p><b>High</b>: HRV, resting HR and sleep all present. <b>Medium</b>: two of them. <b>Low</b>: one.</p>`)}
  </div>`,
  { foot: FOOT },
);

/* ---------------- Recovery 2: sleep ---------------- */
const stageBar = (name, pct, lo, hi) => {
  const W = 220;
  const X = (v) => (v / 40) * W;
  return `<div class="row" style="gap:2mm;margin:1mm 0"><div style="width:16mm;font-size:8.5pt">${name}</div><svg width="${W}" height="16"><rect x="0" y="4" width="${W}" height="8" rx="4" fill="${C.line}"/><rect x="${X(lo)}" y="2" width="${X(hi) - X(lo)}" height="12" rx="3" fill="${C.citron}"/><circle cx="${X(pct)}" cy="8" r="4" fill="${C.carbon}"/></svg><div class="small">typical ${lo}–${hi}%</div></div>`;
};
const recovery2 = page(
  `<div><div class="eyebrow">Recovery</div><h2 style="margin-top:1.5mm">Last night, in plain words</h2></div>
  <div class="grid2">
    ${card("R5", "Verdict", "code", `${zoneBar([{ to: 60, color: "#F1D9A8", label: "Poor" }, { to: 80, color: C.line, label: "Fair" }, { to: 90, color: "#E9E6B0", label: "Good" }, { to: 100, color: C.citron, label: "Excellent" }], { domain: [40, 100], ticks: [60, 80, 90], w: 240 })}<p>From the sleep score (Garmin's own bands). No score: ≥95% of need is good, ≥80% fair.</p>`)}
    ${card("R6", "Stages vs typical", "code", `${stageBar("Deep", 15, 13, 23)}${stageBar("REM", 17, 20, 25)}<p>Dot = an example night. Below the band counts as "low".</p>`)}
  </div>
  ${card("R7", "What helped, what hurt", "code", `<div class="grid2" style="gap:3mm"><div>
      ${["Met your sleep need", "Deep ≥ 17%", "REM ≥ 20%", "Awake ≤ 15 min", "Bedtime within 20 min of usual", "HRV at or above usual", "Body Battery +60 overnight"].map((t) => `<span class="chip good">${t}</span>`).join("")}</div><div>
      ${["45+ min under need", "Deep or REM below typical", "Awake ≥ 40 min", "Bed 45+ min late", "HRV under 85% of usual", "Resting HR +5 bpm", "SpO2 under 88%", "Body Battery &lt; +30 after 6.5 h"].map((t) => `<span class="chip bad">${t}</span>`).join("")}</div></div>
      <p style="margin-top:2mm">Up to 4 "hurt" and 1–2 "helped" are shown, most important first.</p>`)}
  ${card("R8", "Tonight's tip: the first that applies", "code", `<div class="flow">${[
    ["Short 2 h+ this week", "Bed 30 min earlier"],
    ["Bed 45+ min late", "Back to usual bedtime"],
    ["Deep sleep low", "Dinner 3 h before bed"],
    ["Awake 40+ min", "Dark, cool, no late caffeine"],
    ["Good night", "Same bedtime again"],
  ]
    .map(([a, b], i) => `<div style="flex:1;border:1px solid ${C.line};border-radius:10px;padding:2.5mm"><div class="small">${i + 1}. if</div><div style="font-size:8.5pt;font-weight:600">${a}</div><div class="small" style="margin-top:1mm">→ ${b}</div></div>`)
    .join("")}</div>`)}
  <div class="grid2">
    ${card("R9", "Sleep need and debt", "code", `<p><b>Need</b>: Garmin's own (4–12 h), else <b>7.5 h</b>.<br/><b>Debt</b>: need minus slept over 7 nights (3+ nights needed), never below 0.</p>`)}
    ${card("R10", "Which night is shown", "code", `<svg width="240" height="50"><line x1="10" x2="230" y1="22" y2="22" stroke="${C.line}" stroke-width="2"/><circle cx="60" cy="22" r="6" fill="${C.faint}"/><circle cx="180" cy="22" r="7" fill="${C.olive}"/><text x="60" y="44" font-size="8" text-anchor="middle" fill="${C.muted}">last night (stand-in)</text><text x="180" y="44" font-size="8" text-anchor="middle" fill="${C.olive}">today</text></svg><p>Today's night. Last night only while today's sync is pending. Never an older night as if current.</p>`)}
  </div>`,
  { foot: FOOT },
);

/* ---------------- Recovery 3: load, flags, patterns ---------------- */
const strainCurve = (() => {
  const W = 220, H = 90, k = 150 / -Math.log(1 - 16 / 21);
  const pts = Array.from({ length: 41 }, (_, i) => { const L = i * 10; return `${10 + (L / 400) * (W - 20)},${H - 14 - (21 * (1 - Math.exp(-L / k)) / 21) * (H - 24)}`; }).join(" ");
  return `<svg width="100%" viewBox="0 0 ${W} ${H}" style="display:block"><polyline points="${pts}" fill="none" stroke="${C.olive}" stroke-width="2"/><line x1="10" x2="${W - 10}" y1="${H - 14}" y2="${H - 14}" stroke="${C.line}"/><text x="10" y="${H - 3}" font-size="7.5" fill="${C.muted}">daily load →</text><text x="${W - 10}" y="12" font-size="7.5" text-anchor="end" fill="${C.muted}">21</text><circle cx="${10 + (150 / 400) * (W - 20)}" cy="${H - 14 - (16 / 21) * (H - 24)}" r="3" fill="${C.carbon}"/><text x="${14 + (150 / 400) * (W - 20)}" y="${H - 14 - (16 / 21) * (H - 24) + 12}" font-size="7.5" fill="${C.carbon}">your top-10% day ≈ 16</text></svg>`;
})();
const flags = [
  ["HRV down", "below usual 3+ days in a row"],
  ["Load spike", "this week > 1.5× usual"],
  ["Maybe ill", "breathing and resting HR both high"],
  ["Low oxygen", "SpO2 under 88%"],
  ["Low recharge", "Body Battery under 35 at wake"],
  ["Poor recharge", "7 h+ sleep but < +30"],
  ["Drained", "Body Battery ≤ 5 yesterday"],
  ["Sleep debt", "5 h+ this week"],
  ["Patchy log", "under 4 of last 7 days logged"],
  ["Low protein", "< 80% of target on 4+ days"],
];
const recovery3 = page(
  `<div><div class="eyebrow">Recovery</div><h2 style="margin-top:1.5mm">Training load, warnings and patterns</h2></div>
  <div class="grid2">
    ${card("R11", "Load balance", "code", `${zoneBar([{ to: 0.6, color: C.line, label: "low" }, { to: 1.3, color: C.citron, label: "sweet spot" }, { to: 1.5, color: "#F1D9A8", label: "high" }, { to: 2, color: "#EDBDB7", label: "spike" }], { domain: [0.3, 2], ticks: [0.6, 1.3, 1.5], w: 240, fmt: (v) => `${v}×` })}<p>Last 7 days' load ÷ last 28 days' (weighted averages). Load = watch training load + lifting volume ÷ 100.</p>`)}
    ${card("R12", "Strain (0–21)", "code", `${strainCurve}<p>Scaled to your own history, so a top-10% day scores about 16.</p>`)}
  </div>
  ${card("R13", "Watch-outs", "code", `<div class="grid3" style="gap:2.5mm">${flags.map(([a, b]) => `<div style="border:1px solid ${C.line};border-radius:10px;padding:2.2mm 2.6mm"><div style="font-size:8.8pt;font-weight:600">⚠ ${a}</div><div class="small">${b}</div></div>`).join("")}</div>`)}
  ${card("R14", "Personal patterns", "code", `<div class="row" style="gap:5mm">
    <svg width="60mm" viewBox="0 0 170 110" style="flex-shrink:0"><line x1="20" x2="160" y1="95" y2="95" stroke="${C.line}"/><line x1="20" x2="20" y1="10" y2="95" stroke="${C.line}"/>${[[30, 30], [45, 38], [55, 32], [70, 50], [80, 46], [95, 60], [105, 58], [120, 72], [130, 66], [145, 80], [60, 44], [110, 70]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="${C.olive}" opacity=".8"/>`).join("")}<line x1="25" x2="155" y1="28" y2="82" stroke="${C.carbon}" stroke-dasharray="3 3"/><text x="90" y="108" font-size="7.5" text-anchor="middle" fill="${C.muted}">last meal later →</text><text x="12" y="55" font-size="7.5" fill="${C.muted}" transform="rotate(-90 12 55)">sleep score</text></svg>
    <div><p class="lead" style="font-size:10pt">"Later last meals go with lower sleep scores (24 days)"</p>
    <div style="margin-top:2mm"><span class="chip"><b>12+</b> paired days</span><span class="chip">strength <b>≥ 0.35</b></span><span class="chip">chance <b>&lt; 5%</b></span><span class="chip">top <b>4</b> shown</span></div>
    <p style="margin-top:2mm">11 pairs tested: meals, calories, alcohol, protein, steps and training vs next night's sleep, HRV and Body Battery. Always "goes with", never "causes".</p></div></div>`)}`,
  { foot: FOOT },
);

/* ---------------- Food 1: plan ---------------- */
const paceBars = (() => {
  const rows = [["Relaxed", 0.25, 0.1], ["Balanced", 0.5, 0.25], ["Aggressive", 0.85, 0.4]];
  return `<table><tr><th></th><th>Lose (% body weight / week)</th><th>Gain</th></tr>${rows.map(([n, l, g]) => `<tr><td>${n}</td><td><div style="display:flex;align-items:center;gap:2mm"><div style="height:7px;border-radius:4px;background:${C.olive};width:${l * 34}mm"></div><span class="k">${l}%</span></div></td><td><div style="display:flex;align-items:center;gap:2mm"><div style="height:7px;border-radius:4px;background:${C.citron};width:${g * 34}mm"></div><span class="k">${g}%</span></div></td></tr>`).join("")}<tr><td class="small">Cap</td><td class="small">1% / week</td><td class="small">0.5% / week</td></tr></table>`;
})();
const food1 = page(
  `${sectionHead("Food and goals", "Your daily target", "From your body and your goal, then corrected by real data.", "salmon")}
  ${card("F1", "How the calorie target is built", "code", `<div class="flow">
    ${box("BMR", "Katch-McArdle if body fat known, else Mifflin-St Jeor")}<div class="arrow">×</div>
    ${box("Activity", "1.2 · 1.375 · 1.55 · 1.725 · 1.9")}<div class="arrow">=</div>
    ${box("Maintenance", "or measured, see F3")}<div class="arrow">±</div>
    ${box("Pace", "kg/week × 7,700 ÷ 7")}<div class="arrow">→</div>
    ${box("Target", "never below BMR or 1,200 ♀ / 1,500 ♂", C.carbon, C.paper)}
  </div>`)}
  <div class="grid2" style="grid-template-columns:1.25fr 1fr">
    ${card("F2", "Pace options", "code", paceBars)}
    ${card("F4", "Macros", "code", `<svg width="100%" height="40" viewBox="0 0 300 40"><rect x="0" y="4" width="90" height="18" rx="4" fill="${C.olive}"/><rect x="92" y="4" width="75" height="18" rx="4" fill="${C.citron}"/><rect x="169" y="4" width="131" height="18" rx="4" fill="${C.line}"/><text x="45" y="16.5" font-size="8" text-anchor="middle" fill="#fff" font-weight="600">Protein</text><text x="129" y="16.5" font-size="8" text-anchor="middle" font-weight="600">Fat</text><text x="234" y="16.5" font-size="8" text-anchor="middle" font-weight="600">Carbs = the rest</text></svg>
      <p><b>Protein</b> 2.0 g/kg losing, 1.8 otherwise (max 2.6 g per kg lean). <b>Fat</b> 25% of calories or 0.6 g/kg, whichever is more. No weight logged: 25 / 30 / 45%.</p>`)}
  </div>
  ${card("F3", "Which maintenance is used: first that's available", "code", `<div class="flow">
    ${box("1 · Measured", "intake − weight trend × 7,700 · needs 10 logged days + 4 weigh-ins over 14 days", C.citron)}<div class="arrow">→</div>
    ${box("2 · Watch burn", "average over 14 days · needs 5 days over 800 kcal")}<div class="arrow">→</div>
    ${box("3 · Formula", "BMR × activity")}
  </div>`)}`,
  { foot: FOOT },
);

/* ---------------- Food 2: day ---------------- */
const ringCell = (bg, t) => `<td style="background:${bg};text-align:center;font-weight:600;font-size:8.5pt">${t}</td>`;
const acc2 = "#E9E6B0", amb = "#F1D9A8", red = "#EDBDB7";
const food2 = page(
  `<div><div class="eyebrow">Food and goals</div><h2 style="margin-top:1.5mm">Through the day</h2></div>
  <div class="grid2">
    ${card("F5", "Food ring colour", "code", `<table><tr><th>Eaten vs target</th><th style="text-align:center">Before 20:00</th><th style="text-align:center">From 20:00</th></tr>
      <tr><td>under 50%</td>${ringCell(acc2, "fine")}${ringCell(red, "red")}</tr>
      <tr><td>50–75%</td>${ringCell(acc2, "fine")}${ringCell(amb, "amber")}</tr>
      <tr><td>75–105%</td>${ringCell(acc2, "fine")}${ringCell(acc2, "fine")}</tr>
      <tr><td>105–115%</td>${ringCell(amb, "amber")}${ringCell(amb, "amber")}</tr>
      <tr><td>over 115%</td>${ringCell(red, "red")}${ringCell(red, "red")}</tr></table>
      <p style="margin-top:2mm">Under is normal during the day. Only flagged once most eating is done.</p>`)}
    ${card("F6", "Meal budgets", "code", `<svg width="100%" height="46" viewBox="0 0 300 46">${[["Breakfast", 25, C.citron], ["Lunch", 35, "#C1BE6A"], ["Dinner", 30, C.olive], ["Snack", 10, C.line]].reduce((o, [n, v, c]) => { const x = o.x; o.s += `<rect x="${x * 3}" y="0" width="${v * 3 - 2}" height="20" rx="4" fill="${c}"/><text x="${x * 3 + (v * 3) / 2}" y="13.5" font-size="8" text-anchor="middle" font-weight="600" fill="${c === C.olive ? "#fff" : C.carbon}">${v}%</text><text x="${x * 3 + (v * 3) / 2}" y="34" font-size="7.5" text-anchor="middle" fill="${C.muted}">${n}</text>`; o.x += v; return o; }, { x: 0, s: "" }).s}</svg><p>A skipped meal's share moves to the others, so they always add up.</p>
      <div style="margin-top:3mm"><h3 style="font-size:10pt">Macro status</h3><p>Protein: ✓ at 95%. Carbs and fat: ✓ at 90–110%, "over" above 110%.</p></div>`)}
  </div>
  <div class="grid2">
    ${card("F7", "Activity bonus", "code", `<svg width="240" height="70"><rect x="10" y="40" width="80" height="20" rx="4" fill="${C.line}"/><text x="50" y="54" font-size="8" text-anchor="middle">usual burn</text><rect x="100" y="20" width="80" height="40" rx="4" fill="${C.line}"/><rect x="100" y="20" width="80" height="20" rx="4" fill="${C.citron}"/><text x="140" y="34" font-size="8" text-anchor="middle" font-weight="600">extra</text><text x="140" y="54" font-size="8" text-anchor="middle">today</text><text x="190" y="34" font-size="8" fill="${C.olive}" font-weight="600">½ back</text></svg><p>More than 50 kcal above usual: half the extra is added to today (watches over-count). Max 600. Popup from 250.</p>`)}
    ${card("F8", "Target reviews", "code", `<svg width="240" height="46">${Array.from({ length: 5 }, (_, i) => `<circle cx="${20 + i * 50}" cy="16" r="6" fill="${i === 0 ? C.faint : C.olive}"/><text x="${20 + i * 50}" y="38" font-size="7.5" text-anchor="middle" fill="${C.muted}">${i === 0 ? "goal set" : `Mon ${i}`}</text>`).join("")}<line x1="26" x2="214" y1="16" y2="16" stroke="${C.line}" stroke-width="2"/></svg>
      <p>The target only moves at a weekly (or monthly) review. Skipped if under 4 logged days, goal under 14 days old, or change under 50 kcal. Adaptive: auto, max 100 kcal.</p>`)}
  </div>
  ${card("F9", "Popups: at most one", "code", `<div class="grid3" style="gap:3mm">
    <div style="border-radius:10px;padding:3mm;background:#F6F4D8"><div style="font-weight:600">🔥 Big burn</div><p>Active burn 250+ kcal above usual. Shows the half you "earned".</p></div>
    <div style="border-radius:10px;padding:3mm;background:#F8E9E6"><div style="font-weight:600">Off track</div><p>3 of the last 4–5 logged days 10%+ over (under, if gaining), with normal activity.</p></div>
    <div style="border-radius:10px;padding:3mm;background:#EEF2E4"><div style="font-weight:600">On track</div><p>Week's balance 500+ kcal the right way and the scale agrees. Once a week.</p></div>
  </div>`)}
  ${card("F10", "\"Fully logged\" day", "code", `<p>2+ meals (skipped counts) <b>or</b> 1,000+ kcal. Only these days count in balances and measured maintenance, so a forgotten log isn't read as a huge deficit.</p>`)}`,
  { foot: FOOT },
);

/* ---------------- Food 3: quality + timing ---------------- */
const pts = (v) => `<td style="text-align:center;font-weight:600;color:${v > 0 ? C.green : v < 0 ? C.rose : C.muted};background:${v > 0 ? "#EEF2E4" : v < 0 ? "#F8E9E6" : "transparent"}">${v > 0 ? "+" : ""}${v === null ? "" : v}</td>`;
const spreadChart = curve([[20, 100], [180, 0]], { xs: [0, 200], w: 230, labels: [20, 50, 100, 180], fmt: (v) => `${v}m` });
const food3 = page(
  `<div><div class="eyebrow">Food and goals</div><h2 style="margin-top:1.5mm">Meal quality and meal timing</h2></div>
  <div class="row" style="gap:4mm;align-items:stretch">
    <div class="photo" style="width:55mm;background-image:url(${IMG("bowl")})"></div>
    ${card("F11", "Meal quality score", "code", `<p style="margin-bottom:2mm">AI estimates fiber, added sugar and processing per item. <b>Scoring is code.</b> Start at <b>55</b>, then:</p>
      <table><tr><th>Nutrient</th><th style="text-align:center">Low</th><th style="text-align:center">Moderate</th><th style="text-align:center">High</th></tr>
      <tr><td>Protein</td>${pts(-10)}${pts(5)}${pts(15)}</tr>
      <tr><td>Fiber</td>${pts(-5)}${pts(5)}${pts(15)}</tr>
      <tr><td>Processing</td>${pts(15)}${pts(0)}${pts(-20)}</tr>
      <tr><td>Added sugar</td>${pts(5)}${pts(-5)}${pts(-20)}</tr>
      <tr><td>Fat</td>${pts(null)}${pts(null)}${pts(-10)}</tr>
      <tr><td>Carbs (if fiber low)</td>${pts(null)}${pts(null)}${pts(-5)}</tr></table>`, "flex:1")}
  </div>
  <div class="grid2">
    ${card("F12", "Bands", "code", `${zoneBar([{ to: 40, color: "#EDBDB7", label: "Limited" }, { to: 60, color: C.line, label: "Fair" }, { to: 80, color: "#E9E6B0", label: "Good" }, { to: 100, color: C.citron, label: "Nutritious" }], { domain: [0, 100], ticks: [40, 60, 80], w: 240 })}`)}
    ${card("F13", "\"High\" starts at", "code", `<p>Protein 25% of kcal (or 30 g) · Fiber 7 g per 500 kcal · Sugar 10% (WHO) · Fat 40% · Carbs 55% · Processing: ultra-processed.</p>`)}
  </div>
  ${card("F14", "Meal timing regularity", "code", `<div class="row" style="gap:5mm"><div style="width:72mm;flex-shrink:0">${spreadChart}</div><div>
    <p>Spread of first and last meal times (robust, so one odd day doesn't swing it) → score. Needs <b>5 days</b> with 2+ timed meals.</p>
    <div style="margin-top:2mm"><span class="chip good">≤ 30 min: Steady</span><span class="chip">≤ 60: Shifts a little</span><span class="chip bad">more: Varies a lot</span></div>
    <div><span class="chip good">window ≤ 12 h</span><span class="chip">≤ 14 h</span><span class="chip bad">longer</span><span class="chip">late = 21:00+</span></div></div></div>
    <p style="margin-top:2mm">Sleep link: compares next-night sleep after late days vs other days; shown when 4+ points apart.</p>`)}`,
  { foot: FOOT },
);

/* ---------------- Training & body ---------------- */
const matrix = (() => {
  const v = {
    "up,down": ["Gained muscle, lost fat", C.green],
    "up,same": ["Gained muscle, no fat", C.green],
    "up,up": ["A bulk", C.amber],
    "same,down": ["Lost fat, kept muscle", C.green],
    "same,same": ["Roughly unchanged", C.muted],
    "same,up": ["Gained fat", C.rose],
    "down,down": ["Lost fat and muscle", C.amber],
    "down,same": ["Lost some muscle", C.rose],
    "down,up": ["Lost muscle, gained fat", C.rose],
  };
  const cols = ["down", "same", "up"];
  return `<table><tr><th>Muscle ↓ · Fat →</th><th>Fat down</th><th>Steady</th><th>Fat up</th></tr>${["up", "same", "down"].map((m) => `<tr><td style="font-weight:600">${m === "up" ? "Muscle up" : m === "same" ? "Steady" : "Muscle down"}</td>${cols.map((f) => { const [t, c] = v[`${m},${f}`]; return `<td style="color:${c};font-weight:600;font-size:8pt">${t}</td>`; }).join("")}</tr>`).join("")}</table>`;
})();
const training = page(
  `${sectionHead("Training and body", "What to lift, and what changed", "Plans, records and body scans.", "rack")}
  ${card("T1", "Today's session", "code", `<div class="flow">
    ${box("2–3 days / week", "Full body A / B")}${box("4 days", "Upper / lower")}${box("5–6 days", "Push / pull / legs", C.citron)}
  </div><p style="margin-top:2mm">Days from your setting, else last 4 weeks. Next session follows the last one you did. Compound 6–10 reps (3 sets, 4 when gaining), isolation 10–15.</p>`)}
  <div class="grid2">
    ${card("T2", "Progressive overload", "code", `<div class="flow" style="flex-direction:column;gap:1.5mm">
      <div class="chip good" style="margin:0">All sets at top of range → <b>+2.5 kg</b> (2 kg dumbbells)</div>
      <div class="chip" style="margin:0">Otherwise → same weight, <b>+1 rep</b></div>
      <div class="chip" style="margin:0">New → a weight you could lift 2 more times</div>
      <div class="chip bad" style="margin:0">Low readiness → 1 set fewer, stop 3 reps short</div></div>`)}
    ${card("T3", "Records and streaks", "code", `<p><b>PR</b>: a set's estimated 1RM, weight × (1 + reps ÷ 30), beats your best. Warm-ups ignored.</p>
      <p style="margin-top:2mm"><b>Food streak</b>: days with a meal or skip logged. <b>Week streak</b>: weeks with 3+ active days (sets, or 15+ min of watch activity).</p>`)}
  </div>
  ${card("B1", "Body scan: what changed", "code", `${matrix}<p style="margin-top:2mm">Muscle counts as changed at ±0.3 kg, fat at ±0.5 kg. AI only reads the numbers off the sheet; you confirm them.</p>`)}
  <div class="grid2">
    ${card("B2", "Segment advice", "code", `<p>Legs 8+ points behind arms → legs first. One leg 3%+ or one arm 5%+ lighter → single-side work.</p>`)}
    ${card("B3", "Weight trend", "code", `<p>A straight line through 28 days of weigh-ins (3+ needed), not the last weigh-in, so water swings don't mislead.</p>`)}
  </div>`,
  { foot: FOOT },
);

/* ---------------- AI ---------------- */
const aiCard = (id, t, img, does, limit) => `<div class="card" style="padding:0;overflow:hidden"><span class="id" style="color:#fff;z-index:2">${id}</span><div class="photo" style="height:26mm;border-radius:0;background-image:url(${IMG(img)});display:flex;align-items:flex-end;padding:3mm;color:#fff"><div class="row" style="gap:2mm">${badge("ai")}<b style="font-size:11pt">${t}</b></div></div><div style="padding:3.5mm 4mm"><p>${does}</p><div style="margin-top:2mm"><span class="chip">${limit}</span></div></div></div>`;
const ai = page(
  `<div><div class="eyebrow">AI</div><h2 style="margin-top:1.5mm">Four jobs, all checked by code</h2></div>
  <div class="grid2">
    ${aiCard("A1", "Meal estimate", "plates", "Names each item and portion, cites a reference value and shows the maths. Adds fiber, sugar, processing and \"is it a drink\". You can edit everything.", "60 a day · 8 a minute")}
    ${aiCard("A2", "Body-scan reading", "linen", "Reads the printed InBody numbers, including history charts. Only what's printed. You review before saving.", "20 a day")}
    ${aiCard("A3", "Coach's brief", "sunrise", "Writes a short note from the computed day card: headline, standouts, training, food, recovery, watch-outs.", "12 a day · saved per day")}
    ${aiCard("A4", "Ask about your day", "tea", "Answers a question from the same card, or says which data is missing.", "30 a day")}
  </div>
  ${card("A5", "Guardrails", "", `<div class="grid2" style="gap:3mm"><div>
    ${["Only numbers in the card", "Never compute or invent", "Compare with your usual", "Patterns = \"goes with\"", "No diagnoses", "Under 110 words"].map((t) => `<span class="chip">✓ ${t}</span>`).join("")}</div>
    <div><table><tr><th>Model</th><td>Haiku 5.5 → Sonnet 5.5 backup</td></tr><tr><th>Effort</th><td>Low</td></tr><tr><th>Cost</th><td>~$0.001 a meal estimate</td></tr><tr><th>Logged</th><td>Every call, in ai_usage</td></tr></table></div></div>`)}`,
  { foot: FOOT },
);

/* ---------------- Gaps ---------------- */
const gap = (id, sev, t, d, fix) => `<div class="card"><span class="id">${id}</span><div class="row" style="gap:2.5mm;margin-bottom:1.5mm"><span class="badge" style="background:${sev === "High" ? "#EDBDB7" : sev === "Medium" ? "#F1D9A8" : C.line}">${sev}</span><h3>${t}</h3></div><p>${d}</p>${fix ? `<p style="margin-top:1.5mm;color:${C.carbon}"><b>Suggested:</b> ${fix}</p>` : ""}</div>`;
const gaps = page(
  `<div><div class="eyebrow">To review</div><h2 style="margin-top:1.5mm">Known gaps</h2></div>
  ${gap("G1", "High", "Two readiness models", "Home and Insights use the full score (R1). The workout plan's \"lighter day\" and the mobile Today API use an older 4-signal vote. They can disagree.", "drive the workout plan from the full score's band.")}
  ${gap("G2", "High", "Thresholds not yet calibrated", "Curves, weights and cut-offs come from Oura, WHOOP and Garmin methods plus judgement. Not yet checked against real users' data.", "review against beta users' data, starting with R2 and F5.")}
  ${gap("G3", "Medium", "Phone health sync is manual", "Apple Health and Health Connect only update when Sync now is tapped.", "sync automatically when the app opens.")}
  ${gap("G4", "Medium", "Body Battery is Garmin only", "Oura, Apple Health and Health Connect users get readiness without it (weights re-balance).", "")}
  ${gap("G5", "Low", "\"Fully logged\" is loose", "Two meals or 1,000 kcal can still miss a dinner. Averages over many days limit the damage.", "")}
  ${gap("G6", "Low", "Early strain is rough", "With under 5 training days, strain assumes a top-10% load of 150.", "")}
  ${gap("G7", "Low", "AI estimates are estimates", "Food values depend on reading the portion. Confidence and editable items are there for this.", "")}`,
  { foot: FOOT },
);

export const analysisHtml = doc("One Up · Analysis reference", [
  cover,
  overview,
  recovery1,
  recovery2,
  recovery3,
  ...detailPages.recovery,
  food1,
  food2,
  food3,
  ...detailPages.food,
  training,
  ...detailPages.training,
  ai,
  ...detailPages.ai,
  gaps,
]).replace("</style>", `${DETAIL_CSS}</style>`);
