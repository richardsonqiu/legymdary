import type { SharedWorkout } from "@legymdary/shared";
import Link from "next/link";
import { Card } from "@/components/ui";
import { LikeButton } from "./LikeButton";

export function SharedWorkoutCard({ w, rank }: { w: SharedWorkout; rank?: number }) {
  const muscles = [...new Set(w.exercises.map((e) => e.muscleGroup))].slice(0, 3).join(", ");
  return (
    <Card className="flex items-start gap-3">
      {rank != null && <span className="w-7 shrink-0 pt-0.5 text-2xl font-semibold tabular-nums leading-none text-zinc-600">{rank}</span>}
      <Link href={`/social/workouts/${w.id}`} transitionTypes={["nav-forward"]} className="press min-w-0 flex-1">
        <span className="block font-semibold leading-snug">{w.title}</span>
        <span className="mt-0.5 block text-xs text-zinc-500">
          by {w.mine ? "you" : w.author.name} · {w.exercises.length} exercise{w.exercises.length === 1 ? "" : "s"} · {muscles}
        </span>
        <span className="mt-2 block text-sm leading-snug text-zinc-400">
          {w.exercises.slice(0, 3).map((e) => e.name).join(", ")}
          {w.exercises.length > 3 ? ` + ${w.exercises.length - 3}` : ""}
        </span>
      </Link>
      <LikeButton on={w.liked} count={w.likes} target={{ workoutId: w.id }} />
    </Card>
  );
}
