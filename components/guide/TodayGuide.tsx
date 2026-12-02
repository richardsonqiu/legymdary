"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { CheckIcon } from "@/components/icons";
import { Card } from "@/components/ui";
import { buildTodayGuide, todayStr, type GuideStep, type TodayGuideInput } from "@legymdary/shared";
import { cn } from "@/lib/utils";

const noop = () => () => {};

export type GuideInput = TodayGuideInput;

export function TodayGuide({ g }: { g: GuideInput }) {
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  if (!mounted) return <div className="h-72 animate-pulse rounded-3xl border border-zinc-800 bg-zinc-900/50" />;
  const view = buildTodayGuide(g, todayStr(), new Date().getHours());
  const doneCount = view.actions.filter((a) => a.done).length;

  return (
    <div className="space-y-3">
      <Onboarding steps={view.onboarding} />
      <Card className="space-y-5">
        <Step n={1} title="Now">
          <div className="grid grid-cols-2 gap-2">
            {view.now.map((x) => (
              <div key={x.label} className="rounded-2xl bg-white/[0.04] px-3 py-2.5">
                <div className="text-[11px] text-zinc-400">{x.label}</div>
                <div className={cn("mt-0.5 font-semibold tabular-nums", x.warn && "text-amber-200")}>{x.value}</div>
                {x.sub && <div className={cn("text-xs tabular-nums", x.warn ? "text-amber-200/80" : "text-zinc-400")}>{x.sub}</div>}
              </div>
            ))}
          </div>
        </Step>

        <Step n={2} title="Target">
          {view.target ? (
            <div className="space-y-2">
              <div>
                <div className="font-semibold">{view.target.text}</div>
                {view.target.detail && <div className="text-xs text-zinc-400">{view.target.detail}</div>}
              </div>
              {view.target.tiles.length > 0 && (
                <div className="grid grid-cols-3 gap-2 text-center">
                  {view.target.tiles.map((m) => (
                    <Mini key={m.label} label={m.label} value={m.value} />
                  ))}
                </div>
              )}
            </div>
          ) : (
            <Link href="/plan" className="text-sm font-medium text-amber-200 underline">
              Set a goal (takes a minute)
            </Link>
          )}
        </Step>

        <Step n={3} title={`Today · ${doneCount}/${view.actions.length} done`}>
          <ul className="space-y-1.5">
            {view.actions.map((a) => (
              <li key={a.key}>
                <Link
                  href={a.href}
                  className={cn(
                    "press flex items-center gap-3 rounded-xl border px-3 py-2.5",
                    a.done ? "border-emerald-500/30 bg-emerald-500/10" : "border-white/[0.07] bg-white/[0.03] hover:bg-white/[0.06]",
                  )}
                >
                  <span
                    className={cn(
                      "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border",
                      a.done ? "border-emerald-400 bg-emerald-400 text-zinc-950" : "border-zinc-600",
                    )}
                  >
                    {a.done && <CheckIcon className="h-3.5 w-3.5" />}
                  </span>
                  <span className={cn("text-sm font-medium", a.done && "text-emerald-200")}>{a.text}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Step>
      </Card>
    </div>
  );
}

function Mini({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-white/[0.04] px-2 py-2">
      <div className="text-[11px] text-zinc-400">{label}</div>
      <div className="text-sm font-semibold tabular-nums">{value}</div>
    </div>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3">
      <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-citron text-xs font-bold text-carbon">{n}</div>
      <div className="min-w-0 flex-1 space-y-2">
        <div className="text-sm font-semibold uppercase tracking-wide text-zinc-400">{title}</div>
        {children}
      </div>
    </div>
  );
}

function Onboarding({ steps }: { steps: GuideStep[] }) {
  const [hidden, setHidden] = useState(() => {
    try {
      return localStorage.getItem("legymdary.onboarding.hidden") === "1";
    } catch {
      return false;
    }
  });
  const done = steps.filter((s) => s.done).length;
  if (hidden || done === steps.length) return null;
  return (
    <Card className="space-y-3 border-sky-500/30 bg-sky-500/5">
      <div className="flex items-baseline justify-between">
        <div className="font-semibold">Getting started · {done}/{steps.length}</div>
        <button
          className="text-xs text-zinc-500 underline"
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
      <div className="h-1.5 overflow-hidden rounded-full bg-zinc-800">
        <div className="bar-fill h-full rounded-full bg-sky-400" style={{ width: `${(done / steps.length) * 100}%` }} />
      </div>
      <ul className="grid gap-1.5">
        {steps.map((s) => (
          <li key={s.text}>
            <Link href={s.href} className={cn("flex items-center gap-2 text-sm", s.done ? "text-zinc-500 line-through" : "text-zinc-200")}>
              <span className={cn("flex h-4 w-4 items-center justify-center rounded-full border text-[10px]", s.done ? "border-sky-400 bg-sky-400 text-zinc-950" : "border-zinc-600")}>
                {s.done ? "✓" : ""}
              </span>
              {s.text}
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}
