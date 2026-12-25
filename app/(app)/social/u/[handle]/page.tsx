import { HANDLE_RE } from "@legymdary/shared";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageTransition } from "@/components/PageTransition";
import { LockIcon } from "@/components/icons";
import { Avatar } from "@/components/social/Avatar";
import { BackLink } from "@/components/social/BackLink";
import { BadgeRow } from "@/components/badges/BadgeWall";
import { DayCard } from "@/components/social/Feed";
import { JoinSocial } from "@/components/social/JoinSocial";
import { FollowButton, PersonMenu } from "@/components/social/PersonRow";
import { SharedWorkoutCard } from "@/components/social/SharedWorkoutCard";
import { buttonClass, Card, SectionTitle } from "@/components/ui";
import { getMyProfile, getUserProfile } from "@/lib/services/social";
import { UserError } from "@/lib/services/util";
import { requireUserId, userToday } from "@/lib/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Profile" };

export default async function PersonPage({ params }: { params: Promise<{ handle: string }> }) {
  const [userId, today, { handle }] = await Promise.all([requireUserId(), userToday(), params]);
  if (!HANDLE_RE.test(handle.toLowerCase())) notFound();
  const me = await getMyProfile(userId);
  if (!me.profile) return <JoinSocial />;
  const u = await getUserProfile(userId, handle, today).catch((e) => {
    if (e instanceof UserError) return null;
    throw e;
  });
  if (!u) notFound();
  const { person: p } = u;
  const self = p.relation === "self";
  return (
    <PageTransition className="space-y-6">
      <BackLink href={self ? "/profile" : "/social/people"} label={self ? "Profile" : "People"} />
      <header className="flex items-start gap-4">
        <Avatar name={p.name} className="h-16 w-16 text-2xl" />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-2xl font-semibold tracking-tight">{p.name}</h1>
          <p className="flex items-center gap-1 text-sm text-zinc-500">
            @{p.handle} {p.isPrivate && <LockIcon className="h-3.5 w-3.5" aria-label="Private" />}
          </p>
          <p className="mt-1 text-sm tabular-nums text-zinc-400">
            <b className="text-zinc-100">{u.followers}</b> follower{u.followers === 1 ? "" : "s"} · <b className="text-zinc-100">{u.following}</b> following
          </p>
        </div>
        <FollowButton key={p.relation} handle={p.handle} relation={p.relation} isPrivate={p.isPrivate} />
      </header>
      {p.bio && <p className="text-[15px] text-zinc-300">{p.bio}</p>}
      {self && (
        <Card className="flex items-center justify-between gap-4 text-sm text-zinc-400">
          {p.isPrivate ? "This is what your followers see." : "This is what others see."}
          <Link href="/social/profile" transitionTypes={["nav-forward"]} className={buttonClass("secondary", "sm", "shrink-0")}>
            Change
          </Link>
        </Card>
      )}

      {u.locked ? (
        <Card className="text-sm text-zinc-400">This account is private. Follow {p.name} to ask to see their stats and activities.</Card>
      ) : u.stats.length ? (
        <section>
          <SectionTitle>Stats</SectionTitle>
          <dl className="grid grid-cols-2 gap-2">
            {u.stats.map((s, i) => (
              <Card key={i} className="flex flex-col">
                <dt className="text-xs text-zinc-500">{s.label}</dt>
                <dd className="mt-1 text-xl font-semibold leading-tight tracking-tight tabular-nums">{s.value}</dd>
                {s.sub && <dd className="mt-1 text-xs text-zinc-500">{s.sub}</dd>}
              </Card>
            ))}
          </dl>
        </section>
      ) : (
        <p className="text-sm text-zinc-500">{self ? "You aren't sharing any stats yet." : `${p.name} doesn't share stats.`}</p>
      )}

      {!!u.badges?.length && (!self || me.profile.showBadges) && (
        <section>
          <SectionTitle>Badges ({u.badges.length})</SectionTitle>
          <Card>
            <BadgeRow ids={u.badges} />
          </Card>
        </section>
      )}

      {!!u.days?.length && (
        <section>
          <SectionTitle>Recent activities</SectionTitle>
          <div className="space-y-3">
            {u.days.map((d) => (
              <DayCard key={d.key} day={d} linkOwner={false} />
            ))}
          </div>
        </section>
      )}
      {u.workouts.length > 0 && (
        <section>
          <SectionTitle>Published workouts</SectionTitle>
          <div className="space-y-3">
            {u.workouts.map((w) => (
              <SharedWorkoutCard key={w.id} w={w} />
            ))}
          </div>
        </section>
      )}
      {!self && <PersonMenu handle={p.handle} />}
    </PageTransition>
  );
}
