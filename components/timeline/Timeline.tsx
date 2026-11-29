import Link from "next/link";
import { timelineClock, type TimelineEvent, type TimelineResponse } from "@legymdary/shared";
import {
  BedIcon,
  ClockIcon,
  DumbbellIcon,
  FlameIcon,
  ForkIcon,
  HeartIcon,
  MoonIcon,
  ScaleIcon,
  SunIcon,
  XIcon,
} from "@/components/icons";
import { BAND_DOT } from "@/components/meal/QualityParts";
import { cn } from "@/lib/utils";

type IconC = (p: { className?: string }) => React.ReactNode;

const KIND_ICON: Record<TimelineEvent["kind"], IconC> = {
  sleep: BedIcon,
  wake: SunIcon,
  meal: ForkIcon,
  skip: XIcon,
  workout: DumbbellIcon,
  activity: FlameIcon,
  weigh: ScaleIcon,
};
const STAT_ICON: Partial<Record<TimelineEvent["stats"][number]["kind"], IconC>> = {
  duration: ClockIcon,
  kcal: FlameIcon,
  hr: HeartIcon,
  sleep: MoonIcon,
  readiness: SunIcon,
  sets: DumbbellIcon,
  weight: ScaleIcon,
};

function when(e: TimelineEvent) {
  const s = timelineClock(e.start);
  const range = e.end != null && e.end - e.start >= 1 ? `${s} - ${timelineClock(e.end)}` : s;
  return `${e.estimated ? "about " : ""}${range}${e.start < 0 ? " (night before)" : ""}`;
}

/** The day as a vertical timeline, morning to night. A preview (`limit`) shows the latest few, still in order. */
export function Timeline({ data, limit }: { data: TimelineResponse; limit?: number }) {
  const shown = limit ? data.events.slice(-limit) : data.events;
  // "Now" sits before the first event still to come, or at the end of the day so far.
  const nowIdx = data.now != null && !limit ? shown.findIndex((e) => e.start > data.now!) : -1;
  const nowAtEnd = data.now != null && !limit && nowIdx === -1;
  if (!shown.length) {
    return <p className="rounded-3xl border border-dashed border-zinc-800 px-4 py-8 text-center text-sm text-zinc-500">Nothing logged yet. Log a meal or a workout and it shows here.</p>;
  }
  return (
    <ol className="relative">
      <span aria-hidden className={cn("absolute left-[21px] top-6 w-px bg-zinc-800", nowAtEnd ? "bottom-3" : "bottom-6")} />
      {shown.map((e, i) => {
        const Icon = KIND_ICON[e.kind];
        const card = (
          <div
            className={cn(
              "rounded-3xl border border-zinc-800/70 bg-zinc-900 px-4 py-3 transition-colors",
              e.href && "hover:bg-zinc-800/60",
              e.kind === "skip" && "border-dashed bg-transparent",
            )}
          >
            <div className="flex items-center gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className={cn("truncate font-semibold", e.kind === "skip" && "font-medium text-zinc-400")}>{e.title}</span>
                  {e.band && <span className={cn("h-2 w-2 shrink-0 rounded-full", BAND_DOT[e.band])} title={`Meal quality: ${e.band}`} />}
                </div>
                {e.subtitle && <div className="text-xs text-zinc-500">{e.subtitle}</div>}
                {e.stats.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-sm tabular-nums text-zinc-300">
                    {e.stats.map((s) => {
                      const SI = STAT_ICON[s.kind];
                      return (
                        <span key={`${s.kind}-${s.value}`} className="flex items-center gap-1">
                          {SI && <SI className="h-3.5 w-3.5 text-zinc-500" />}
                          {s.value}
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>
              {e.photo && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={e.photo} alt="" className="h-12 w-12 shrink-0 rounded-xl object-cover" />
              )}
            </div>
          </div>
        );
        return (
          <li key={e.id} className="relative pb-4 pl-14">
            {i === nowIdx && (
              <div className="mb-3 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-teal-200">
                <span className="absolute left-[16px] h-3 w-3 rounded-full bg-citron ring-4 ring-zinc-950" aria-hidden />
                Now · {timelineClock(data.now!)}
              </div>
            )}
            <span
              className={cn(
                "absolute left-0 flex h-11 w-11 items-center justify-center rounded-full ring-4 ring-zinc-950",
                e.kind === "meal" ? "bg-citron text-carbon" : "bg-zinc-800 text-zinc-200",
              )}
              style={{ top: i === nowIdx ? 30 : 0 }}
              aria-hidden
            >
              <Icon className="h-5 w-5" />
            </span>
            <div className="mb-1.5 pt-3 text-xs tabular-nums text-zinc-400">{when(e)}</div>
            {e.href ? (
              <Link href={e.href} transitionTypes={["nav-forward"]} className="block">
                {card}
              </Link>
            ) : (
              card
            )}
          </li>
        );
      })}
      {nowAtEnd && (
        <li className="relative flex items-center gap-2 pl-14 text-[11px] font-semibold uppercase tracking-wider text-teal-200">
          <span className="absolute left-[16px] h-3 w-3 rounded-full bg-citron ring-4 ring-zinc-950" aria-hidden />
          Now · {timelineClock(data.now!)}
        </li>
      )}
    </ol>
  );
}
