/**
 * The One Up logo, traced from the supplied wordmark artwork
 * (scripts/brand/oneup-wordmark.png, see trace-logo.py): a round "one" and a
 * slanted "up" that doubles as a percent sign, with the dot as its bottom ring.
 *
 * Units: 1000 per em, y down, baseline 0, x-height 548 (like text).
 * `ink` is one filled path (fill-rule evenodd); `dot` is a circle for the accent colour.
 */
import { readFileSync } from "node:fs";

const T = JSON.parse(readFileSync(new URL("./one-up-logo.json", import.meta.url), "utf8"));
const r1 = (n) => Math.round(n * 10) / 10;

export const LOGO = {
  ink: T.ink,
  dot: { cx: r1(T.dot.cx), cy: r1(T.dot.cy), r: r1(T.dot.r) },
  viewBox: T.viewBox.map(r1),
};
