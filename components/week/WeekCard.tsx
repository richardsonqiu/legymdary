import { badgeById, BADGE_FAMILIES, GOALS, type GoalKey, type WeekResponse } from "@legymdary/shared";
import Link from "next/link";
import { BadgeArt } from "@/components/badges/BadgeArt";
import { Bar } from "@/components/badges/BadgeWall";
import { CheckIcon, ChevronRightIcon, DumbbellIcon, ShareIcon } from "@/components/icons";
import { buttonClass, Card } from "@/components/ui";
import { cn } from "@/lib/utils";

const LETTERS = ["M", "T", "W", "T", "F", "S", "S"];
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const COLOR: Record<GoalKey, string> = { move: "bg-teal-400", food: "bg-sky-400", balance: "bg-emerald-400" };

/** Seven dots a goal and how many of them count so far. */
export function GoalRows({ week }: { week: WeekResponse }) {
  const now = Math.round((Date.parse(week.today) - Date.parse(week.from)) / 86_400_000);
  return (
    <div className="grid grid-cols-[4.75rem_repeat(7,minmax(0,1fr))_2.75rem] items-center gap-y-3 text-center">
      <span />
      {LETTERS.map((l, i) => (
        <span key={i} aria-hidden className={cn("text-[11px]", i === now ? "font-bold text-zinc-50" : "text-zinc-500")}>
          {l}
        </span>
      ))}
      <span />
      {week.goals.map((g) => (
        <div key={g.key} className="contents">
          <span className="text-left text-[13px] font-medium">{GOALS.find((x) => x.key === g.key)!.label}</span>
          {g.days.map((on, i) => (
            <span key={i} className="flex justify-center">
              <span
                role="img"
                aria-label={`${DAYS[i]}: ${on ? "done" : on === null ? "still open" : "no"}`}
                className={cn("flex h-6 w-6 items-center justify-center rounded-full", on ? cn(COLOR[g.key], "text-zinc-950") : on === null ? "border border-dashed border-zinc-700" : i === now ? "border border-zinc-400" : "bg-zinc-800/70")}
              >
                {on && <CheckIcon className="h-3.5 w-3.5" strokeWidth={3} />}
              </span>
            </span>
          ))}
          <span className={cn("text-right text-[13px] tabular-nums", g.hit ? "font-semibold text-teal-300" : "text-zinc-400")}>
            {g.hit ? "Hit" : `${g.done} of ${g.target}`}
          </span>
        </div>
      ))}
    </div>
  );
}

/** Home's week: three goals, the challenge, the nearest badge and the way into a workout. */
export function WeekCard({ week, active, simple }: { week: WeekResponse; active: { name: string; count: number } | null; /** Nothing logged yet: only the goals and the way into a workout. */ simple?: boolean }) {
  const hits = week.goals.filter((g) => g.hit).length;
  const next = week.next ? badgeById(week.next.id) : null;
  const c = week.challenge;
  return (
    <Card className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold">{hits === 3 ? "All three goals hit" : "This week"}</h2>
          <p className="text-xs text-zinc-500">
            {week.run.current >= 2 ? `${week.run.current} goal weeks in a row${week.run.rest ? ", rest week saved" : ""}` : "Rest days don't count against you"}
          </p>
        </div>
        <div className="flex gap-1">
          <Link href="/profile/goals" transitionTypes={["nav-forward"]} className={buttonClass("ghost", "sm")}>
            Goals
          </Link>
          {!simple && (
          <Link href="/share?kind=streaks" aria-label="Share your week" className={buttonClass("ghost", "sm", "px-2.5")}>
            <ShareIcon className="h-4 w-4" />
          </Link>
          )}
        </div>
      </div>

      <GoalRows week={week} />
      {!simple && !week.hasBudget && (
        <p className="text-xs text-zinc-500">
          <Link href="/plan" className="underline">
            Set a calorie goal
          </Link>{" "}
          to start counting budget days.
        </p>
      )}

      {!simple && (
      <div className="divide-y divide-zinc-800/70 border-t border-zinc-800/70">
        <Link href="/social/challenge" transitionTypes={["nav-forward"]} className="press flex items-center gap-3 py-3">
          <span className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-bold tabular-nums", c.hit ? "bg-citron text-carbon" : "bg-zinc-800 text-zinc-200")}>
            {c.hit ? <CheckIcon className="h-5 w-5" /> : `${c.done}/${c.target}`}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-medium">Challenge: {c.title}</span>
            <span className="block text-xs text-zinc-500">
              {c.hit ? "Done." : `${c.text}.`} {week.points} points{week.rank ? `, ${place(week.rank.place)} of ${week.rank.of} friends` : ""}
            </span>
          </span>
          <ChevronRightIcon className="h-4 w-4 shrink-0 text-zinc-600" />
        </Link>
        {next && week.next && (
          <Link href="/profile/badges" transitionTypes={["nav-forward"]} className="press flex items-center gap-3 pt-3">
            <BadgeArt badge={next} earned={false} className="h-11 w-11" />
            <span className="min-w-0 flex-1 space-y-1.5">
              <span className="flex items-baseline justify-between gap-2 text-sm font-medium">
                <span className="truncate">Next badge: {next.title}</span>
                <span className="shrink-0 text-xs font-normal tabular-nums text-zinc-500">
                  {week.next.have} of {next.value} {BADGE_FAMILIES.find((f) => f.key === next.family)!.unit}
                </span>
              </span>
              <Bar have={week.next.have} of={next.value} />
            </span>
          </Link>
        )}
      </div>
      )}

      <Link href="/log" transitionTypes={["nav-forward"]} className={buttonClass("primary", "lg", "w-full")}>
        <DumbbellIcon className="h-5 w-5" />
        {active ? "Continue workout" : "Start workout"}
      </Link>
      {active && (
        <p className="-mt-1 text-center text-xs text-zinc-500">
          {active.name} · {active.count} exercise{active.count === 1 ? "" : "s"} in progress
        </p>
      )}
    </Card>
  );
}

export const place = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th")}`;
