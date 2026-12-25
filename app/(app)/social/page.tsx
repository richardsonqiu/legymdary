import Link from "next/link";
import { PageTransition } from "@/components/PageTransition";
import { PeopleIcon } from "@/components/icons";
import { Feed } from "@/components/social/Feed";
import { JoinSocial } from "@/components/social/JoinSocial";
import { buttonClass, EmptyState, PageHeader } from "@/components/ui";
import { getFeed, getMyProfile } from "@/lib/services/social";
import { requireUserId, userToday } from "@/lib/session";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Social" };

export default async function SocialPage({ searchParams }: { searchParams: Promise<{ scope?: string }> }) {
  const [userId, today, sp] = await Promise.all([requireUserId(), userToday(), searchParams]);
  const me = await getMyProfile(userId);
  if (!me.profile) return <JoinSocial />;
  const scope = sp.scope === "everyone" ? "everyone" : "following";
  const feed = await getFeed(userId, scope, today);
  const sharing = me.profile.shared.includes("activities");
  return (
    <PageTransition className="space-y-5">
      <PageHeader
        title="Social"
        subtitle={`${me.followers} follower${me.followers === 1 ? "" : "s"} · ${me.following} following`}
        action={
          <Link href={`/social/u/${me.profile.handle}`} transitionTypes={["nav-forward"]} className={buttonClass("secondary", "sm")}>
            My profile
          </Link>
        }
      />
      {me.requests > 0 && (
        <Link href="/social/people" transitionTypes={["nav-forward"]} className="press flex items-center justify-between rounded-2xl bg-citron px-4 py-3 text-sm font-semibold text-carbon">
          {me.requests} follow request{me.requests === 1 ? "" : "s"} <span>→</span>
        </Link>
      )}
      <nav aria-label="Whose activities" className="flex gap-5 border-b border-zinc-800 text-sm font-medium">
        {(["following", "everyone"] as const).map((s) => (
          <Link key={s} href={s === "everyone" ? "/social?scope=everyone" : "/social"} aria-current={s === scope ? "page" : undefined} className={cn("-mb-px border-b-2 pb-2.5", s === scope ? "border-teal-300 text-zinc-50" : "border-transparent text-zinc-500")}>
            {s === "following" ? "Following" : "Everyone"}
          </Link>
        ))}
      </nav>
      {!sharing && (
        <p className="text-sm text-zinc-400">
          Your own workouts stay off the feed.{" "}
          <Link href="/social/profile" transitionTypes={["nav-forward"]} className="underline">
            Choose what you share
          </Link>
        </p>
      )}
      {feed.items.length ? (
        <Feed key={scope} first={feed} scope={scope} />
      ) : (
        <EmptyState
          icon={<PeopleIcon className="h-6 w-6" />}
          title={scope === "following" ? "No activities yet" : "Nobody has shared an activity this month"}
          description={scope === "following" ? "Follow people and their workouts, runs and rides from the last 30 days show here." : "Turn on activities in your profile and be the first."}
          action={
            <Link href={scope === "following" ? "/social/people" : "/social/profile"} transitionTypes={["nav-forward"]} className={buttonClass("primary", "sm")}>
              {scope === "following" ? "Find people" : "Edit profile"}
            </Link>
          }
        />
      )}
    </PageTransition>
  );
}
