/**
 * The One Up logo, drawn with one stroke weight (no font needed):
 * a wide, round "one", then a slanted "up" ligature that is also a percent
 * sign. The small "u" is the top ring, its right side runs into the long stem
 * of the "p" (the slash), the "p" bowl is open, and the accent dot is the
 * bottom ring. One percent better every day.
 *
 * Units: 1000 per em, y down, baseline 0, x-height 548.
 * Draw `one` and `up` as strokes (butt caps) of width `stroke`; `up` is
 * sheared by `lean` (SVG matrix(1 0 -lean 1 0 0)); `dot` is a filled circle.
 */
const r1 = (n) => Math.round(n * 10) / 10;

export const STROKE = 94;
const S = STROKE;
const H = 548; // x-height
const LEAN = 0.5;

/** Points (centreline) along an ellipse arc, for bounds. */
const arcPts = (cx, cy, rx, ry, a0, a1, n = 24) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)];
  });

/** "one" from x = 0. Returns the stroke path, its centreline points and width. */
function one() {
  const gap = 78;
  const parts = [];
  const pts = [];
  // o: wide ellipse
  const ow = 640, orx = (ow - S) / 2, ory = (H - S) / 2, ocx = ow / 2, cy = -H / 2;
  parts.push(`M${r1(ocx - orx)} ${cy}A${r1(orx)} ${ory} 0 1 1 ${r1(ocx + orx)} ${cy}A${r1(orx)} ${ory} 0 1 1 ${r1(ocx - orx)} ${cy}Z`);
  pts.push(...arcPts(ocx, cy, orx, ory, 0, 2 * Math.PI));
  // n: flat-footed stems and a round arch
  const nx = ow + gap, nw = 560, a = nx + S / 2, b = nx + nw - S / 2, nrx = (b - a) / 2, nry = nrx * 0.92;
  const top = -H + S / 2;
  parts.push(`M${r1(a)} 0V${r1(top + nry)}A${r1(nrx)} ${r1(nry)} 0 0 1 ${r1(b)} ${r1(top + nry)}V0`);
  pts.push([a, 0], [b, 0], ...arcPts((a + b) / 2, top + nry, nrx, nry, Math.PI, 2 * Math.PI));
  // e: wide ellipse with a bar across the middle, open at the lower right
  const ex = nx + nw + gap, ew = 620, erx = (ew - S) / 2, ery = ory, ecx = ex + ew / 2;
  const t = (32 * Math.PI) / 180; // where the tail ends, below the bar
  const endX = ecx + erx * Math.cos(t), endY = cy + ery * Math.sin(t);
  parts.push(`M${r1(ecx - erx)} ${cy}H${r1(ecx + erx)}A${r1(erx)} ${ery} 0 1 0 ${r1(endX)} ${r1(endY)}`);
  pts.push(...arcPts(ecx, cy, erx, ery, t, 2 * Math.PI));
  return { d: parts.join(""), pts, width: ex + ew };
}

/** The "up" ligature (upright; shear it by LEAN) with its stem at x = xs, and the dot (already in sheared space). */
function up(xs) {
  const uw = 290, uh = 250, ur = uw / 2, ury = ur * 0.72; // wide, flat-bottomed u
  const ucy = -H + uh - S / 2 - ury; // centre of the u's round bottom
  const desc = 60; // stem goes a little below the baseline
  const bh = 350, br = (bh - S) / 2, bw = 400; // bowl height, radius, reach from the stem
  const bx = xs + bw - S / 2 - br;
  const open = xs + S / 2 + 70; // the bowl stops short of the stem
  const d =
    `M${r1(xs - uw)} ${-H}V${r1(ucy)}A${ur} ${r1(ury)} 0 0 0 ${r1(xs)} ${r1(ucy)}` + // u, into the stem
    `M${r1(xs)} ${-H}V${desc}` + // stem / slash
    `M${r1(xs)} ${-H + S / 2}H${r1(bx)}A${br} ${br} 0 0 1 ${r1(bx)} ${-H + bh - S / 2}H${r1(open)}`; // open bowl
  const pts = [
    [xs - uw, -H], [xs - uw, ucy], ...arcPts(xs - ur, ucy, ur, ury, 0, Math.PI), [xs, -H], [xs, desc],
    ...arcPts(bx, -H + bh / 2, br, br, -Math.PI / 2, Math.PI / 2), [open, -H + bh - S / 2],
  ];
  const shear = ([x, y]) => [x - LEAN * y, y];
  const sp = pts.map(shear);
  // Dot: right of the stem near the baseline, under the bowl.
  const r = 100, dcy = -r + 20;
  const stemX = xs - LEAN * dcy;
  const dot = { cx: r1(stemX + S / 2 + 40 + r), cy: dcy, r };
  return { d, pts: sp, dot };
}

function bounds(ptsLists, dots) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of ptsLists) {
    x0 = Math.min(x0, x - S / 2); x1 = Math.max(x1, x + S / 2);
    y0 = Math.min(y0, y - S / 2); y1 = Math.max(y1, y + S / 2);
  }
  for (const d of dots) {
    x0 = Math.min(x0, d.cx - d.r); x1 = Math.max(x1, d.cx + d.r);
    y1 = Math.max(y1, d.cy + d.r);
  }
  // Flat ends: the tops sit at -H and the stem ends at its length.
  return [r1(x0), Math.max(y0, -H), r1(x1 - x0), 0];
}

const o = one();
// Stem x so the u (sheared) starts ~0.4 em after the "e".
const u0 = up(0);
const uMin = Math.min(...u0.pts.map(([x]) => x)) - S / 2;
const xs = o.width + 200 - uMin;
const u = up(xs);
const b = bounds([...o.pts, ...u.pts], [u.dot]);
const yBottom = 60; // stem end
b[3] = yBottom - b[1];

export const LOGO = { one: o.d, up: u.d, lean: LEAN, stroke: S, dot: u.dot, viewBox: b };

const m = up(0);
const mb = bounds(m.pts, [m.dot]);
mb[3] = yBottom - mb[1];
/** Just the "up" percent sign (small icons). */
export const MARK = { up: m.d, lean: LEAN, stroke: S, dot: m.dot, viewBox: mb };
