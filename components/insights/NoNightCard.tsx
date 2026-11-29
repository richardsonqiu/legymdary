import Link from "next/link";
import { formatPretty, noNightMessage } from "@legymdary/shared";
import { WatchIcon } from "@/components/icons";

/** Shown instead of Readiness and Last night when the day has no night of sleep. */
export function NoNightCard(props: Parameters<typeof noNightMessage>[0]) {
  const m = noNightMessage(props);
  return (
    <div className="flex gap-3 rounded-3xl border border-dashed border-zinc-700 px-4 py-4">
      <WatchIcon className="mt-0.5 h-5 w-5 shrink-0 text-zinc-500" />
      <div className="min-w-0 space-y-1">
        <p className="font-medium">{m.title}</p>
        <p className="text-sm text-zinc-400">{m.body}</p>
        <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1 text-sm">
          {m.lastNight && (
            <Link href={`/insights?date=${m.lastNight}`} className="font-medium text-teal-200">
              Last recorded night: {formatPretty(m.lastNight)} →
            </Link>
          )}
          {!props.sources.length && (
            <Link href="/connect" className="font-medium text-teal-200">
              Connect a device →
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
