import { LOGO } from "./logo";
import { SHARE_PALETTES, textAt, capOf, type ShareNode, type SharePalette } from "./share/layout";

/** Badges: families with tiers. Totals only (never days in a row), so nothing earned is ever lost. */
type Family = {
  key: string;
  label: string;
  /** "{n}" is the tier's number. */
  how: string;
  unit: string;
  palette: SharePalette;
  /** Points of the outline and how deep they are. */
  shape: [points: number, depth: number];
  /** 24 x 24 line icon. */
  icon: string[];
  tiers: [value: number, title: string][];
};

export const BADGE_FAMILIES = [
  { key: "club", label: "One Up Club", how: "Your first badge, for joining One Up", unit: "", palette: "carbon", shape: [18, 0.04], icon: ["M5 17.500 3.500 8l4.800 3.600L12 5.500l3.700 6.100L20.500 8 19 17.500H5Z"], tiers: [[1, "Welcome to the Club"]] },
  { key: "move", label: "Move goal", how: "Hit your weekly move goal in {n} weeks", unit: "weeks", palette: "citron", shape: [12, 0.05], icon: ["M6.5 6.5v11M3.5 9v6M17.5 6.5v11M20.5 9v6M6.5 12h11"], tiers: [[1, "First goal week"], [4, "A month of moving"], [12, "One season"], [26, "Half a year"], [52, "Year-rounder"]] },
  { key: "food", label: "Food goal", how: "Hit your weekly food logging goal in {n} weeks", unit: "weeks", palette: "lagoon", shape: [8, 0.07], icon: ["M7 3v7a2 2 0 0 0 2 2v9M11 3v7a2 2 0 0 1-2 2M9 3v6M17 21V3c-2 1.5-3 4-3 7v3h3"], tiers: [[1, "First full log"], [4, "Regular at the table"], [12, "Food diarist"], [26, "Nothing off the books"], [52, "The archivist"]] },
  { key: "balance", label: "Budget goal", how: "Hit your weekly calorie budget goal in {n} weeks", unit: "weeks", palette: "forest", shape: [4, 0.09], icon: ["M12 3v18M7 21h10M4 7h16M4 7l-2 6a3 3 0 0 0 4 0L4 7ZM20 7l-2 6a3 3 0 0 0 4 0L20 7Z"], tiers: [[1, "Balanced week"], [4, "Steady hand"], [12, "Even keel"], [26, "Tightrope walker"]] },
  { key: "perfect", label: "All three", how: "Hit all three weekly goals in the same week, {n} times", unit: "weeks", palette: "sun", shape: [10, 0.11], icon: ["m12 3 2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8l-5.4 2.9 1.1-6.1L3.2 9.4l6.1-.8L12 3Z"], tiers: [[1, "Hat-trick"], [4, "Four hat-tricks"], [12, "Clean sheet"], [26, "Untouchable"]] },
  { key: "run", label: "Goal weeks in a row", how: "Hit your move goal {n} weeks in a row. A rest week can cover one you miss", unit: "in a row", palette: "ember", shape: [6, 0.06], icon: ["M12 3c.5 3-2 4-2 7a2 2 0 0 0 4 0c0-.6-.2-1.1-.4-1.6C15.4 10 17 12 17 14.5a5 5 0 0 1-10 0C7 10.5 10 8 12 3Z"], tiers: [[4, "Warmed up"], [8, "On a roll"], [16, "Slow burner"], [26, "Eternal flame"], [52, "Still lit"]] },
  { key: "challenge", label: "Weekly challenge", how: "Finish {n} weekly challenges", unit: "done", palette: "indigo", shape: [16, 0.06], icon: ["M6 21V4M6 5h11l-2.5 4L17 13H6"], tiers: [[1, "Challenge accepted"], [5, "Game on"], [12, "Contender"], [26, "Never says no"]] },
  { key: "active", label: "Active days", how: "Move on {n} days in total", unit: "days", palette: "cobalt", shape: [24, 0.035], icon: ["M13 3 5 13.5h6L10 21l8-10.5h-6L13 3Z"], tiers: [[10, "Getting going"], [50, "Fifty days"], [100, "The hundred"], [250, "Part of the furniture"], [500, "Five hundred club"]] },
  { key: "lifted", label: "Total lifted", how: "Lift {n} tonnes in logged workouts", unit: "tonnes", palette: "carbon", shape: [6, 0.03], icon: ["M8.5 9a3.5 3.5 0 1 1 7 0M6 9h12l2 11H4L6 9Z"], tiers: [[10, "Two elephants"], [50, "Humpback"], [100, "Blue whale"], [500, "Jumbo jet"]] },
  { key: "foot", label: "On foot", how: "Run, walk or hike {n} km in total", unit: "km", palette: "flame", shape: [5, 0.08], icon: ["M4 15.5c4 0 5-7 8-7 1.5 2 4 3 7 3.500a2.5 2.5 0 0 1 2 2.500V17a1 1 0 0 1-1 1H4v-2.500ZM4 21h17"], tiers: [[10, "Out the door"], [42, "A marathon, in parts"], [100, "Hundred k"], [500, "Border to border"]] },
  { key: "photos", label: "Meals snapped", how: "Log {n} meals with a photo", unit: "photos", palette: "pink", shape: [4, 0.05], icon: ["M4 8.5A1.5 1.5 0 0 1 5.5 7h2l1.5-2.500h6L16.5 7h2A1.5 1.5 0 0 1 20 8.500v9a1.5 1.5 0 0 1-1.5 1.500h-13A1.5 1.5 0 0 1 4 17.500v-9Z", "M12 9.500a3.5 3.5 0 1 0 0 7a3.5 3.5 0 1 0 0-7"], tiers: [[10, "Camera eats first"], [50, "Food paparazzi"], [250, "Table for one lens"], [1000, "The cookbook"]] },
  { key: "rest", label: "Rest well", how: "Hit your move goal with two or more rest days, in {n} weeks", unit: "weeks", palette: "night", shape: [8, 0.03], icon: ["M20.5 14.500A8.5 8.5 0 0 1 9.5 3.500a8.5 8.5 0 1 0 11 11Z"], tiers: [[1, "Rest is training"], [12, "Smart recovery"], [26, "Long game"]] },
  { key: "sleep", label: "Good nights", how: "Sleep 7 hours or more on {n} nights", unit: "nights", palette: "paper", shape: [14, 0.045], icon: ["M3 18V6M3 14h18v4M21 14v-2a3 3 0 0 0-3-3h-7v5", "M7 10a1.5 1.5 0 1 0 0 3a1.5 1.5 0 1 0 0-3"], tiers: [[7, "Well rested"], [30, "Early to bed"], [100, "Deep sleeper"], [365, "A year of good nights"]] },
  { key: "crew", label: "Training partners", how: "Follow {n} people", unit: "people", palette: "lagoon", shape: [3, 0.07], icon: ["M9 4.500a3.5 3.5 0 1 0 0 7a3.5 3.5 0 1 0 0-7", "M2.5 20c.4-3.7 3-5.8 6.5-5.800s6.1 2.1 6.5 5.800M15.5 4.900a3.5 3.5 0 0 1 0 6.300M18 14.800c2 .8 3.2 2.6 3.5 5.2"], tiers: [[1, "Not alone"], [5, "The crew"], [20, "Whole gym"]] },
  { key: "thumbs", label: "Thumbs up", how: "Get {n} thumbs up from other people", unit: "thumbs up", palette: "ember", shape: [10, 0.05], icon: ["M7.5 10.5 11.3 3.200c1.5 0 2.5 1.1 2.5 2.500V9h4.700a2 2 0 0 1 2 2.300l-1.1 7a2 2 0 0 1-2 1.700H7.500v-9.500ZM7.5 20H4.500a1 1 0 0 1-1-1v-7.500a1 1 0 0 1 1-1h3"], tiers: [[1, "First thumbs up"], [10, "Crowd pleaser"], [50, "Local hero"], [200, "Household name"]] },
] as const satisfies readonly Family[];
export type BadgeFamily = (typeof BADGE_FAMILIES)[number]["key"];

export type Badge = { id: string; family: BadgeFamily; tier: number; value: number; title: string; how: string; palette: SharePalette };
export const BADGES: Badge[] = BADGE_FAMILIES.flatMap((f) =>
  (f.tiers as readonly (readonly [number, string])[]).map(([value, title], tier) => {
    const how = value === 1 ? f.how.replace("in {n} weeks", "once").replace(", {n} times", "").replace("{n} people", "someone").replace("{n} weekly challenges", "a weekly challenge").replace("{n} thumbs up", "a thumbs up") : f.how.replace("{n}", value.toLocaleString("en-US"));
    return { id: `${f.key}-${value}`, family: f.key, tier, value, title, how, palette: f.palette };
  }),
);
const BY_ID = new Map(BADGES.map((b) => [b.id, b]));
export const badgeById = (id: string): Badge | null => BY_ID.get(id) ?? null;

/** A closed wavy outline around (50, 50): 4 points is a soft square, 12 a bottle cap, 24 a coin. */
function outline(points: number, depth: number, r: number): string {
  const steps = 180;
  const at = (i: number) => {
    const a = (i / steps) * Math.PI * 2;
    const k = r * (1 - depth + depth * Math.cos(points * a));
    return `${(50 + k * Math.sin(a)).toFixed(2)} ${(50 - k * Math.cos(a)).toFixed(2)}`;
  };
  return `M${Array.from({ length: steps }, (_, i) => at(i)).join("L")}Z`;
}
const OUTER = new Map<string, [string, string]>();

/** A badge as shapes in a 100 x 100 box: the web draws an SVG, the phone uses ShareSvg, share images scale it up. */
export function badgeArt(b: Badge, earned = true): { w: number; h: number; nodes: ShareNode[] } {
  const f = BADGE_FAMILIES.find((x) => x.key === b.family)!;
  // Not earned yet: the same shape in grey.
  const p = earned ? SHARE_PALETTES[b.palette] : { bg: "#8d8d86", fg: "#4a4a45", accent: "#5c5c56" };
  if (!OUTER.has(f.key)) OUTER.set(f.key, [outline(f.shape[0], f.shape[1], 49), outline(f.shape[0], f.shape[1], 43)]);
  const [out, inn] = OUTER.get(f.key)!;
  const text = b.value.toLocaleString("en-US");
  const size = text.length <= 2 ? 34 : text.length === 3 ? 29 : 22;
  const cap = capOf("Geist-Bold") * size;
  const pips = b.tier + 1;
  // The club wears the logo instead of a number.
  const k = 62 / LOGO.viewBox[2];
  const mark: ShareNode[] = [
    { t: "path", d: LOGO.ink, fill: p.fg, x: 19, y: 57 + 5.5, scale: k },
    { t: "circle", cx: 19 + LOGO.dot.cx * k, cy: 62.5 + LOGO.dot.cy * k, r: LOGO.dot.r * k, fill: p.accent },
  ];
  return {
    w: 100,
    h: 100,
    nodes: [
      { t: "path", d: out, fill: p.bg, x: 0, y: 0, scale: 1 },
      { t: "path", d: inn, fill: "none", stroke: p.accent, sw: 1.6, x: 0, y: 0, scale: 1 },
      ...f.icon.map((d): ShareNode => ({ t: "path" as const, d, fill: "none", stroke: p.accent, sw: 1.9, x: 39.2, y: 16, scale: 0.9 })),
      ...(b.family === "club" ? mark : textAt(text, 0, 57 - cap / 2, size, "Geist-Bold", p.fg, { w: 100, align: "center" })),
      ...Array.from({ length: pips }, (_, i): ShareNode => ({ t: "circle", cx: 50 + (i - (pips - 1) / 2) * 6.5, cy: 79, r: 1.9, fill: p.accent })),
    ],
  };
}
