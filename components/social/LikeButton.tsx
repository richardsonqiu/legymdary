"use client";

import { useState } from "react";
import { ThumbIcon } from "@/components/icons";
import { likeActivityAction, sharedWorkoutActionAction } from "@/lib/social-actions";
import { cn } from "@/lib/utils";
import { useAct } from "./useAct";

/** Thumbs up on a feed item or a shared workout. Shows at once, and goes back if it could not be saved. */
export function LikeButton({ on, count, target }: { on: boolean; count: number; target: { owner: string; key: string } | { workoutId: number } }) {
  const [v, setV] = useState({ on, count });
  const { act, pending } = useAct();
  function toggle() {
    const before = v;
    const next = !v.on;
    setV({ on: next, count: v.count + (next ? 1 : -1) });
    act(
      () => ("key" in target ? likeActivityAction(target.owner, target.key, next) : sharedWorkoutActionAction(target.workoutId, next ? "like" : "unlike")),
      undefined,
      () => setV(before),
    );
  }
  return (
    <button
      type="button"
      onClick={toggle}
      disabled={pending}
      aria-pressed={v.on}
      aria-label={`Thumbs up, ${v.count}`}
      className={cn("press inline-flex h-10 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium tabular-nums", v.on ? "border-transparent bg-citron text-carbon" : "border-zinc-700 text-zinc-300")}
    >
      <ThumbIcon filled={v.on} className="h-[18px] w-[18px]" /> {v.count}
    </button>
  );
}
