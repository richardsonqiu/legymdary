import type { ShareNode } from "./layout";
import { SPORT_ART, type ArtShape } from "./sport-art";

/**
 * A scene for every kind of workout: a pool for a swim, a court with paddle and
 * ball for pickleball. Drawn from plain shapes, so any size stays sharp and web
 * and phone match. Each has a ground (in pixels) and a prop (in a box of 100).
 */

export type SportColors = {
  /** The place: water, court, snow. */
  ground: string;
  line: string;
  /** The prop's two colours. */
  a: string;
  b: string;
  /** Under the words. */
  bg: string;
  fg: string;
  accent: string;
};
/** How the place meets the words. */
export type SportEdge = "flat" | "wave" | "slope" | "hill" | "tape" | "net" | "steps";

const K = "#15170f";
const WHITE = "#ffffff";
const r1 = (n: number) => Math.round(n * 10) / 10;

type Pen = {
  /** Filled and stroked paths. Points are written "x,y"; only M L Q C Z. */
  f: (d: string, fill: string, opacity?: number) => void;
  s: (d: string, stroke: string, sw: number, opacity?: number) => void;
  o: (x: number, y: number, r: number, fill: string, opacity?: number) => void;
  ring: (x: number, y: number, r: number, stroke: string, sw: number, opacity?: number) => void;
  oval: (x: number, y: number, rx: number, ry: number, fill: string | null, stroke?: string, sw?: number, opacity?: number) => void;
  box: (x: number, y: number, w: number, h: number, fill: string, opacity?: number) => void;
  /** The same pen, turned around a point. */
  at: (deg: number, cx?: number, cy?: number) => Pen;
};
function pen(out: ShareNode[], put: (x: number, y: number) => [number, number], k: number): Pen {
  const map = (d: string) => d.replace(/(-?[\d.]+(?:e-\d+)?),(-?[\d.]+(?:e-\d+)?)/g, (_, x, y) => put(Number(x), Number(y)).map(r1).join(" "));
  const path = (d: string, fill: string, opacity?: number, stroke?: string, sw?: number) => void out.push({ t: "path", d: map(d), fill, x: 0, y: 0, scale: 1, ...(stroke ? { stroke, sw: r1((sw ?? 1) * k) } : {}), ...(opacity != null ? { opacity } : {}) });
  const oval = (x: number, y: number, rx: number, ry: number) => {
    const [a, b] = [rx * 0.5523, ry * 0.5523];
    return `M${x - rx},${y}C${x - rx},${y - b} ${x - a},${y - ry} ${x},${y - ry}C${x + a},${y - ry} ${x + rx},${y - b} ${x + rx},${y}C${x + rx},${y + b} ${x + a},${y + ry} ${x},${y + ry}C${x - a},${y + ry} ${x - rx},${y + b} ${x - rx},${y}Z`;
  };
  const circle = (x: number, y: number, r: number, o: object) => {
    const [cx, cy] = put(x, y).map(r1);
    out.push({ t: "circle", cx, cy, r: r1(r * k), ...o });
  };
  return {
    f: (d, fill, op) => path(d, fill, op),
    s: (d, stroke, sw, op) => path(d, "none", op, stroke, sw),
    o: (x, y, r, fill, opacity) => circle(x, y, r, { fill, ...(opacity != null ? { opacity } : {}) }),
    ring: (x, y, r, stroke, sw, opacity) => circle(x, y, r, { stroke, sw: r1(sw * k), ...(opacity != null ? { opacity } : {}) }),
    oval: (x, y, rx, ry, fill, stroke, sw, op) => path(oval(x, y, rx, ry), fill ?? "none", op, stroke, sw),
    box: (x, y, w, h, fill, op) => path(`M${x},${y}L${x + w},${y}L${x + w},${y + h}L${x},${y + h}Z`, fill, op),
    at: (deg, cx = 50, cy = 50) => {
      const [c, s] = [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)];
      return pen(out, (x, y) => put(cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c), k);
    },
  };
}

type Scene = { g: Pen; p: Pen; c: SportColors; W: number; H: number };
type Draw = (s: Scene) => void;
const times = (n: number, f: (i: number) => void) => Array.from({ length: n }, (_, i) => f(i));

/* ---------------- Grounds ---------------- */

const none: Draw = () => {};
/** Little waves in rows. */
const ripples = (op = 0.35, sw = 7): Draw => ({ g, c, W, H }) => {
  for (let row = 0; row * 118 < H; row++)
    for (let x = row % 2 ? 40 : -110; x < W; x += 330) {
      const y = 70 + row * 118;
      g.s(`M${x},${y}Q${x + 35},${y - 24} ${x + 70},${y}Q${x + 105},${y + 24} ${x + 140},${y}`, c.line, sw, op);
    }
};
const pool: Draw = (s) => {
  const { g, W, H, c } = s;
  ripples(0.3, 6)(s);
  g.box(W / 2 - 26, 0, 52, H, "#0b4f8a", 0.35);
  for (const x of [W * 0.13, W * 0.87])
    for (let y = -20, i = 0; y < H; y += 46, i++) {
      g.s(`M${x},${y}L${x},${y + 24}`, i % 4 < 2 ? c.accent : WHITE, 26);
    }
};
/** Grass mown in stripes. */
const mown: Draw = ({ g, W, H }) => void times(Math.ceil(H / 150), (i) => i % 2 && g.box(0, i * 150, W, 150, "#000000", 0.08));
const planks = (dark = 0.1): Draw => ({ g, W, H }) => {
  times(9, (i) => g.box(i * (W / 8) - 2, 0, 4, H, "#000000", dark));
  times(16, (i) => g.box((i % 8) * (W / 8), ((i * 367) % 900) + (i > 7 ? H * 0.4 : 0), W / 8, 4, "#000000", dark));
};
/** A court seen from above: outer lines, a net across, and its own inner lines. */
const court = (inner: (s: Scene, x: number, y: number, w: number, h: number, L: (d: string) => void) => void, out = "#000000"): Draw => (s) => {
  const { g, W, H, c } = s;
  const [x, w] = [W * 0.1, W * 0.8];
  const [y, h] = [-H * 0.12, H * 1.02];
  g.box(0, 0, W, H, out, 0.16);
  g.box(x, y, w, h, c.ground);
  const L = (d: string) => g.s(d, c.line, 9);
  L(`M${x},${y}L${x},${y + h}L${x + w},${y + h}L${x + w},${y}`);
  inner(s, x, y, w, h, L);
};
const net = (s: Scene, y: number) => {
  s.g.box(0, y - 5, s.W, 24, "#000000", 0.18);
  s.g.box(s.W * 0.05, y - 9, s.W * 0.9, 12, WHITE);
  s.g.o(s.W * 0.05, y - 3, 15, K);
  s.g.o(s.W * 0.95, y - 3, 15, K);
};
const peaks = (tall = 1, snow = true): Draw => ({ g, c, W, H }) => {
  const one = (x: number, w: number, top: number, col: string, op?: number) => {
    const y = H * (1 - top * tall);
    g.f(`M${x - w},${H}L${x},${y}L${x + w},${H}Z`, col, op);
    if (snow) g.f(`M${x},${y}L${x - w * 0.27},${y + (H - y) * 0.27}L${x - w * 0.1},${y + (H - y) * 0.22}L${x},${y + (H - y) * 0.32}L${x + w * 0.12},${y + (H - y) * 0.21}L${x + w * 0.27},${y + (H - y) * 0.27}Z`, WHITE, op);
  };
  g.o(W * 0.77, H * 0.27, W * 0.1, c.accent);
  one(W * 0.18, W * 0.5, 0.58, c.line, 0.55);
  one(W * 0.92, W * 0.6, 0.5, c.line, 0.55);
  one(W * 0.5, W * 0.62, 0.72, c.line);
};
const pine = (g: Pen, x: number, y: number, h: number, col: string) => {
  g.box(x - h * 0.04, y - h * 0.15, h * 0.08, h * 0.15, "#5d4025");
  times(3, (i) => g.f(`M${x - h * (0.3 - i * 0.06)},${y - h * (0.13 + i * 0.24)}L${x},${y - h * (0.5 + i * 0.25)}L${x + h * (0.3 - i * 0.06)},${y - h * (0.13 + i * 0.24)}Z`, col));
};
const rays: Draw = ({ g, c, W, H }) =>
  void times(12, (i) => {
    const [a, b] = [((i * 30 - 5) * Math.PI) / 180, ((i * 30 + 9) * Math.PI) / 180];
    const R = W * 1.5;
    g.f(`M${W / 2},${H * 0.54}L${r1(W / 2 + Math.cos(a) * R)},${r1(H * 0.54 + Math.sin(a) * R)}L${r1(W / 2 + Math.cos(b) * R)},${r1(H * 0.54 + Math.sin(b) * R)}Z`, c.line, 0.16);
  });
const discs: Draw = ({ g, c, W, H }) => void [0.62, 0.48, 0.34].forEach((r) => g.o(W / 2, H * 0.54, W * r, c.line, 0.14));
const sunrise: Draw = ({ g, c, W, H }) => {
  g.o(W / 2, H * 0.5, W * 0.33, c.line);
  g.f(`M0,${H * 0.86}Q${W * 0.5},${H * 0.76} ${W},${H * 0.86}L${W},${H + 90}L0,${H + 90}Z`, c.b, 0.35);
};
const ice: Draw = ({ g, W, H }) => void times(9, (i) => g.s(`M${(i * 271) % W},${(i * 173) % H}Q${((i * 271) % W) + 150},${((i * 173) % H) - 70} ${((i * 271) % W) + 330},${((i * 173) % H) + 10}`, WHITE, 5, 0.75));
const flakes: Draw = ({ g, W, H }) => void times(26, (i) => g.o((i * 397) % W, (i * 233) % (H * 0.8), 5 + (i % 3) * 4, WHITE, 0.85));

/* ---------------- Props ---------------- */

/** Straight strings inside an oval. */
const strings = (p: Pen, x: number, y: number, rx: number, ry: number, step: number, col: string, sw: number) => {
  for (let i = -Math.floor(rx / step); i * step < rx; i++) {
    const h = ry * Math.sqrt(Math.max(0, 1 - ((i * step) / rx) ** 2));
    p.s(`M${r1(x + i * step)},${r1(y - h)}L${r1(x + i * step)},${r1(y + h)}`, col, sw);
  }
  for (let i = -Math.floor(ry / step); i * step < ry; i++) {
    const w = rx * Math.sqrt(Math.max(0, 1 - ((i * step) / ry) ** 2));
    p.s(`M${r1(x - w)},${r1(y + i * step)}L${r1(x + w)},${r1(y + i * step)}`, col, sw);
  }
};
const racket = (p: Pen, c: SportColors, rx: number, ry: number, long = false) => {
  const y = 6 + ry;
  if (long) p.s(`M50,${y + ry}L50,76`, c.b, 3.4);
  else p.s(`M${50 - rx * 0.6},${y + ry * 0.8}L50,68L${50 + rx * 0.6},${y + ry * 0.8}`, c.a, 4);
  p.s(`M50,${long ? 76 : 68}L50,97`, K, 7);
  p.oval(50, y, rx, ry, c.ground);
  strings(p, 50, y, rx, ry, 4.4, WHITE, 0.6);
  p.oval(50, y, rx, ry, null, c.a, 4.4);
};
const paddle = (p: Pen, c: SportColors, holes = false) => {
  p.s("M50,62L50,93", K, 9);
  p.s("M50,60L50,69", c.b, 9);
  p.f("M27,20Q27,6 41,6L59,6Q73,6 73,20L73,46Q73,62 57,64L43,64Q27,62 27,46Z", c.b);
  p.f("M30,21Q30,9 42,9L58,9Q70,9 70,21L70,45Q70,59 57,61L43,61Q30,59 30,45Z", c.a);
  if (holes) for (const [x, y] of [[43, 22], [50, 22], [57, 22], [39.5, 29], [46.5, 29], [53.5, 29], [60.5, 29], [43, 36], [50, 36], [57, 36], [46.5, 43], [53.5, 43]]) p.o(x, y, 1.7, K);
  else p.s("M38,48L62,24", c.b, 2.4);
};
const tennisBall = (p: Pen, x: number, y: number, r: number, fill = "#dcf03e") => {
  p.o(x, y, r, fill);
  p.s(`M${x - r * 0.72},${y - r * 0.68}Q${x - r * 0.05},${y} ${x - r * 0.72},${y + r * 0.68}`, WHITE, r * 0.14);
  p.s(`M${x + r * 0.72},${y - r * 0.68}Q${x + r * 0.05},${y} ${x + r * 0.72},${y + r * 0.68}`, WHITE, r * 0.14);
};
const bike = (p: Pen, frame: string, tyre: string, fat = 2.6) => {
  for (const x of [23, 77]) {
    p.ring(x, 64, 19, tyre, fat);
    times(6, (i) => {
      const a = (i * Math.PI) / 6;
      p.s(`M${r1(x + 18 * Math.cos(a))},${r1(64 + 18 * Math.sin(a))}L${r1(x - 18 * Math.cos(a))},${r1(64 - 18 * Math.sin(a))}`, tyre, 0.5, 0.7);
    });
    p.o(x, 64, 2, tyre);
  }
  p.s("M23,64L46,64L67,38L38,38L23,64M46,64L36,32M77,64L66,30", frame, 3);
  p.s("M30,31L42,31", tyre, 3.6);
  p.s("M66,30L72,28Q79,28 77,35", tyre, 2.8);
  p.ring(46, 64, 5, tyre, 1.8);
  p.s("M46,64L51,73M48,73.5L54.5,73.5", tyre, 2);
};
const barbell = (p: Pen, c: SportColors) => {
  p.s("M2,50L98,50", "#c9ccc0", 3.4);
  for (const m of [-1, 1]) {
    const X = (x: number) => 50 + m * x;
    p.s(`M${X(27)},25L${X(27)},75`, c.a, 8);
    p.s(`M${X(36)},31L${X(36)},69`, c.b, 6.6);
    p.s(`M${X(43)},38L${X(43)},62`, c.a, 5);
  }
};
const shoe = (p: Pen, c: SportColors) => {
  p.f("M10,36Q18,41 28,33Q34,30 38,36Q48,52 66,54Q90,56 92,70L10,70Z", c.a);
  p.f("M10,36Q18,41 25,35L30,70L10,70Z", c.b);
  p.f("M7,69L94,69Q95,79 86,79L14,79Q7,79 7,69Z", WHITE);
  p.s("M9,80L87,80", c.b, 3);
  p.s("M41,43L48,37M47,48L54,42M54,51L60,45", WHITE, 2.6);
  p.s("M36,64Q58,64 70,56", WHITE, 3.2);
};
const star5 = (x: number, y: number, r: number) => `${Array.from({ length: 5 }, (_, i) => [x + r * Math.sin((i * 2 * Math.PI) / 5), y - r * Math.cos((i * 2 * Math.PI) / 5)].map(r1).join(",")).map((q, i) => (i ? "L" : "M") + q).join("")}Z`;
const football = (p: Pen, x: number, y: number, r: number) => {
  p.o(x, y, r, WHITE);
  p.f(star5(x, y, r * 0.36), K);
  times(5, (i) => {
    const a = (i * 2 * Math.PI) / 5;
    const q = (k: number, da = 0) => `${r1(x + r * k * Math.sin(a + da))},${r1(y - r * k * Math.cos(a + da))}`;
    p.s(`M${q(0.36)}L${q(0.68)}`, K, r * 0.06);
    p.f(`M${q(0.68)}L${q(0.82, 0.3)}L${q(0.985, 0.24)}L${q(1)}L${q(0.985, -0.24)}L${q(0.82, -0.3)}Z`, K);
    p.s(`M${q(0.82, 0.3)}L${q(0.82, 2 * Math.PI / 5 - 0.3)}`, K, r * 0.05);
  });
  p.ring(x, y, r, K, r * 0.05);
};
const rugbyBall = (p: Pen, c: SportColors, laces: boolean) => {
  const q = p.at(-32);
  q.f("M8,50Q50,4 92,50Q50,96 8,50Z", c.a);
  if (laces) {
    q.f("M20,39Q24,50 20,61L27,66.5Q32,50 27,33.5Z", WHITE);
    q.f("M80,39Q76,50 80,61L73,66.5Q68,50 73,33.5Z", WHITE);
    q.s("M38,50L62,50M42,46L42,54M47,46L47,54M53,46L53,54M58,46L58,54", WHITE, 2.4);
  } else {
    q.s("M9,50Q50,34 91,50M9,50Q50,66 91,50", WHITE, 2);
    q.f("M8,50Q15,42.5 22,37.8Q26,50 22,62.2Q15,57.5 8,50Z", c.b);
    q.f("M92,50Q85,42.5 78,37.8Q74,50 78,62.2Q85,57.5 92,50Z", c.b);
  }
};
/** Someone from simple round strokes. */
const body = (p: Pen, col: string, head: [number, number, number], limbs: string[], sw = 7) => {
  limbs.forEach((d) => p.s(d, col, sw));
  p.o(...head, col);
};
const glove = (p: Pen, c: SportColors) => {
  p.f("M26,34Q24,12 48,11Q76,10 77,36Q78,58 68,66L36,66Q27,56 26,34Z", c.a);
  p.f("M27,38Q14,36 16,49Q18,61 32,62L42,56Q42,42 27,38Z", c.a);
  p.s("M27,38Q42,42 42,56L33,61", K, 1.6, 0.35);
  p.s("M40,30Q56,24 70,30", K, 1.6, 0.35);
  p.f("M35,68L70,68L72,90L33,90Z", c.b);
  p.s("M34,76L71,76", c.a, 3);
};
const kettlebell = (p: Pen, c: SportColors) => {
  p.s("M36,44Q28,14 50,14Q72,14 64,44", c.b, 8);
  p.o(50, 62, 27, c.a);
  p.box(35, 86, 30, 4, c.a);
  p.o(50, 62, 12, c.bg, 0.35);
};
const heartbeat = (p: Pen, c: SportColors) => {
  p.f("M50,90C10,62 4,40 14,24C24,8 44,12 50,28C56,12 76,8 86,24C96,40 90,62 50,90Z", c.a);
  p.s("M2,52L30,52L38,36L48,68L57,42L62,52L98,52", c.b, 4);
};
const sails = (p: Pen, c: SportColors) => {
  p.s("M50,8L50,74", K, 2.4);
  p.f("M53,10Q86,40 84,66L53,66Z", WHITE);
  p.f("M47,18Q24,42 18,66L47,66Z", c.a);
  p.f("M8,74L92,74Q84,92 70,92L30,92Q16,92 8,74Z", c.b);
};
const skate = (p: Pen, c: SportColors, wheels: boolean) => {
  p.f("M26,8L52,8L54,36Q58,48 78,52Q86,54 86,68L24,68Q22,40 26,8Z", c.a);
  p.s("M46,18L57,15M47,27L59,24M50,36L62,33", WHITE, 2.8);
  p.s("M25,14L51,14", c.b, 4);
  if (wheels) for (const x of [30, 46, 62, 78]) (p.o(x, 80, 7.6, c.b), p.o(x, 80, 2.6, WHITE));
  else {
    p.s("M34,68L34,80M74,68L74,80", "#8b949e", 4);
    p.s("M18,84L84,84Q93,84 93,76", "#5c6670", 4);
  }
};

/* ---------------- Every sport ---------------- */

export type Sport = { label: string; /** Matches the type or name an app sends, lower case with spaces. */ is: RegExp; c: SportColors; type: "modern" | "impact" | "editorial" | "chunky" | "hand" | "mono"; edge: SportEdge; ground: Draw; prop: Draw };
const col = (ground: string, line: string, a: string, b: string, bg: string, fg: string, accent: string): SportColors => ({ ground, line, a, b, bg, fg, accent });

/** In the order they are tried: "trail running" before "running". */
const LIST = {
  triathlon: {
    label: "Triathlon", is: /triathlon|duathlon|swim ?bike|multi ?sport|transition/, type: "impact", edge: "flat",
    c: col("#1aa0d8", WHITE, "#ff5a36", "#ffd23f", "#131a2e", "#f5f7ff", "#ffd23f"),
    ground: (s) => {
      const { g, W, H } = s;
      ripples(0.4)(s);
      g.box(0, H * 0.36, W, H * 0.32, "#3c4252");
      times(5, (i) => g.box(i * 260 - 40, H * 0.505, 140, 14, "#ffd23f"));
      g.box(0, H * 0.68, W, H * 0.32, "#d9482b");
      times(3, (i) => g.box(0, H * (0.75 + i * 0.08), W, 8, WHITE));
    },
    prop: ({ g, W, H, c }) => {
      // One in each band, smaller when the bands are.
      const k = Math.min(1, H / 960);
      const at = (y: number) => (d: string) => d.replace(/(-?[\d.]+),(-?[\d.]+)/g, (_, a, b) => `${r1(W / 2 + Number(a) * k)},${r1(H * y + Number(b) * k)}`);
      const swim = at(0.19);
      g.s(swim("M-150,40Q-65,-65 55,10L170,55"), c.b, 46 * k);
      g.o(W / 2 + 140 * k, H * 0.19 - 22 * k, 42 * k, c.a);
      const ride = at(0.55);
      for (const x of [-150, 150]) (g.ring(W / 2 + x * k, H * 0.55, 92 * k, WHITE, 14 * k), g.o(W / 2 + x * k, H * 0.55, 10 * k, WHITE));
      g.s(ride("M-150,0L-22,0L86,-110L-76,-110L-150,0M-22,0L-86,-135M150,0L80,-140L130,-152"), c.b, 15 * k);
      const run = at(0.85);
      g.o(W / 2 + 54 * k, H * 0.85 - 108 * k, 32 * k, K);
      g.s(run("M32,-60L-22,5L54,40L11,100M-22,5L-86,55L-150,40M32,-55L108,-15L162,-45M22,-55L-65,-40L-86,5"), K, 25 * k);
    },
  },
  waterpolo: {
    label: "Water polo", is: /water ?polo/, type: "chunky", edge: "wave", c: col("#1f9ede", WHITE, "#ffd23f", "#e8472b", "#08305c", "#eef8ff", "#ffd23f"),
    ground: ({ g, c, W, H, p }) => {
      ripples(0.4)({ g, c, W, H, p });
      g.s(`M${W * 0.12},${H}L${W * 0.12},${H * 0.3}L${W * 0.88},${H * 0.3}L${W * 0.88},${H}`, WHITE, 22);
      times(9, (i) => g.s(`M${W * (0.2 + i * 0.075)},${H * 0.3}L${W * (0.2 + i * 0.075)},${H}`, WHITE, 3, 0.5));
      times(6, (i) => g.s(`M${W * 0.12},${H * (0.4 + i * 0.1)}L${W * 0.88},${H * (0.4 + i * 0.1)}`, WHITE, 3, 0.5));
    },
    prop: ({ p, c }) => {
      p.o(50, 50, 34, c.a);
      p.s("M50,16Q38,50 50,84M17,42Q50,54 83,42M24,71Q50,60 76,71", c.b, 2.6);
      p.ring(50, 50, 34, c.b, 2.6);
    },
  },
  diving: {
    label: "Diving", is: /diving|scuba|snorkel|underwater|freediv|apnea/, type: "editorial", edge: "wave", c: col("#0b5f8f", "#79d3ee", "#ffcf3f", "#12222e", "#041d33", "#e9f8ff", "#79d3ee"),
    ground: ({ g, c, W, H }) => {
      [0.25, 0.5, 0.75].forEach((y, i) => g.f(`M0,${H * y}Q${W * 0.25},${H * y - 60} ${W * 0.5},${H * y}Q${W * 0.75},${H * y + 60} ${W},${H * y}L${W},${H + 90}L0,${H + 90}Z`, "#04263f", 0.18 + i * 0.05));
      times(14, (i) => g.ring((i * 431) % W, (i * 277) % (H * 0.95), 10 + (i % 4) * 9, c.line, 5, 0.7));
      for (const [x, y, k] of [[0.14, 0.72, 1], [0.8, 0.84, -1]]) g.f(`M${W * x},${H * y}Q${W * x + 60 * k},${H * y - 50} ${W * x + 120 * k},${H * y}Q${W * x + 60 * k},${H * y + 50} ${W * x},${H * y}L${W * x - 45 * k},${H * y - 34}L${W * x - 45 * k},${H * y + 34}Z`, c.a);
    },
    prop: ({ p, c }) => {
      p.s("M86,6L86,44Q86,66 68,68", c.a, 6);
      p.f("M14,30Q14,24 22,24L72,24Q80,24 80,30L80,50Q80,64 66,64Q54,64 47,52Q40,64 28,64Q14,64 14,50Z", c.b);
      p.f("M20,34Q20,30 25,30L43,30L43,46Q38,58 28,58Q20,58 20,50Z", c.line);
      p.f("M51,30L69,30Q74,30 74,34L74,50Q74,58 66,58Q56,58 51,46Z", c.line);
      p.s("M25,40L31,34M56,40L62,34", WHITE, 2.4);
    },
  },
  openwater: {
    label: "Open water swim", is: /open water|sea swim|ocean swim/, type: "impact", edge: "wave", c: col("#ffb35c", "#1d7fb8", "#ff5a36", "#0d3b5e", "#0d3b5e", "#fff4e2", "#ffb35c"),
    ground: ({ g, c, W, H }) => {
      g.o(W * 0.5, H * 0.48, W * 0.27, "#fff0c9");
      [0.52, 0.66, 0.8].forEach((y, i) => {
        let d = `M0,${H * y}`;
        for (let x = 0; x < W; x += 216) d += `Q${x + 54},${H * y - 46} ${x + 108},${H * y}Q${x + 162},${H * y + 46} ${x + 216},${H * y}`;
        g.f(`${d}L${W},${H + 90}L0,${H + 90}Z`, ["#3b9fd0", c.line, "#155d8a"][i]);
      });
    },
    prop: ({ p, c }) => {
      p.o(56, 54, 9, c.a);
      p.s("M46,66Q34,40 18,56", "#ffe1c2", 6.5);
      p.s("M46,66L70,68", "#ffe1c2", 7);
      p.f(`M-300,68${Array.from({ length: 14 }, (_, i) => `Q${i * 50 - 288},60 ${i * 50 - 275},68Q${i * 50 - 262},76 ${i * 50 - 250},68`).join("")}L400,190L-300,190Z`, "#155d8a");
      p.s("M10,78Q20,72 30,78M62,79Q72,73 82,79", WHITE, 2, 0.8);
    },
  },
  swimming: {
    label: "Swimming", is: /swim|water fitness|aqua/, type: "impact", edge: "wave", c: col("#22aee0", WHITE, "#ff4d2e", "#ffd9b8", "#0a4f8c", WHITE, "#ffd23f"),
    ground: pool,
    prop: ({ p, c }) => {
      p.s("M35,34Q22,54 14,92M65,34Q78,54 86,92", WHITE, 2.6, 0.75);
      p.s("M27,50Q20,64 16,78M73,50Q80,64 84,78", WHITE, 2, 0.6);
      p.s("M45,76L43,98M55,76L57,96", c.b, 6);
      p.s("M60,40Q72,24 63,4", c.b, 7);
      p.s("M40,42Q24,48 27,66", c.b, 7);
      p.f("M36,40Q50,32 64,40L58,64Q56,76 50,76Q44,76 42,64Z", c.b);
      p.f("M42.5,58L57.5,58L56,74Q50,80 44,74Z", K);
      p.o(50, 27, 11, c.a);
      p.s("M50,16.5L50,37", WHITE, 1.8);
      p.s("M40,30Q50,36 60,30", K, 2);
    },
  },
  surfing: {
    label: "Surfing", is: /surf|kite ?board|wakeboard|water ?ski|\bwake|windsurf/, type: "hand", edge: "wave", c: col("#ffd9a0", "#1899b4", "#ff6f4d", WHITE, "#0c5468", "#fff6e6", "#ffcf6b"),
    ground: ({ g, c, W, H }) => {
      g.o(W * 0.24, H * 0.28, W * 0.12, "#ff8a5c");
      g.f(`M0,${H}L0,${H * 0.72}Q${W * 0.3},${H * 0.76} ${W * 0.46},${H * 0.5}Q${W * 0.62},${H * 0.22} ${W * 0.95},${H * 0.3}Q${W * 0.74},${H * 0.36} ${W * 0.78},${H * 0.54}Q${W * 0.84},${H * 0.72} ${W},${H * 0.7}L${W},${H + 90}L0,${H + 90}Z`, c.line);
      g.f(`M${W * 0.46},${H * 0.5}Q${W * 0.62},${H * 0.22} ${W * 0.95},${H * 0.3}Q${W * 0.7},${H * 0.3} ${W * 0.58},${H * 0.52}Z`, WHITE, 0.9);
      times(3, (i) => g.s(`M${W * 0.05},${H * (0.8 + i * 0.07)}Q${W * 0.4},${H * (0.84 + i * 0.06)} ${W * 0.62},${H * (0.66 + i * 0.09)}`, WHITE, 8, 0.6));
    },
    prop: ({ p, c }) => {
      const q = p.at(28);
      q.f("M50,2Q70,30 66,66Q63,92 50,97Q37,92 34,66Q30,30 50,2Z", c.a);
      q.s("M50,5L50,95", WHITE, 1.8);
      q.f("M34.2,60L65.8,60L65,72L35,72Z", WHITE);
      q.f("M35.4,75L64.6,75L63.4,81L36.6,81Z", "#ffcf6b");
    },
  },
  sailing: {
    label: "Sailing", is: /sail|boating/, type: "editorial", edge: "wave", c: col("#bfe6f2", "#2b86b5", "#e8472b", "#1c3557", "#1c3557", "#f4fbff", "#ffb35c"),
    ground: ({ g, c, W, H }) => {
      g.o(W * 0.78, H * 0.25, W * 0.1, "#ffb35c");
      g.f(`M0,${H * 0.76}Q${W * 0.25},${H * 0.72} ${W * 0.5},${H * 0.76}Q${W * 0.75},${H * 0.8} ${W},${H * 0.76}L${W},${H + 90}L0,${H + 90}Z`, c.line);
      times(5, (i) => g.s(`M${i * 230 + 20},${H * 0.88}Q${i * 230 + 60},${H * 0.88 - 24} ${i * 230 + 100},${H * 0.88}`, WHITE, 7, 0.7));
    },
    prop: ({ p, c }) => sails(p, c),
  },
  rowing: {
    label: "Rowing", is: /\brow(ing|er)|\bcrew\b/, type: "impact", edge: "wave", c: col("#2f8f9d", "#bdeef0", "#ffcf3f", "#e8472b", "#0e3a42", "#effcfb", "#ffcf3f"),
    ground: ripples(0.4),
    prop: ({ p, c }) => {
      p.f("M50,-14Q58,22 57,50Q58,78 50,114Q42,78 43,50Q42,22 50,-14Z", "#f3e3c0");
      p.s("M50,-2L50,102", "#b98a4a", 1.4);
      [22, 50, 78].forEach((y, i) => {
        const m = i % 2 ? 1 : -1;
        p.s(`M${50 - m * 5},${y}L${50 + m * 42},${y - 9}`, WHITE, 2);
        p.s(`M${50 + m * 38},${y - 8.2}L${50 + m * 48},${y - 10}`, c.a, 5.6);
        p.o(50, y, 5.4, c.b);
      });
    },
  },
  paddling: {
    label: "Paddling", is: /paddl(?!e ?ball|e ?tennis)|kayak|canoe|raft|\bsup\b/, type: "chunky", edge: "wave", c: col("#17a59a", "#c5fff4", "#ff7a2f", "#ffe14d", "#083f43", "#eafff9", "#ffe14d"),
    ground: ripples(0.45),
    prop: ({ p, c }) => {
      const q = p.at(24);
      q.f("M50,-4Q66,24 64,50Q66,76 50,104Q34,76 36,50Q34,24 50,-4Z", c.a);
      q.s("M50,4L50,26M50,74L50,96", c.b, 3);
      q.oval(50, 52, 8.6, 15, K);
      q.o(50, 52, 6, c.b);
      const r = q.at(-68);
      r.s("M50,2L50,98", K, 2.6);
      r.f("M44,-6Q50,-12 56,-6L55,14L45,14Z", c.b);
      r.f("M45,86L55,86L56,106Q50,112 44,106Z", c.b);
    },
  },
  watersports: {
    label: "Water sports", is: /water ?sport/, type: "chunky", edge: "wave", c: col("#28b6d4", WHITE, "#ff5a6e", WHITE, "#0a4a66", "#effbff", "#ffd23f"), ground: ripples(0.45),
    prop: ({ p, c }) => {
      p.ring(50, 50, 30, WHITE, 18);
      times(4, (i) => p.at(i * 90 + 45).s("M41,20.8Q50,18.4 59,20.8", c.a, 17));
    },
  },
  pickleball: {
    label: "Pickleball", is: /pickle/, type: "chunky", edge: "tape", c: col("#2a78c8", WHITE, "#ff5a36", "#132b4f", "#123f2e", "#f5ffe8", "#d8f23c"),
    ground: court((s, x, y, w, h, L) => {
      const { g, H, W } = s;
      // The kitchen, either side of the net.
      g.box(x, H * 0.38, w, H * 0.34, "#3fa66b");
      L(`M${x},${H * 0.38}L${x + w},${H * 0.38}M${x},${H * 0.72}L${x + w},${H * 0.72}`);
      L(`M${W / 2},${y}L${W / 2},${H * 0.38}M${W / 2},${H * 0.72}L${W / 2},${y + h}`);
      net(s, H * 0.55);
    }, "#0b3d2a"),
    prop: ({ p, c }) => {
      paddle(p.at(-24, 46, 52), c);
      p.o(80, 72, 14, "#d8f23c");
      for (const [x, y] of [[80, 72], [73, 66], [81, 62], [89, 68], [88, 77], [79, 82], [71, 75]]) p.o(x, y, 1.9, "#6f8010");
    },
  },
  padel: {
    label: "Padel", is: /padel|paddle ?ball|paddle ?tennis|platform tennis/, type: "chunky", edge: "tape", c: col("#1c5fd0", WHITE, "#14171f", "#d8f23c", "#0d1c3f", "#eef4ff", "#d8f23c"),
    ground: court((s, x, _y, w, _h, L) => {
      const { H, W, g } = s;
      L(`M${x},${H * 0.2}L${x + w},${H * 0.2}M${W / 2},${H * 0.2}L${W / 2},${H * 0.84}M${x},${H * 0.84}L${x + w},${H * 0.84}`);
      net(s, H * 0.52);
      times(6, (i) => g.box(i % 2 ? W - 26 : 0, H * (0.08 + Math.floor(i / 2) * 0.32), 26, H * 0.28, "#bfe3ff", 0.55));
    }),
    prop: ({ p, c }) => {
      paddle(p.at(-20, 48, 52), { ...c, a: c.b, b: "#14171f" }, true);
      tennisBall(p, 82, 76, 11);
    },
  },
  tabletennis: {
    label: "Table tennis", is: /table tennis|ping ?pong/, type: "chunky", edge: "net", c: col("#17684f", WHITE, "#e23b2e", "#d9a566", "#0c2e25", "#f0fff8", "#ff8a5c"),
    ground: ({ g, W, H }) => {
      g.s(`M36,-20L36,${H}M${W - 36},-20L${W - 36},${H}`, WHITE, 14);
      g.s(`M${W / 2},0L${W / 2},${H}`, WHITE, 6, 0.8);
    },
    prop: ({ p, c }) => {
      const q = p.at(-34);
      q.s("M50,64L50,92", c.b, 11);
      q.f("M43,58L57,58L55,72L45,72Z", c.b);
      q.oval(50, 34, 27, 28, K);
      q.oval(50, 33, 25.6, 26.4, c.a);
      q.f("M27.6,47Q50,56 72.4,47Q66,62 50,62Q34,62 27.6,47Z", c.b);
      p.o(84, 26, 7.5, WHITE);
      p.s("M96,8L90,16M99,18L93,23", WHITE, 1.8, 0.7);
    },
  },
  badminton: {
    label: "Badminton", is: /badminton/, type: "modern", edge: "net", c: col("#1e8a5a", WHITE, WHITE, "#e8472b", "#0d3626", "#f0fff6", "#ffe14d"),
    ground: court(({ W, H }, x, y, w, h, L) => {
      L(`M${x + w * 0.09},${y}L${x + w * 0.09},${y + h}M${x + w * 0.91},${y}L${x + w * 0.91},${y + h}M${W / 2},${H * 0.3}L${W / 2},${y + h}M${x},${H * 0.3}L${x + w},${H * 0.3}`);
    }),
    prop: ({ p, c }) => {
      const q = p.at(38);
      q.f("M41,62L22,12Q50,-2 78,12L59,62Z", WHITE);
      q.s("M43,62L26,13M47,62L40,6M53,62L60,6M57,62L74,13", "#b9c6bf", 1.4);
      q.s("M34.5,42Q50,36 65.5,42M29,28Q50,21 71,28", "#7f9389", 1.6);
      q.f("M39,62L61,62Q62,84 50,85Q38,84 39,62Z", c.b);
      q.s("M39.5,66L60.5,66", "#ffe14d", 3);
    },
  },
  squash: {
    label: "Squash", is: /squash|racquetball|racketball/, type: "impact", edge: "tape", c: col("#f0d9b2", "#d8352a", "#1d2b53", "#d8352a", "#1d2b53", "#fff7e8", "#ffcf3f"),
    ground: ({ g, c, W, H, p }) => {
      planks(0.07)({ g, c, W, H, p });
      g.s(`M0,${H * 0.26}L${W},${H * 0.26}M0,${H * 0.76}L${W},${H * 0.76}M${W / 2},${H * 0.76}L${W / 2},${H}`, c.line, 12);
    },
    prop: ({ p, c }) => {
      racket(p.at(-30, 48, 50), c, 19, 23, true);
      p.o(80, 74, 7, K);
      p.o(78, 72.4, 1.3, "#ffe14d");
      p.o(82, 72.4, 1.3, "#ffe14d");
    },
  },
  tennis: {
    label: "Tennis", is: /tennis/, type: "modern", edge: "tape", c: col("#c8603a", WHITE, "#f6f1e6", "#1e5b46", "#1e4a3a", "#f7fff2", "#dcf03e"),
    ground: court((s, x, y, w, h, L) => {
      const { W, H } = s;
      L(`M${x + w * 0.13},${y}L${x + w * 0.13},${y + h}M${x + w * 0.87},${y}L${x + w * 0.87},${y + h}M${x + w * 0.13},${H * 0.2}L${x + w * 0.87},${H * 0.2}M${W / 2},${H * 0.2}L${W / 2},${H * 0.82}M${x + w * 0.13},${H * 0.82}L${x + w * 0.87},${H * 0.82}`);
      net(s, H * 0.5);
    }),
    prop: ({ p, c }) => {
      racket(p.at(-28, 46, 50), c, 22, 27);
      tennisBall(p, 81, 74, 12);
    },
  },
  basketball: {
    label: "Basketball", is: /basketball|netball/, type: "impact", edge: "flat", c: col("#dfa35d", WHITE, "#f0702a", K, "#1b1512", "#fff3e4", "#ff8a3d"),
    ground: (s) => {
      const { g, W, H, c } = s;
      planks(0.08)(s);
      g.box(W * 0.3, 0, W * 0.4, H * 0.4, "#c2402a");
      g.s(`M${W * 0.3},0L${W * 0.3},${H * 0.4}L${W * 0.7},${H * 0.4}L${W * 0.7},0`, c.line, 11);
      g.ring(W / 2, H * 0.4, W * 0.2, c.line, 11);
      g.s(`M${W * 0.05},0L${W * 0.05},${H * 0.3}C${W * 0.05},${H * 1.1} ${W * 0.95},${H * 1.1} ${W * 0.95},${H * 0.3}L${W * 0.95},0`, c.line, 11);
    },
    prop: ({ p, c }) => {
      p.o(50, 54, 36, c.a);
      p.s("M50,18L50,90M14,54L86,54M25,28Q46,54 25,80M75,28Q54,54 75,80", c.b, 2.2);
      p.ring(50, 54, 36, c.b, 2.2);
    },
  },
  americanfootball: {
    label: "American football", is: /american football|football american|gridiron|flag football/, type: "impact", edge: "flat", c: col("#3a8a3f", WHITE, "#8a4320", WHITE, "#16321a", "#f4ffe9", "#ffb84d"),
    ground: ({ g, c, W, H }) => {
      times(6, (i) => g.box(0, H * (0.06 + i * 0.18), W, 9, c.line));
      times(30, (i) => (g.box(W * 0.33, H * 0.06 + i * H * 0.036, 34, 6, c.line), g.box(W * 0.64, H * 0.06 + i * H * 0.036, 34, 6, c.line)));
      [1, 3, 5].forEach((i) => {
        for (const x of [W * 0.09, W * 0.86]) g.s(`M${x + 6},${H * (0.04 + i * 0.18)}L${x - 22},${H * (0.06 + i * 0.18) + 4.5}L${x + 6},${H * (0.08 + i * 0.18) + 9}`, c.line, 9);
      });
    },
    prop: ({ p, c }) => rugbyBall(p, c, true),
  },
  rugby: {
    label: "Rugby", is: /rugby|australian|aussie|\bafl\b/, type: "impact", edge: "flat", c: col("#4a9c48", WHITE, "#f6f1e6", "#1f3bb8", "#152a5c", "#f2f6ff", "#ffcf3f"),
    ground: (s) => {
      const { g, W, H } = s;
      mown(s);
      g.s(`M${W * 0.16},${H * 0.98}L${W * 0.16},${H * 0.08}M${W * 0.84},${H * 0.98}L${W * 0.84},${H * 0.08}M${W * 0.16},${H * 0.58}L${W * 0.84},${H * 0.58}`, WHITE, 22);
    },
    prop: ({ p, c }) => rugbyBall(p.at(8), c, false),
  },
  soccer: {
    label: "Football", is: /soccer|football|futsal/, type: "impact", edge: "flat", c: col("#3aa04c", WHITE, WHITE, K, "#0f2f1b", "#f1fff0", "#c9f06b"),
    ground: (s) => {
      const { g, W, H } = s;
      mown(s);
      g.s(`M46,-20L46,${H}M${W - 46},-20L${W - 46},${H}M46,${H * 0.54}L${W - 46},${H * 0.54}`, WHITE, 10);
      g.ring(W / 2, H * 0.54, W * 0.36, WHITE, 10);
    },
    prop: ({ p }) => football(p, 50, 50, 32),
  },
  baseball: {
    label: "Baseball", is: /baseball|softball/, type: "chunky", edge: "flat", c: col("#4c9a4a", WHITE, "#fbf6ea", "#d8352a", "#1a2b4c", "#f6f8ff", "#ff8f7a"),
    ground: (s) => {
      const { g, W, H } = s;
      mown(s);
      g.f(`M${W / 2},${H * 1.06}L${-W * 0.08},${H * 0.56}Q${W / 2},${-H * 0.12} ${W * 1.08},${H * 0.56}Z`, "#c98a53");
      g.f(`M${W / 2},${H * 0.9}L${W * 0.14},${H * 0.56}L${W / 2},${H * 0.22}L${W * 0.86},${H * 0.56}Z`, "#4c9a4a");
      for (const [x, y] of [[0.5, 0.22], [0.14, 0.56], [0.86, 0.56]]) g.f(`M${W * x},${H * y - 34}L${W * x + 34},${H * y}L${W * x},${H * y + 34}L${W * x - 34},${H * y}Z`, WHITE);
    },
    prop: ({ p, c }) => {
      const q = p.at(24);
      q.o(50, 50, 30, c.a);
      q.s("M30,28Q44,50 30,72M70,28Q56,50 70,72", c.b, 1.8);
      times(6, (i) => {
        const y = 31 + i * 7.6;
        const x = 30 + 7 * (1 - ((y - 50) / 22) ** 2);
        q.s(`M${r1(x - 3)},${y + 1.6}L${r1(x + 3)},${y - 1.6}M${r1(103 - x)},${y + 1.6}L${r1(97 - x)},${y - 1.6}`, c.b, 1.6);
      });
    },
  },
  cricket: {
    label: "Cricket", is: /cricket/, type: "editorial", edge: "flat", c: col("#58a35a", "#e0c48a", "#c62f2a", "#e2b878", "#173d2a", "#fbfff0", "#f0c96b"),
    ground: (s) => {
      const { g, W, H, c } = s;
      mown(s);
      g.f(`M${W * 0.36},0L${W * 0.64},0L${W * 0.82},${H}L${W * 0.18},${H}Z`, c.line);
      g.s(`M${W * 0.1},${H * 0.9}L${W * 0.9},${H * 0.9}`, WHITE, 9);
    },
    prop: ({ p, c }) => {
      for (const x of [34, 44, 54]) p.s(`M${x},24L${x},92`, "#8a5a28", 4.4);
      p.s("M33,21L43,21M45,21L55,21", "#8a5a28", 3);
      const q = p.at(26, 74, 50);
      q.s("M74,2L74,26", K, 5);
      q.f("M67,26L81,26L83,88Q74,94 65,88Z", c.b);
      q.s("M74,32L74,86", "#b98a4a", 1.6);
      p.o(18, 78, 10, c.a);
      p.s("M11,72Q18,78 25,84", WHITE, 1.6);
    },
  },
  volleyball: {
    label: "Volleyball", is: /volley/, type: "chunky", edge: "hill", c: col("#8fd6ee", WHITE, "#ffd23f", "#2456c9", "#e8c27a", "#2b2008", "#1c3fa8"),
    ground: ({ g, W, H }) => {
      g.o(W * 0.16, H * 0.24, 80, "#fff3c0");
      const [t, b] = [H * 0.36, H * 0.74];
      times(17, (i) => g.s(`M${i * 68},${t}L${i * 68},${b}`, WHITE, 4, 0.9));
      times(6, (i) => g.s(`M0,${t + i * (b - t) / 5}L${W},${t + i * (b - t) / 5}`, WHITE, i % 5 ? 4 : 22));
    },
    prop: ({ p, c }) => {
      p.o(50, 48, 32, WHITE);
      times(3, (i) => {
        const q = p.at(i * 120, 50, 48);
        q.f("M50,48Q62,30 52,16.1Q74,18 80.4,38Q70,46 50,48Z", i === 1 ? WHITE : i ? c.b : c.a);
        q.s("M50,48Q62,30 51,16.1M50,48Q70,46 80.6,38M50,48Q68,38 67,21", "#1b2b4c", 1.5);
      });
      p.ring(50, 48, 32, "#1b2b4c", 1.5);
    },
  },
  handball: {
    label: "Handball", is: /handball/, type: "impact", edge: "tape", c: col("#2f73c9", WHITE, "#ffb02e", "#d8352a", "#12264d", "#f2f7ff", "#ffb02e"),
    ground: ({ g, c, W, H }) => {
      g.f(`M0,${H * 0.24}Q${W * 0.5},${H * 1.12} ${W},${H * 0.24}L${W},0L0,0Z`, "#e0a03a");
      g.s(`M0,${H * 0.24}Q${W * 0.5},${H * 1.12} ${W},${H * 0.24}`, c.line, 11);
      times(10, (i) => g.s(`M${W * (0.24 + i * 0.052)},${i % 2 ? 0 : 0}L${W * (0.24 + i * 0.052)},${H * 0.16}`, WHITE, 3, 0.8));
      times(9, (i) => g.s(`M${W * 0.22 + i * W * 0.07},${H * 0.16}L${W * 0.22 + (i + 0.55) * W * 0.07},${H * 0.16}`, i % 2 ? WHITE : c.b, 22));
    },
    prop: ({ p, c }) => {
      p.o(50, 56, 31, c.a);
      times(6, (i) => p.at(i * 60, 50, 56).s("M50,56L50,43L59,36.5M50,43L41,36.5M59,36.5L58,26", "#5c2410", 1.7));
      p.ring(50, 56, 31, "#5c2410", 1.7);
    },
  },
  lacrosse: {
    label: "Lacrosse", is: /lacrosse/, type: "impact", edge: "flat", c: col("#3f8f6b", WHITE, "#f4f1e8", "#ff7a2f", "#152f3a", "#effaff", "#ff9b5c"),
    ground: (s) => (mown(s), s.g.ring(s.W / 2, s.H * 0.54, s.W * 0.4, WHITE, 10)),
    prop: ({ p, c }) => {
      const q = p.at(34);
      q.s("M50,46L50,106", K, 4.6);
      q.f("M47,48Q28,28 32,6Q50,-8 68,6Q72,28 53,48Z", "#1f5f48");
      times(5, (i) => q.s(`M${36 + i * 7},${i % 4 ? -1 : 4}L${45 + i * 2.4},44`, WHITE, 1));
      times(5, (i) => q.s(`M${33 + i * 2.2},${8 + i * 8}L${67 - i * 2.2},${8 + i * 8}`, WHITE, 1));
      q.s("M47,48Q28,28 32,6Q50,-8 68,6Q72,28 53,48Z", c.b, 4);
      q.o(50, 26, 8, c.a);
    },
  },
  hockey: {
    label: "Hockey", is: /hockey|floorball/, type: "impact", edge: "tape", c: col("#dcf0fa", "#d8352a", "#1f3bb8", K, "#10224a", "#f1f7ff", "#ff8f7a"),
    ground: (s) => {
      const { g, W, H, c } = s;
      ice(s);
      g.box(0, H * 0.13, W, 26, "#2456c9");
      g.box(0, H * 0.53, W, 18, c.line);
      g.ring(W / 2, H * 0.54, W * 0.34, "#2456c9", 10);
    },
    prop: ({ p, c }) => {
      p.s("M82,2L42,74Q38,82 28,82L10,82", c.a, 7);
      p.s("M37,79Q34,82 28,82L12,82", K, 7.4);
      p.s("M82,2L77,11", WHITE, 7);
      p.f("M58,78L58,86Q72,94 86,86L86,78Z", K);
      p.oval(72, 78, 14, 5.4, "#2d3036");
    },
  },
  curling: {
    label: "Curling", is: /curling/, type: "modern", edge: "flat", c: col("#e6f3f8", "#2456c9", "#8b949e", "#d8352a", "#14305e", "#f3f9ff", "#ffb3a6"),
    ground: ({ g, W, H, c }) => {
      const y = H * 0.56;
      g.o(W / 2, y, W * 0.46, c.line);
      g.o(W / 2, y, W * 0.32, "#f7fbfd");
      g.o(W / 2, y, W * 0.18, c.b);
      g.s(`M${W / 2},0L${W / 2},${H}M0,${y}L${W},${y}`, K, 4, 0.4);
    },
    prop: ({ p, c }) => {
      p.oval(50, 66, 34, 17, "#59626c");
      p.box(16, 52, 68, 14, c.a);
      p.oval(50, 52, 34, 17, "#a7b0b9");
      p.oval(50, 51, 20, 9, c.b);
      p.s("M40,49L40,34L66,34", c.b, 7);
    },
  },
  golf: {
    label: "Golf", is: /(?<!disc ?)golf/, type: "editorial", edge: "hill", c: col("#a9dcf0", "#58b368", WHITE, "#e23b2e", "#1f5b38", "#f6fff0", "#ffe14d"),
    ground: ({ g, W, H, c }) => {
      g.o(W * 0.2, H * 0.26, 74, "#fff3c0");
      g.f(`M0,${H * 0.62}Q${W * 0.3},${H * 0.46} ${W * 0.62},${H * 0.6}Q${W * 0.85},${H * 0.68} ${W},${H * 0.58}L${W},${H + 90}L0,${H + 90}Z`, "#3b8f50");
      g.oval(W * 0.52, H * 0.86, W * 0.48, H * 0.17, c.line);
    },
    prop: ({ p, c }) => {
      p.oval(56, 84, 8, 2.8, K);
      p.s("M56,84L56,6", WHITE, 2.4);
      p.f("M57,6L92,17L57,29Z", c.b);
      p.o(28, 86, 8, WHITE);
      for (const [x, y] of [[25, 84], [29, 82], [31, 87], [27, 89]]) p.o(x, y, 0.9, "#b9c6bf");
    },
  },
  bowling: {
    label: "Bowling", is: /bowling/, type: "hand", edge: "flat", c: col("#e5b06a", "#b8763a", "#5b2bc9", "#e23b2e", "#2a1650", "#fbf3ff", "#ffb35c"),
    ground: (s) => {
      const { g, W, H, c } = s;
      planks(0.12)(s);
      g.box(0, 0, W * 0.06, H, K, 0.6);
      g.box(W * 0.94, 0, W * 0.06, H, K, 0.6);
      times(5, (i) => g.f(`M${W * (0.26 + i * 0.12) - 22},${H * (0.9 - Math.abs(i - 2) * -0.03)}L${W * (0.26 + i * 0.12)},${H * (0.84 + Math.abs(i - 2) * 0.03)}L${W * (0.26 + i * 0.12) + 22},${H * (0.9 + Math.abs(i - 2) * 0.03)}Z`, c.line));
    },
    prop: ({ p, c }) => {
      const pin = (q: Pen) => {
        q.f("M50,4Q59,4 58,15Q56,26 60,38Q68,56 61,76L39,76Q32,56 40,38Q44,26 42,15Q41,4 50,4Z", WHITE);
        q.s("M42.6,21L57.4,21M41.8,26L58.2,26", c.b, 2.4);
      };
      pin(p.at(-12, 28, 60).at(0));
      pin(p.at(16, 90, 70));
      p.o(48, 72, 24, c.a);
      for (const [x, y] of [[43, 60], [51, 58], [49, 67]]) p.o(x, y, 2.6, K);
    },
  },
  kickboxing: {
    label: "Kickboxing", is: /kick ?box|muay/, type: "impact", edge: "tape", c: col("#f3b22e", K, "#d8202f", WHITE, "#17120c", "#fff6e0", "#f3b22e"), ground: rays,
    prop: ({ p, c }) => {
      body(p, K, [30, 16, 8], ["M34,30L42,56", "M42,56L36,74L40,96", "M42,56L66,46L94,28", "M34,32L48,38L56,26", "M34,32L20,42L30,50"], 9);
      p.o(57, 24, 6, c.a);
      p.o(31, 50, 6, c.a);
      p.s("M38,50L47,54", c.a, 9);
    },
  },
  boxing: {
    label: "Boxing", is: /boxing|punch/, type: "impact", edge: "tape", c: col("#1f3bb8", WHITE, "#e02a2f", WHITE, "#120f14", "#fff4f0", "#ff5a50"),
    ground: ({ g, W, H }) => {
      g.f(`M0,${H * 0.8}L${W},${H * 0.8}L${W},${H + 90}L0,${H + 90}Z`, "#d8dce6");
      [["#e02a2f", 0.3], [WHITE, 0.46], ["#e02a2f", 0.62]].forEach(([c, y]) => g.s(`M0,${H * Number(y)}Q${W / 2},${H * Number(y) + 34} ${W},${H * Number(y)}`, String(c), 20));
      for (const x of [W * 0.05, W * 0.95]) g.box(x - 32, H * 0.2, 64, H * 0.64, K);
    },
    prop: ({ p, c }) => {
      glove(p.at(-14), c);
    },
  },
  wrestling: {
    label: "Wrestling", is: /wrestl|grappl/, type: "impact", edge: "flat", c: col("#e0a62e", "#c2302a", "#1f3bb8", "#c2302a", "#1c2350", "#f4f5ff", "#ffcf3f"),
    ground: ({ g, W, H, c }) => (g.o(W / 2, H * 0.54, W * 0.47, c.line), g.o(W / 2, H * 0.54, W * 0.37, "#f0bb48"), g.ring(W / 2, H * 0.54, W * 0.1, WHITE, 9)),
    prop: ({ p, c }) => {
      body(p, c.a, [35, 27, 8], ["M30,40L16,64L20,90", "M16,64L36,72L34,92", "M30,40L56,44"], 9);
      body(p, c.b, [65, 27, 8], ["M70,40L84,64L80,90", "M84,64L64,72L66,92", "M70,40L46,52"], 9);
    },
  },
  fencing: {
    label: "Fencing", is: /fencing/, type: "editorial", edge: "tape", c: col("#c9cfd8", WHITE, "#2b313c", "#d8352a", "#1b2030", "#f4f6fb", "#ff8f7a"),
    ground: ({ g, W, H }) => (g.box(W * 0.2, 0, W * 0.6, H, "#98a2b0"), g.s(`M${W * 0.2},${H * 0.3}L${W * 0.8},${H * 0.3}M${W * 0.2},${H * 0.78}L${W * 0.8},${H * 0.78}`, WHITE, 9)),
    prop: ({ p, c }) => {
      for (const m of [-1, 1]) {
        const X = (x: number) => 50 + m * x;
        p.s(`M${X(46)},4L${X(-26)},80`, WHITE, 2);
        p.s(`M${X(-27)},81L${X(-38)},93`, K, 5);
        p.s(`M${X(-20)},84L${X(-31)},75`, c.b, 5);
      }
      p.f("M50,12Q76,12 74,42Q72,68 50,74Q28,68 26,42Q24,12 50,12Z", c.a);
      p.oval(50, 42, 19, 24, "#4a5364");
      strings(p, 50, 42, 19, 24, 3.6, "#c9cfd8", 0.7);
      p.f("M34,66Q50,78 66,66L62,86Q50,92 38,86Z", WHITE);
    },
  },
  martialarts: {
    label: "Martial arts", is: /martial|karate|judo|taekwondo|jiu|jujitsu|bjj|kung|aikido|self defen/, type: "impact", edge: "flat", c: col("#d8c79a", "#8c7a4c", WHITE, K, "#7d1a1f", "#fff3ec", "#ffcf8a"),
    ground: ({ g, W, H, c }) => {
      times(24, (i) => g.box(0, (i * H) / 24, W, 3, c.line, 0.25));
      g.o(W / 2, H * 0.52, W * 0.38, "#c9252c");
    },
    prop: ({ p, c }) => {
      p.f("M22,22L40,12L60,12L78,22L88,60L74,64L70,46L70,92L30,92L30,46L26,64L12,60Z", WHITE);
      p.s("M40,12L56,50M60,12L44,44", "#c9cdd2", 3);
      p.s("M30,62L70,62", c.b, 6.4);
      p.s("M50,62L40,82M50,62L62,80", c.b, 5.4);
      p.o(50, 62, 4.6, c.b);
    },
  },
  taichi: {
    label: "Tai chi", is: /tai ?chi|qi ?gong/, type: "editorial", edge: "hill", c: col("#dfe8d6", "#b7c9ab", "#23302a", WHITE, "#2b4337", "#f5fbee", "#d3e6a8"), ground: discs,
    prop: ({ p, c }) => {
      p.o(50, 50, 34, WHITE);
      p.f("M50,16C95,16 95,84 50,84C72,84 72,50 50,50C28,50 28,16 50,16Z", c.a);
      p.o(50, 33, 5, c.a);
      p.o(50, 67, 5, WHITE);
      p.ring(50, 50, 34, c.a, 1.8);
    },
  },
  breathing: {
    label: "Breathing", is: /breath|meditat|mind and body|mindful/, type: "editorial", edge: "hill", c: col("#cdbdf0", WHITE, "#8466d6", "#f3a6c8", "#33235e", "#f8f3ff", "#f3c1da"), ground: discs,
    prop: ({ p, c }) => {
      times(8, (i) => p.at(i * 45).f("M50,50Q32,30 50,8Q68,30 50,50Z", i % 2 ? c.a : c.b, 0.82));
      p.o(50, 50, 7, WHITE);
    },
  },
  pilates: {
    label: "Pilates", is: /pilates/, type: "editorial", edge: "hill", c: col("#f4d3c5", "#fbeae2", "#b8513a", "#8c6a5c", "#5a2c22", "#fff5ef", "#f6b79f"), ground: sunrise,
    prop: ({ p, c }) => {
      p.s("M4,86L96,86", c.b, 6);
      body(p, c.a, [24, 56, 7.4], ["M34,66Q42,78 54,78", "M54,78L90,40", "M34,66L66,58"], 7.6);
    },
  },
  barre: {
    label: "Barre", is: /\bbarre\b|ballet/, type: "editorial", edge: "flat", c: col("#f7cbd8", "#fde8ee", "#7a2348", "#c98a53", "#5e1b3a", "#fff2f7", "#ffb3cb"),
    ground: ({ g, W, H, c }) => (g.box(W * 0.1, H * 0.12, W * 0.8, H * 0.74, c.line), g.box(0, H * 0.62, W, 20, "#c98a53")),
    prop: ({ p, c }) => {
      body(p, c.a, [44, 14, 7], ["M44,26L46,52", "M46,52L45,74L43,95", "M46,52L70,56L92,42", "M44,28Q30,20 38,2", "M44,28Q60,38 72,36"], 6.4);
      p.f("M34,48Q46,40 60,49L66,58Q46,66 28,57Z", "#fff2f7");
    },
  },
  yoga: {
    label: "Yoga", is: /yoga/, type: "editorial", edge: "hill", c: col("#f7c59a", "#fff0d6", "#5b3a8c", "#3d2468", "#3d2468", "#fff3e6", "#ffb98a"), ground: sunrise,
    prop: ({ p, c }) => {
      p.oval(50, 88, 44, 5, "#e8735a");
      p.f("M40,36Q50,30 60,36L58,66L42,66Z", c.a);
      body(p, c.a, [50, 20, 8.4], ["M42,38L28,58L18,74", "M58,38L72,58L82,74", "M42,70Q20,74 22,82Q46,88 62,80", "M58,70Q80,74 78,82Q66,86 54,83"], 7.4);
    },
  },
  stretching: {
    label: "Stretching", is: /stretch|flexib|cool ?down|warm ?up|recovery|mobility|foam/, type: "hand", edge: "hill", c: col("#bfe3cf", "#eaf7ef", "#1f6b57", "#e8735a", "#174a3d", "#f1fff8", "#ffc2a6"), ground: sunrise,
    prop: ({ p, c }) => {
      p.s("M4,88L96,88", c.b, 6);
      body(p, c.a, [66, 44, 7.6], ["M56,54Q36,52 28,80", "M28,80L88,80", "M56,56L86,72"], 8);
      p.s("M88,80L88,70", c.a, 6);
    },
  },
  gymnastics: {
    label: "Gymnastics", is: /gymnast|calisthen|trampoline|acrobat/, type: "modern", edge: "flat", c: col("#5a3fd6", "#8a74f0", "#ffd9a0", "#ff5a8c", "#21145c", "#f6f3ff", "#ffc53d"), ground: rays,
    prop: ({ p, c }) => {
      p.s("M22,-60L22,24M78,-60L78,24", WHITE, 3);
      body(p, c.a, [50, 24, 7.4], ["M50,40L50,58", "M44,38L24,38", "M56,38L76,38", "M48,60L48,94", "M52,60L52,94"], 7);
      p.f("M43,34L57,34L55,64L45,64Z", c.b);
      for (const x of [22, 78]) p.ring(x, 33, 9, "#e2b878", 3.6);
    },
  },
  dance: {
    label: "Dance", is: /danc|zumba/, type: "chunky", edge: "flat", c: col("#3a0f5c", "#ff4fb0", "#d9deea", "#7ef0d9", "#1d0733", "#fdf0ff", "#ff7cc4"),
    ground: ({ g, W, H, c }) => {
      times(5, (i) => g.f(`M${W / 2},${H * 0.36}L${W * (-0.4 + i * 0.4)},${H}L${W * (-0.2 + i * 0.4)},${H}Z`, i % 2 ? c.b : c.line, 0.35));
      times(18, (i) => g.o((i * 389) % W, (i * 211) % H, 7 + (i % 3) * 5, i % 2 ? c.b : c.line, 0.8));
    },
    prop: ({ p, c }) => {
      p.s("M50,-60L50,16", c.a, 1.8);
      p.o(50, 50, 32, "#8e97b8");
      for (let r = 0; r < 8; r++) {
        const y = 22 + r * 8;
        const h = Math.sqrt(Math.max(0, 32 ** 2 - (y - 50 + 0) ** 2));
        const n = Math.max(3, Math.round(h / 4.4));
        for (let i = 0; i < n; i++) {
          const x0 = 50 + h * Math.sin(-Math.PI / 2 + (Math.PI * i) / n);
          const x1 = 50 + h * Math.sin(-Math.PI / 2 + (Math.PI * (i + 1)) / n);
          p.box(r1(x0 + 0.4), y - 3.5, r1(Math.max(0.5, x1 - x0 - 0.8)), 7, ["#d9deea", "#f4f6ff", c.line, "#b3bbd6", c.b][(r * 3 + i * 2) % 5]);
        }
      }
    },
  },
  climbing: {
    label: "Climbing", is: /(?<!stair ?|floors? )climb(?!ing machine)|boulder|mountaineer/, type: "impact", edge: "slope", c: col("#d9c3a3", "#c2a881", "#ff5a36", "#2456c9", "#2a2f3a", "#fff8ec", "#ffb03d"),
    ground: ({ g, W, H, c }) => {
      g.f(`M0,0L${W * 0.42},0L${W * 0.28},${H}L0,${H}Z`, c.line, 0.6);
      g.f(`M${W * 0.72},0L${W},0L${W},${H * 0.62}Z`, c.line, 0.8);
      const cs = [c.a, c.b, "#2fa36b", "#ffd23f", "#8a3fd6"];
      times(17, (i) => {
        const [x, y, r] = [((i * 337) % 100) / 100 * W, ((i * 219) % 97) / 100 * H, 26 + ((i * 7) % 4) * 11];
        g.f(`M${x - r},${y}Q${x - r},${y - r} ${x},${y - r * 0.8}Q${x + r * 1.2},${y - r * 0.7} ${x + r},${y + r * 0.3}Q${x + r * 0.6},${y + r} ${x - r * 0.2},${y + r * 0.7}Q${x - r},${y + r * 0.7} ${x - r},${y}Z`, cs[i % 5]);
        g.o(x, y, 6, K, 0.5);
      });
    },
    prop: ({ p }) => {
      p.s("M57,-50L55,46", "#ffd23f", 2);
      body(p, K, [50, 26, 7.4], ["M52,40L56,62", "M48,38L34,28L30,8", "M56,40L72,34L78,16", "M53,64L34,68L36,86", "M58,64L74,74L70,96"], 7.4);
      p.s("M50,56L61,54", "#ffd23f", 5);
    },
  },
  stairs: {
    label: "Stairs", is: /stair|step|floors? climb/, type: "impact", edge: "steps", c: col("#ffcf5c", "#f2a52e", "#1d2b53", "#e8472b", "#1d2b53", "#fff8e6", "#ffcf5c"),
    ground: ({ g, W, H, c }) => void times(6, (i) => g.box((i * W) / 6, H * (0.9 - i * 0.12), W, H, i % 2 ? c.line : "#e8912a")),
    prop: ({ p, c }) => {
      body(p, c.a, [52, 4, 7.4], ["M50,18L46,42", "M46,42L64,48L64,64", "M46,42L40,62L30,80", "M50,20L64,30L74,24", "M50,20L36,28L34,42"], 7.6);
    },
  },
  elliptical: {
    label: "Elliptical", is: /elliptic|cross ?trainer/, type: "modern", edge: "hill", c: col("#e3ddf7", "#b8a8ec", "#4b2fc9", "#ff7a59", "#22155c", "#f6f3ff", "#ffb09a"), ground: discs,
    prop: ({ p, c }) => {
      p.s("M8,92L94,92", K, 5);
      p.ring(26, 72, 15, c.a, 5);
      p.o(26, 72, 4, c.a);
      p.s("M26,60L74,82M30,84L78,72", K, 4);
      p.s("M46,68L58,73M58,82L70,77", c.b, 6);
      p.s("M86,92L78,26L66,20M78,72L66,34L54,30", c.a, 4.6);
      p.s("M74,14L90,18", K, 7);
    },
  },
  jumprope: {
    label: "Jump rope", is: /jump ?rope|skipping|\brope/, type: "chunky", edge: "flat", c: col("#ff9fc6", "#ffc3dc", "#e02a6f", "#2a0f4d", "#2a0f4d", "#fff1f8", "#ff9fc6"), ground: rays,
    prop: ({ p, c }) => {
      p.s("M28,46C-20,-34 120,-34 72,46", c.a, 3);
      p.s("M28,46C6,110 94,110 72,46", c.a, 3);
      body(p, c.b, [50, 18, 7.6], ["M50,32L50,54", "M46,34L34,46L28,46", "M54,34L66,46L72,46", "M50,54L44,70L46,84", "M50,54L56,70L54,84"], 7.6);
    },
  },
  hiit: {
    label: "HIIT", is: /hiit|high intensity|interval|tabata|boot ?camp|metabolic/, type: "impact", edge: "slope", c: col("#ff4326", "#ffb03d", "#ffe14d", K, "#180a06", "#fff3e6", "#ffe14d"), ground: rays,
    prop: ({ p, c }) => {
      p.ring(50, 54, 37, K, 7);
      p.at(0, 50, 54).s("M50,17C70,17 87,34 87,54C87,68 79,80 68,86", c.a, 7);
      p.s("M50,6L50,14M42,4L58,4", K, 6);
      p.f("M56,28L32,60L48,60L43,82L69,48L52,48Z", c.a);
    },
  },
  functional: {
    label: "Functional training", is: /functional|cross ?training|crossfit|\bcore\b|circuit|kettle|abdominal|gymnasium|exercise class/, type: "impact", edge: "tape", c: col("#f2f0e8", "#dedbd0", "#1b1d17", "#ff5a36", "#1b1d17", "#f7f6ef", "#ff7a59"), ground: rays,
    prop: ({ p, c }) => kettlebell(p, { ...c, bg: WHITE }),
  },
  strength: {
    label: "Strength", is: /strength|weight|lifting|gym|power ?lift|bodybuild/, type: "impact", edge: "tape", c: col("#d4f04c", "#a9c52f", "#1c1f16", "#e8472b", "#12140e", "#f7f9ee", "#d4f04c"),
    ground: ({ g, W, H, c }) => void times(10, (i) => g.f(`M${i * 260 - 900},${H}L${i * 260 - 900 + H},0L${i * 260 - 780 + H},0L${i * 260 - 780},${H}Z`, c.line, 0.4)),
    prop: ({ p, c }) => barbell(p.at(-14), c),
  },
  mountainbiking: {
    label: "Mountain biking", is: /mountain bik|\bmtb\b|gravel|cyclo ?cross|bmx|downhill bik/, type: "impact", edge: "hill", c: col("#f6c26b", "#b8713a", "#e02a2f", "#1f2a1f", "#3a2414", "#fff3e0", "#ffb84d"),
    ground: (s) => {
      const { g, W, H } = s;
      peaks(0.95, false)(s);
      g.f(`M0,${H * 0.86}Q${W * 0.3},${H * 0.76} ${W * 0.55},${H * 0.86}Q${W * 0.8},${H * 0.95} ${W},${H * 0.84}L${W},${H + 90}L0,${H + 90}Z`, "#3a2414");
    },
    prop: ({ p, c }) => bike(p.at(-10), c.a, c.b, 5),
  },
  indoorcycling: {
    label: "Indoor cycling", is: /indoor (cycl|bik)|\bspin|stationary|virtual (ride|cycl|bik)|hand ?cycl/, type: "chunky", edge: "tape", c: col("#22103f", "#ff3d8b", "#ff3d8b", "#7ef0d9", "#12071f", "#fdf0ff", "#ff7cb0"), ground: rays,
    prop: ({ p, c }) => {
      p.s("M14,92L40,92M62,92L92,92M26,92L36,66M78,92L68,62", WHITE, 4.4);
      p.ring(66, 64, 18, c.b, 5);
      p.ring(66, 64, 9, c.b, 1.6);
      p.s("M36,66L66,64L74,28M36,66L30,34", c.a, 6);
      p.s("M20,32L40,32", WHITE, 6);
      p.s("M74,28L86,22M74,28L64,20", WHITE, 4.6);
      p.ring(42, 68, 6, WHITE, 3);
      p.s("M42,68L47,80M43,81L53,81", WHITE, 3);
    },
  },
  motorsport: {
    label: "Motorsport", is: /motor|karting|driving|atv|snowmobil/, type: "impact", edge: "tape", c: col("#e8eaee", "#c4c9d2", "#e02a2f", K, "#17181c", "#f6f7fa", "#ff6b5c"),
    ground: ({ g, W, H }) => void times(48, (i) => (i + Math.floor(i / 8)) % 2 && g.box((i % 8) * (W / 8), Math.floor(i / 8) * (H / 6), W / 8, H / 6, K, 0.12)),
    prop: ({ p, c }) => {
      p.f("M12,54Q10,16 50,14Q88,14 90,52L90,72Q90,82 80,82L44,82Q38,82 36,74L34,66L16,66Q12,64 12,54Z", c.a);
      p.f("M34,40L88,38Q91,48 90,58L42,62Q32,54 34,40Z", K);
      p.s("M44,46L62,44", WHITE, 3, 0.8);
      p.s("M22,30Q36,18 56,18", WHITE, 4);
    },
  },
  cycling: {
    label: "Cycling", is: /cycl|bik|(?<!horse ?(back)? ?)\brid(e|ing)/, type: "impact", edge: "tape", c: col("#ffd23f", "#f2b01e", "#e02a2f", K, "#1b1d22", "#fffbea", "#ffd23f"),
    ground: ({ g, W, H, c }) => {
      g.o(W * 0.8, H * 0.24, W * 0.12, WHITE);
      g.f(`M0,${H * 0.66}Q${W * 0.25},${H * 0.5} ${W * 0.5},${H * 0.62}Q${W * 0.75},${H * 0.74} ${W},${H * 0.56}L${W},${H + 90}L0,${H + 90}Z`, c.line);
      g.box(0, H * 0.8, W, H * 0.2, "#4a4e58");
      times(5, (i) => g.box(i * 250 + 10, H * 0.91, 130, 12, WHITE));
    },
    prop: ({ p, c }) => bike(p, c.a, c.b),
  },
  equestrian: {
    label: "Horse riding", is: /equest|horse/, type: "editorial", edge: "hill", c: col("#e9d3a8", "#c9a468", "#6b3a1c", "#e02a2f", "#3b2413", "#fff6e6", "#f0b86b"),
    ground: ({ g, W, H, c }) => {
      for (const y of [0.62, 0.76]) times(6, (i) => g.box(i * (W / 6), H * y, W / 6, 30, i % 2 ? c.b : WHITE));
      for (const x of [0.06, 0.94]) g.box(W * x - 20, H * 0.5, 40, H * 0.4, WHITE);
    },
    prop: ({ p, c }) => {
      p.s("M24,90C-4,30 24,10 50,10C76,10 104,30 76,90", c.a, 15);
      p.s("M24,90C-2,32 26,12 50,12C74,12 102,32 76,90", "#a9683a", 2.4);
      for (const [x, y] of [[16, 62], [16, 42], [26, 23], [84, 62], [84, 42], [74, 23]]) p.o(x, y, 2.4, "#fff6e6");
    },
  },
  crosscountryski: {
    label: "Cross-country skiing", is: /cross ?country ski|nordic|back ?country|ski touring|skate ski/, type: "modern", edge: "slope", c: col("#cfe6f2", "#9cc7dd", "#e02a2f", "#1f4f46", "#123640", "#f2fbff", "#ffb09a"),
    ground: ({ g, W, H, c }) => {
      flakes({ g, W, H, c, p: g });
      [[0.08, 0.62, 330], [0.24, 0.55, 240], [0.8, 0.56, 260], [0.95, 0.64, 360]].forEach(([x, y, h]) => pine(g, W * x, H * y, h, c.b));
      g.f(`M0,${H * 0.6}Q${W / 2},${H * 0.48} ${W},${H * 0.6}L${W},${H + 90}L0,${H + 90}Z`, WHITE);
      g.s(`M${W * 0.47},${H * 0.55}L${W * 0.3},${H}M${W * 0.5},${H * 0.55}L${W * 0.42},${H}`, c.line, 14);
    },
    prop: ({ p, c }) => {
      body(p, c.a, [58, 14, 7], ["M54,27L44,50", "M44,50L58,62L54,82", "M44,50L34,68L20,80", "M54,28L70,40L80,36", "M54,28L38,34L30,46"], 7);
      p.s("M38,86L80,86M4,86L30,82", K, 3);
      p.s("M80,36L66,84M30,46L8,80", K, 1.8);
    },
  },
  snowboarding: {
    label: "Snowboarding", is: /snowboard/, type: "hand", edge: "slope", c: col("#ff9fd0", "#d86bb0", "#4b2fc9", "#ffe14d", "#2a1a66", "#f8f2ff", "#ffe14d"),
    ground: (s) => (peaks(0.9)(s), flakes(s)),
    prop: ({ p, c }) => {
      const q = p.at(48);
      q.f("M38,8Q38,-6 50,-6Q62,-6 62,8L60,50L62,92Q62,106 50,106Q38,106 38,92L40,50Z", c.a);
      q.f("M39,22L61,14L60.6,30L39.6,38Z", c.b);
      q.f("M39.5,68L60.6,60L61,76L38.8,84Z", "#ff5a8c");
      q.s("M41,42L59,42M41,57L59,57", K, 5);
    },
  },
  snowshoeing: {
    label: "Snowshoeing", is: /snow ?shoe/, type: "hand", edge: "hill", c: col("#cfe3f5", "#a5c6e3", "#b8713a", "#e8472b", "#1c3f66", "#f2f9ff", "#ffc48a"), ground: (s) => (flakes(s), [[0.08, 0.95, 420], [0.92, 0.95, 460]].forEach(([x, y, h]) => pine(s.g, s.W * x, s.H * y, h, "#2f6b5a"))),
    prop: ({ p, c }) => {
      for (const [d, x] of [[-12, 32], [12, 68]]) {
        const q = p.at(d, x, 50);
        q.oval(x, 38, 15, 28, "#fbf3e6", c.a, 4);
        strings(q, x, 38, 13, 26, 5, c.a, 0.9);
        q.s(`M${x},66L${x},92`, c.a, 4.4);
        q.s(`M${x - 8},36L${x + 8},36M${x - 8},46L${x + 8},46`, c.b, 4);
      }
    },
  },
  skiing: {
    label: "Skiing", is: /\bski(ing|s)?\b|snow/, type: "impact", edge: "slope", c: col("#7cc7f2", "#3f86c9", "#e02a2f", "#ffd23f", "#103a66", "#f2faff", "#ffd23f"),
    ground: (s) => {
      const { g, W, H, c } = s;
      peaks(0.95)(s);
      g.f(`M0,${H * 0.72}L${W},${H * 0.98}L${W},${H + 90}L0,${H + 90}Z`, WHITE);
      [[0.1, 0.72], [0.88, 0.9]].forEach(([x, y], i) => (g.s(`M${W * x},${H * y}L${W * x},${H * y - 190}`, K, 8), g.f(`M${W * x},${H * y - 190}L${W * x + 100},${H * y - 160}L${W * x},${H * y - 120}Z`, i ? "#2456c9" : c.a)));
    },
    prop: ({ p, c }) => {
      for (const m of [-1, 1]) {
        const q = p.at(m * 15, 50, 92);
        q.f("M44,96L44,10Q44,0 50,-4Q56,0 56,10L56,96Z", m < 0 ? c.a : c.b);
        q.f("M44,30L56,24L56,34L44,40Z", WHITE);
        q.box(43, 56, 14, 16, K);
      }
    },
  },
  skating: {
    label: "Ice skating", is: /ice skat/, type: "editorial", edge: "flat", c: col("#d4ecf7", "#9ccbe2", "#f6f8fb", "#e02a6f", "#143a5c", "#f2fbff", "#ff9fc6"), ground: (s) => (ice(s), s.g.ring(s.W / 2, s.H * 0.54, s.W * 0.42, s.c.line, 8)), prop: ({ p, c }) => skate(p, { ...c, a: "#e02a6f", b: "#143a5c" }, false),
  },
  rollerskating: {
    label: "Roller skating", is: /skat|roller|inline/, type: "chunky", edge: "tape", c: col("#7ee0d0", "#4fc4b2", "#ff5a8c", "#ffd23f", "#24205c", "#f3f1ff", "#ffd23f"), ground: rays, prop: ({ p, c }) => skate(p, c, true),
  },
  frisbee: {
    label: "Disc sports", is: /\bdiscs?\b|frisbee|ultimate/, type: "chunky", edge: "flat", c: col("#6cc05c", "#9ada84", "#ff5a36", WHITE, "#1c4a22", "#f6ffee", "#ffe14d"),
    ground: (s) => (mown(s), [0.3, 0.42, 0.54].forEach((y, i) => s.g.s(`M${-40 + i * 60},${s.H * (y + 0.32)}Q${s.W * 0.3},${s.H * (y + 0.2)} ${s.W * 0.5},${s.H * y}`, WHITE, 9, 0.55))),
    prop: ({ p, c }) => {
      const q = p.at(-18);
      q.oval(50, 48, 42, 20, "#b8321c");
      q.oval(50, 42, 42, 20, c.a);
      q.oval(50, 40, 27, 11.6, null, WHITE, 2.4);
      q.oval(50, 39.6, 12, 5, "#ffe14d");
    },
  },
  archery: {
    label: "Archery", is: /archery|shooting|hunting/, type: "modern", edge: "flat", c: col("#a9cf8a", "#8bb56c", K, "#e2b878", "#23331a", "#f8ffef", "#ffd23f"), ground: mown,
    prop: ({ p }) => {
      [["#ffffff", 44], [K, 36], ["#2f8fd8", 28], ["#e02a2f", 19], ["#ffd23f", 10]].forEach(([f, r]) => p.o(50, 50, Number(r), String(f)));
      p.s("M52,48L98,10", "#6b3a1c", 3);
      p.s("M88,18L92,6M92,15L104,13M96,11.6L99,1", WHITE, 2.6);
    },
  },
  fishing: {
    label: "Fishing", is: /fishing/, type: "hand", edge: "wave", c: col("#8fd0c8", "#2f8f94", "#ff8a4d", "#e02a2f", "#12474f", "#f0fffb", "#ffc48a"),
    ground: ({ g, W, H, c }) => {
      g.f(`M0,${H * 0.42}Q${W * 0.25},${H * 0.38} ${W * 0.5},${H * 0.42}Q${W * 0.75},${H * 0.46} ${W},${H * 0.42}L${W},${H + 90}L0,${H + 90}Z`, c.line);
      g.s(`M${W * 0.96},0Q${W * 0.5},${H * 0.08} ${W * 0.5},${H * 0.36}`, K, 4);
    },
    prop: ({ p, c }) => {
      p.s("M50,10L50,22", K, 1.8);
      p.o(50, 30, 9, WHITE);
      p.f("M41,30C41,18 59,18 59,30Z", c.b);
      p.f("M16,72Q44,48 74,70L92,56L90,88L74,74Q44,96 16,72Z", c.a);
      p.s("M36,64Q42,72 36,81M48,68L58,68M48,76L58,76", WHITE, 2);
      p.o(27, 70, 2.4, K);
    },
  },
  paragliding: {
    label: "Air sports", is: /paraglid|hang ?glid|sky ?div|parachut|flying/, type: "modern", edge: "hill", c: col("#7cc7f2", WHITE, "#ff5a36", "#ffd23f", "#17406b", "#f1f9ff", "#ffd23f"),
    ground: ({ g, W, H }) => {
      for (const [x, y, k] of [[0.16, 0.24, 1], [0.86, 0.38, 1.2], [0.12, 0.78, 0.9]]) for (const [dx, r] of [[-60, 40], [0, 58], [64, 42]]) g.o(W * x + dx * k, H * y - (r === 58 ? 14 : 0), r * k, WHITE, 0.95);
    },
    prop: ({ p, c }) => {
      p.s("M8,34L48,78M34,24L50,78M66,24L50,78M92,34L52,78", K, 1.1);
      p.f("M4,36C16,-4 84,-4 96,36Q84,24 72,26Q50,18 28,26Q16,24 4,36Z", c.a);
      p.f("M28,26Q36,10 50,6Q64,10 72,26Q50,18 28,26Z", c.b);
      p.o(50, 80, 5, K);
      p.s("M50,86L50,95L60,97", K, 5.4);
    },
  },
  wheelchair: {
    label: "Wheelchair", is: /wheel ?chair|push pace/, type: "impact", edge: "tape", c: col("#ff8a3d", "#ffb27a", "#1d2b53", WHITE, "#1d2b53", "#fff5ea", "#ffb27a"), ground: rays,
    prop: ({ p, c }) => {
      p.ring(42, 66, 25, c.a, 5);
      p.ring(42, 66, 17, c.b, 2);
      p.o(80, 85, 6, c.a);
      p.s("M46,64L70,64L80,82", c.a, 4);
      body(p, WHITE, [54, 16, 8], ["M48,30L44,56", "M44,57L68,57L76,78", "M50,32L66,44L58,58"], 8);
    },
  },
  gaming: {
    label: "Fitness gaming", is: /gaming|video game|\bplay\b/, type: "mono", edge: "steps", c: col("#1b1440", "#5b45d6", "#7ef0d9", "#ff4fb0", "#0f0a26", "#f1eeff", "#7ef0d9"),
    ground: ({ g, W, H, c }) => void times(46, (i) => g.box(((i * 7) % 18) * (W / 18), ((i * 11) % 17) * (H / 17), W / 18, W / 18, i % 3 ? c.line : c.b, 0.45)),
    prop: ({ p, c }) => {
      p.f("M24,30L76,30Q90,30 94,56Q98,80 86,80Q78,80 68,64L32,64Q22,80 14,80Q2,80 6,56Q10,30 24,30Z", c.a);
      p.s("M28,40L28,54M21,47L35,47", K, 5);
      p.o(70, 42, 4, c.b);
      p.o(78, 49, 4, K);
      p.o(62, 49, 4, K);
      p.o(70, 56, 4, WHITE);
    },
  },
  housework: {
    label: "House and garden", is: /house ?work|garden|yard ?work|cleaning|chores/, type: "hand", edge: "hill", c: col("#ffe3a3", "#f7cf74", "#3f9a4a", "#c8603a", "#4a2a16", "#fff6e4", "#ffcf6b"), ground: sunrise,
    prop: ({ p, c }) => {
      p.f("M26,58L74,58L68,94L32,94Z", c.b);
      p.box(22, 50, 56, 11, "#a84a28");
      p.s("M50,50L50,18", c.a, 4);
      p.f("M50,34Q22,36 18,12Q46,10 50,34Z", c.a);
      p.f("M50,26Q56,0 84,4Q80,28 50,26Z", "#58b368");
    },
  },
  trackandfield: {
    label: "Track and field", is: /track and field|athletics|hurdle|decathlon/, type: "impact", edge: "flat", c: col("#c9442b", WHITE, "#ffd23f", WHITE, "#3a120c", "#fff3ea", "#ffd23f"),
    ground: ({ g, W, H }) => void times(6, (i) => g.s(`M${W * (0.42 + i * 0.032)},0L${W * (-0.4 + i * 0.36)},${H}`, WHITE, 9)),
    prop: ({ p, c }) => {
      p.s("M12,92L12,46M88,92L88,46M6,92L22,92M78,92L94,92", "#e6e8ec", 4.4);
      times(5, (i) => p.box(8 + i * 16.8, 38, 16.8, 12, i % 2 ? K : WHITE));
      body(p, c.a, [60, -4, 7], ["M56,8L46,24", "M46,24L70,28L88,18", "M46,24L28,18L22,32", "M56,10L72,14L82,4", "M56,10L42,4L34,-6"], 7);
    },
  },
  trailrunning: {
    label: "Trail running", is: /trail|orienteer/, type: "impact", edge: "hill", c: col("#ffcf8a", "#4f8f6b", "#ff5a36", "#1b3a2d", "#1b3a2d", "#f5fff2", "#ffb35c"),
    ground: (s) => {
      const { g, W, H, c } = s;
      peaks(0.85, false)(s);
      g.f(`M0,${H * 0.7}Q${W / 2},${H * 0.56} ${W},${H * 0.7}L${W},${H + 90}L0,${H + 90}Z`, "#2f6b4c");
      g.f(`M${W * 0.52},${H * 0.63}Q${W * 0.8},${H * 0.72} ${W * 0.5},${H * 0.8}Q${W * 0.2},${H * 0.88} ${W * 0.3},${H}L${W * 0.72},${H}Q${W * 0.5},${H * 0.9} ${W * 0.68},${H * 0.82}Q${W * 0.9},${H * 0.7} ${W * 0.55},${H * 0.63}Z`, "#e9c48c");
      [[0.1, 0.8, 330], [0.24, 0.72, 210], [0.9, 0.82, 380]].forEach(([x, y, h]) => pine(g, W * x, H * y, h, c.b));
    },
    prop: ({ p, c }) => body(p, c.a, [58, 26, 6], ["M54,36L46,54", "M46,54L60,62L56,78", "M46,54L36,68L24,66", "M54,37L66,46L74,40", "M54,37L42,40L38,50"], 6),
  },
  hiking: {
    label: "Hiking", is: /hik|trek|backpack|\bruck/, type: "editorial", edge: "hill", c: col("#bfe0ea", "#5c8a78", "#c8603a", "#ffd23f", "#24463c", "#f6fff5", "#ffd9a0"),
    ground: (s) => (peaks(1)(s), [[0.07, 1, 420], [0.2, 1, 280], [0.93, 1, 460]].forEach(([x, y, h]) => pine(s.g, s.W * x, s.H * y, h, "#24463c"))),
    prop: ({ p, c }) => {
      p.f("M28,34Q28,16 50,16Q72,16 72,34L74,84Q74,92 66,92L34,92Q26,92 26,84Z", c.a);
      p.s("M40,17Q40,6 50,6Q60,6 60,17", K, 4);
      p.f("M27,34Q50,24 73,34L73,48Q50,58 27,48Z", "#a84a28");
      p.box(44, 44, 12, 14, c.b);
      p.f("M34,64L66,64L66,82Q66,86 62,86L38,86Q34,86 34,82Z", "#a84a28");
      p.s("M22,12L78,12", "#2f8f94", 10);
    },
  },
  treadmill: {
    label: "Treadmill", is: /treadmill|indoor run|virtual run/, type: "impact", edge: "tape", c: col("#2b2f3a", "#4a5060", "#ff4326", "#d4f04c", "#14161c", "#f6f8ff", "#d4f04c"),
    ground: ({ g, W, H, c }) => {
      g.f(`M${W * 0.36},0L${W * 0.64},0L${W * 0.92},${H}L${W * 0.08},${H}Z`, K);
      times(6, (i) => {
        const t = 0.1 + i * 0.17;
        const w = W * (0.1 + t * 0.22);
        g.s(`M${W / 2 - w},${H * t + 40 * t}L${W / 2},${H * t - 40 * t}L${W / 2 + w},${H * t + 40 * t}`, c.line, 12 + t * 14);
      });
      g.s(`M${W * 0.34},0L${W * 0.05},${H}M${W * 0.66},0L${W * 0.95},${H}`, c.b, 16);
    },
    prop: ({ p, c }) => shoe(p.at(-8), c),
  },
  running: {
    label: "Running", is: /\brun|jog|sprint/, type: "impact", edge: "flat", c: col("#e2502f", WHITE, "#ffe14d", "#1f3bb8", "#1a1a1f", "#fff6ef", "#ff7a4d"),
    ground: ({ g, W, H }) => {
      times(7, (i) => g.ring(W * 1.05, H * 1.12, W * (0.34 + i * 0.17), WHITE, 10));
      g.o(W * 1.05, H * 1.12, W * 0.34, "#3a8a4f");
    },
    prop: ({ p, c }) => shoe(p.at(-12), c),
  },
  walking: {
    label: "Walking", is: /walk|stroll/, type: "modern", edge: "hill", c: col("#a8d5a2", "#c9e8c2", "#24573f", "#ff8a4d", "#24573f", "#f6fff0", "#ffd98a"),
    ground: ({ g, W, H }) => {
      g.f(`M${W * 0.22},${H}Q${W * 0.1},${H * 0.6} ${W * 0.4},${H * 0.4}Q${W * 0.62},${H * 0.22} ${W * 0.46},0L${W * 0.8},0Q${W * 0.98},${H * 0.3} ${W * 0.74},${H * 0.54}Q${W * 0.56},${H * 0.72} ${W * 0.76},${H}Z`, "#f3e3c0");
      for (const [x, y, r] of [[0.1, 0.24, 90], [0.24, 0.13, 60], [0.92, 0.72, 100], [0.06, 0.66, 70]]) (g.o(W * x, H * y, r, "#4f9a5e"), g.o(W * x - r * 0.25, H * y - r * 0.25, r * 0.55, "#6cb877"));
    },
    prop: ({ p, c }) => {
      const print = (x: number, y: number, d: number, m: number) => {
        const q = p.at(d, x, y);
        q.f(`M${x - 6 * m},${y - 13}Q${x},${y - 20} ${x + 6 * m},${y - 12}Q${x + 8 * m},${y - 3} ${x + 4 * m},${y + 3}L${x - 4 * m},${y + 3}Q${x - 8 * m},${y - 5} ${x - 6 * m},${y - 13}Z`, c.a);
        q.f(`M${x - 4 * m},${y + 6}L${x + 4 * m},${y + 6}Q${x + 5 * m},${y + 16} ${x},${y + 16}Q${x - 5 * m},${y + 16} ${x - 4 * m},${y + 6}Z`, c.a);
      };
      print(34, 84, 6, -1);
      print(56, 66, 14, 1);
      print(44, 42, 20, -1);
      print(68, 26, 24, 1);
    },
  },
  cardio: {
    label: "Cardio", is: /cardio|fitness|aerobic|equipment/, type: "modern", edge: "tape", c: col("#ffd6de", "#ffb3c1", "#e02a4f", WHITE, "#4a0c20", "#fff1f4", "#ff9fb0"), ground: discs, prop: ({ p, c }) => heartbeat(p, c),
  },
  other: {
    label: "Any workout", is: /./, type: "modern", edge: "slope", c: col("#d4f04c", "#a9c52f", "#1c1f16", "#ff5a36", "#1c1f16", "#f7f9ee", "#d4f04c"), ground: rays,
    prop: ({ p, c }) => {
      p.f("M37,-1L63,-1L58,40L42,40Z", c.b);
      p.f("M50,-1L63,-1L58,40L50,40Z", "#c9381a");
      p.o(50, 62, 29, c.a);
      p.ring(50, 62, 23, "#d4f04c", 2.4);
      p.f("M50,46L54.2,56.6L65.4,57.2L56.8,64.4L59.6,75.4L50,69.2L40.4,75.4L43.2,64.4L34.6,57.2L45.8,56.6Z", "#d4f04c");
    },
  },
} satisfies Record<string, Sport>;

export type SportKey = keyof typeof LIST;
export const SPORTS: Record<SportKey, Sport> = LIST;
export const SPORT_KEYS = Object.keys(LIST) as SportKey[];
export const isSport = (v: string | null | undefined): v is SportKey => !!v && v in LIST;

/** The sport behind what an app calls a workout; its name decides when the type says nothing ("other", "Pickleball with Sam"). */
export function sportOf(type: string | null | undefined, name?: string | null): SportKey {
  for (const raw of [type, name]) {
    const s = (raw ?? "").replace(/([a-z])([A-Z])/g, "$1 $2").replace(/_/g, " ").toLowerCase().trim();
    const hit = s && SPORT_KEYS.find((k) => k !== "other" && SPORTS[k].is.test(s));
    if (hit) return hit;
  }
  return "other";
}

const light = (c: string) => [0.299, 0.587, 0.114].reduce((n, w, i) => n + (w * parseInt(c.slice(1 + i * 2, 3 + i * 2), 16)) / 255, 0);
/** Each colour becomes the one as light as it between the given ones, so an illustration stays readable in any colour set. */
function tinted(colors: string[]): (c: string) => string {
  const ramp = [...colors].sort((a, b) => light(a) - light(b));
  const [low, high] = [light(ramp[0]), light(ramp[ramp.length - 1])];
  return (c) => {
    const want = low + light(c) * (high - low);
    const i = Math.max(1, ramp.findIndex((x) => light(x) >= want - 1e-6));
    const [a, b] = [ramp[i - 1], ramp[i]];
    const t = Math.max(0, Math.min(1, (want - light(a)) / Math.max(0.001, light(b) - light(a))));
    return `#${[1, 3, 5].map((k) => Math.round(parseInt(a.slice(k, k + 2), 16) * (1 - t) + parseInt(b.slice(k, k + 2), 16) * t).toString(16).padStart(2, "0")).join("")}`;
  };
}
/** An illustration in a space of W by H: the place stretches to fill it, the person only gets smaller. */
function artScene(art: ArtShape[], W: number, H: number, tint: ((c: string) => string) | null): ShareNode[] {
  const color = (c: string) => (tint ? tint(c) : c);
  const [kx, ky] = [W / 1080, (H + 40) / 1110];
  const k = Math.min(kx, ky);
  return art.map((s) => {
    const sx = s.place ? kx : k;
    const d = s.d.replace(/(-?[\d.]+),(-?[\d.]+)/g, (_, x, y) => `${r1(W / 2 + (Number(x) - 540) * sx)} ${r1(Number(y) * (s.place ? ky : k) + (s.place ? 0 : (ky - k) * 555))}`);
    return { t: "path", d, fill: s.fill ? color(s.fill) : "none", x: 0, y: 0, scale: 1, ...(s.stroke ? { stroke: color(s.stroke), sw: r1((s.sw ?? 1) * (s.place ? (kx + k) / 2 : k)) } : {}), ...(s.flat ? { flat: true } : {}), ...(s.opacity != null ? { opacity: s.opacity } : {}) };
  });
}

/** Ground and prop for a space of W by H at the top of the picture. With a photo there, only a smaller prop in its corner. */
export function sportScene(key: SportKey, c: SportColors, W: number, H: number, photo: boolean, tint: string[] | null = null): ShareNode[] {
  if (!photo && SPORT_ART[key]) return artScene(SPORT_ART[key], W, H, tint && tinted(tint));
  const out: ShareNode[] = [];
  const g = pen(out, (x, y) => [x, y], 1);
  const size = photo ? Math.min(W * 0.3, H * 0.4) : Math.min(W * 0.66, H * 0.74);
  const [x0, y0] = photo ? [W - size - 60, H - size - 70] : [(W - size) / 2, H * 0.54 - size / 2];
  const p = pen(out, (x, y) => [x0 + (x * size) / 100, y0 + (y * size) / 100], size / 100);
  const s: Scene = { g, p, c, W, H };
  if (!photo) {
    out.push({ t: "rect", x: 0, y: 0, w: W, h: H + 60, fill: c.ground });
    (SPORTS[key].ground ?? none)(s);
  } else if (key === "triathlon") return out;
  SPORTS[key].prop(s);
  return out;
}

/** The words' ground, with the sport's own top edge at `y`. */
export function sportEdge(edge: SportEdge, c: SportColors, W: number, H: number, y: number): ShareNode[] {
  const out: ShareNode[] = [];
  const g = pen(out, (x, yy) => [x, yy], 1);
  const under = `L${W},${H}L0,${H}Z`;
  if (edge === "wave") {
    const wave = (dy: number) => {
      let d = `M0,${y + dy}`;
      for (let x = 0; x < W; x += W / 4) d += `Q${x + W / 16},${y + dy - 34} ${x + W / 8},${y + dy}Q${x + (W * 3) / 16},${y + dy + 34} ${x + W / 4},${y + dy}`;
      return d + under;
    };
    g.f(wave(-34), WHITE, 0.55);
    g.f(wave(0), c.bg);
  } else if (edge === "slope") g.f(`M0,${y - 90}L${W},${y + 20}${under}`, c.bg);
  else if (edge === "hill") g.f(`M0,${y + 20}Q${W / 2},${y - 80} ${W},${y + 20}${under}`, c.bg);
  else if (edge === "steps") g.f(`M0,${y + 20}${Array.from({ length: 6 }, (_, i) => `L${(i * W) / 6},${y + 20 - i * 18}L${((i + 1) * W) / 6},${y + 20 - i * 18}`).join("")}${under}`, c.bg);
  else {
    g.box(0, y, W, H - y, c.bg);
    if (edge === "tape") g.box(0, y, W, 16, c.accent);
    if (edge === "net") {
      times(28, (i) => g.s(`M${(i * W) / 27},${y - 92}L${(i * W) / 27},${y}`, WHITE, 3, 0.75));
      times(3, (i) => g.s(`M0,${y - 66 + i * 26}L${W},${y - 66 + i * 26}`, WHITE, 3, 0.75));
      g.box(0, y - 104, W, 22, WHITE);
    }
  }
  return out;
}
