import { KeptDetails } from "@/components/back";
import Link from "next/link";
import { GarminAttribution } from "@/components/garmin/GarminAttribution";
import { ChevronDownIcon, ChevronRightIcon } from "@/components/icons";
import { Card } from "@/components/ui";
import type { GarminActivity } from "@/db/schema";
import { groupActivities, sourceOfKey, splitWalks, formatShort, kg, type ActivityGroup, type WalkWeek } from "@legymdary/shared";

function dur(sec: number | null) {
  if (!sec) return null;
  const min = Math.round(sec / 60);
  return min >= 60 ? `${Math.floor(min / 60)}h ${min % 60}m` : `${min}m`;
}
const km = (m: number | null) => (m ? `${kg(m / 1000)} km` : null);
const line = (...parts: (string | null | undefined)[]) => parts.filter(Boolean).join(" · ");
const ROW = "press flex items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-900/40 px-3 py-2.5 hover:bg-zinc-800/50";

function Body({ title, sub, kcal }: { title: string; sub: string; kcal: number | null }) {
  return (
    <>
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-medium">{title}</div>
        <div className="text-xs tabular-nums text-zinc-500">{sub}</div>
      </div>
      {kcal != null && (
        <div className="shrink-0 text-right text-sm font-semibold tabular-nums">
          {Math.round(kcal)}
          <span className="ml-0.5 text-[10px] font-normal text-zinc-500">kcal</span>
        </div>
      )}
    </>
  );
}

function Row({ a, when }: { a: GarminActivity; when: string }) {
  return (
    <Link href={`/activities/${a.activityId}`} transitionTypes={["nav-forward"]} className={ROW}>
      <Body title={a.name} sub={line(when, dur(a.durationSec), km(a.distanceM), a.avgHr ? `${Math.round(a.avgHr)} bpm` : null)} kcal={a.calories} />
      <ChevronRightIcon className="h-4 w-4 shrink-0 text-zinc-600" />
    </Link>
  );
}

/** A row that opens to the ones it adds up. */
function Fold({ children, ...p }: { title: string; sub: string; kcal: number | null; children: React.ReactNode }) {
  return (
    <KeptDetails name={`${p.title} ${p.sub}`} className="[&[open]>summary>svg]:rotate-180">
      <summary className={`${ROW} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>
        <Body {...p} />
        <ChevronDownIcon className="h-4 w-4 shrink-0 text-zinc-600 transition-transform" />
      </summary>
      <ul className="ml-4 mt-2 space-y-2">{children}</ul>
    </KeptDetails>
  );
}

function Group({ g }: { g: ActivityGroup<GarminActivity> }) {
  if (g.items.length === 1) return <Row a={g.items[0]} when={formatShort(g.date)} />;
  return (
    <Fold title={g.title} sub={line(formatShort(g.date), dur(g.durationSec), km(g.distanceM))} kcal={g.calories}>
      {g.items.map((a) => (
        <li key={a.id}>
          <Row a={a} when={a.startTimeLocal?.slice(11, 16) || formatShort(a.date)} />
        </li>
      ))}
    </Fold>
  );
}

function Week({ w }: { w: WalkWeek<GarminActivity> }) {
  return (
    <Fold title={w.title} sub={line(`Week of ${formatShort(w.from)}`, dur(w.durationSec), km(w.distanceM))} kcal={w.calories}>
      {w.days.map((g) => (
        <li key={g.key}>
          <Group g={g} />
        </li>
      ))}
    </Fold>
  );
}

/** Watch activities from Garmin, Oura or a health app (runs, rides, strength…). Walks come after the workouts, a row a week; `short` is just the rows, for Home. */
export function GarminActivityList({ activities, short = false }: { activities: GarminActivity[]; short?: boolean }) {
  if (!activities.length) {
    return (
      <Card className="text-sm text-zinc-500">
        No activities in the last 30 days.
      </Card>
    );
  }
  const { workouts: groups, walks } = short ? { workouts: groupActivities(activities), walks: [] } : splitWalks(activities);
  const shown = 8;
  const list = (gs: typeof groups) => (
    <ul className="space-y-2">
      {gs.map((g) => (
        <li key={g.key}>
          <Group g={g} />
        </li>
      ))}
    </ul>
  );
  return (
    <div className="space-y-2">
      {groups.length > 0 && list(groups.slice(0, shown))}
      {groups.length > shown && (
        <KeptDetails name="older activities">
          <summary className="cursor-pointer rounded-xl border border-white/[0.07] px-4 py-3 text-center text-sm text-zinc-300">Show {groups.length - shown} older</summary>
          <div className="mt-2">{list(groups.slice(shown))}</div>
        </KeptDetails>
      )}
      {walks.length > 0 && (
        <>
          <h3 className="pt-3 text-sm font-medium text-zinc-400">Walks</h3>
          <ul className="space-y-2">
            {walks.map((w) => (
              <li key={w.key}>
                <Week w={w} />
              </li>
            ))}
          </ul>
        </>
      )}
      {activities.some((a) => sourceOfKey(a.activityId) === "garmin") && <GarminAttribution />}
    </div>
  );
}
