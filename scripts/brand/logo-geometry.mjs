/**
 * The One Up logo: "one" in Geist Bold, then "up" drawn as a percent sign
 * (one percent better every day). The small "u" is the top ring of the %,
 * the slash is the stem of the "p" and the Citron dot is the bottom ring.
 *
 * Units: 1000 per em, y down, baseline 0 (same as one-up-wordmark.json).
 */
import { readFileSync } from "node:fs";

const W = JSON.parse(readFileSync(new URL("./one-up-wordmark.json", import.meta.url), "utf8"));
const r1 = (n) => Math.round(n * 10) / 10;

/** Stroke weight close to Geist Bold's stems. */
export const STROKE = 108;

/** The % mark, starting at x. Returns the ink (slash polygon + u and bowl strokes) and the dot. */
export function percentMark(x = 0) {
  const S = STROKE, top = -740, h = 340, yb = 150, lean = 0.4, uw = 330, bw = 300, r = 120, gap = 60;
  const yM = top + h;
  const hw = (S * Math.sqrt(1 + lean * lean)) / 2;
  const sxB = x + uw + gap + hw;
  const at = (y) => sxB + (yb - y) * lean;
  const slash = `M${r1(at(yb) - hw)} ${yb}L${r1(at(top) - hw)} ${top}L${r1(at(top) + hw)} ${top}L${r1(at(yb) + hw)} ${yb}Z`;
  const br = (h - S) / 2;
  const bx = at(top) + bw - br;
  const bowl = `M${r1(at(top))} ${top + S / 2}H${r1(bx)}A${br} ${br} 0 0 1 ${r1(bx)} ${yM - S / 2}H${r1(at(yM - S / 2))}`;
  const ux0 = x + S / 2, ux1 = x + uw - S / 2, ur = (ux1 - ux0) / 2;
  const u = `M${ux0} ${top}V${yM - S / 2 - ur}A${ur} ${ur} 0 0 0 ${ux1} ${yM - S / 2 - ur}M${ux1} ${top}V${yM}`;
  const cx = Math.max(at(0) + hw + gap + r, bx + br + S / 2 - r);
  return {
    slash,
    strokes: `${u}${bowl}`,
    dot: { cx: r1(cx), cy: -r, r },
    bounds: [x, top, r1(Math.max(cx + r, bx + br + S / 2)), yb],
  };
}

const markX = W.oneBounds[2] + 200;
const m = percentMark(markX);

/** Full logo: "one" + % mark. */
export const LOGO = {
  one: W.one,
  slash: m.slash,
  strokes: m.strokes,
  stroke: STROKE,
  dot: m.dot,
  /** [minX, minY, width, height] */
  viewBox: [r1(W.oneBounds[0]), m.bounds[1], r1(m.bounds[2] - W.oneBounds[0]), m.bounds[3] - m.bounds[1]],
};

/** Just the % mark (small icons). */
const solo = percentMark(0);
export const MARK = {
  slash: solo.slash,
  strokes: solo.strokes,
  stroke: STROKE,
  dot: solo.dot,
  viewBox: [0, solo.bounds[1], solo.bounds[2], solo.bounds[3] - solo.bounds[1]],
};
