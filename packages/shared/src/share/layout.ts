import type { ShareCard } from "../api/share";
import { LOGO } from "../logo";
import { FONT_METRICS } from "./metrics";

/**
 * Share images. Everything is laid out here into plain shapes with fixed
 * positions; the web paints them on a canvas and the phone in an <Svg>, so both
 * make the same picture. Sizes are in pixels of the finished image.
 */

export type ShareFont = keyof typeof FONT_METRICS;
export const SHARE_FONTS = Object.keys(FONT_METRICS) as ShareFont[];

export type ShareNode =
  | { t: "rect"; x: number; y: number; w: number; h: number; r?: number; fill: string; opacity?: number }
  | { t: "fade"; x: number; y: number; w: number; h: number; color: string; from: number; to: number }
  | { t: "circle"; cx: number; cy: number; r: number; fill?: string; stroke?: string; sw?: number; opacity?: number }
  | { t: "path"; d: string; fill: string; opacity?: number; x: number; y: number; scale: number }
  | { t: "text"; x: number; y: number; size: number; font: ShareFont; fill: string; text: string; opacity?: number }
  /** The imported photo, cropped to a (rounded) box; ix…ih place the whole picture. */
  | { t: "photo"; x: number; y: number; w: number; h: number; r: number; ix: number; iy: number; iw: number; ih: number };

export const SHARE_FORMATS = {
  story: { label: "Story / Reel", w: 1080, h: 1920, top: 210, bottom: 250 },
  feed: { label: "Feed", w: 1080, h: 1350, top: 84, bottom: 84 },
  square: { label: "Square", w: 1080, h: 1080, top: 76, bottom: 76 },
} as const;
export type ShareFormat = keyof typeof SHARE_FORMATS;

export const SHARE_TEMPLATES = {
  bold: { label: "Bold", hint: "One big number" },
  photo: { label: "Photo", hint: "Your photo, stats over it" },
  frame: { label: "Frame", hint: "Photo on top, stats below" },
  bento: { label: "Tiles", hint: "Every number in its own tile" },
  poster: { label: "Poster", hint: "Big headline" },
  receipt: { label: "Receipt", hint: "Printed and itemised" },
} as const;
export type ShareTemplate = keyof typeof SHARE_TEMPLATES;

type Palette = { label: string; bg: string; fg: string; muted: string; accent: string; /** Tiles and tracks, over bg. */ tile: string };
export const SHARE_PALETTES = {
  carbon: { label: "Carbon", bg: "#0e0f0c", fg: "#f5f6ef", muted: "#a3a698", accent: "#d4f04c", tile: "#1d1f19" },
  citron: { label: "Citron", bg: "#d4f04c", fg: "#141a05", muted: "#46521a", accent: "#141a05", tile: "#c3df3c" },
  paper: { label: "Paper", bg: "#f3efe6", fg: "#1c1a17", muted: "#6b6558", accent: "#c4484f", tile: "#e5dfd1" },
  ember: { label: "Ember", bg: "#f2683c", fg: "#1b1410", muted: "#4a2718", accent: "#fff3e6", tile: "#e2572b" },
  forest: { label: "Forest", bg: "#1f3a2b", fg: "#eef5d8", muted: "#b5c9a4", accent: "#c9f06b", tile: "#2b4a39" },
  sun: { label: "Sun", bg: "#f1c84b", fg: "#1d1708", muted: "#58480f", accent: "#a3260f", tile: "#e3b836" },
  indigo: { label: "Indigo", bg: "#27237a", fg: "#f1efff", muted: "#bdb8ee", accent: "#ff8fd0", tile: "#353092" },
  lagoon: { label: "Lagoon", bg: "#0f4b4f", fg: "#eafffb", muted: "#a5d9d2", accent: "#7ef0d9", tile: "#1a5e62" },
  night: { label: "Night", bg: "#0d1430", fg: "#eef1ff", muted: "#a7b0d8", accent: "#9fb4ff", tile: "#1a2348" },
} satisfies Record<string, Palette>;
export type SharePalette = keyof typeof SHARE_PALETTES;
export const isSharePalette = (v: string): v is SharePalette => v in SHARE_PALETTES;

type Type = { label: string; display: ShareFont; body: ShareFont; strong: ShareFont; upper: boolean; /** Space between display lines, em. */ lead: number };
export const SHARE_TYPES = {
  modern: { label: "Modern", display: "Geist-Bold", body: "Geist-Medium", strong: "Geist-Bold", upper: false, lead: 1.02 },
  impact: { label: "Impact", display: "Anton-Regular", body: "Geist-Medium", strong: "Geist-Bold", upper: true, lead: 1.14 },
  editorial: { label: "Editorial", display: "PlayfairDisplay-Black", body: "Geist-Medium", strong: "Geist-Bold", upper: false, lead: 1.06 },
  mono: { label: "Mono", display: "SpaceMono-Bold", body: "SpaceMono-Bold", strong: "SpaceMono-Bold", upper: false, lead: 1.1 },
} satisfies Record<string, Type>;
export type ShareType = keyof typeof SHARE_TYPES;

export type ShareDesign = {
  template: ShareTemplate;
  format: ShareFormat;
  palette: SharePalette;
  type: ShareType;
  /** Pixel size of the imported photo, or null. */
  photo: { w: number; h: number } | null;
  /** 1 fills the box, up to 3. */
  zoom: number;
  /** -1 to 1: which side of the photo shows when it is bigger than the box. */
  panX: number;
  panY: number;
  /** 0 to 0.9: how much the photo is darkened behind text. */
  dim: number;
  align: "left" | "center";
  /** Your own words; null keeps the card's. */
  title: string | null;
  caption: string | null;
  handle: string | null;
  showStats: boolean;
  showChart: boolean;
};

export const DEFAULT_DESIGN: ShareDesign = {
  template: "bold",
  format: "story",
  palette: "carbon",
  type: "modern",
  photo: null,
  zoom: 1,
  panX: 0,
  panY: 0,
  dim: 0.45,
  align: "left",
  title: null,
  caption: null,
  handle: null,
  showStats: true,
  showChart: true,
};

/** One-tap looks: a template with colours and type that suit it. */
export const SHARE_PRESETS: { key: string; label: string; set: Pick<ShareDesign, "template" | "type" | "align"> & { palette: SharePalette | null } }[] = [
  { key: "bold", label: "Bold", set: { template: "bold", type: "modern", palette: null, align: "left" } },
  { key: "photo", label: "Photo", set: { template: "photo", type: "modern", palette: "carbon", align: "left" } },
  { key: "poster", label: "Poster", set: { template: "poster", type: "impact", palette: "ember", align: "left" } },
  { key: "frame", label: "Frame", set: { template: "frame", type: "editorial", palette: "paper", align: "left" } },
  { key: "bento", label: "Tiles", set: { template: "bento", type: "modern", palette: "carbon", align: "left" } },
  { key: "receipt", label: "Receipt", set: { template: "receipt", type: "mono", palette: "citron", align: "left" } },
  { key: "cover", label: "Cover", set: { template: "photo", type: "editorial", palette: "night", align: "center" } },
  { key: "gym", label: "Gym poster", set: { template: "bold", type: "impact", palette: "citron", align: "left" } },
];

/* ---------------- Text ---------------- */

const WIDTHS = Object.fromEntries(
  SHARE_FONTS.map((f) => {
    const m = new Map<number, number>();
    for (const run of FONT_METRICS[f].runs) run.slice(1).forEach((w, i) => m.set(run[0] + i, w));
    return [f, m];
  }),
) as Record<ShareFont, Map<number, number>>;
const capOf = (f: ShareFont) => FONT_METRICS[f].cap / 1000;

/** Width of `s` in em. Letters the font lacks fall back to a system font, about 1 em for CJK and emoji. */
const em = (s: string, f: ShareFont) => {
  let n = 0;
  for (const c of s) {
    const p = c.codePointAt(0)!;
    n += WIDTHS[f].get(p) ?? (p >= 0x1100 ? 1050 : 620);
  }
  return n / 1000;
};

const chars = (s: string) => [...s];
function clipTo(s: string, f: ShareFont, size: number, w: number): string {
  if (em(s, f) * size <= w) return s;
  const cs = chars(s);
  while (cs.length > 1 && em(`${cs.join("")}…`, f) * size > w) cs.pop();
  return `${cs.join("").trimEnd()}…`;
}

/** Breaks text into lines no wider than `w`; a word longer than a line is split. */
function wrap(s: string, f: ShareFont, size: number, w: number): string[] {
  const out: string[] = [];
  let line = "";
  for (const word of s.replace(/\s+/g, " ").trim().split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (em(next, f) * size <= w) {
      line = next;
      continue;
    }
    if (line) out.push(line);
    line = word;
    while (em(line, f) * size > w && chars(line).length > 1) {
      const cs = chars(line);
      let n = cs.length;
      while (n > 1 && em(cs.slice(0, n).join(""), f) * size > w) n--;
      out.push(cs.slice(0, n).join(""));
      line = cs.slice(n).join("");
    }
  }
  if (line) out.push(line);
  return out;
}

/* ---------------- Blocks: things with a height, stacked top to bottom ---------------- */

type Block = { h: number; draw: (x: number, y: number) => ShareNode[] };
type Ink = { fg: string; muted: string; accent: string; tile: string; bg: string };
type Look = { ink: Ink; type: Type; w: number; align: "left" | "center" };

/** `y` is the top of the capital letters. */
function textAt(text: string, x: number, y: number, size: number, font: ShareFont, fill: string, o: { w?: number; align?: "left" | "center" | "right"; track?: number; opacity?: number } = {}): ShareNode[] {
  const track = (o.track ?? 0) * size;
  const width = em(text, font) * size + track * Math.max(0, chars(text).length - 1);
  const x0 = o.align === "center" ? x + ((o.w ?? 0) - width) / 2 : o.align === "right" ? x + (o.w ?? 0) - width : x;
  const base = { t: "text" as const, y: y + capOf(font) * size, size, font, fill, ...(o.opacity != null ? { opacity: o.opacity } : {}) };
  if (!track) return [{ ...base, x: x0, text }];
  // Letter by letter: a canvas and an SVG don't agree on letter spacing.
  let at = x0;
  return chars(text).flatMap((c) => {
    const node = { ...base, x: at, text: c };
    at += em(c, font) * size + track;
    return c === " " ? [] : [node];
  });
}

const label = (l: Look, text: string, size: number, fill: string): Block => {
  const t = text.toUpperCase();
  const f = l.type.strong;
  const track = f === "SpaceMono-Bold" ? 0.02 : 0.12;
  // Long labels shrink before they are cut.
  const wide = (s: number) => em(t, f) * s + track * s * (chars(t).length - 1);
  const s = Math.max(size * 0.7, Math.min(size, (size * l.w) / wide(size)));
  const shown = wide(s) > l.w ? clipTo(t, f, s * (1 + track * 1.6), l.w) : t;
  return { h: capOf(f) * s, draw: (x, y) => textAt(shown, x, y, s, f, fill, { w: l.w, align: l.align, track }) };
};

/** Display text at the biggest size that fits `lines` lines. */
const display = (l: Look, text: string, max: number, lines: number, fill: string): Block => {
  const f = l.type.display;
  const t = l.type.upper ? text.toUpperCase() : text;
  let size = max;
  let rows = wrap(t, f, size, l.w);
  const splits = (r: string[]) => r.some((x) => !` ${t.replace(/\s+/g, " ").trim()} `.includes(` ${x} `));
  while ((rows.length > lines || splits(rows)) && size > max * 0.42) {
    size *= 0.94;
    rows = wrap(t, f, size, l.w);
  }
  if (rows.length > lines) rows = [...rows.slice(0, lines - 1), clipTo(rows.slice(lines - 1).join(" "), f, size, l.w)];
  const step = size * l.type.lead;
  const tail = l.type.upper || !/[gjpqy,]/.test(rows[rows.length - 1] ?? "") ? 0 : size * 0.2;
  return { h: capOf(f) * size + step * (rows.length - 1) + tail, draw: (x, y) => rows.flatMap((r, i) => textAt(r, x, y + i * step, size, f, fill, { w: l.w, align: l.align })) };
};

/** A number with a smaller unit beside it, as wide as fits. */
const number = (l: Look, value: string, unit: string, max: number, fill: string, unitFill: string): Block => {
  const f = l.type.display;
  const u = l.type.upper ? unit.toUpperCase() : unit;
  const k = 0.3;
  const wide = em(value, f) + (u ? em(u, f) * k + 0.1 : 0);
  const size = Math.min(max, l.w / wide);
  const cap = capOf(f) * size;
  // Commas hang below the line, and so do some of Playfair's old-style digits.
  const tail = f === "PlayfairDisplay-Black" && /[345679,]/.test(value) ? 0.2 : value.includes(",") ? 0.12 : 0;
  return {
    h: cap + tail * size,
    draw: (x, y) => {
      const x0 = l.align === "center" ? x + (l.w - wide * size) / 2 : x;
      return [
        ...textAt(value, x0, y, size, f, fill),
        ...(u ? textAt(u, x0 + (em(value, f) + 0.1) * size, y + cap - capOf(f) * size * k, size * k, f, unitFill) : []),
      ];
    },
  };
};

const para = (l: Look, text: string, size: number, fill: string, max = 4): Block => {
  const f = l.type.body;
  let rows = wrap(text, f, size, l.w);
  if (rows.length > max) rows = [...rows.slice(0, max - 1), clipTo(rows.slice(max - 1).join(" "), f, size, l.w)];
  const step = size * 1.38;
  return { h: capOf(f) * size + step * (rows.length - 1) + size * 0.2, draw: (x, y) => rows.flatMap((r, i) => textAt(r, x, y + i * step, size, f, fill, { w: l.w, align: l.align })) };
};

/** Value over label, two or three to a row. */
const stats = (l: Look, items: { value: string; label: string }[], s: number): Block => {
  const cols = items.length === 4 ? 2 : Math.min(3, items.length);
  const gap = 36 * s;
  const cw = (l.w - gap * (cols - 1)) / cols;
  const f = l.type.display;
  const vs = 66 * s;
  // One size for all of them: the longest decides.
  const size = Math.min(vs, ...items.map((i) => cw / em(i.value, f)));
  const cap = capOf(f) * size;
  const ls = 26 * s;
  const rowH = cap + 20 * s + ls * 1.1;
  const rows = Math.ceil(items.length / cols);
  const rowGap = 42 * s;
  return {
    h: rows * rowH + (rows - 1) * rowGap,
    draw: (x, y) =>
      items.flatMap((it, i) => {
        const row = Math.floor(i / cols);
        const inRow = Math.min(cols, items.length - row * cols);
        const shift = l.align === "center" ? ((cols - inRow) * (cw + gap)) / 2 : 0;
        const cx = x + (i % cols) * (cw + gap) + shift;
        const cy = y + row * (rowH + rowGap);
        return [
          ...textAt(it.value, cx, cy, size, f, l.ink.fg, { w: cw, align: l.align }),
          ...textAt(clipTo(it.label, l.type.body, ls, cw), cx, cy + cap + 20 * s, ls, l.type.body, l.ink.muted, { w: cw, align: l.align }),
        ];
      }),
  };
};

const bars = (l: Look, card: ShareCard, h: number, s: number): Block => {
  const items = card.bars!;
  const max = Math.max(1, ...items.map((b) => b.value));
  const top = items.findIndex((b) => b.value === max);
  const gap = items.length > 8 ? 10 * s : 18 * s;
  const bw = (l.w - gap * (items.length - 1)) / items.length;
  const ls = Math.min(24 * s, bw * 0.5);
  const cap = capOf(l.type.body) * 24 * s;
  const head = card.barsLabel ? cap + 24 * s : 0;
  const room = h - head - ls - 18 * s;
  return {
    h,
    draw: (x, y) => [
      ...(head ? textAt(card.barsLabel, x, y, 24 * s, l.type.body, l.ink.muted, { w: l.w, align: l.align }) : []),
      ...items.flatMap((b, i) => {
        const bh = Math.max(bw * 0.22, (b.value / max) * room);
        const bx = x + i * (bw + gap);
        const by = y + head + room - bh;
        return [
          { t: "rect" as const, x: bx, y: by, w: bw, h: bh, r: Math.min(14 * s, bw / 4, bh / 2), fill: i === top && b.value > 0 ? l.ink.accent : l.ink.fg, ...(i === top && b.value > 0 ? {} : { opacity: 0.26 }) },
          ...textAt(chars(b.label).slice(0, 3).join(""), bx, y + head + room + 18 * s, ls, l.type.body, l.ink.muted, { w: bw, align: "center" }),
        ];
      }),
    ],
  };
};

/** A month as weeks of 7, a year as 53 columns. */
const grid = (l: Look, days: number[], s: number): Block => {
  const year = days.length > 62;
  const cols = year ? Math.ceil(days.length / 7) : days.length > 14 ? 10 : 7;
  const gap = year ? 4 : 12 * s;
  const cell = Math.min((l.w - gap * (cols - 1)) / cols, year ? 99 : 84 * s);
  const rows = year ? 7 : Math.ceil(days.length / cols);
  const w = cols * cell + (cols - 1) * gap;
  return {
    h: rows * cell + (rows - 1) * gap,
    draw: (x, y) => {
      const x0 = l.align === "center" ? x + (l.w - w) / 2 : x;
      return days.map((v, i) => {
        const c = year ? Math.floor(i / 7) : i % cols;
        const r = year ? i % 7 : Math.floor(i / cols);
        return { t: "rect" as const, x: x0 + c * (cell + gap), y: y + r * (cell + gap), w: cell, h: cell, r: cell * 0.24, fill: v >= 2 ? l.ink.accent : l.ink.fg, ...(v >= 2 ? {} : { opacity: v === 1 ? 0.42 : 0.13 }) };
      });
    },
  };
};

const list = (l: Look, items: { value: string; label: string }[], max: number, s: number): Block => {
  const shown = items.slice(0, max);
  const size = 33 * s;
  const f = l.type.strong;
  const step = size * 2.05;
  const more = items.length - shown.length;
  return {
    h: shown.length * step - (step - capOf(f) * size - 4) + (more > 0 ? step * 0.8 : 0),
    draw: (x, y) => [
      ...shown.flatMap((it, i) => {
        const cy = y + i * step;
        const vw = em(it.value, f) * size;
        return [
          ...textAt(clipTo(it.label, l.type.body, size, l.w - vw - 30 * s), x, cy, size, l.type.body, l.ink.fg),
          ...textAt(it.value, x, cy, size, f, l.ink.accent, { w: l.w, align: "right" }),
          ...(i < shown.length - 1 ? [{ t: "rect" as const, x, y: cy + capOf(f) * size + (step - capOf(f) * size) / 2, w: l.w, h: 2, fill: l.ink.fg, opacity: 0.16 }] : []),
        ];
      }),
      ...(more > 0 ? textAt(`+ ${more} more`, x, y + shown.length * step - step * 0.05, size * 0.85, l.type.body, l.ink.muted) : []),
    ],
  };
};

const space = (h: number): Block => ({ h, draw: () => [] });
const column = (blocks: Block[]) => ({
  h: blocks.reduce((n, b) => n + b.h, 0),
  draw: (x: number, y: number) => {
    let at = y;
    return blocks.flatMap((b) => {
      const nodes = b.draw(x, at);
      at += b.h;
      return nodes;
    });
  },
});
/** Puts `gap` between blocks. */
const spaced = (blocks: (Block | null)[], gap: number) => column(blocks.filter((b): b is Block => !!b).flatMap((b, i) => (i ? [space(gap), b] : [b])));

/** The first version that is not taller than `room`, from big and complete to small and short. */
function fit(room: number, make: (s: number, rows: number) => Block): Block {
  let best = make(1, 8);
  for (const rows of [8, 6, 5, 4, 3]) {
    for (const s of [1, 0.92, 0.85, 0.78]) {
      best = make(s, rows);
      if (best.h <= room) return best;
    }
  }
  for (const s of [0.7, 0.6, 0.5, 0.42]) {
    best = make(s, 3);
    if (best.h <= room) return best;
  }
  return best;
}

/* ---------------- Parts every template uses ---------------- */

function logo(x: number, y: number, h: number, ink: string, dot: string): { w: number; nodes: ShareNode[] } {
  const [, vy, vw, vh] = LOGO.viewBox;
  const scale = h / vh;
  const oy = y - vy * scale;
  return {
    w: vw * scale,
    nodes: [
      { t: "path", d: LOGO.ink, fill: ink, x, y: oy, scale },
      { t: "circle", cx: x + LOGO.dot.cx * scale, cy: oy + LOGO.dot.cy * scale, r: LOGO.dot.r * scale, fill: dot },
    ],
  };
}

const FOOT = 46;
/** Logo on the left, your handle on the right. */
function footer(d: ShareDesign, type: Type, ink: Ink, x: number, w: number, bottom: number): ShareNode[] {
  const y = bottom - FOOT;
  return [...logo(x, y, FOOT, ink.fg, ink.accent).nodes, ...(d.handle ? textAt(clipTo(`@${d.handle}`, type.strong, 30, w * 0.6), x, y + 16, 30, type.strong, ink.muted, { w, align: "right" }) : [])];
}

function photoIn(d: ShareDesign, x: number, y: number, w: number, h: number, r: number): ShareNode[] {
  if (!d.photo) return [];
  const k = Math.max(w / d.photo.w, h / d.photo.h) * Math.max(1, d.zoom);
  const [iw, ih] = [d.photo.w * k, d.photo.h * k];
  return [{ t: "photo", x, y, w, h, r, iw, ih, ix: x - ((iw - w) / 2) * (1 + d.panX), iy: y - ((ih - h) / 2) * (1 + d.panY) }];
}

/** A quiet pattern where a photo would go. */
function rings(cx: number, cy: number, r: number, color: string): ShareNode[] {
  return [1, 0.74, 0.5, 0.28].map((k) => ({ t: "circle" as const, cx, cy, r: r * k, stroke: color, sw: 3, opacity: 0.28 }));
}

const has = (card: ShareCard, d: ShareDesign) => ({
  title: (d.title ?? card.title).trim(),
  /** The big number, unless the headline already says it. */
  number: card.hero && !(d.title ?? card.title).includes(card.hero.value) ? card.hero : null,
  line: (d.caption ?? card.line ?? "").trim(),
  stats: d.showStats ? card.stats : [],
  bars: d.showChart && !!card.bars?.length,
  grid: d.showChart && !card.bars?.length && !!card.grid?.length,
  list: d.showStats && !!card.list?.length,
});

/** Chart, list, numbers and closing line, in that order. */
function details(l: Look, card: ShareCard, d: ShareDesign, s: number, rows: number, o: { chartH: number; line?: boolean }): (Block | null)[] {
  const c = has(card, d);
  return [
    c.bars ? bars(l, card, o.chartH * s, s) : c.grid ? grid(l, card.grid!, s) : null,
    c.list ? list(l, card.list!, rows, s) : null,
    c.stats.length ? stats(l, c.stats.slice(0, 6), s) : null,
    c.line && o.line !== false ? para(l, c.line, 34 * s, l.ink.muted, 3) : null,
  ];
}

/* ---------------- Templates ---------------- */

const PAD = 84;

/** Every shape of the image, back to front. */
export function layoutShareCard(card: ShareCard, d: ShareDesign): { w: number; h: number; nodes: ShareNode[] } {
  const f = SHARE_FORMATS[d.format];
  const { w: W, h: H } = f;
  const type = SHARE_TYPES[d.type];
  const p: Palette = SHARE_PALETTES[d.palette];
  const c = has(card, d);
  const top = f.top;
  const bottom = H - f.bottom;
  const inner = W - PAD * 2;
  const bg: ShareNode[] = [{ t: "rect", x: 0, y: 0, w: W, h: H, fill: p.bg }];
  // Over a photo text is always light, whatever the colours.
  const onPhoto: Ink = { fg: "#ffffff", muted: "rgba(255,255,255,0.78)", accent: p === SHARE_PALETTES.citron ? SHARE_PALETTES.carbon.accent : lightEnough(p.accent) ? p.accent : "#ffffff", tile: "rgba(0,0,0,0.42)", bg: "#000000" };
  const plain: Ink = p;
  const done = (nodes: ShareNode[]) => ({ w: W, h: H, nodes });

  if (d.template === "photo") {
    const ink = d.photo ? onPhoto : plain;
    const l: Look = { ink, type, w: inner, align: d.align };
    const back: ShareNode[] = d.photo
      ? [
          ...bg,
          ...photoIn(d, 0, 0, W, H, 0),
          { t: "rect", x: 0, y: 0, w: W, h: H, fill: "#000000", opacity: d.dim * 0.55 },
          { t: "fade", x: 0, y: H * 0.3, w: W, h: H * 0.7, color: "#000000", from: 0, to: Math.min(0.92, 0.35 + d.dim) },
        ]
      : [...bg, ...rings(W * 0.72, H * 0.26, W * 0.62, p.accent)];
    const room = bottom - top - FOOT - 56;
    const block = fit(d.format === "story" ? room * 0.72 : room * 0.92, (s, rows) =>
      spaced(
        [
          label(l, card.eyebrow, 30 * s, ink.accent),
          card.hero ? number(l, card.hero.value, card.hero.unit, 250 * s, ink.fg, ink.fg) : null,
          card.hero && !d.title ? para({ ...l, type: { ...type, body: type.strong } }, card.hero.label, 40 * s, ink.fg, 2) : display(l, c.title, 104 * s, 3, ink.fg),
          ...details(l, card, d, s, Math.min(rows, 4), { chartH: 230, line: d.caption != null }),
        ],
        38 * s,
      ),
    );
    return done([...back, ...block.draw(PAD, bottom - FOOT - 56 - block.h), ...footer(d, type, ink, PAD, inner, bottom)]);
  }

  if (d.template === "frame") {
    const l: Look = { ink: plain, type, w: inner, align: d.align };
    const boxTop = d.format === "story" ? 150 : f.top - 20;
    const end = bottom - FOOT - 56;
    const least = d.format === "story" ? 760 : d.format === "feed" ? 500 : 380;
    const block = fit(end - boxTop - least - 58, (s, rows) =>
      spaced(
        [
          label(l, card.eyebrow, 28 * s, p.accent),
          card.hero ? number(l, card.hero.value, card.hero.unit, 170 * s, p.fg, p.fg) : display(l, c.title, 92 * s, 2, p.fg),
          card.hero ? para(l, d.title ?? card.hero.label, 38 * s, p.muted, 2) : null,
          c.list ? list(l, card.list!, Math.min(rows, 3), s) : null,
          c.stats.length ? stats(l, c.stats.slice(0, 3), s) : null,
          d.caption ? para(l, d.caption, 34 * s, p.muted, 2) : null,
        ],
        34 * s,
      ),
    );
    // The photo takes whatever the words leave.
    const y0 = end - block.h;
    const boxH = y0 - 58 - boxTop;
    const box: ShareNode[] = d.photo
      ? photoIn(d, PAD, boxTop, inner, boxH, 44)
      : [{ t: "rect", x: PAD, y: boxTop, w: inner, h: boxH, r: 44, fill: p.tile }, ...rings(W / 2, boxTop + boxH / 2, Math.min(inner, boxH) * 0.42, p.accent)];
    return done([...bg, ...box, ...block.draw(PAD, y0), ...footer(d, type, plain, PAD, inner, bottom)]);
  }

  if (d.template === "bento") {
    const ink = d.photo ? onPhoto : plain;
    const pad = 56;
    const gap = 24;
    const iw = W - pad * 2;
    const in1 = 44;
    const tile = (x: number, y: number, w: number, h: number, fill: string = ink.tile): ShareNode => ({ t: "rect", x, y, w, h, r: 40, fill });
    const back: ShareNode[] = d.photo ? [...bg, ...photoIn(d, 0, 0, W, H, 0), { t: "rect", x: 0, y: 0, w: W, h: H, fill: "#000000", opacity: d.dim * 0.7 }] : bg;
    const l: Look = { ink, type, w: iw - in1 * 2, align: d.align };
    const nodes: ShareNode[] = [...back];
    const y = d.format === "story" ? 190 : 56;
    const end = bottom - (d.format === "story" ? 0 : -24) - FOOT - 36;
    const items = c.stats.slice(0, 4);
    const statCols = items.length === 4 ? 2 : Math.max(1, items.length);
    const statRows = Math.ceil(items.length / statCols);
    const statH = d.format === "square" ? 140 : 172;
    const chart = c.bars || c.grid || c.list;
    const free = end - y - (items.length ? statRows * (statH + gap) : 0);
    const heroH = chart ? free * (d.format === "square" ? 0.5 : 0.46) - gap / 2 : free;
    // The headline tile wears the accent colour.
    const hInk: Ink = { ...ink, fg: contrast(ink.accent), muted: contrast(ink.accent), accent: contrast(ink.accent) };
    const hl: Look = { ...l, ink: hInk };
    const hero = fit(heroH - in1 * 2, (s) =>
      spaced(
        [
          label(hl, card.eyebrow, 27 * s, hInk.fg),
          card.hero ? number(hl, card.hero.value, card.hero.unit, 230 * s, hInk.fg, hInk.fg) : display(hl, c.title, 116 * s, 3, hInk.fg),
          card.hero ? para(hl, d.title ?? card.hero.label, 36 * s, hInk.fg, 2) : null,
          !chart && c.line ? para(hl, c.line, 32 * s, hInk.fg, 3) : null,
        ],
        36 * s,
      ),
    );
    nodes.push(tile(pad, y, iw, heroH, ink.accent), ...hero.draw(pad + in1, y + (heroH - hero.h) / 2));
    let at = y + heroH + gap;
    if (chart) {
      const ch = free - heroH - gap;
      const room = ch - in1 * 2;
      const inside = c.bars ? bars(l, card, room, 1) : fit(room, (s, rows) => (c.list ? list(l, card.list!, rows, s) : grid({ ...l, align: "center" }, card.grid!, s)));
      nodes.push(tile(pad, at, iw, ch), ...inside.draw(pad + in1, at + (ch - inside.h) / 2));
      at += ch + gap;
    }
    const cw = (iw - gap * (statCols - 1)) / statCols;
    items.forEach((it, i) => {
      const x = pad + (i % statCols) * (cw + gap);
      const ty = at + Math.floor(i / statCols) * (statH + gap);
      const one = stats({ ...l, w: cw - 56 }, [it], statH / 172);
      nodes.push(tile(x, ty, cw, statH), ...one.draw(x + 28, ty + (statH - one.h) / 2));
    });
    return done([...nodes, ...footer(d, type, ink, pad + 8, iw - 16, bottom + (d.format === "story" ? 0 : 24))]);
  }

  if (d.template === "poster") {
    const ink = d.photo ? onPhoto : plain;
    const l: Look = { ink, type, w: inner, align: d.align };
    const m = 40;
    const back: ShareNode[] = d.photo ? [...bg, ...photoIn(d, 0, 0, W, H, 0), { t: "rect", x: 0, y: 0, w: W, h: H, fill: "#000000", opacity: d.dim }] : bg;
    const frame: ShareNode[] = [
      { t: "rect", x: m, y: m, w: W - m * 2, h: 6, fill: ink.fg },
      { t: "rect", x: m, y: H - m - 6, w: W - m * 2, h: 6, fill: ink.fg },
      { t: "rect", x: m, y: m, w: 6, h: H - m * 2, fill: ink.fg },
      { t: "rect", x: W - m - 6, y: m, w: 6, h: H - m * 2, fill: ink.fg },
    ];
    const y0 = Math.max(top, 110);
    const foot = Math.min(bottom, H - 104);
    const room = foot - FOOT - 60 - y0;
    const head = fit(room * 0.55, (s) =>
      spaced([label(l, card.eyebrow, 32 * s, ink.fg), display(l, c.title, 210 * s, 4, ink.fg)], 52 * s),
    );
    const low = fit(room - head.h - 50, (s, rows) =>
      spaced(
        [
          c.number ? { h: 8, draw: (x, y) => [{ t: "rect", x, y, w: l.w, h: 8, fill: ink.accent }] } : null,
          c.number ? number(l, c.number.value, c.number.unit, 190 * s, ink.accent, ink.accent) : null,
          card.hero ? para(l, card.hero.label, 38 * s, ink.fg, 2) : null,
          ...details(l, card, d, s, rows, { chartH: 270, line: true }),
        ],
        38 * s,
      ),
    );
    return done([...back, ...frame, ...head.draw(PAD, y0), ...low.draw(PAD, foot - FOOT - 60 - low.h), ...footer(d, type, ink, PAD, inner, foot)]);
  }

  if (d.template === "receipt") {
    const paper: Ink = { fg: "#17150f", muted: "#6d685c", accent: "#17150f", tile: "#ece7da", bg: "#fbf8ef" };
    const w = 800;
    const x = (W - w) / 2;
    const in1 = 60;
    const l: Look = { ink: paper, type, w: w - in1 * 2, align: "left" };
    const mid: Look = { ...l, align: "center" };
    const dash = (): Block => ({ h: 4, draw: (dx, y) => Array.from({ length: 28 }, (_, i) => ({ t: "rect" as const, x: dx + (i * l.w) / 28, y, w: l.w / 28 - 10, h: 3, fill: paper.fg, opacity: 0.55 })) });
    const line = (it: { value: string; label: string }, s: number): Block => {
      const size = 32 * s;
      const vw = em(it.value, type.strong) * size;
      return { h: capOf(type.strong) * size, draw: (dx, y) => [...textAt(clipTo(it.label, type.body, size, l.w - vw - 24), dx, y, size, type.body, paper.fg), ...textAt(it.value, dx, y, size, type.strong, paper.fg, { w: l.w, align: "right" })] };
    };
    const code = (s: number): Block => ({
      h: 90 * s,
      draw: (dx, y) => {
        // Bars from the title, so the same card always prints the same code.
        const seed = [...card.id, ...card.title].map((ch) => ch.codePointAt(0)!);
        let at = 0;
        const out: ShareNode[] = [];
        for (let i = 0; at < l.w - 12; i++) {
          const bw = 3 + (seed[i % seed.length] + i * 7) % 9;
          if (i % 2 === 0) out.push({ t: "rect", x: dx + at, y, w: Math.min(bw, l.w - at), h: 90 * s, fill: paper.fg });
          at += bw;
        }
        return out;
      },
    });
    const max = (d.format === "story" ? H - 300 : H - 110) - in1 * 2;
    const block = fit(max, (s, rows) =>
      spaced(
        [
          { h: 58 * s, draw: (dx, y) => logo(dx + (l.w - (LOGO.viewBox[2] / LOGO.viewBox[3]) * 58 * s) / 2, y, 58 * s, paper.fg, "#a9c61f").nodes },
          label(mid, card.eyebrow, 24 * s, paper.muted),
          display(mid, c.title, 74 * s, 3, paper.fg),
          dash(),
          c.number ? number(mid, c.number.value, c.number.unit, 150 * s, paper.fg, paper.fg) : null,
          card.hero ? para(mid, card.hero.label, 30 * s, paper.muted, 2) : null,
          c.bars ? bars(l, card, 210 * s, s) : c.grid ? grid(mid, card.grid!, s * 0.8) : null,
          ...(c.list ? card.list!.slice(0, rows).map((it) => line(it, s)) : []),
          ...((c.list || c.bars || card.hero) && c.stats.length ? [dash()] : []),
          ...c.stats.map((it) => line({ value: it.value, label: it.label.replace(/^\w/, (ch) => ch.toUpperCase()) }, s)),
          dash(),
          c.line ? para(mid, c.line, 28 * s, paper.muted, 2) : null,
          code(s),
          d.handle ? label(mid, `@${d.handle}`, 24 * s, paper.muted) : null,
        ],
        32 * s,
      ),
    );
    const h = block.h + in1 * 2;
    const y = (H - h) / 2;
    const teeth = 25;
    const tw = w / teeth;
    const zig = (up: boolean) => {
      const y1 = up ? y : y + h;
      const y2 = up ? y - 18 : y + h + 18;
      return `M${x} ${y1}${Array.from({ length: teeth }, (_, i) => `L${x + (i + 0.5) * tw} ${y2}L${x + (i + 1) * tw} ${y1}`).join("")}Z`;
    };
    return done([
      ...bg,
      ...photoIn(d, 0, 0, W, H, 0),
      ...(d.photo ? [{ t: "rect" as const, x: 0, y: 0, w: W, h: H, fill: "#000000", opacity: d.dim * 0.6 }] : rings(W * 0.85, H * 0.12, W * 0.6, p.fg)),
      { t: "rect", x, y, w, h, fill: paper.bg },
      { t: "path", d: zig(true), fill: paper.bg, x: 0, y: 0, scale: 1 },
      { t: "path", d: zig(false), fill: paper.bg, x: 0, y: 0, scale: 1 },
      ...block.draw(x + in1, y + in1),
    ]);
  }

  // Bold
  const ink = d.photo ? onPhoto : plain;
  const l: Look = { ink, type, w: inner, align: d.align };
  const back: ShareNode[] = d.photo
    ? [...bg, ...photoIn(d, 0, 0, W, H, 0), { t: "rect", x: 0, y: 0, w: W, h: H, fill: "#000000", opacity: d.dim }]
    : [...bg, { t: "circle", cx: W + 40, cy: 40, r: W * 0.46, fill: p.tile }];
  const room = bottom - top - FOOT - 60;
  const head = fit(room * 0.62, (s) =>
    spaced(
      [
        label(l, card.eyebrow, 32 * s, ink.accent),
        card.hero ? number(l, card.hero.value, card.hero.unit, 400 * s, ink.fg, ink.accent) : display(l, c.title, 170 * s, 4, ink.fg),
        card.hero ? display(l, d.title ?? card.hero.label, 72 * s, 3, ink.fg) : null,
      ],
      50 * s,
    ),
  );
  const low = fit(room - head.h - 60, (s, rows) => spaced(details(l, card, d, s, rows, { chartH: 300 }), 50 * s));
  return done([...back, ...head.draw(PAD, top), ...low.draw(PAD, bottom - FOOT - 60 - low.h), ...footer(d, type, ink, PAD, inner, bottom)]);
}

const luma = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
};
const lightEnough = (hex: string) => luma(hex) > 0.55;
/** Black or white, whichever reads on `hex`. */
const contrast = (hex: string) => (luma(hex) > 0.48 ? "#12140c" : "#ffffff");

/** The starting look for a card: its own colours, and the photo template once there is a photo. */
export const designFor = (card: ShareCard, base: ShareDesign = DEFAULT_DESIGN): ShareDesign => ({ ...base, palette: isSharePalette(card.palette) ? card.palette : base.palette });
