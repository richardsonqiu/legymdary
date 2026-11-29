import { C, IMG, doc, logo, page } from "./shared.mjs";

const FOOT = "Freemium plan · parked until after the beta";
const card = (id, title, body, style = "") => `<div class="card" style="${style}"><span class="id">${id}</span>${title ? `<h3 style="margin-bottom:2.5mm">${title}</h3>` : ""}${body}</div>`;
const head = (eyebrow, title) => `<div><div class="eyebrow">${eyebrow}</div><h2 style="margin-top:1.5mm">${title}</h2></div>`;
const box = (t, s, bg = C.card, ink = C.carbon) => `<div style="flex:1;background:${bg};color:${ink};border:1px solid ${C.line};border-radius:12px;padding:3mm;text-align:center"><div style="font-weight:600;font-size:9.5pt">${t}</div><div style="font-size:7.5pt;opacity:.75;margin-top:.8mm">${s}</div></div>`;

/* ---------- Cover ---------- */
const cover = `<section class="page" style="padding:0;background:${C.carbon}">
  <div class="photo" style="position:absolute;inset:0;border-radius:0;background-image:url(${IMG("runner")});background-position:center"></div>
  <div style="position:relative;z-index:2;padding:18mm 16mm;height:100%;display:flex;flex-direction:column;justify-content:space-between;color:${C.paper}">
    <div class="row" style="justify-content:space-between">${logo(26, C.paper, C.citron)}<span class="badge" style="background:${C.citron};color:${C.carbon}">Parked · after beta</span></div>
    <div>
      <div class="eyebrow" style="color:${C.citron}">Freemium plan</div>
      <h1 style="font-size:40pt;margin-top:3mm">Free builds the habit.<br/>Pro coaches it.</h1>
      <p style="color:#E6E6DF;font-size:12pt;margin-top:4mm;max-width:135mm">How One Up could split into Free and Pro once the beta ends. Nothing here is built. The app stays fully open during the beta.</p>
      <p style="color:#BDBDB6;font-size:8.5pt;margin-top:10mm">How to comment: refer to the code in each block's corner (P1, M3, D2…).</p>
    </div>
  </div>
</section>`;

/* ---------- Principles + ladder ---------- */
const principles = [
  ["✍", "Logging is always free", "The daily habit never hits a paywall."],
  ["?", "Pay for why and what next", "Free shows what happened. Pro explains and plans."],
  ["✦", "Pay where it costs", "AI scales with use: fair free limits, near-unlimited Pro."],
  ["⌚", "Devices connect for free", "It's how people find us. Gate the depth, not the link."],
  ["◐", "Show what's locked", "\"3 patterns found\", with a preview. Never a blank screen."],
  ["⚙", "Checked on the server", "Every limit enforced in the API, not just the screen."],
];
const ladder = [
  ["What happened", "Free", "Rings, targets, timeline, streaks, readiness score", C.card],
  ["Why", "Pro", "Contributors, sleep drivers, patterns, meal timing", "#F3F1CF"],
  ["What next", "Pro", "Coach's brief, targets that adjust, progressive overload", C.citron],
];
const p1 = page(
  `${head("Principles", "Six rules for the split")}
  <div class="grid3">${principles.map(([i, t, d], k) => `<div class="card"><span class="id">P${k + 1}</span><div style="font-size:18pt;color:${C.olive};line-height:1">${i}</div><h3 style="margin-top:2.5mm">${t}</h3><p style="margin-top:1mm">${d}</p></div>`).join("")}</div>
  ${card("P7", "The value ladder", `<div style="display:flex;align-items:flex-end;gap:3mm;height:62mm">${ladder.map(([t, tier, d, bg], i) => `<div style="flex:1;height:${34 + i * 14}mm;background:${bg};border:1px solid ${C.line};border-radius:12px;padding:3.5mm;display:flex;flex-direction:column;justify-content:space-between"><div><span class="badge ${tier === "Free" ? "code" : "ai"}">${tier}</span><div style="font-size:13pt;font-weight:600;margin-top:2mm">${t}</div></div><p style="color:${C.carbon}">${d}</p></div>`).join("")}</div>`)}`,
  { foot: FOOT },
);

/* ---------- Feature matrix ---------- */
const Y = `<span style="color:${C.green};font-weight:700">✓</span>`;
const L = (t) => `<span style="color:${C.amber};font-weight:600">◐ ${t}</span>`;
const X = (t = "") => `<span style="color:${C.muted}">🔒${t ? ` ${t}` : ""}</span>`;
const groups = [
  ["Logging", [
    ["Food logging, search, My menu, skip meals", Y, Y],
    ["AI meal estimate", L("3 a day"), `${Y} 60 a day`],
    ["Workouts, live tracker, PRs, history, import", Y, Y],
    ["Exercise animations and how-to", Y, Y],
    ["Weigh-ins and measurements", Y, Y],
  ]],
  ["Today", [
    ["Rings, targets, Today guide, timeline, streaks, popups", Y, Y],
    ["Morning sleep summary", L("headline"), `${Y} full`],
  ]],
  ["Insights", [
    ["Readiness score and band", Y, Y],
    ["What drives readiness", L("top 1"), `${Y} all`],
    ["Watch-outs (health)", `${Y} always`, Y],
    ["Personal patterns", X("preview"), Y],
    ["Trend charts", L("7 days"), `${Y} all history`],
    ["Coach's brief", X("1 sample"), `${Y} daily`],
    ["Ask about your day", X(), `${Y} 30 a day`],
  ]],
  ["Food insight", [
    ["Meal quality band", Y, Y],
    ["Full nutrient breakdown", L("protein, fiber"), `${Y} all six`],
    ["Meal timing and tips", X("calibrating"), Y],
    ["Calorie balance", L("week"), `${Y} month, year`],
  ]],
  ["Goals", [
    ["Goal, pace, safety floor, goal date", Y, Y],
    ["Targets that learn from your data", X(), Y],
    ["Weekly or monthly target reviews", X(), Y],
    ["Activity bonus calories", X(), Y],
  ]],
  ["Training", [
    ["Today's recommended session", Y, Y],
    ["Progressive overload (when to add weight)", X(), Y],
    ["Lighter session on low-readiness days", X(), Y],
  ]],
  ["Devices and body", [
    ["Connected devices", L("1 device"), `${Y} all + source choice`],
    ["Body-scan reading", L("1 scan"), `${Y} unlimited + advice`],
    ["Recaps", L("week"), `${Y} month, year`],
    ["Data export", `${Y} always`, Y],
  ]],
];
const matrix = page(
  `${head("Feature split", "What's free, what's Pro")}
  <div class="card" style="padding:2mm 4mm"><span class="id">M1</span><table style="font-size:8.4pt">
    <tr><th style="width:58%">Feature</th><th>Free</th><th style="background:#F6F4D8">Pro</th></tr>
    ${groups.map(([g, rows]) => `<tr><td colspan="3" style="padding-top:1.8mm;font-size:7.5pt;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:${C.olive};border-bottom:none">${g}</td></tr>${rows.map(([f, a, b]) => `<tr><td style="padding:0.75mm 2mm">${f}</td><td style="padding:0.75mm 2mm">${a}</td><td style="padding:0.75mm 2mm;background:#FBFAEC">${b}</td></tr>`).join("")}`).join("")}
  </table></div>
  <div class="row" style="gap:5mm;justify-content:center"><span class="small">${Y} included</span><span class="small">${L("limited")}</span><span class="small">${X("Pro only")}</span></div>`,
  { foot: FOOT },
);

/* ---------- Trial and paywall ---------- */
const trialSvg = (() => {
  const W = 600, X0 = 20, X1 = 580, x = (d) => X0 + (d / 14) * (X1 - X0);
  const marks = [[0, "Sign up: Pro trial starts", C.carbon, 34], [5, "Meal timing unlocks", C.olive, 70], [10, "Readiness has a baseline", C.olive, 34], [11, "Countdown on Home", C.amber, 70], [14, "Trial ends: insights are live", C.rose, 34]];
  return `<svg width="100%" viewBox="0 0 ${W} 100" style="display:block"><rect x="${X0}" y="44" width="${X1 - X0}" height="10" rx="5" fill="${C.line}"/><rect x="${x(11)}" y="44" width="${x(14) - x(11)}" height="10" rx="5" fill="#F1D9A8"/><rect x="${X0}" y="44" width="${x(10) - X0}" height="10" rx="5" fill="${C.citron}"/>
  ${Array.from({ length: 15 }, (_, d) => `<text x="${x(d)}" y="68" font-size="8" text-anchor="middle" fill="${C.faint}">${d}</text>`).join("")}
  ${marks.map(([d, t, c, y]) => `<circle cx="${x(d)}" cy="49" r="6" fill="${c}"/><text x="${x(d)}" y="${y === 34 ? 30 : 88}" font-size="9" font-weight="600" text-anchor="${d === 0 ? "start" : d === 14 || d === 10 ? "end" : "middle"}" fill="${c}">${t}</text>`).join("")}</svg>`;
})();
const moments = [
  ["After the 3rd AI meal estimate today", "Unlimited estimates with Pro"],
  ["Opening Patterns", "We found 3 patterns in your data"],
  ["A target review suggests a change", "Pro can adjust this each week"],
  ["End-of-week recap", "See your month and year"],
  ["A set where Pro would say +2.5 kg", "Pro tells you when to add weight"],
];
const trial = page(
  `<div class="photo" style="height:42mm;background-image:url(${IMG("sunrise")});padding:6mm;display:flex;flex-direction:column;justify-content:flex-end;color:${C.paper}"><div class="eyebrow" style="color:${C.citron}">Trial</div><h1 style="font-size:22pt;margin-top:1.5mm">14 days of Pro, no card</h1><div style="font-size:10pt;opacity:.85">It ends just as the deep insights come alive.</div></div>
  ${card("T1", "The first two weeks", trialSvg)}
  ${card("T2", "When to show Upgrade: at most once a day each, never while logging", `<div style="display:flex;flex-direction:column;gap:2mm">${moments.map(([w, m], i) => `<div class="row" style="gap:3mm"><div style="width:7mm;height:7mm;border-radius:50%;background:${C.citron};display:flex;align-items:center;justify-content:center;font-weight:700;font-size:9pt;flex-shrink:0">${i + 1}</div><div style="flex:1;font-size:9pt">${w}</div><div class="chip" style="margin:0;background:#F6F4D8">"${m}"</div></div>`).join("")}</div>`)}
  ${card("T3", "Beta users", `<p style="color:${C.carbon}">Keep Pro free for <b>3 months</b> after launch. A thank-you, and no backlash.</p>`)}`,
  { foot: FOOT },
);

/* ---------- Costs and pricing ---------- */
const costBars = (() => {
  const rows = [["Free user (3 estimates a day)", 0.09, C.line], ["Heavy Pro user", 0.15, C.citron], ["Heavy Pro, often on the backup model", 3, "#EDBDB7"]];
  const max = 3.2;
  return `<div style="display:flex;flex-direction:column;gap:3mm">${rows.map(([n, v, c]) => `<div><div class="row" style="justify-content:space-between;font-size:9pt"><span>${n}</span><b class="k">${v >= 1 ? "up to $" + v.toFixed(2) : "$" + v.toFixed(2)}</b></div><div style="height:9px;border-radius:5px;background:${C.line};margin-top:1mm"><div style="height:9px;border-radius:5px;background:${c === C.line ? C.faint : c};width:${Math.max(2, (v / max) * 100)}%"></div></div></div>`).join("")}</div>`;
})();
const costs = page(
  `${head("Money", "What a user costs, and what to charge")}
  ${card("C1", "AI cost per user per month (estimate)", `${costBars}<p style="margin-top:3mm">Uses the price table in the code (Haiku 5.5). Check current prices before setting ours. Watch how often calls fall back to Sonnet in <b>ai_usage</b>.</p>`)}
  <div class="grid3">
    ${[["Meal estimate", "$0.001"], ["Coach's brief", "$0.0005"], ["Question", "$0.0004"]].map(([n, v], i) => `<div class="card"><span class="id">C${i + 2}</span><div class="small">${n}</div><div style="font-size:20pt;font-weight:600;letter-spacing:-.02em" class="k">${v}</div><div class="small">per call</div></div>`).join("")}
  </div>
  <div class="grid2">
    <div class="card dark"><span class="id">C5</span><div class="eyebrow" style="color:${C.citron}">Price to test</div><div class="row" style="gap:6mm;margin-top:3mm;align-items:flex-end"><div><div class="big">$5.99</div><div style="font-size:9pt;color:#BDBDB6">a month</div></div><div><div class="big" style="color:${C.citron}">$39.99</div><div style="font-size:9pt;color:#BDBDB6">a year · about 45% off</div></div></div></div>
    ${card("C6", "Check before launch", `<p>What MacroFactor, MyFitnessPal Premium, the Oura membership and Strong or Hevy Pro charge then. One Up covers food, training and recovery, so it can sit at the higher end of single-purpose apps.</p><p style="margin-top:2mm">Also check Garmin's and Oura's developer terms for commercial use.</p>`)}
  </div>
  ${card("C7", "Naming", `<p style="color:${C.carbon}">"Pro" reads clearer than "Pro Max". Keep "Max" for a later tier that costs real money: a human coach check-in, a family or coach plan, or a stronger AI model.</p>`)}`,
  { foot: FOOT },
);

/* ---------- Build ---------- */
const steps = ["Add the plan table and one feature list. Everyone is Pro.", "Add server checks behind a switch. Test both plans.", "Stripe on the web, then App Store and Play via RevenueCat.", "Trial for new sign-ups, 3 months free for beta users.", "Turn on limits. Watch conversion, retention, AI cost."];
const build = page(
  `${head("Build", "How it would work under the hood")}
  ${card("B1", "One source of truth", `<div class="flow">
    <div style="display:flex;flex-direction:column;gap:1.5mm;flex:1">${["Stripe (web)", "App Store", "Google Play"].map((s) => `<div class="chip" style="margin:0;text-align:center">${s}</div>`).join("")}</div>
    <div class="arrow">→</div>${box("RevenueCat", "one webhook for all three")}
    <div class="arrow">→</div>${box("Plan table", "free · trial · pro, renew date", C.carbon, C.paper)}
    <div class="arrow">→</div>${box("can(plan, feature)", "one shared list of limits", C.citron)}
    <div class="arrow">→</div>
    <div style="display:flex;flex-direction:column;gap:1.5mm;flex:1">${["Web pages", "API (refuses with 402)", "Phone apps (show locks)"].map((s) => `<div class="chip" style="margin:0;text-align:center">${s}</div>`).join("")}</div>
  </div><p style="margin-top:2.5mm">Buy on the phone, unlocked on the web, and the other way round. Daily AI limits reuse the existing rate-limit table, set by plan.</p>`)}
  <div class="grid2">
    ${card("B2", "On screen", `<div style="display:flex;flex-direction:column;gap:2mm"><div class="row" style="gap:2mm"><span class="badge ai">Pro</span><span style="font-size:9pt">chip on locked cards, blurred preview</span></div><div class="row" style="gap:2mm"><span class="badge code">Sheet</span><span style="font-size:9pt">what Pro adds, prices, trial, restore</span></div><div class="row" style="gap:2mm"><span class="badge code">Settings</span><span style="font-size:9pt">plan, renewal date, manage</span></div></div>`)}
    ${card("B3", "App store rules", `<p>Selling digital features inside the iPhone and Android apps generally has to go through the stores' own payments, and the rules change by country. Check current policies before launch.</p>`)}
  </div>
  ${card("B4", "Rollout, in order", `<div style="display:flex;gap:2.5mm">${steps.map((s, i) => `<div style="flex:1;border-top:4px solid ${i === 4 ? C.olive : C.citron};padding-top:2.5mm"><div style="font-size:16pt;font-weight:600;color:${C.olive}">${i + 1}</div><p style="color:${C.carbon};font-size:8.8pt">${s}</p></div>`).join("")}</div>`)}`,
  { foot: FOOT },
);

/* ---------- Decisions ---------- */
const decisions = [
  ["One free device, or all of them?", ["One device", "A clear reason to upgrade"], ["All devices", "Friendlier for Garmin + Oura owners; Pro keeps the source choice"], 0],
  ["Free AI meal estimates a day", ["3", "Covers the main meals"], ["5", "Friendlier, a few cents more per user a month"], 0],
  ["Coach's brief for free users", ["None after the trial", "Simplest"], ["Every Monday", "Shows what Pro writes, every week"], -1],
  ["Ads in the free version", ["No ads", "Calm, private health app"], ["Ads", "Small revenue per user"], 0],
];
const decide = page(
  `${head("Open decisions", "Four calls to make")}
  ${decisions.map(([q, a, b, rec], i) => `<div class="card"><span class="id">D${i + 1}</span><h3>${q}</h3><div class="grid2" style="margin-top:2.5mm;gap:3mm">${[a, b].map(([t, d], j) => `<div style="border:1.5px solid ${j === rec ? C.olive : C.line};background:${j === rec ? "#F6F4D8" : C.card};border-radius:10px;padding:3mm"><div class="row" style="justify-content:space-between"><b style="font-size:10pt">${t}</b>${j === rec ? `<span class="badge ai">Suggested</span>` : ""}</div><p style="margin-top:1mm">${d}</p></div>`).join("")}</div></div>`).join("")}`,
  { foot: FOOT },
);

export const freemiumHtml = doc("One Up · Freemium plan", [cover, p1, matrix, trial, costs, build, decide]);
