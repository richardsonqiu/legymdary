import { boardScopeSchema, countryName, flag, GOALS, MAX_POINTS, POINTS, type BoardScope } from "@legymdary/shared";
import { headers } from "next/headers";
import Link from "next/link";
import { CheckIcon } from "@/components/icons";
import { PageTransition } from "@/components/PageTransition";
import { Avatar } from "@/components/social/Avatar";
import { JoinBoard } from "@/components/social/JoinBoard";
import { JoinSocial } from "@/components/social/JoinSocial";
import { buttonClass, Card, PageHeader } from "@/components/ui";
import { suggestedCountry } from "@/lib/country";
import { getMyProfile } from "@/lib/services/social";
import { getLeaderboard, getWeek } from "@/lib/services/week";
import { requireUserId, userToday } from "@/lib/session";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Weekly challenge" };

export default async function ChallengePage({ searchParams }: { searchParams: Promise<{ scope?: string; week?: string }> }) {
  const [userId, today, sp, h] = await Promise.all([requireUserId(), userToday(), searchParams, headers()]);
  const me = await getMyProfile(userId);
  if (!me.profile) return <JoinSocial />;
  const scope = boardScopeSchema.catch("friends").parse(sp.scope);
  const last = sp.week === "last";
  const [week, board] = await Promise.all([getWeek(userId, today), getLeaderboard(userId, scope, today, { last, suggestedCountry: suggestedCountry(h) })]);
  const c = week.challenge;
  const left = 6 - Math.round((Date.parse(today) - Date.parse(week.from)) / 86_400_000);
  const here = countryName(board.country);
  const scopes: { key: BoardScope; label: string }[] = [
    { key: "friends", label: "Friends" },
    { key: "country", label: here ?? "Country" },
    { key: "global", label: "Global" },
  ];
  const link = (s: BoardScope, w: boolean) => `/social/challenge?scope=${s}${w ? "&week=last" : ""}`;
  return (
    <PageTransition className="space-y-5">
      <PageHeader title="Weekly challenge" subtitle={left ? `${left} day${left === 1 ? "" : "s"} left. A new one starts on Monday` : "Last day. A new one starts tomorrow"} />

      <section className="rounded-3xl bg-citron p-5 text-carbon">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold leading-tight tracking-tight">{c.title}</h2>
            <p className="mt-1 text-sm">{c.text}.</p>
          </div>
          <p className="shrink-0 text-right">
            <span className="block text-3xl font-semibold leading-none tabular-nums">{week.points}</span>
            <span className="text-xs">points this week</span>
          </p>
        </div>
        <div className="mt-5 flex items-center gap-1.5" role="img" aria-label={`${c.done} of ${c.target} ${c.unit}`}>
          {Array.from({ length: c.target }, (_, i) => (
            <span key={i} className={cn("h-2.5 flex-1 rounded-full", i < c.done ? "bg-carbon" : "bg-carbon/15")} />
          ))}
        </div>
        <p className="mt-2 flex items-center gap-1.5 text-sm font-medium">
          {c.hit ? (
            <>
              <CheckIcon className="h-4 w-4" /> Done: {POINTS.challenge} points
            </>
          ) : (
            `${c.done} of ${c.target} ${c.unit}`
          )}
        </p>
      </section>

      {!board.joined && <JoinBoard joined={false} country={board.country} suggested={board.suggestedCountry} />}

      <section className="space-y-3">
        <nav aria-label="Leaderboard" className="flex gap-5 border-b border-zinc-800 text-sm font-medium">
          {scopes.map((s) => (
            <Link key={s.key} replace scroll={false} href={link(s.key, last)} aria-current={s.key === scope ? "page" : undefined} className={cn("-mb-px truncate border-b-2 pb-2.5", s.key === scope ? "border-teal-300 text-zinc-50" : "border-transparent text-zinc-500")}>
              {s.label}
            </Link>
          ))}
          <Link replace scroll={false} href={link(scope, !last)} className="ml-auto shrink-0 text-xs leading-5 text-zinc-400">
            {last ? "This week" : "Last week"}
          </Link>
        </nav>

        {board.rows.length > 0 && (
          <Card className="p-2">
            <ol aria-label={last ? "Last week" : "This week"}>
              {board.rows.map((r) => (
                <li key={r.handle} className={cn(r.me && "rounded-2xl bg-teal-300/10")}>
                  <Link href={r.me ? "/profile" : `/social/u/${r.handle}`} transitionTypes={["nav-forward"]} className="press flex items-center gap-3 px-2 py-3">
                    <span className={cn("w-7 shrink-0 text-center text-sm font-semibold tabular-nums", r.place > 3 && "text-zinc-500")}>{r.place}</span>
                    <Avatar name={r.name} className="h-9 w-9" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">
                        {r.me ? "You" : r.name} {r.country && <span title={countryName(r.country) ?? undefined}>{flag(r.country)}</span>}
                      </span>
                      <span className="block truncate text-xs text-zinc-500">
                        {GOALS.filter((g) => r.hit[g.key]).length ? `Hit: ${GOALS.filter((g) => r.hit[g.key]).map((g) => g.label.toLowerCase()).join(", ")}` : "No goal hit yet"}
                      </span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="block text-lg font-semibold leading-tight tabular-nums">{r.points}</span>
                      <span className="block text-[11px] text-zinc-500">points</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </Card>
        )}
        {scope === "country" && !board.country ? (
          <p className="text-sm text-zinc-400">Choose your country {board.joined ? "below" : "above"} to see its board.</p>
        ) : scope === "friends" && board.rows.filter((r) => !r.me).length === 0 ? (
          <Card className="flex items-center justify-between gap-4 text-sm text-zinc-400">
            Nobody you follow has joined yet.
            <Link href="/social/people" transitionTypes={["nav-forward"]} className={buttonClass("secondary", "sm", "shrink-0")}>
              Invite friends
            </Link>
          </Card>
        ) : board.rows.length === 0 ? (
          <p className="text-sm text-zinc-400">Nobody here yet. Join and you lead the board.</p>
        ) : null}
      </section>

      <details className="group rounded-3xl border border-zinc-800/70 px-4">
        <summary className="cursor-pointer py-4 text-sm font-medium">How points work</summary>
        <ul className="space-y-1.5 pb-4 text-sm text-zinc-400">
          {GOALS.map((g) => (
            <li key={g.key}>
              <b className="text-zinc-200">{g.label}:</b> {POINTS.day} a day, for up to {g.cap} days, plus {POINTS.goal} when you hit your own goal.
            </li>
          ))}
          <li>
            <b className="text-zinc-200">Challenge:</b> {POINTS.challenge} when you finish it.
          </li>
          <li>{MAX_POINTS} is the most anyone can get. Training every day earns no more than training five, so take your rest days.</li>
        </ul>
      </details>

      {board.joined && <JoinBoard joined country={board.country} suggested={board.suggestedCountry} />}
    </PageTransition>
  );
}
