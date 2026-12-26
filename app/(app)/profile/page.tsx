import Link from "next/link";
import { BadgeRow } from "@/components/badges/BadgeWall";
import { ChevronRightIcon, DownloadIcon, LockIcon, PeopleIcon, PlugIcon, TargetIcon } from "@/components/icons";
import { PageTransition } from "@/components/PageTransition";
import { SignOut } from "@/components/profile/SignOut";
import { Avatar } from "@/components/social/Avatar";
import { ThemeToggle } from "@/components/ThemeToggle";
import { buttonClass, Card, SectionTitle } from "@/components/ui";
import { GoalRows } from "@/components/week/WeekCard";
import { getMyProfile } from "@/lib/services/social";
import { badgeIds, getWeek } from "@/lib/services/week";
import { getSessionUser, requireUserId, userToday } from "@/lib/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Profile" };

const more = (href: string, label: string) => (
  <Link href={href} transitionTypes={["nav-forward"]} className="text-xs text-zinc-400">
    {label} →
  </Link>
);

/** You, in one place: who you are on Social, your week, your badges and every setting. */
export default async function ProfilePage() {
  const [userId, user, today] = await Promise.all([requireUserId(), getSessionUser(), userToday()]);
  // getWeek first: it hands out badges earned just now.
  const [me, week] = await Promise.all([getMyProfile(userId), getWeek(userId, today)]);
  const badges = await badgeIds(userId);
  const p = me.profile;
  const name = p?.displayName ?? user?.name ?? "You";
  const rows = [
    { href: "/social/profile", icon: PeopleIcon, title: "What others see", sub: p ? `${p.shared.length + (p.showBadges ? 1 : 0)} things shared${p.isPrivate ? ", private account" : ""}` : "Nothing yet" },
    { href: "/plan", icon: TargetIcon, title: "Goal and plan", sub: "Target weight, pace and calories" },
    { href: "/connect", icon: PlugIcon, title: "Watches and apps", sub: "Apple Health, Health Connect, imports" },
    { href: "/connect#export", icon: DownloadIcon, title: "Export my data", sub: "Workouts, food, body and watch data" },
    { href: "/profile/privacy", icon: LockIcon, title: "Privacy and data", sub: "AI, policies, delete account" },
  ];
  return (
    <PageTransition className="space-y-7">
      <header className="flex items-center gap-4 pt-1">
        <Avatar name={name} className="h-20 w-20 text-3xl" />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[28px] font-semibold leading-tight tracking-tight">{name}</h1>
          {p ? (
            <>
              <p className="flex items-center gap-1 text-sm text-zinc-500">
                @{p.handle} {p.isPrivate && <LockIcon className="h-3.5 w-3.5" aria-label="Private" />}
              </p>
              <Link href="/social/people" transitionTypes={["nav-forward"]} className="mt-1 inline-block text-sm tabular-nums text-zinc-400">
                <b className="text-zinc-100">{me.followers}</b> follower{me.followers === 1 ? "" : "s"} · <b className="text-zinc-100">{me.following}</b> following
              </Link>
            </>
          ) : (
            <p className="truncate text-sm text-zinc-500">{user?.email}</p>
          )}
        </div>
      </header>
      {p ? (
        <div className="!mt-4 grid grid-cols-2 gap-2">
          <Link href="/social/profile" transitionTypes={["nav-forward"]} className={buttonClass("secondary", "md")}>
            Edit profile
          </Link>
          <Link href={`/social/u/${p.handle}`} transitionTypes={["nav-forward"]} className={buttonClass("secondary", "md")}>
            See public page
          </Link>
        </div>
      ) : (
        <Link href="/social/profile" transitionTypes={["nav-forward"]} className={buttonClass("primary", "lg", "!mt-4 w-full")}>
          Set up my Social profile
        </Link>
      )}

      <section>
        <SectionTitle action={more("/profile/goals", "Change goals")}>This week</SectionTitle>
        <Card>
          <GoalRows week={week} />
        </Card>
      </section>

      <section>
        <SectionTitle action={more("/profile/badges", `All ${week.badges.total}`)}>Badges ({badges.length})</SectionTitle>
        <Card>
          {badges.length ? <BadgeRow ids={badges} share /> : <p className="text-sm text-zinc-400">Your first one is close: hit one of your goals this week.</p>}
        </Card>
      </section>

      <section>
        <SectionTitle>Settings</SectionTitle>
        <Card className="divide-y divide-zinc-800/70 py-1">
          {rows.map((r) => (
            <Link key={r.href} href={r.href} transitionTypes={["nav-forward"]} className="press flex items-center gap-3 py-3.5">
              <r.icon className="h-5 w-5 shrink-0 text-zinc-400" />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium">{r.title}</span>
                <span className="block truncate text-xs text-zinc-500">{r.sub}</span>
              </span>
              <ChevronRightIcon className="h-4 w-4 shrink-0 text-zinc-600" />
            </Link>
          ))}
          <div className="flex items-center justify-between gap-4 py-3">
            <span className="text-sm font-medium">Appearance</span>
            <ThemeToggle className="w-60" />
          </div>
        </Card>
      </section>
      <div className="space-y-2">
        <SignOut />
        <p className="text-center text-xs text-zinc-500">Signed in as {user?.email}</p>
      </div>
    </PageTransition>
  );
}
