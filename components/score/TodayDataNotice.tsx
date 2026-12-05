"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { noNightMessage } from "@legymdary/shared";
import { WatchIcon } from "@/components/icons";
import { Button } from "@/components/ui";
import { syncGarminNow } from "@/lib/actions";

/**
 * Home, when a connected watch, ring or phone has no night for today: say that nothing is
 * here yet (never show yesterday's) and what to do next.
 */
export function TodayDataNotice({ today, sources, todaySynced }: { today: string; sources: string[]; todaySynced: boolean }) {
  const router = useRouter();
  const [syncing, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const m = noNightMessage({ date: today, today, lastNight: null, todaySynced, sources });
  const garmin = sources.includes("Garmin");
  const uploadOnly = !garmin && sources.includes("Apple Health");

  const sync = () =>
    start(async () => {
      const res = await syncGarminNow();
      setError(res.ok ? null : (res.error ?? "Sync failed."));
      router.refresh();
    });

  return (
    <div className="glass flex gap-3 rounded-3xl border border-dashed border-zinc-700 px-4 py-4" role="status">
      <WatchIcon className="mt-0.5 h-5 w-5 shrink-0 text-zinc-500" />
      <div className="min-w-0 space-y-1">
        <p className="font-medium">{m.title}</p>
        <p className="text-sm text-zinc-400">{m.body}</p>
        <div className="flex flex-wrap items-center gap-3 pt-1 text-sm">
          {garmin && (
            <Button size="sm" variant="secondary" onClick={sync} disabled={syncing}>
              {syncing ? "Syncing…" : "Sync Garmin now"}
            </Button>
          )}
          {uploadOnly && (
            <Link href="/apple-health" className="font-medium text-teal-200">
              Upload an export →
            </Link>
          )}
          {!garmin && !uploadOnly && (
            <Link href="/connect" className="font-medium text-teal-200">
              Connections →
            </Link>
          )}
        </div>
        {error && <p className="text-xs text-amber-300">{error}</p>}
      </div>
    </div>
  );
}
