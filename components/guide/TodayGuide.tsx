"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { BadgeArt } from "@/components/badges/BadgeArt";
import { CheckIcon, ChevronRightIcon } from "@/components/icons";
import { Card } from "@/components/ui";
import { badgeById, buildTodayGuide, todayStr, type GuideStep, type TodayGuideInput } from "@legymdary/shared";
import { cn } from "@/lib/utils";

const noop = () => () => {};

export type GuideInput = TodayGuideInput;

/** What is left to do today, and how much was eaten. */
export function TodayGuide({ g }: { g: GuideInput }) {
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  if (!mounted) return <div className="h-48 animate-pulse rounded-3xl border border-zinc-800 bg-zinc-900/50" />;
  const view = buildTodayGuide(g, todayStr(), new Date().getHours());
  const done = view.actions.filter((a) => a.done).length;
  const eaten = view.now.find((x) => x.label === "Eaten today");
  return (
    <Card className="space-y-3">
      <div>
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="font-semibold">Today</h2>
          <span className="text-xs tabular-nums text-zinc-500">
            {done} of {view.actions.length} done
          </span>
        </div>
        {eaten && (
          <p className="text-xs tabular-nums text-zinc-500">
            {eaten.value} {eaten.sub}
          </p>
        )}
      </div>
      <ul className="divide-y divide-zinc-800/70">
        {view.actions.map((a) => (
          <li key={a.key}>
            <Link href={a.href} transitionTypes={["nav-forward"]} className="press flex min-h-12 items-center gap-3 text-sm">
              <span className={cn("flex h-6 w-6 shrink-0 items-center justify-center rounded-full", a.done ? "bg-citron text-carbon" : "border border-zinc-600")}>{a.done && <CheckIcon className="h-3.5 w-3.5" strokeWidth={3} />}</span>
              <span className={cn("flex-1", a.done ? "text-zinc-500" : "font-medium")}>
                {a.text}
                {a.done && <span className="sr-only">, done</span>}
              </span>
              {!a.done && <ChevronRightIcon className="h-4 w-4 shrink-0 text-zinc-600" />}
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}

/** The way into the club: the welcome badge, then the first workout, meal and goal week. Gone once all are done or hidden. */
export function FirstSteps({ g }: { g: GuideInput }) {
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  return mounted ? <Steps steps={buildTodayGuide(g, todayStr(), 12).onboarding} /> : null;
}

function Steps({ steps }: { steps: GuideStep[] }) {
  const [hidden, setHidden] = useState(() => {
    try {
      return localStorage.getItem("legymdary.onboarding.hidden") === "1";
    } catch {
      return false;
    }
  });
  const done = steps.filter((s) => s.done).length;
  if (hidden || done === steps.length) return null;
  const next = steps.find((s) => !s.done);
  return (
    <Card className="space-y-4">
      <div className="flex items-center gap-3">
        <BadgeArt badge={badgeById("club-1")!} className="h-14 w-14 shrink-0" />
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold">Your first steps in the Club</h2>
          <p className="text-xs tabular-nums text-zinc-500">
            {done} of {steps.length} done
          </p>
        </div>
        <button
          type="button"
          className="self-start text-xs text-zinc-500 underline"
          onClick={() => {
            try {
              localStorage.setItem("legymdary.onboarding.hidden", "1");
            } catch {
              /* ignore */
            }
            setHidden(true);
          }}
        >
          Hide
        </button>
      </div>
      <ol>
        {steps.map((s, i) => (
          <li key={s.text}>
            <Link href={s.href} transitionTypes={["nav-forward"]} className="press relative flex min-h-11 items-center gap-3 text-sm">
              {i < steps.length - 1 && <span aria-hidden className={cn("absolute left-[11px] top-[calc(50%+12px)] h-5 w-0.5", s.done ? "bg-citron" : "bg-zinc-800")} />}
              <span className={cn("flex h-6 w-6 shrink-0 items-center justify-center rounded-full", s.done ? "bg-citron text-carbon" : s === next ? "border-2 border-teal-300" : "border border-zinc-700")}>{s.done && <CheckIcon className="h-3.5 w-3.5" strokeWidth={3} />}</span>
              <span className={cn("flex-1", s.done ? "text-zinc-500" : s === next ? "font-semibold" : "text-zinc-300")}>
                {s.text}
                {s.done && <span className="sr-only">, done</span>}
              </span>
              {s === next && <ChevronRightIcon className="h-4 w-4 shrink-0 text-zinc-600" />}
            </Link>
          </li>
        ))}
      </ol>
    </Card>
  );
}
