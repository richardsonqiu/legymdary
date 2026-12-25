"use client";

import { stickerGesture, type Place, type ShareDesign, type ShareLayout, type Spot } from "@legymdary/shared";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

type Props = {
  layout: ShareLayout;
  design: ShareDesign;
  picked: string | null;
  /** The background photo can be moved now. */
  background: boolean;
  onPick: (id: string | null) => void;
  onPlace: (id: string, to: Place) => void;
  onBackground: (to: Pick<ShareDesign, "zoom" | "panX" | "panY">) => void;
  onSwipe: (by: 1 | -1) => void;
};

/** Handles over your images and texts. Drag to move, pull a corner or pinch to resize, turn two fingers to tilt; arrow keys and + - on a keyboard. */
export function StickerLayer(props: Props) {
  const { layout, design, picked, background, onPick, onPlace } = props;
  const el = useRef<HTMLDivElement>(null);
  const live = useRef(props);
  useEffect(() => {
    live.current = props;
  });
  useEffect(() => {
    const surface = el.current!;
    const fingers = new Map<number, PointerEvent>();
    const scale = () => live.current.layout.w / surface.getBoundingClientRect().width;
    const at = (e: PointerEvent) => {
      const r = surface.getBoundingClientRect();
      return { x: (e.clientX - r.left) * scale(), y: (e.clientY - r.top) * scale() };
    };
    const points = () => [...fingers.values()].map(at);
    const g = stickerGesture(() => ({ ...live.current, scale: scale() }), {
      pick: (id) => live.current.onPick(id),
      item: (id, to: Spot) => live.current.onPlace(id, to),
      background: (to) => live.current.onBackground(to),
      swipe: (by) => live.current.onSwipe(by),
    });
    const down = (e: PointerEvent) => {
      if (e.button || (!fingers.size && !g.wants(at(e)))) return;
      surface.setPointerCapture(e.pointerId);
      fingers.set(e.pointerId, e);
      g.down(points());
    };
    const move = (e: PointerEvent) => {
      if (!fingers.has(e.pointerId)) return;
      fingers.set(e.pointerId, e);
      g.move(points());
    };
    const up = (e: PointerEvent) => {
      if (fingers.delete(e.pointerId)) g.down(points());
    };
    surface.addEventListener("pointerdown", down);
    surface.addEventListener("pointermove", move);
    surface.addEventListener("pointerup", up);
    surface.addEventListener("pointercancel", up);
    return () => {
      surface.removeEventListener("pointerdown", down);
      surface.removeEventListener("pointermove", move);
      surface.removeEventListener("pointerup", up);
      surface.removeEventListener("pointercancel", up);
    };
  }, []);

  return (
    <div ref={el} className={cn("absolute inset-0", (picked || background) && "touch-none", background && "cursor-grab active:cursor-grabbing")}>
      {layout.boxes.map((b) => {
        const n = design.images.findIndex((x) => x.id === b.id);
        const item = n >= 0 ? design.images[n] : design.texts.find((x) => x.id === b.id)!;
        const on = picked === b.id;
        return (
          <button
            key={b.id}
            type="button"
            aria-label={"text" in item ? `Edit text: ${item.text}` : `Edit image ${n + 1}`}
            className={cn("absolute cursor-move touch-none", on && "outline-2 outline-[#fff] [box-shadow:0_0_0_3px_rgba(0,0,0,0.35)]")}
            style={{ left: `${(b.x / layout.w) * 100}%`, top: `${(b.y / layout.h) * 100}%`, width: `${(b.w / layout.w) * 100}%`, height: `${(b.h / layout.h) * 100}%`, rotate: b.tilt ? `${b.tilt}deg` : undefined }}
            onClick={() => onPick(b.id)}
            onKeyDown={(e) => {
              const [x, y] = [(b.x + b.w / 2) / layout.w, (b.y + b.h / 2) / layout.h];
              const to: Place | undefined = { ArrowLeft: { x: x - 0.02 }, ArrowRight: { x: x + 0.02 }, ArrowUp: { y: y - 0.02 }, ArrowDown: { y: y + 0.02 }, "+": { size: item.size * 1.08 }, "=": { size: item.size * 1.08 }, "-": { size: item.size / 1.08 } }[e.key];
              if (!to) return;
              e.preventDefault();
              e.stopPropagation();
              onPlace(b.id, { x, y, ...to });
            }}
          >
            {on &&
              ["-left-2 -top-2 cursor-nwse-resize", "-right-2 -top-2 cursor-nesw-resize", "-bottom-2 -left-2 cursor-nesw-resize", "-bottom-2 -right-2 cursor-nwse-resize"].map((c) => (
                <span key={c} aria-hidden data-corner className={cn("absolute h-4 w-4 rounded-full border border-[rgba(0,0,0,0.4)] bg-[#fff] shadow", c)} />
              ))}
          </button>
        );
      })}
    </div>
  );
}
