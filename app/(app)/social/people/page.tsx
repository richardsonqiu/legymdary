import type { Person } from "@legymdary/shared";
import { PageTransition } from "@/components/PageTransition";
import { FacebookCard } from "@/components/social/FacebookCard";
import { InviteCard } from "@/components/social/InviteCard";
import { JoinSocial } from "@/components/social/JoinSocial";
import { PersonRow } from "@/components/social/PersonRow";
import { SearchBox } from "@/components/social/SearchBox";
import { Card, PageHeader, SectionTitle } from "@/components/ui";
import { facebookPeople } from "@/lib/services/facebook";
import { getMyProfile, peopleList, searchPeople } from "@/lib/services/social";
import { requireUserId } from "@/lib/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "People" };

export default async function PeoplePage({ searchParams }: { searchParams: Promise<{ q?: string; find?: string; fb?: string }> }) {
  const userId = await requireUserId();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  const me = await getMyProfile(userId);
  if (!me.profile) return <JoinSocial />;
  const [found, requests, following, followers, blocked, facebook] = await Promise.all([searchPeople(userId, q), peopleList(userId, "requests"), peopleList(userId, "following"), peopleList(userId, "followers"), peopleList(userId, "blocked"), facebookPeople(userId)]);
  const list = (title: string, people: Person[], actions?: React.ComponentProps<typeof PersonRow>["actions"]) =>
    people.length > 0 && (
      <section>
        <SectionTitle>
          {title} ({people.length})
        </SectionTitle>
        <Card className="py-1">
          <ul className="divide-y divide-zinc-800/70">
            {people.map((p) => (
              <PersonRow key={`${p.handle}-${p.relation}`} person={p} actions={actions} />
            ))}
          </ul>
        </Card>
      </section>
    );
  const suggested = found.filter((p) => q || p.relation === "none");
  return (
    <PageTransition className="space-y-6">
      <PageHeader title="People" subtitle="Find someone by name or handle" />
      <SearchBox q={q} placeholder="Search people" focus={sp.find === "1"} />
      {!q && <InviteCard handle={me.profile.handle} />}
      {!q && <FacebookCard data={facebook} note={sp.fb} />}
      {!q && list("Follow requests", requests, [{ label: "Accept", action: "accept" }, { label: "Decline", action: "decline" }])}
      {q || suggested.length ? (
        <section>
          <SectionTitle>{q ? "Results" : "People to follow"}</SectionTitle>
          {suggested.length ? (
            <Card className="py-1">
              <ul className="divide-y divide-zinc-800/70">
                {suggested.map((p) => (
                  <PersonRow key={`${p.handle}-${p.relation}`} person={p} />
                ))}
              </ul>
            </Card>
          ) : (
            <p className="text-sm text-zinc-400">Nobody matches “{q}”. People show here once they join Social.</p>
          )}
        </section>
      ) : null}
      {!q && list("Following", following)}
      {!q && list("Followers", followers)}
      {!q && list("Blocked", blocked, [{ label: "Unblock", action: "unblock" }])}
    </PageTransition>
  );
}
