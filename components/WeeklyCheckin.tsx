import { Card } from "@/components/ui";
import { type CheckinMetric, type CheckinSmall, type DailyTargets, weeklyCheckinView } from "@legymdary/shared";
import type { WeeklyCheckin as Data } from "@/lib/queries";
import { cn } from "@/lib/utils";

/** This week vs last week: training, nutrition and weight in one glance. */
export function WeeklyCheckin({
  data,
  targets,
  targetsByDate,
}: {
  data: Data;
  targets: DailyTargets;
  /** Each past day's locked target (else today's is used). */
  targetsByDate?: Record<string, NonNullable<DailyTargets>>;
}) {
  const { metrics, small, tips } = weeklyCheckinView(data, targets, targetsByDate);

  return (
    <Card className="space-y-4">
      <div className="grid grid-cols-3 gap-3">
        {metrics.map((m) => (
          <Metric key={m.label} {...m} />
        ))}
      </div>
      <div className="grid grid-cols-3 gap-3 border-t border-zinc-800/80 pt-3">
        {small.map((m) => (
          <Small key={m.label} {...m} />
        ))}
      </div>
      {tips.length > 0 && (
        <ul className="space-y-1 text-xs text-zinc-500">
          {tips.map((tip) => (
            <li key={tip}>• {tip}</li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function Metric({ label, value, change, trend, note }: CheckinMetric) {
  return (
    <div>
      <div className="text-[11px] uppercase tracking-wide text-zinc-500">{label}</div>
      <div className="mt-0.5 text-xl font-semibold tabular-nums">{value}</div>
      <div
        className={cn(
          "text-[11px] tabular-nums",
          trend === "none" ? "text-zinc-600" : trend === "up" ? "text-emerald-400/80" : "text-zinc-500",
        )}
      >
        {change}
        {note && <span className="block text-zinc-500">{note}</span>}
      </div>
    </div>
  );
}

function Small({ label, value, sub }: CheckinSmall) {
  return (
    <div>
      <div className="text-[11px] uppercase tracking-wide text-zinc-500">{label}</div>
      <div className="mt-0.5 text-base font-semibold tabular-nums">{value}</div>
      <div className="text-[11px] text-zinc-600">{sub}</div>
    </div>
  );
}
