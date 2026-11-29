/**
 * Renders the review PDFs (docs/*.pdf) from analysis.mjs / freemium.mjs.
 * Run: npx tsx scripts/docs-pdf/render.mjs analysis   (or freemium)
 * tsx is needed because the analysis examples run the app's TypeScript code.
 * Uses Playwright's Chromium to print the HTML to A4.
 */
import { copyFileSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createRequire } from "node:module";
const require = createRequire(new URL("../../package.json", import.meta.url));
const { chromium } = require("playwright");
const which = process.argv[2] ?? "analysis";
const { analysisHtml } = which === "analysis" ? await import("./analysis.mjs") : { analysisHtml: null };
const { freemiumHtml } = which === "freemium" ? await import("./freemium.mjs") : { freemiumHtml: null };
const html = analysisHtml ?? freemiumHtml;
const dir = mkdtempSync(join(tmpdir(), "oneup-docs-"));
const out = join(dir, `${which}.html`);
writeFileSync(out, html);
const b = await chromium.launch();
const p = await b.newPage();
await p.goto(`file://${out}`, { waitUntil: "networkidle" });
await p.waitForTimeout(400);
// Overflow check: any page whose content is taller than A4.
const over = await p.evaluate(() => [...document.querySelectorAll(".page")].map((el, i) => ({ i: i + 1, over: el.scrollHeight - el.clientHeight })).filter((x) => x.over > 2));
console.log("overflow:", JSON.stringify(over));
const pdf = join(dir, `${which}.pdf`);
await p.pdf({ path: pdf, format: "A4", printBackground: true, preferCSSPageSize: true });
await b.close();
const dest = new URL(`../../docs/${which === "analysis" ? "one-up-analysis-reference" : "one-up-freemium-plan"}.pdf`, import.meta.url).pathname;
copyFileSync(pdf, dest);
console.log("wrote", dest);
