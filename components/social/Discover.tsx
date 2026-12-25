import Link from "next/link";
import { Card, SectionTitle } from "@/components/ui";
import { searchPeople, searchSharedWorkouts } from "@/lib/services/social";
import { InviteCard } from "./InviteCard";
import { PersonRow } from "./PersonRow";
import { SharedWorkoutCard } from "./SharedWorkoutCard";

const more = (href: string) => (
  <Link href={href} transitionTypes={["nav-forward"]} className="text-xs text-zinc-400">
    See all
  </Link>
);

/** For someone who follows nobody yet: people to follow, workouts to try and an invite. */
export async function Discover({ userId, handle }: { userId: string; handle: string }) {
  const [people, workouts] = await Promise.all([searchPeople(userId, ""), searchSharedWorkouts(userId, "", "popular")]);
  const suggested = people.filter((p) => p.relation === "none").slice(0, 3);
  return (
    <>
      {suggested.length > 0 && (
        <section>
          <SectionTitle action={more("/social/people")}>People to follow</SectionTitle>
          <Card className="py-1">
            <ul className="divide-y divide-zinc-800/70">
              {suggested.map((p) => (
                <PersonRow key={`${p.handle}-${p.relation}`} person={p} />
              ))}
            </ul>
          </Card>
        </section>
      )}
      <InviteCard handle={handle} />
      {workouts.length > 0 && (
        <section>
          <SectionTitle action={more("/social/workouts")}>Workouts to try</SectionTitle>
          <div className="space-y-3">
            {workouts.slice(0, 3).map((w) => (
              <SharedWorkoutCard key={w.id} w={w} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
