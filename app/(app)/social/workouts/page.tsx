import Link from "next/link";
import { PageTransition } from "@/components/PageTransition";
import { DumbbellIcon } from "@/components/icons";
import { JoinSocial } from "@/components/social/JoinSocial";
import { SearchBox } from "@/components/social/SearchBox";
import { SharedWorkoutCard } from "@/components/social/SharedWorkoutCard";
import { buttonClass, EmptyState, PageHeader } from "@/components/ui";
import { getMyProfile, searchSharedWorkouts } from "@/lib/services/social";
import { requireUserId } from "@/lib/session";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Shared workouts" };

export default async function SharedWorkoutsPage({ searchParams }: { searchParams: Promise<{ q?: string; sort?: string }> }) {
  const userId = await requireUserId();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  const sort = sp.sort === "new" ? "new" : "popular";
  const me = await getMyProfile(userId);
  if (!me.profile) return <JoinSocial />;
  const list = await searchSharedWorkouts(userId, q, sort);
  const href = (s: string) => {
    const p = new URLSearchParams({ ...(s === "new" ? { sort: s } : {}), ...(q ? { q } : {}) });
    return p.size ? `/social/workouts?${p}` : "/social/workouts";
  };
  return (
    <PageTransition className="space-y-5">
      <PageHeader title="Workouts" subtitle="Shared by people who did them" />
      <SearchBox q={q} placeholder="Search workouts, exercises or muscles" keep={sort === "new" ? { sort } : {}} />
      <nav aria-label="Order" className="flex gap-5 border-b border-zinc-800 text-sm font-medium">
        {(["popular", "new"] as const).map((s) => (
          <Link key={s} replace scroll={false} href={href(s)} aria-current={s === sort ? "page" : undefined} className={cn("-mb-px border-b-2 pb-2.5", s === sort ? "border-teal-300 text-zinc-50" : "border-transparent text-zinc-500")}>
            {s === "popular" ? "Most thumbs up" : "Newest"}
          </Link>
        ))}
      </nav>
      {list.length ? (
        <div className="space-y-3">
          {list.map((w, i) => (
            <SharedWorkoutCard key={w.id} w={w} rank={sort === "popular" && !q ? i + 1 : undefined} />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<DumbbellIcon className="h-6 w-6" />}
          title={q ? `No workouts match “${q}”` : "No shared workouts yet"}
          description={q ? "Try an exercise or a muscle, like squat or back." : "Open a finished workout in History and publish it."}
          action={
            q ? undefined : (
              <Link href="/history" className={buttonClass("primary", "sm")}>
                Go to History
              </Link>
            )
          }
        />
      )}
    </PageTransition>
  );
}
