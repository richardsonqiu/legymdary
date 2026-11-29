// Shared look for the review PDFs: A4 pages, the app palette, Geist, the logo, chart helpers.
import { readFileSync } from "node:fs";

const REPO = new URL("../..", import.meta.url).pathname.replace(/\/$/, "");
export const IMG = (name) => `file://${REPO}/public/editorial/${name}.webp`;

const logoSrc = readFileSync(`${REPO}/packages/shared/src/logo.ts`, "utf8");
const LOGO = JSON.parse(/export const LOGO = (\{.*?\}) as const;/s.exec(logoSrc)[1]);

export const C = {
  paper: "#F5F5F0",
  card: "#FFFFFF",
  carbon: "#191919",
  citron: "#DED97A",
  olive: "#8A851F",
  muted: "#6B6B66",
  faint: "#A5A5A0",
  line: "#E4E4DE",
  amber: "#D9952B",
  rose: "#D9464B",
  green: "#5E8C3A",
};

export function logo(h = 22, ink = C.carbon, dot = C.olive) {
  const [x, y, w, hh] = LOGO.viewBox;
  return `<svg viewBox="${x} ${y} ${w} ${hh}" style="height:${h}px;width:${(h * w) / hh}px"><path d="${LOGO.ink}" fill="${ink}" fill-rule="evenodd"/><circle cx="${LOGO.dot.cx}" cy="${LOGO.dot.cy}" r="${LOGO.dot.r}" fill="${dot}"/></svg>`;
}

const font = (w, f) => `@font-face{font-family:Geist;font-weight:${w};src:url(file://${REPO}/apps/mobile/assets/fonts/${f}.ttf)}`;

export const CSS = `
${font(400, "Geist-Regular")}${font(500, "Geist-Medium")}${font(600, "Geist-SemiBold")}${font(700, "Geist-Bold")}
@page { size: A4; margin: 0; }
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; background: ${C.paper}; color: ${C.carbon}; font-family: Geist, sans-serif; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.page { width: 210mm; height: 297mm; padding: 16mm 15mm 14mm; position: relative; overflow: hidden; page-break-after: always; display: flex; flex-direction: column; gap: 5mm; }
.page:last-child { page-break-after: auto; }
.foot { position: absolute; left: 15mm; right: 15mm; bottom: 7mm; display: flex; justify-content: space-between; align-items: center; font-size: 8pt; color: ${C.faint}; }
h1 { font-size: 30pt; line-height: 1.02; letter-spacing: -0.02em; margin: 0; font-weight: 600; }
h2 { font-size: 19pt; letter-spacing: -0.015em; margin: 0; font-weight: 600; line-height: 1.1; }
h3 { font-size: 12pt; margin: 0; font-weight: 600; letter-spacing: -0.005em; }
p { margin: 0; font-size: 9.5pt; line-height: 1.45; color: ${C.muted}; }
.lead { font-size: 11pt; color: ${C.carbon}; line-height: 1.4; }
.eyebrow { font-size: 8.5pt; font-weight: 600; letter-spacing: 0.14em; text-transform: uppercase; color: ${C.olive}; }
.card { background: ${C.card}; border: 1px solid ${C.line}; border-radius: 14px; padding: 4.5mm 5mm; position: relative; }
.dark { background: ${C.carbon}; color: ${C.paper}; border-color: ${C.carbon}; }
.dark p { color: #BDBDB6; }
.grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 4mm; }
.grid3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 4mm; }
.row { display: flex; gap: 4mm; align-items: center; }
.id { position: absolute; top: 3.2mm; right: 4mm; font-size: 7.5pt; font-weight: 600; color: ${C.faint}; letter-spacing: 0.04em; }
.badge { flex-shrink: 0; white-space: nowrap; display: inline-flex; align-items: center; gap: 1.2mm; font-size: 7pt; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; border-radius: 99px; padding: 0.6mm 2.2mm; vertical-align: middle; }
.code { border: 1px solid ${C.carbon}; color: ${C.carbon}; }
.ai { background: ${C.citron}; color: ${C.carbon}; }
.chip { display: inline-block; font-size: 8pt; border: 1px solid ${C.line}; border-radius: 99px; padding: 0.8mm 2.6mm; margin: 0.6mm 0.6mm 0 0; background: ${C.card}; color: ${C.carbon}; }
.chip b { font-weight: 600; }
.chip.good { background: #EEF2E4; border-color: #D6E0C2; }
.chip.bad { background: #F8E9E6; border-color: #EDCFCA; }
.k { font-variant-numeric: tabular-nums; }
table { border-collapse: collapse; width: 100%; font-size: 8.8pt; }
td, th { padding: 1.6mm 2mm; text-align: left; border-bottom: 1px solid ${C.line}; vertical-align: top; }
th { font-size: 7.5pt; text-transform: uppercase; letter-spacing: 0.08em; color: ${C.muted}; font-weight: 600; }
.photo { border-radius: 14px; background-size: cover; background-position: center; position: relative; overflow: hidden; }
.photo::after { content: ""; position: absolute; inset: 0; background: linear-gradient(to top, rgba(0,0,0,0.7), rgba(0,0,0,0.05) 60%); }
.photo > * { position: relative; z-index: 1; }
.flow { display: flex; align-items: stretch; gap: 2mm; }
.flow .arrow { align-self: center; color: ${C.faint}; font-size: 14pt; }
.big { font-size: 34pt; font-weight: 600; letter-spacing: -0.03em; line-height: 1; }
.small { font-size: 8pt; color: ${C.muted}; }
`;

export const badge = (kind) => (kind === "ai" ? `<span class="badge ai">✦ AI</span>` : `<span class="badge code">⚙ Code</span>`);

export function page(inner, { foot = "", bg = "" } = {}) {
  return `<section class="page" style="${bg}">${inner}<div class="foot"><span>${logo(11, C.faint, C.faint)}</span><span>${foot}</span></div></section>`;
}

export function doc(title, pages) {
  return `<!doctype html><html><head><meta charset="utf-8"><title>${title}</title><style>${CSS}</style></head><body>${pages.join("")}</body></html>`;
}

/**
 * Piecewise-linear "input → score" chart. pts: [[x, y], ...] sorted by x (y 0..100).
 * Flat beyond the ends. xs: domain [min, max].
 */
export function curve(pts, { xs, w = 230, h = 92, fmt = (v) => v, color = C.olive, labels = true } = {}) {
  const [x0, x1] = xs;
  const pad = { l: 22, r: 8, t: 8, b: 18 };
  const X = (x) => pad.l + ((x - x0) / (x1 - x0)) * (w - pad.l - pad.r);
  const Y = (y) => pad.t + (1 - y / 100) * (h - pad.t - pad.b);
  const full = [[x0, pts[0][1]], ...pts.filter(([x]) => x > x0 && x < x1), [x1, pts[pts.length - 1][1]]];
  const inner = pts.filter(([x]) => x >= x0 && x <= x1);
  const path = full.map(([x, y], i) => `${i ? "L" : "M"}${X(x).toFixed(1)} ${Y(y).toFixed(1)}`).join("");
  const grid = [0, 50, 100].map((g) => `<line x1="${pad.l}" x2="${w - pad.r}" y1="${Y(g)}" y2="${Y(g)}" stroke="${C.line}"/><text x="${pad.l - 4}" y="${Y(g) + 3}" font-size="7" text-anchor="end" fill="${C.faint}">${g}</text>`).join("");
  const dots = inner.map(([x, y]) => `<circle cx="${X(x)}" cy="${Y(y)}" r="2.3" fill="${color}"/>`).join("");
  const xl = labels ? (Array.isArray(labels) ? labels : inner.map(([x]) => x)).map((x) => `<text x="${X(x)}" y="${h - 5}" font-size="7" text-anchor="middle" fill="${C.muted}">${fmt(x)}</text>`).join("") : "";
  return `<svg width="100%" viewBox="0 0 ${w} ${h}" style="display:block">${grid}<path d="${path}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round"/>${dots}${xl}</svg>`;
}

/** A horizontal scale split into coloured zones. zones: [{to, color, label}], domain [min,max], ticks: numbers to label. */
export function zoneBar(zones, { domain, ticks = [], w = 480, h = 40, fmt = (v) => v } = {}) {
  const [d0, d1] = domain;
  const X = (v) => ((v - d0) / (d1 - d0)) * w;
  let from = d0;
  const rects = zones
    .map((z) => {
      const r = `<rect x="${X(from)}" y="4" width="${Math.max(0, X(z.to) - X(from))}" height="16" fill="${z.color}"/>${z.label ? `<text x="${(X(from) + X(z.to)) / 2}" y="15.5" font-size="7.5" font-weight="600" text-anchor="middle" fill="${z.ink ?? C.carbon}">${z.label}</text>` : ""}`;
      from = z.to;
      return r;
    })
    .join("");
  const t = ticks.map((v) => `<text x="${Math.min(w - 2, Math.max(2, X(v)))}" y="${h - 6}" font-size="7.5" text-anchor="middle" fill="${C.muted}">${fmt(v)}</text>`).join("");
  return `<svg width="100%" viewBox="0 0 ${w} ${h}" style="display:block"><clipPath id="r${w}${h}"><rect x="0" y="4" width="${w}" height="16" rx="8"/></clipPath><g clip-path="url(#r${w}${h})">${rects}</g>${t}</svg>`;
}
