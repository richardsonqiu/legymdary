import { IMAGE_SIZE, TEXT_SIZE, type ShareDesign, type ShareLayout } from "./layout";

/**
 * Moving your own images and text with fingers or a mouse, the same on web and phone:
 * drag to move, pull a corner to resize, two fingers anywhere to resize and turn.
 * Points are in pixels of the finished image.
 */
export type Point = { x: number; y: number };
export type Box = ShareLayout["boxes"][number];
/** Middle (0 to 1), size (ShareImage or ShareText `size`) and degrees. */
export type Spot = { x: number; y: number; size: number; tilt: number };

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const middle = (b: Box): Point => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });
/** A point as the box sees it, with its tilt taken out: from its middle. */
function inside(b: Box, p: Point): Point {
  const m = middle(b);
  const a = (-b.tilt * Math.PI) / 180;
  const [dx, dy] = [p.x - m.x, p.y - m.y];
  return { x: dx * Math.cos(a) - dy * Math.sin(a), y: dx * Math.sin(a) + dy * Math.cos(a) };
}

/** The topmost box under a finger; `slack` makes small ones easier to hit. */
export function hitBox(boxes: Box[], p: Point, slack = 0): string | null {
  const on = (b: Box, s: number) => {
    const q = inside(b, p);
    return Math.abs(q.x) <= b.w / 2 + s && Math.abs(q.y) <= b.h / 2 + s;
  };
  const top = [...boxes].reverse();
  return (top.find((b) => on(b, 0)) ?? top.find((b) => on(b, slack)))?.id ?? null;
}

/** Is a finger on one of the four corners? A small box keeps its middle free for dragging. */
export function hitCorner(b: Box, p: Point, reach: number): boolean {
  const q = inside(b, p);
  const [dx, dy] = [Math.abs(q.x) - b.w / 2, Math.abs(q.y) - b.h / 2];
  const inner = Math.min(reach, Math.min(b.w, b.h) * 0.3);
  return Math.hypot(dx, dy) <= reach && dx >= -inner && dy >= -inner;
}

/** Whole degrees from -180 to 180 that catch on straight. */
export function snapTilt(deg: number): number {
  const d = ((((deg + 180) % 360) + 360) % 360) - 180;
  const straight = Math.round(d / 90) * 90;
  const out = Math.round(Math.abs(d - straight) < 4 ? straight : d);
  return out === -180 ? 180 : out + 0;
}

/** Where something ends up when two fingers go from `a` to `b`: it follows them, grows with their distance and turns with them. */
export function pinch(from: Spot, a: [Point, Point], b: [Point, Point], W: number, H: number, size: { min: number; max: number }): Spot {
  const mid = ([p, q]: [Point, Point]) => ({ x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 });
  const far = ([p, q]: [Point, Point]) => Math.max(1, Math.hypot(q.x - p.x, q.y - p.y));
  const turn = ([p, q]: [Point, Point]) => (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI;
  const [m, n] = [mid(a), mid(b)];
  return {
    x: clamp(from.x + (n.x - m.x) / W, 0, 1),
    y: clamp(from.y + (n.y - m.y) / H, 0, 1),
    size: clamp((from.size * far(b)) / far(a), size.min, size.max),
    tilt: snapTilt(from.tilt + turn(b) - turn(a)),
  };
}

type Env = {
  layout: ShareLayout;
  design: ShareDesign;
  picked: string | null;
  /** Can the background photo be moved now? */
  background: boolean;
  /** Pixels of the finished image per point on the screen. */
  scale: number;
};
type Act = {
  pick: (id: string | null) => void;
  item: (id: string, to: Spot) => void;
  background: (to: Pick<ShareDesign, "zoom" | "panX" | "panY">) => void;
  /** A sideways swipe next to the picked item: 1 is the next design. */
  swipe: (by: 1 | -1) => void;
};
type Mode = "move" | "corner" | "pinch" | "beside" | "pan" | "zoom";

/** Feed it every finger on the picture: `down` when one is added or lifted, `move` when they move. `env` is read fresh each time. */
export function stickerGesture(env: () => Env, act: Act) {
  let mode: Mode | null = null;
  let id: string | null = null;
  let start: Point[] = [];
  let from: Spot = { x: 0, y: 0, size: 0, tilt: 0 };
  let photo = { zoom: 1, panX: 0, panY: 0 };
  let moved = false;
  let last: Point = { x: 0, y: 0 };

  const spotOf = (e: Env, item: string): Spot | null => {
    const b = e.layout.boxes.find((x) => x.id === item);
    const it = e.design.images.find((x) => x.id === item) ?? e.design.texts.find((x) => x.id === item);
    if (!b || !it) return null;
    const m = middle(b);
    return { x: m.x / e.layout.w, y: m.y / e.layout.h, size: it.size, tilt: it.tilt };
  };
  const limits = (e: Env) => (e.design.images.some((x) => x.id === id) ? IMAGE_SIZE : TEXT_SIZE);

  return {
    /** Should this touch be ours, or may it swipe the designs? */
    wants(p: Point): boolean {
      const e = env();
      return !!e.picked || e.background || !!hitBox(e.layout.boxes, p, 10 * e.scale);
    },
    down(points: Point[]) {
      const e = env();
      if (!points.length) {
        const dx = last.x - (start[0]?.x ?? last.x);
        if (mode === "beside") {
          act.pick(null);
          if (moved && Math.abs(dx) > 40 * e.scale) act.swipe(dx < 0 ? 1 : -1);
        }
        mode = null;
        id = null;
        moved = false;
        return;
      }
      if (!mode) {
        const p = points[0];
        const mine = e.layout.boxes.find((b) => b.id === e.picked);
        if (mine && hitCorner(mine, p, 22 * e.scale)) [mode, id] = ["corner", mine.id];
        else {
          id = hitBox(e.layout.boxes, p, 10 * e.scale);
          mode = id ? "move" : e.picked ? "beside" : "pan";
          if (id && id !== e.picked) act.pick(id);
        }
      }
      if (points.length > 1) {
        // Two fingers work on the picked item wherever they land.
        id ??= mode === "beside" ? e.picked : null;
        mode = id ? "pinch" : "zoom";
        moved = true;
      } else if (mode === "pinch") mode = "move";
      else if (mode === "zoom") mode = "pan";
      start = points.slice(0, 2);
      last = points[0];
      photo = { zoom: e.design.zoom, panX: e.design.panX, panY: e.design.panY };
      if (id) from = spotOf(e, id) ?? from;
    },
    move(points: Point[]) {
      if (!mode || !points.length) return;
      const e = env();
      const { w: W, h: H } = e.layout;
      const [p, s] = [points[0], start[0]];
      last = p;
      if (Math.hypot(p.x - s.x, p.y - s.y) > 4 * e.scale) moved = true;
      if (!moved) return;
      const [dx, dy] = [(p.x - s.x) / W, (p.y - s.y) / H];
      if (mode === "move" && id) act.item(id, { ...from, x: clamp(from.x + dx, 0, 1), y: clamp(from.y + dy, 0, 1) });
      else if (mode === "corner" && id) {
        const far = (q: Point) => Math.max(1, Math.hypot(q.x - from.x * W, q.y - from.y * H));
        const { min, max } = limits(e);
        act.item(id, { ...from, size: clamp((from.size * far(p)) / far(s), min, max) });
      } else if (mode === "pinch" && id && points[1] && start[1]) act.item(id, pinch(from, [s, start[1]], [p, points[1]], W, H, limits(e)));
      else if (mode === "pan" && e.background) act.background({ ...photo, panX: clamp(photo.panX - dx * 2.5, -1, 1), panY: clamp(photo.panY - dy * 2.5, -1, 1) });
      else if (mode === "zoom" && e.background && points[1] && start[1]) {
        const to = pinch({ x: 0.5, y: 0.5, size: photo.zoom, tilt: 0 }, [s, start[1]], [p, points[1]], W, H, { min: 1, max: 3 });
        act.background({ ...photo, zoom: to.size });
      }
    },
  };
}
