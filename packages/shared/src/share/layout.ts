import type { ShareCard } from "../api/share";
import { badgeArt, badgeById } from "../badges";
import { LOGO } from "../logo";
import { compareIcon, type Comparison } from "./compare";
import { FONT_METRICS } from "./metrics";
import { isSport, SPORTS, sportEdge, sportScene, type SportColors, type SportKey } from "./sports";

/**
 * Share images. Everything is laid out here into plain shapes with fixed
 * positions; the web paints them on a canvas and the phone in an <Svg>, so both
 * make the same picture. Sizes are in pixels of the finished image.
 */

export type ShareFont = keyof typeof FONT_METRICS;
export const SHARE_FONTS = Object.keys(FONT_METRICS) as ShareFont[];

/** Turned by some degrees around a point. */
type Turn = [deg: number, cx: number, cy: number];
export type ShareNode =
  | { t: "rect"; x: number; y: number; w: number; h: number; r?: number; fill: string; opacity?: number; turn?: Turn }
  | { t: "fade"; x: number; y: number; w: number; h: number; color: string; from: number; to: number }
  | { t: "circle"; cx: number; cy: number; r: number; fill?: string; stroke?: string; sw?: number; opacity?: number }
  | { t: "path"; d: string; fill: string; stroke?: string; /** In the path's own units. */ sw?: number; /** Line ends cut straight, not round. */ flat?: boolean; opacity?: number; x: number; y: number; scale: number; /** Side of the square it fills, in its own units, when not a badge's 100. */ box?: number }
  | { t: "text"; x: number; y: number; size: number; font: ShareFont; fill: string; text: string; opacity?: number; turn?: Turn }
  /** A picture cropped to a (rounded) box; ix…ih place the whole of it. `src` is the id of one of your images; without it, the background photo. */
  | { t: "photo"; x: number; y: number; w: number; h: number; r: number; ix: number; iy: number; iw: number; ih: number; src?: string; turn?: Turn };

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
  bands: { label: "Bands", hint: "A stripe of colour for every number" },
  echo: { label: "Echo", hint: "The number, over and over" },
  quiet: { label: "Quiet", hint: "Small stats, room for a photo and your own text" },
  sport: { label: "Sport", hint: "Drawn for your kind of workout" },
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
  cobalt: { label: "Cobalt", bg: "#1f3bff", fg: "#ffffff", muted: "#d3d9ff", accent: "#ffe14d", tile: "#3450ff" },
  flame: { label: "Flame", bg: "#ff4326", fg: "#1a0500", muted: "#5a1508", accent: "#fff1d6", tile: "#ff5b40" },
  pink: { label: "Pink", bg: "#ff8ad1", fg: "#2a0420", muted: "#6e2357", accent: "#5b00c9", tile: "#ff9fda" },
  night: { label: "Night", bg: "#0d1430", fg: "#eef1ff", muted: "#a7b0d8", accent: "#9fb4ff", tile: "#1a2348" },
} satisfies Record<string, Palette>;
export type SharePalette = keyof typeof SHARE_PALETTES;
export const isSharePalette = (v: string): v is SharePalette => v in SHARE_PALETTES;

type Type = { label: string; display: ShareFont; body: ShareFont; strong: ShareFont; upper: boolean; /** Space between display lines, em. */ lead: number };
export const SHARE_TYPES = {
  modern: { label: "Modern", display: "Geist-Bold", body: "Geist-Medium", strong: "Geist-Bold", upper: false, lead: 1.02 },
  impact: { label: "Impact", display: "Anton-Regular", body: "Geist-Medium", strong: "Geist-Bold", upper: true, lead: 1.14 },
  editorial: { label: "Editorial", display: "PlayfairDisplay-Black", body: "Geist-Medium", strong: "Geist-Bold", upper: false, lead: 1.06 },
  chunky: { label: "Chunky", display: "BowlbyOne-Regular", body: "Geist-Medium", strong: "Geist-Bold", upper: false, lead: 1.06 },
  hand: { label: "Handwritten", display: "Caveat-Bold", body: "Geist-Medium", strong: "Geist-Bold", upper: false, lead: 0.92 },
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
  /** Ticked items (shareOptions keys); null is the card's own choice. */
  show: string[] | null;
  /** The sport to draw instead of the workout's own. */
  sport: SportKey | null;
  /** In the sport's own colours, not `palette`. */
  sportColors: boolean;
  /** Your own images on top, like stickers in a story; under your text. */
  images: ShareImage[];
  /** Your own text on top, like in a story. */
  texts: ShareText[];
};

export type ShareText = {
  id: string;
  text: string;
  /** Middle of the text, 0 to 1 across and down. */
  x: number;
  y: number;
  /** Letter size in pixels of the finished image, 40 to 260. */
  size: number;
  type: ShareType;
  color: string;
  /** On a rounded block of `color` instead of plain letters. */
  block: boolean;
  /** Degrees. */
  tilt: number;
};
export type ShareImage = {
  id: string;
  /** Pixel size, for its proportions. */
  w: number;
  h: number;
  /** Middle of the image, 0 to 1 across and down. */
  x: number;
  y: number;
  /** Longest side as a share of the picture's width. */
  size: number;
  shape: ImageShape;
  /** Degrees. */
  tilt: number;
};
export const IMAGE_SHAPES = { rounded: "Rounded", print: "Print", circle: "Circle", plain: "Plain" } as const;
export type ImageShape = keyof typeof IMAGE_SHAPES;
export const IMAGE_SIZE = { min: 0.12, max: 2 } as const;
export const MAX_IMAGES = 6;
/** Where it goes is up to each design: see arrange. */
export const newImage = (id: string, size: { w: number; h: number }): ShareImage => ({ id, ...size, x: 0.5, y: 0.5, size: 0.46, shape: "rounded", tilt: 0 });
export const TEXT_COLORS = ["#ffffff", "#12140c", "#d4f04c", "#ffe14d", "#ff4326", "#ff8ad1", "#5b00c9", "#1f3bff", "#7ef0d9"];
export const TEXT_SIZE = { min: 40, max: 260 } as const;
export const newText = (id: string, n = 0): ShareText => ({ id, text: "Your text", x: 0.5, y: 0.36 + (n % 4) * 0.09, size: 96, type: "modern", color: "#ffffff", block: false, tilt: 0 });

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
  show: null,
  sport: null,
  sportColors: false,
  images: [],
  texts: [],
};

/** One-tap looks: a template with colours and type that suit it. */
export type SharePreset = { key: string; label: string; set: Pick<ShareDesign, "template" | "type" | "align"> & { palette: SharePalette | null; sportColors?: boolean } };
export const SHARE_PRESETS: SharePreset[] = [
  { key: "bands", label: "Bands", set: { template: "bands", type: "impact", palette: "flame", align: "left" } },
  { key: "bold", label: "Bold", set: { template: "bold", type: "modern", palette: null, align: "left" } },
  { key: "photo", label: "Photo", set: { template: "photo", type: "modern", palette: "carbon", align: "left" } },
  { key: "echo", label: "Echo", set: { template: "echo", type: "chunky", palette: "pink", align: "left" } },
  { key: "frame", label: "Frame", set: { template: "frame", type: "editorial", palette: "paper", align: "left" } },
  { key: "poster", label: "Poster", set: { template: "poster", type: "impact", palette: "cobalt", align: "left" } },
  { key: "bento", label: "Tiles", set: { template: "bento", type: "modern", palette: "carbon", align: "left" } },
  { key: "receipt", label: "Receipt", set: { template: "receipt", type: "mono", palette: "citron", align: "left" } },
  { key: "quiet", label: "Quiet", set: { template: "quiet", type: "modern", palette: "forest", align: "center" } },
  { key: "gym", label: "Gym poster", set: { template: "bold", type: "impact", palette: "citron", align: "left" } },
  { key: "scrapbook", label: "Scrapbook", set: { template: "frame", type: "hand", palette: "sun", align: "center" } },
  { key: "cover", label: "Cover", set: { template: "photo", type: "editorial", palette: "night", align: "center" } },
];

/** The sport a card is drawn for: your pick, else the workout's own. */
export const sportFor = (card: ShareCard, picked: SportKey | null): SportKey => picked ?? (isSport(card.sport) ? card.sport : "other");
/** The designs for a card: a workout starts with the one drawn for its sport. */
export function presetsFor(card: ShareCard, sport: SportKey | null = null): SharePreset[] {
  if (!card.sport) return SHARE_PRESETS;
  const s = SPORTS[sportFor(card, sport)];
  return [{ key: "sport", label: s.label, set: { template: "sport", type: s.type, palette: null, align: "left", sportColors: true } }, ...SHARE_PRESETS];
}
/** A design's own look, with the card's colours where it doesn't bring any. */
export const lookOf = (p: SharePreset, card: ShareCard) => ({ ...p.set, sportColors: !!p.set.sportColors, palette: p.set.palette ?? designFor(card).palette });

/* ---------------- Text ---------------- */

const WIDTHS = Object.fromEntries(
  SHARE_FONTS.map((f) => {
    const m = new Map<number, number>();
    for (const run of FONT_METRICS[f].runs) run.slice(1).forEach((w, i) => m.set(run[0] + i, w));
    return [f, m];
  }),
) as Record<ShareFont, Map<number, number>>;
export const capOf = (f: ShareFont) => FONT_METRICS[f].cap / 1000;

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
export function textAt(text: string, x: number, y: number, size: number, font: ShareFont, fill: string, o: { w?: number; align?: "left" | "center" | "right"; track?: number; opacity?: number } = {}): ShareNode[] {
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
  if (!items.length) return space(0);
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

/** The big number, or the badge in its place. */
const heroOf = (l: Look, card: ShareCard, max: number, fill: string, unitFill: string): Block => {
  const b = card.badge ? badgeById(card.badge) : null;
  if (!b) return number(l, card.hero!.value, card.hero!.unit, max, fill, unitFill);
  const size = Math.min(max * 1.75, l.w * 0.72);
  return { h: size, draw: (x, y) => scaled(badgeArt(b).nodes, l.align === "center" ? x + (l.w - size) / 2 : x, y, size / 100) };
};
/** Shapes from a small box, moved and scaled into the picture. */
function scaled(nodes: ShareNode[], x: number, y: number, k: number): ShareNode[] {
  return nodes.map((n) =>
    n.t === "path"
      ? { ...n, x: x + n.x * k, y: y + n.y * k, scale: n.scale * k }
      : n.t === "circle"
        ? { ...n, cx: x + n.cx * k, cy: y + n.cy * k, r: n.r * k, ...(n.sw ? { sw: n.sw * k } : {}) }
        : n.t === "text"
          ? { ...n, x: x + n.x * k, y: y + n.y * k, size: n.size * k }
          : n,
  );
}

/** What the big number counts, without a headline the picture already shows ("Leg Day: total lifted"). */
const countOf = (card: ShareCard) => {
  const at = card.title + ": ";
  const l = card.hero?.label ?? "";
  return l.startsWith(at) ? l.charAt(at.length).toUpperCase() + l.slice(at.length + 1) : l;
};

/** A quiet pattern where a photo would go. */
function rings(cx: number, cy: number, r: number, color: string): ShareNode[] {
  return [1, 0.74, 0.5, 0.28].map((k) => ({ t: "circle" as const, cx, cy, r: r * k, stroke: color, sw: 3, opacity: 0.28 }));
}

/** The most numbers one picture holds beside the big one. */
export const MAX_STATS = 6;
export type ShareOption = { key: string; label: string; value: string; /** Heading in the editor; none for what the picture starts with. */ group?: string; /** A whole sentence, with the size it is measured against under it. */ sentence?: boolean };
/** How many small numbers are ticked. */
export const statsTicked = (show: string[]) => show.filter((k) => /^s\d/.test(k)).length;
/** Options under their headings, in order. */
export function groupedOptions(options: ShareOption[]): { title: string | null; options: ShareOption[] }[] {
  const out = new Map<string | null, ShareOption[]>();
  for (const o of options) out.set(o.group ?? null, [...(out.get(o.group ?? null) ?? []), o]);
  return [...out].map(([title, list]) => ({ title, options: list }));
}
/** The most real-life comparisons on one picture. */
export const MAX_COMPARE = 2;
/** Whether ticking this one more would be too many. */
export const optionFull = (show: string[], key: string) =>
  !show.includes(key) && (/^s\d/.test(key) ? statsTicked(show) >= MAX_STATS : /^c\d/.test(key) && show.filter((k) => /^c\d/.test(k)).length >= MAX_COMPARE);
export const COMPARE_GROUP = "In real life";
/** Everything a card can say, for the editor's checklist, and what is ticked to begin with. */
export function shareOptions(card: ShareCard): { options: ShareOption[]; start: string[] } {
  const all: { value: string; label: string; group?: string }[] = [...card.stats, ...(card.more ?? [])];
  const stats = all.map((s, i) => ({ key: `s${i}`, label: s.label.replace(/^\w/, (c) => c.toUpperCase()), value: s.value, ...(s.group ? { group: s.group } : {}) }));
  const options: ShareOption[] = [
    ...(card.hero && !card.badge ? [{ key: "hero", label: "Big number", value: `${card.hero.value} ${card.hero.unit}`.trim() }] : []),
    ...stats.slice(0, card.stats.length),
    ...(card.compare ?? []).map((c, i) => ({ key: `c${i}`, label: c.text, value: c.note, group: COMPARE_GROUP, sentence: true })),
    ...stats.slice(card.stats.length),
    ...(card.list?.length ? [{ key: "list", label: "List", value: card.list.length === 1 ? card.list[0].label : `${card.list[0].label} and ${card.list.length - 1} more` }] : []),
    ...(card.bars?.length || card.grid?.length ? [{ key: "chart", label: "Chart", value: card.bars?.length ? card.barsLabel : "Your days" }] : []),
    ...(card.moreBars ? [{ key: "zones", label: "Chart", value: card.moreBars.label }] : []),
    ...(card.line ? [{ key: "line", label: "Closing line", value: card.line }] : []),
  ];
  return { options, start: options.map((o) => o.key).filter((k) => k !== "zones" && !/^c\d/.test(k) && !(k[0] === "s" && Number(k.slice(1)) >= card.stats.length)) };
}
/** The card with only the ticked items on it. */
function picked(card: ShareCard, show: string[] | null): ShareCard {
  if (!show) return { ...card, stats: card.stats.slice(0, MAX_STATS), compare: [] };
  const on = (k: string) => show.includes(k);
  return {
    ...card,
    hero: card.badge || on("hero") ? card.hero : null,
    stats: [...card.stats, ...(card.more ?? [])].filter((_, i) => on(`s${i}`)).slice(0, MAX_STATS),
    compare: card.compare?.filter((_, i) => on(`c${i}`)).slice(0, MAX_COMPARE),
    list: on("list") ? card.list : null,
    bars: on("zones") && card.moreBars ? card.moreBars.bars : on("chart") ? card.bars : null,
    barsLabel: on("zones") && card.moreBars ? card.moreBars.label : card.barsLabel,
    grid: on("chart") ? card.grid : null,
    line: on("line") ? card.line : null,
  };
}

const has = (card: ShareCard, d: ShareDesign) => ({
  title: (d.title ?? card.title).trim(),
  /** The big number, unless the headline already says it. */
  number: card.hero && (card.badge || !(d.title ?? card.title).includes(card.hero.value)) ? card.hero : null,
  line: (d.caption ?? card.line ?? "").trim(),
  stats: card.stats,
  bars: !!card.bars?.length,
  grid: !card.bars?.length && !!card.grid?.length,
  list: !!card.list?.length,
});

/** Comparisons under each other: a picture of the thing, then the sentence. */
function compared(l: Look, items: Comparison[] | undefined, s: number): Block | null {
  if (!items?.length) return null;
  const f = l.type.strong;
  const [icon, gap] = [76 * s, 24 * s];
  return spaced(
    items.map((it) => {
      const d = compareIcon(it.icon);
      const side = d ? icon + gap : 0;
      // A little smaller beats one word on a line of its own.
      const whole = (l.w - side) / em(it.text, f);
      const size = whole >= 36 * s * 0.82 ? Math.min(36 * s, whole * 0.999) : 36 * s;
      const [cap, step] = [capOf(f) * size, size * 1.28];
      let rows = wrap(it.text, f, size, l.w - side);
      if (rows.length > 3) rows = [...rows.slice(0, 2), clipTo(rows.slice(2).join(" "), f, size, l.w - side)];
      const words = cap + step * (rows.length - 1);
      const h = Math.max(d ? icon : 0, words + size * 0.2);
      const wide = side + Math.max(...rows.map((r) => em(r, f) * size));
      return {
        h,
        draw: (x, y) => {
          const x0 = l.align === "center" ? x + (l.w - wide) / 2 : x;
          return [
            ...(d ? [{ t: "path" as const, d, fill: l.ink.accent, x: x0, y: y + (h - icon) / 2, scale: icon / 24, box: 24 }] : []),
            ...rows.flatMap((r, i) => textAt(r, x0 + side, y + (h - words) / 2 + i * step, size, f, l.ink.fg)),
          ];
        },
      };
    }),
    26 * s,
  );
}

/** Comparisons, chart, list, numbers and closing line, in that order. */
function details(l: Look, card: ShareCard, d: ShareDesign, s: number, rows: number, o: { chartH: number; line?: boolean; compare?: boolean }): (Block | null)[] {
  const c = has(card, d);
  return [
    o.compare !== false ? compared(l, card.compare, s) : null,
    c.bars ? bars(l, card, o.chartH * s, s) : c.grid ? grid(l, card.grid!, s) : null,
    c.list ? list(l, card.list!, rows, s) : null,
    c.stats.length ? stats(l, c.stats.slice(0, 6), s) : null,
    c.line && o.line !== false ? para(l, c.line, 34 * s, l.ink.muted, 3) : null,
  ];
}

/* ---------------- Templates ---------------- */

const PAD = 84;

export type ShareLayout = { w: number; h: number; nodes: ShareNode[]; /** Where each of your images and texts landed, to grab it; back to front. */ boxes: { id: string; tilt: number; x: number; y: number; w: number; h: number }[] };

/** Every shape of the image, back to front. */
export function layoutShareCard(card: ShareCard, d: ShareDesign): ShareLayout {
  const base = template(picked(card, d.show), d);
  const own = d.texts.filter((t) => t.text.trim()).map((t) => textBlock(t, base.w, base.h));
  const pictures = d.images.map((i) => imageBlock(i, base.w, base.h));
  const top = [...pictures, ...own];
  return { ...base, nodes: [...base.nodes, ...top.flatMap((o) => o.nodes)], boxes: top.map((o) => o.box) };
}

/** What one design changes about your images and texts: where they are, how big, how tilted. The words and the pictures are the same on all. */
export type Place = Partial<Omit<ShareImage, "id" | "w" | "h">> & { /** Higher is further to the front. */ z?: number };
/** By image or text id. */
export type Places = Record<string, Place>;

/**
 * Puts your images and texts where this design has them. What you haven't moved
 * on it goes to the emptiest spot, so it doesn't cover the numbers.
 */
export function arrange(card: ShareCard, d: ShareDesign, places: Places = {}): ShareDesign {
  if (!d.images.length && !d.texts.length) return d;
  const { w: W, h: H, top, bottom } = SHARE_FORMATS[d.format];
  const images = d.images.map((i) => ({ ...i, ...places[i.id] }));
  const texts = d.texts.map((t) => {
    const p = places[t.id];
    return p ? { ...t, x: p.x ?? t.x, y: p.y ?? t.y, size: p.size ?? t.size, tilt: p.tilt ?? t.tilt } : t;
  });
  const set = (id: string) => places[id]?.x != null;
  if (![...images, ...texts].every((i) => set(i.id))) {
    const busy = obstacles(template(picked(card, d.show), d).nodes, W, H);
    if (d.template === "sport") {
      // The words stand together under the scene, so your images stay up there.
      const top = Math.min(...busy.map((r) => r.y)) - 20;
      busy.push({ x: 0, y: top, w: W, h: H - top });
    }
    const taken: Rect[] = [...images.filter((i) => set(i.id)).map((i) => imageBlock(i, W, H).box), ...texts.filter((t) => set(t.id)).map((t) => textBlock(t, W, H).box)];
    const room = { x: 84, y: top * 0.55, w: W - 168, h: H - (top + bottom) * 0.55 };
    for (const i of images) {
      if (set(i.id)) continue;
      const box = imageBlock({ ...i, tilt: 0 }, W, H).box;
      Object.assign(i, freeSpot(box, i.size, places[i.id]?.size ? [1] : [1.35, 1.1, 0.9, 0.72, 0.58, 0.46], busy, taken, room, W, H));
      taken.push(imageBlock(i, W, H).box);
    }
    for (const t of texts) {
      if (set(t.id)) continue;
      const { x, y } = freeSpot(textBlock({ ...t, tilt: 0 }, W, H).box, t.size, [1], busy, taken, room, W, H);
      Object.assign(t, { x, y });
      taken.push(textBlock(t, W, H).box);
    }
  }
  return { ...d, images: images.map((i, n) => ({ i, z: places[i.id]?.z ?? n - 1000 })).sort((a, b) => a.z - b.z).map((x) => x.i), texts };
}

/** `t` of the way from one colour to the other. */
const mix = (a: string, b: string, t: number) => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, "0")).join("")}`;

type Rect = { x: number; y: number; w: number; h: number };
/** What a design has worth reading: words, the logo, charts and the badge. */
function obstacles(nodes: ShareNode[], W: number, H: number): Rect[] {
  return nodes.flatMap((n): Rect[] => {
    if (n.t === "text") return (n.opacity ?? 1) < 0.5 ? [] : [{ x: n.x, y: n.y - n.size * 0.8, w: em(n.text, n.font) * n.size, h: n.size }];
    if (n.t === "rect") return n.w < W * 0.3 && n.h < H * 0.3 ? [n] : [];
    if (n.t !== "path") return [];
    if (n.d === LOGO.ink) return [{ x: n.x, y: n.y + LOGO.viewBox[1] * n.scale, w: LOGO.viewBox[2] * n.scale, h: LOGO.viewBox[3] * n.scale }];
    if (n.box) return [{ x: n.x, y: n.y, w: n.box * n.scale, h: n.box * n.scale }];
    // A badge's outline fills a box of 100.
    return n.scale > 1 ? [{ x: n.x, y: n.y, w: 100 * n.scale, h: 100 * n.scale }] : [];
  });
}
/** The best place for a box of this size: big, and over as little as possible. */
function freeSpot(box: Rect, size: number, scales: number[], busy: Rect[], taken: Rect[], room: Rect, W: number, H: number): { x: number; y: number; size: number } {
  const over = (list: Rect[], x: number, y: number, w: number, h: number) => list.reduce((n, o) => n + Math.max(0, Math.min(x + w, o.x + o.w) - Math.max(x, o.x)) * Math.max(0, Math.min(y + h, o.y + o.h) - Math.max(y, o.y)), 0);
  let best = { x: 0.5, y: 0.5, size, score: Infinity };
  for (const k of scales) {
    const [w, h] = [box.w * k, box.h * k];
    const [dx, dy] = [Math.max(0, room.w - w), Math.max(0, room.h - h)];
    for (let i = 0; i <= 6; i++)
      for (let j = 0; j <= 14; j++) {
        const [x, y] = [room.x + (dx * i) / 6, room.y + (dy * j) / 14];
        const score = (over(busy, x - 14, y - 14, w + 28, h + 28) * 14 + over(taken, x, y, w, h) * 5) / (w * h) - k * 0.35 + Math.abs(j / 14 - 0.4) * 0.05 + Math.abs(i / 6 - 0.5) * 0.06;
        if (score < best.score) best = { x: (x + w / 2) / W, y: (y + h / 2) / H, size: size * k, score };
      }
  }
  return { x: best.x, y: best.y, size: best.size };
}

/** One of your images in its shape. It may hang over the edge, but its middle stays inside. */
function imageBlock(i: ShareImage, W: number, H: number): { box: ShareLayout["boxes"][number]; nodes: ShareNode[] } {
  const long = i.size * W;
  const k = long / Math.max(i.w, i.h);
  const round = i.shape === "circle";
  // A circle shows the middle square.
  const [w, h] = round ? [long, long] : [i.w * k, i.h * k];
  const zoom = round ? long / Math.min(i.w, i.h) : k;
  const [iw, ih] = [i.w * zoom, i.h * zoom];
  const edge = i.shape === "print" ? long * 0.05 : 0;
  const foot = edge * 2.6;
  const [cx, cy] = [i.x * W, i.y * H];
  const box = { x: cx - w / 2 - edge, y: cy - (h + edge + foot) / 2, w: w + edge * 2, h: h + edge + foot };
  const [x, y] = [box.x + edge, box.y + edge];
  const turn: Turn | undefined = i.tilt ? [i.tilt, cx, cy] : undefined;
  return {
    box: { id: i.id, tilt: i.tilt, ...box },
    nodes: [
      ...(edge ? [{ t: "rect" as const, ...box, r: 6, fill: "#ffffff", turn }] : []),
      { t: "photo", src: i.id, x, y, w, h, r: round ? long / 2 : i.shape === "rounded" ? Math.min(w, h) * 0.08 : 0, iw, ih, ix: x - (iw - w) / 2, iy: y - (ih - h) / 2, turn },
    ],
  };
}

/** One of your texts: wrapped, centred on its spot and kept inside the picture. */
function textBlock(t: ShareText, W: number, H: number) {
  const type: Type = SHARE_TYPES[t.type];
  const f = type.display;
  const words = type.upper ? t.text.toUpperCase() : t.text;
  const pad = t.block ? t.size * 0.34 : 0;
  const max = W - 96 - pad * 2;
  // Never so big that one word has to break.
  const longest = Math.max(...words.split(/\s+/).map((w) => em(w, f)));
  const size = Math.max(TEXT_SIZE.min, Math.min(t.size, max / Math.max(0.1, longest)));
  const lines = words.split("\n").flatMap((p) => (p.trim() ? wrap(p, f, size, max) : [""]));
  const cap = capOf(f) * size;
  const step = Math.max(cap * 1.32, size * type.lead);
  const w = Math.max(...lines.map((x) => em(x, f) * size)) + pad * 2;
  const h = cap + step * (lines.length - 1) + pad * 2;
  const keep = (v: number, size0: number, room: number) => (size0 >= room - 72 ? (room - size0) / 2 : Math.max(36, Math.min(room - 36 - size0, v)));
  const x = keep(t.x * W - w / 2, w, W);
  const y = keep(t.y * H - h / 2, h, H);
  const turn: Turn | undefined = t.tilt ? [t.tilt, x + w / 2, y + h / 2] : undefined;
  return {
    box: { id: t.id, tilt: t.tilt, x, y, w, h },
    nodes: [
      ...(t.block ? [{ t: "rect" as const, x, y, w, h, r: Math.min(36, h * 0.24), fill: t.color, turn }] : []),
      ...lines.flatMap((line, i) => textAt(line, x + pad, y + pad + i * step, size, f, t.block ? contrast(t.color) : t.color, { w: w - pad * 2, align: "center" }).map((n) => ({ ...n, turn }))),
    ],
  };
}

function template(card: ShareCard, d: ShareDesign): { w: number; h: number; nodes: ShareNode[] } {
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
          card.hero ? heroOf(l, card, 250 * s, ink.fg, ink.fg) : null,
          card.hero && !d.title ? para({ ...l, type: { ...type, body: type.strong } }, card.hero.label, 40 * s, ink.fg, 2) : display(l, c.title, 104 * s, 3, ink.fg),
          ...details(l, card, d, s, Math.min(rows, 4), { chartH: 230, line: d.caption != null || !!d.show?.includes("line") }),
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
    // Without a photo, a badge is the picture.
    const framed = !!card.badge && !d.photo;
    const least = d.format === "story" ? 760 : d.format === "feed" ? 500 : 380;
    const block = fit(end - boxTop - least - 58, (s, rows) =>
      spaced(
        [
          label(l, card.eyebrow, 28 * s, p.accent),
          framed ? display(l, c.title, 92 * s, 2, p.fg) : card.hero ? heroOf(l, card, 170 * s, p.fg, p.fg) : display(l, c.title, 92 * s, 2, p.fg),
          card.hero && !framed ? para(l, d.title ?? card.hero.label, 38 * s, p.muted, 2) : null,
          compared(l, card.compare, s),
          c.list ? list(l, card.list!, Math.min(rows, 3), s) : null,
          c.stats.length ? stats(l, c.stats, s) : null,
          d.caption || d.show?.includes("line") ? para(l, c.line || " ", 34 * s, p.muted, 2) : null,
        ],
        34 * s,
      ),
    );
    // The photo takes whatever the words leave.
    const y0 = end - block.h;
    const boxH = y0 - 58 - boxTop;
    const box: ShareNode[] = d.photo
      ? photoIn(d, PAD, boxTop, inner, boxH, 44)
      : [
          { t: "rect", x: PAD, y: boxTop, w: inner, h: boxH, r: 44, fill: p.tile },
          ...(framed ? fit(boxH * 0.8, (s) => heroOf({ ...l, align: "center" }, card, 460 * s, p.fg, p.fg)).draw(PAD, boxTop + boxH * 0.1) : rings(W / 2, boxTop + boxH / 2, Math.min(inner, boxH) * 0.42, p.accent)),
        ];
    return done([...bg, ...box, ...block.draw(PAD, y0), ...footer(d, type, plain, PAD, inner, bottom)]);
  }

  if (d.template === "sport") {
    const key = sportFor(card, d.sport);
    const sport = SPORTS[key];
    const c0: SportColors = d.sportColors ? sport.c : { ground: mix(p.bg, p.accent, 0.4), line: mix(p.bg, p.accent, 0.68), a: p.accent, b: p.fg, bg: p.bg, fg: p.fg, accent: p.accent };
    const ink: Ink = d.sportColors ? { fg: c0.fg, muted: mix(c0.fg, c0.bg, 0.3), accent: c0.accent, tile: c0.ground, bg: c0.bg } : plain;
    const l: Look = { ink, type, w: inner, align: d.align };
    const end = bottom - FOOT - 56;
    const least = d.format === "story" ? 860 : d.format === "feed" ? 560 : 420;
    const block = fit(end - least - 84, (s, rows) =>
      spaced(
        [
          label(l, card.eyebrow, 30 * s, ink.accent),
          card.hero ? heroOf(l, card, 250 * s, ink.fg, ink.accent) : display(l, c.title, 130 * s, 2, ink.fg),
          card.hero ? para({ ...l, type: { ...type, body: type.strong } }, d.title ?? card.hero.label, 40 * s, ink.fg, 2) : null,
          ...details(l, card, d, s, Math.min(rows, 4), { chartH: 200, line: d.caption != null || !!d.show?.includes("line") }),
        ],
        36 * s,
      ),
    );
    const y0 = end - block.h;
    const edge = y0 - 84;
    return done([...(d.photo ? photoIn(d, 0, 0, W, edge + 60, 0) : []), ...sportScene(key, c0, W, edge, !!d.photo, d.sportColors ? null : [p.bg, p.accent, p.fg]), ...sportEdge(sport.edge, c0, W, H, edge), ...block.draw(PAD, y0), ...footer(d, type, ink, PAD, inner, bottom)]);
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
    const items = c.stats;
    const statCols = items.length === 4 ? 2 : Math.max(1, Math.min(3, items.length));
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
          card.hero ? heroOf(hl, card, 230 * s, hInk.fg, hInk.fg) : display(hl, c.title, 116 * s, 3, hInk.fg),
          card.hero ? para(hl, d.title ?? card.hero.label, 36 * s, hInk.fg, 2) : null,
          compared(hl, card.compare, s),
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
          c.number ? heroOf(l, card, 190 * s, ink.accent, ink.accent) : null,
          card.hero ? para(l, countOf(card), 38 * s, ink.fg, 2) : null,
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
          c.number ? heroOf(mid, card, 150 * s, paper.fg, paper.fg) : null,
          card.hero ? para(mid, countOf(card), 30 * s, paper.muted, 2) : null,
          compared(mid, card.compare, s * 0.86),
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

  if (d.template === "bands") {
    // One full-width stripe per number; the photo takes the place of the headline's.
    const rows = [...(card.hero ? [{ value: `${card.hero.value}${card.hero.unit ? ` ${card.hero.unit}` : ""}`, label: countOf(card), hero: true }] : []), ...c.stats.map((x) => ({ ...x, hero: false }))];
    const skins = [
      { bg: p.accent, fg: contrast(p.accent) },
      { bg: p.fg, fg: contrast(p.fg) },
      { bg: p.tile, fg: p.fg },
    ];
    const footH = FOOT + H - bottom + 40;
    const said = card.compare?.length ?? 0;
    const weight = (x: { hero: boolean }) => (x.hero ? (card.badge ? 3 : 2) : 1);
    const total = rows.reduce((n, x) => n + weight(x), 0) + (said ? 0.5 + said * 0.55 : 0);
    // Short on numbers: the headline fills the room.
    const headH = (H - footH) * (rows.length > 3 ? 0.3 : rows.length > 1 ? 0.4 : 0.55);
    const headTop = d.format === "story" ? top - 60 : 64;
    const l: Look = { ink: d.photo ? onPhoto : plain, type, w: inner, align: d.align };
    const head = fit(headH - headTop - 44, (s) => spaced([label(l, card.eyebrow, 30 * s, l.ink.accent), display(l, c.title, 150 * s, s < 0.6 ? 2 : 3, l.ink.fg)], 40 * s));
    const nodes: ShareNode[] = [...bg, ...(d.photo ? [...photoIn(d, 0, 0, W, headH, 0), { t: "rect" as const, x: 0, y: 0, w: W, h: headH, fill: "#000000", opacity: d.dim }] : []), ...head.draw(PAD, headH - 44 - head.h)];
    let at = headH;
    rows.forEach((x, i) => {
      const h = ((H - footH - headH) * weight(x)) / total;
      const skin = skins[i % skins.length];
      const bl: Look = { ...l, ink: { ...plain, fg: skin.fg, muted: skin.fg } };
      const inside = fit(h - 36, (s) => x.hero && card.badge ? heroOf(bl, card, 300 * s, skin.fg, skin.fg) : spaced([number(bl, x.value, "", (x.hero ? 260 : 130) * s, skin.fg, skin.fg), para(bl, x.label, 32 * Math.max(s, 0.8), skin.fg, 1)], 20 * s));
      nodes.push({ t: "rect", x: 0, y: at, w: W, h: h + 1, fill: skin.bg }, ...inside.draw(PAD, at + (h - inside.h) / 2));
      at += h;
    });
    if (said) {
      const h = H - footH - at;
      const skin = skins[rows.length % skins.length];
      const cl: Look = { ...l, ink: { ...plain, fg: skin.fg, accent: skin.fg } };
      const inside = fit(h - 36, (s) => compared(cl, card.compare, s)!);
      nodes.push({ t: "rect", x: 0, y: at, w: W, h: h + 1, fill: skin.bg }, ...inside.draw(PAD, at + (h - inside.h) / 2));
    }
    return done([...nodes, ...footer(d, type, plain, PAD, inner, bottom)]);
  }

  if (d.template === "echo") {
    const ink = d.photo ? onPhoto : plain;
    const l: Look = { ink, type, w: inner, align: d.align };
    const back: ShareNode[] = d.photo ? [...bg, ...photoIn(d, 0, 0, W, H, 0), { t: "rect", x: 0, y: 0, w: W, h: H, fill: "#000000", opacity: d.dim }] : bg;
    const foot = bottom - FOOT - 60;
    const low = fit((foot - top) * 0.42, (s, rows) =>
      spaced([display(l, d.title ?? card.hero?.label ?? card.eyebrow, 70 * s, 2, ink.fg), ...details(l, card, d, s, Math.min(rows, 4), { chartH: 230, line: d.caption != null || !!d.show?.includes("line") })], 38 * s),
    );
    const room = foot - low.h - 64 - top;
    if (card.badge) {
      const art = fit(room, (s) => heroOf(l, card, 460 * s, ink.fg, ink.fg));
      return done([...back, ...art.draw(PAD, top + (room - art.h) / 2), ...low.draw(PAD, foot - low.h), ...footer(d, type, ink, PAD, inner, bottom)]);
    }
    const word = card.hero ? `${card.hero.value}${card.hero.unit ? ` ${card.hero.unit}` : ""}` : c.title;
    const df = type.display;
    const shown = clipTo(type.upper ? word.toUpperCase() : word, df, 104, inner);
    const size = Math.min(inner / em(shown, df), room / 2.4 / capOf(df));
    const step = capOf(df) * size * 1.24;
    const n = Math.max(2, Math.floor((room - capOf(df) * size) / step) + 1);
    const y0 = top + room - capOf(df) * size - (n - 1) * step;
    const lines = Array.from({ length: n }, (_, i) => textAt(shown, PAD, y0 + i * step, size, df, i === n - 1 ? ink.fg : ink.accent, { w: inner, align: d.align, ...(i === n - 1 ? {} : { opacity: 0.2 + (0.5 * i) / n }) }));
    return done([...back, ...lines.flat(), ...low.draw(PAD, foot - low.h), ...footer(d, type, ink, PAD, inner, bottom)]);
  }

  if (d.template === "quiet") {
    const ink = d.photo ? onPhoto : plain;
    const l: Look = { ink, type, w: inner, align: d.align };
    const back: ShareNode[] = d.photo
      ? [...bg, ...photoIn(d, 0, 0, W, H, 0), { t: "fade", x: 0, y: H * 0.55, w: W, h: H * 0.45, color: "#000000", from: 0, to: Math.min(0.9, 0.3 + d.dim) }]
      : [...bg, ...rings(W / 2, H * 0.34, W * 0.44, p.accent)];
    const block = fit((bottom - top) * 0.46, (s, rows) =>
      spaced(
        [
          label(l, card.eyebrow, 26 * s, ink.accent),
          card.badge ? heroOf(l, card, 240 * s, ink.fg, ink.fg) : null,
          display(l, c.title, 78 * s, 2, ink.fg),
          stats(l, [...(c.number && !card.badge ? [{ value: `${c.number.value} ${c.number.unit}`.trim(), label: c.number.label === c.title ? "total" : countOf(card) }] : []), ...c.stats], 0.9 * s),
          compared(l, card.compare, 0.9 * s),
          c.list ? list(l, card.list!, Math.min(rows, 3), s * 0.9) : null,
          d.caption || d.show?.includes("line") ? para(l, c.line || " ", 32 * s, ink.muted, 2) : null,
        ].filter((b) => !b || b.h > 0),
        36 * s,
      ),
    );
    return done([...back, ...block.draw(PAD, bottom - FOOT - 56 - block.h), ...footer(d, type, ink, PAD, inner, bottom)]);
  }

  // Bold
  const ink = d.photo ? onPhoto : plain;
  const l: Look = { ink, type, w: inner, align: d.align };
  const back: ShareNode[] = d.photo
    ? [...bg, ...photoIn(d, 0, 0, W, H, 0), { t: "rect", x: 0, y: 0, w: W, h: H, fill: "#000000", opacity: d.dim }]
    : [...bg, { t: "circle", cx: W + 40, cy: 40, r: W * 0.46, fill: p.tile }];
  const room = bottom - top - FOOT - 60;
  const head = fit(room * (card.compare?.length ? 0.68 : 0.62), (s) =>
    spaced(
      [
        label(l, card.eyebrow, 32 * s, ink.accent),
        card.hero ? heroOf(l, card, 400 * s, ink.fg, ink.accent) : display(l, c.title, 170 * s, 4, ink.fg),
        card.hero ? display(l, d.title ?? card.hero.label, 72 * s, 3, ink.fg) : null,
        compared(l, card.compare, 1.1 * s),
      ],
      50 * s,
    ),
  );
  const low = fit(room - head.h - 60, (s, rows) => spaced(details(l, card, d, s, rows, { chartH: 300, compare: false }), 50 * s));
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
