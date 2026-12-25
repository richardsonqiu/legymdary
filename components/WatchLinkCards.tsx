"use client";

import { formatPretty, type WatchLinkPrompt } from "@legymdary/shared";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { WatchIcon } from "@/components/icons";
import { Button, Card } from "@/components/ui";
import { useAct } from "@/components/social/useAct";
import { startWorkoutForActivity } from "@/lib/actions";
import { watchLinkAction } from "@/lib/social-actions";
import { cn } from "@/lib/utils";

/** After a sync: "Was this your Push day?" for each watch activity without exercises. */
export function WatchLinkCards({ prompts }: { prompts: WatchLinkPrompt[] }) {
  if (!prompts.length) return null;
  return (
    <div className="space-y-3">
      {prompts.map((p) => (
        <Ask key={p.activity.activityId} p={p} />
      ))}
    </div>
  );
}

function Ask({ p: { activity: a, candidates } }: { p: WatchLinkPrompt }) {
  const router = useRouter();
  const { act, pending, error } = useAct();
  const [pick, setPick] = useState(candidates[0]?.id ?? null);
  const facts = [formatPretty(a.date), a.time, a.minutes ? `${a.minutes} min` : null, a.kcal ? `${a.kcal} kcal` : null].filter(Boolean).join(" · ");
  const log = () =>
    act(
      async () => {
        const r = await startWorkoutForActivity(a.activityId);
        return "error" in r ? r : { ok: true as const };
      },
      () => router.push("/log"),
    );
  const one = candidates.length === 1 ? candidates[0] : null;
  return (
    <Card className="space-y-3.5">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-300/15 text-teal-200">
          <WatchIcon className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <p className="font-semibold leading-snug">{one ? `Was this your ${one.name}?` : candidates.length ? "Which workout was this?" : "What did you do in this workout?"}</p>
          <p className="mt-0.5 text-sm text-zinc-400">
            Your watch recorded {a.name}. <span className="tabular-nums">{facts}</span>
          </p>
        </div>
      </div>
      {candidates.length > 0 && (
        <div role={one ? undefined : "radiogroup"} aria-label="Logged workouts" className="space-y-1.5">
          {candidates.map((c) => (
            <button
              key={c.id}
              type="button"
              role={one ? undefined : "radio"}
              aria-checked={one ? undefined : pick === c.id}
              onClick={() => setPick(c.id)}
              className={cn("flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-left text-sm", !one && pick === c.id ? "border-teal-300 bg-teal-300/10" : "border-zinc-800")}
            >
              <span className="min-w-0 truncate font-medium">{c.name}</span>
              <span className="shrink-0 text-xs tabular-nums text-zinc-500">{[c.time, `${c.exercises} exercise${c.exercises === 1 ? "" : "s"}`, `${c.sets} set${c.sets === 1 ? "" : "s"}`].filter(Boolean).join(" · ")}</span>
            </button>
          ))}
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        {pick != null ? (
          <>
            <Button size="sm" disabled={pending} onClick={() => act(() => watchLinkAction({ action: "link", activityId: a.activityId, workoutId: pick }))}>
              Yes, link them
            </Button>
            <Button size="sm" variant="secondary" disabled={pending} onClick={log}>
              No, log it separately
            </Button>
          </>
        ) : (
          <Button size="sm" disabled={pending} onClick={log}>
            Add exercises
          </Button>
        )}
        <Button size="sm" variant="ghost" disabled={pending} onClick={() => act(() => watchLinkAction({ action: "dismiss", activityId: a.activityId }))}>
          Not now
        </Button>
      </div>
      {error && <p className="text-sm text-amber-300">{error}</p>}
    </Card>
  );
}
