import Link from "next/link";
import { PageTransition } from "@/components/PageTransition";
import { ChevronLeftIcon, ChevronRightIcon, DumbbellIcon, ForkIcon, ScaleIcon } from "@/components/icons";
import { Timeline } from "@/components/timeline/Timeline";
import { PageHeader } from "@/components/ui";
import { addDaysStr, formatPretty } from "@legymdary/shared";
import { requireUserId, userToday } from "@/lib/session";
import { getTimeline } from "@/lib/services/timeline";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Timeline" };

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const ACTIONS = [
  { href: "/food", label: "Log a meal", Icon: ForkIcon },
  { href: "/log", label: "Start a workout", Icon: DumbbellIcon },
  { href: "/stats", label: "Weigh in", Icon: ScaleIcon },
];

export default async function TimelinePage({ searchParams }: { searchParams: Promise<{ [k: string]: string | string[] | undefined }> }) {
  const sp = await searchParams;
  const today = await userToday();
  const date = typeof sp.date === "string" && DATE_RE.test(sp.date) && sp.date <= today ? sp.date : today;
  const data = await getTimeline(await requireUserId(), date, today);
  const isToday = date === today;

  return (
    <PageTransition className="space-y-5">
      <PageHeader title="Timeline" subtitle="Your food, training and sleep in order" />

      {/* Quick actions, like Oura's chips */}
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
        {ACTIONS.map(({ href, label, Icon }) => (
          <Link key={href} href={href} transitionTypes={["nav-forward"]} className="press flex shrink-0 items-center gap-2 rounded-full bg-zinc-100 px-4 py-2 text-sm font-medium text-zinc-950">
            <Icon className="h-4 w-4" /> {label}
          </Link>
        ))}
      </div>

      <div className="flex items-center justify-between">
        <Link replace href={`/timeline?date=${addDaysStr(date, -1)}`} aria-label="Previous day" className="press rounded-full p-2 text-zinc-400 hover:bg-white/10">
          <ChevronLeftIcon className="h-5 w-5" />
        </Link>
        <span className="text-sm font-medium">{isToday ? "Today" : formatPretty(date)}</span>
        <Link
          replace
          href={isToday ? "#" : `/timeline?date=${addDaysStr(date, 1)}`}
          aria-label="Next day"
          aria-disabled={isToday}
          className={cn("press rounded-full p-2 text-zinc-400 hover:bg-white/10", isToday && "pointer-events-none opacity-30")}
        >
          <ChevronRightIcon className="h-5 w-5" />
        </Link>
      </div>

      <Timeline data={data} />
    </PageTransition>
  );
}
