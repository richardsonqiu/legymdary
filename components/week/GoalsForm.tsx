"use client";

import { GOALS, type WeekGoals } from "@legymdary/shared";
import { useState } from "react";
import { Button, Card } from "@/components/ui";
import { saveWeekGoalsAction } from "@/lib/social-actions";
import { useAct } from "@/components/social/useAct";

/** Days a week for each goal. */
export function GoalsForm({ start, first }: { start: WeekGoals; first: boolean }) {
  const [g, setG] = useState(start);
  const [saved, setSaved] = useState(false);
  const { act, pending, error } = useAct();
  return (
    <div className="space-y-4">
      <Card className="divide-y divide-zinc-800/70 py-1">
        {GOALS.map((x) => {
          const step = (d: number) => {
            setSaved(false);
            setG({ ...g, [x.key]: Math.max(x.min, Math.min(x.max, g[x.key] + d)) });
          };
          return (
            <div key={x.key} className="flex items-center gap-4 py-4" role="group" aria-label={x.label}>
              <div className="min-w-0 flex-1">
                <p className="font-medium">{x.label}</p>
                <p className="text-xs text-zinc-500">{x.what}.</p>
              </div>
              <div className="flex items-center gap-1">
                <Button variant="secondary" size="icon" aria-label="One day less" disabled={g[x.key] <= x.min} onClick={() => step(-1)}>
                  −
                </Button>
                <span className="w-14 text-center" aria-live="polite">
                  <span className="block text-xl font-semibold tabular-nums leading-tight">{g[x.key]}</span>
                  <span className="block text-[11px] text-zinc-500">days</span>
                </span>
                <Button variant="secondary" size="icon" aria-label="One day more" disabled={g[x.key] >= x.max} onClick={() => step(1)}>
                  +
                </Button>
              </div>
            </div>
          );
        })}
      </Card>
      {error && <p className="text-sm text-amber-300">{error}</p>}
      <Button size="lg" className="w-full" disabled={pending} onClick={() => act(() => saveWeekGoalsAction(g), () => setSaved(true))}>
        {pending ? "Saving…" : saved ? "Saved" : "Save goals"}
      </Button>
      <p className="text-center text-xs text-zinc-500">{first ? "Your first choice counts from this week." : "Changes start on Monday, so this week stays fair."}</p>
    </div>
  );
}
