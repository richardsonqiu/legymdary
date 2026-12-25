import { formatPretty } from "@legymdary/shared";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageTransition } from "@/components/PageTransition";
import { BackLink } from "@/components/social/BackLink";
import { JoinSocial } from "@/components/social/JoinSocial";
import { LikeButton } from "@/components/social/LikeButton";
import { SharedWorkoutActions } from "@/components/social/SharedWorkoutActions";
import { Card } from "@/components/ui";
import { getMyProfile, getSharedWorkout } from "@/lib/services/social";
import { UserError } from "@/lib/services/util";
import { requireUserId } from "@/lib/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Shared workout" };

export default async function SharedWorkoutPage({ params }: { params: Promise<{ id: string }> }) {
  const userId = await requireUserId();
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const me = await getMyProfile(userId);
  if (!me.profile) return <JoinSocial />;
  const w = await getSharedWorkout(userId, id).catch((e) => {
    if (e instanceof UserError) return null;
    throw e;
  });
  if (!w) notFound();
  return (
    <PageTransition className="space-y-5">
      <BackLink href="/social/workouts" label="Workouts" />
      <header className="flex items-start justify-between gap-4">
        <h1 className="min-w-0 text-balance text-[28px] font-semibold leading-tight tracking-tight">{w.title}</h1>
        <LikeButton on={w.liked} count={w.likes} target={{ workoutId: w.id }} />
      </header>
      <p className="-mt-3 text-sm text-zinc-400">
        by{" "}
        <Link href={`/social/u/${w.author.handle}`} transitionTypes={["nav-forward"]} className="font-medium text-zinc-200 underline-offset-2 hover:underline">
          {w.mine ? "you" : w.author.name}
        </Link>{" "}
        · {formatPretty(w.createdAt.slice(0, 10))}
      </p>
      {w.description && <p className="whitespace-pre-line text-[15px] leading-relaxed text-zinc-300">{w.description}</p>}
      <Card className="py-1">
        <ol className="divide-y divide-zinc-800/70">
          {w.exercises.map((e, i) => (
            <li key={i} className="flex items-center justify-between gap-3 py-3">
              <span className="min-w-0">
                <span className="block text-sm font-medium">{e.name}</span>
                <span className="block text-xs text-zinc-500">
                  {e.muscleGroup} · {e.equipment}
                </span>
              </span>
              <span className="shrink-0 text-sm font-semibold tabular-nums">
                {e.sets} × {e.reps}
              </span>
            </li>
          ))}
        </ol>
      </Card>
      <SharedWorkoutActions id={w.id} mine={w.mine} />
    </PageTransition>
  );
}
