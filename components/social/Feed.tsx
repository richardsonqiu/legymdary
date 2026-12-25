"use client";

import { useKept } from "@/components/back";
import { feedLines, formatPretty, kg, type FeedDay, type FeedDaysResponse, type FeedItem, type FeedScope } from "@legymdary/shared";
import Link from "next/link";
import { useState } from "react";
import { ShareIcon } from "@/components/icons";
import { Button, Card } from "@/components/ui";
import { hideActivityAction, moreFeedAction } from "@/lib/social-actions";
import { Avatar } from "./Avatar";
import { LikeButton } from "./LikeButton";
import { useAct } from "./useAct";

const hm = (min: number) => (min >= 60 ? `${Math.floor(min / 60)} h ${min % 60} m` : `${min} min`);

/** Keep one session of your own off the feed, or put it back. */
function HideRow({ item }: { item: FeedItem }) {
  const { act, pending, error } = useAct();
  const [hidden, setHidden] = useState(item.hidden);
  return (
    <li className="flex items-center justify-between gap-3 py-1.5 text-sm">
      <span className={hidden ? "min-w-0 truncate text-zinc-500 line-through" : "min-w-0 truncate"}>
        {item.title}
        {item.time ? ` · ${item.time}` : ""}
      </span>
      <button type="button" disabled={pending} onClick={() => act(() => hideActivityAction(item.key, !hidden), () => setHidden(!hidden))} className="press h-9 shrink-0 px-2 text-xs text-zinc-400 underline underline-offset-2">
        {error ?? (hidden ? "Show to others" : "Hide from others")}
      </button>
    </li>
  );
}

/** Everything someone did in a day, as one post. */
export function DayCard({ day, linkOwner = true }: { day: FeedDay; linkOwner?: boolean }) {
  const [edit, setEdit] = useState(false);
  const seen = day.sessions.filter((s) => !s.hidden);
  const lines = feedLines(seen.length ? seen : day.sessions);
  const lead = lines[0];
  const one = lead.items[0];
  const kcal = lead.items.reduce((n, i) => n + (i.kcal ?? 0), 0);
  // The numbers belong to the headline; the rest of the day has its own lines.
  const nums = [
    lead.distanceKm ? { v: `${lead.distanceKm} km`, l: "distance" } : null,
    lead.minutes ? { v: hm(lead.minutes), l: "time" } : null,
    one.sets ? { v: `${one.sets}`, l: "sets" } : null,
    one.volumeKg ? { v: `${kg(one.volumeKg)} kg`, l: "volume" } : null,
    kcal ? { v: `${kcal}`, l: "kcal" } : null,
  ]
    .filter((x): x is { v: string; l: string } => !!x)
    .slice(0, 4);
  const exercises = one.exercises;
  const who = (
    <>
      <Avatar name={day.owner.name} />
      <span className="min-w-0">
        <span className="block truncate text-sm font-semibold">{day.mine ? "You" : day.owner.name}</span>
        <span className="block truncate text-xs text-zinc-500">
          {formatPretty(day.date)}
          {day.sessions.length > 1 ? ` · ${day.sessions.length} sessions${day.minutes ? `, ${hm(day.minutes)}` : ""}` : `${one.time ? ` · ${one.time}` : ""} · ${one.type}`}
        </span>
      </span>
    </>
  );
  return (
    <Card className="space-y-3.5">
      {linkOwner ? (
        <Link href={`/social/u/${day.owner.handle}`} transitionTypes={["nav-forward"]} className="press flex items-center gap-3">
          {who}
        </Link>
      ) : (
        <div className="flex items-center gap-3">{who}</div>
      )}
      <h3 className="text-lg font-semibold leading-tight tracking-tight">
        {lead.title}
        {lead.count > 1 ? `, ${lead.count} times` : ""}
      </h3>
      {nums.length > 0 && (
        <dl className="flex flex-wrap gap-x-6 gap-y-2">
          {nums.map((n) => (
            <div key={n.l} className="flex flex-col-reverse">
              <dt className="text-[11px] text-zinc-500">{n.l}</dt>
              <dd className="text-lg font-semibold tabular-nums leading-tight">{n.v}</dd>
            </div>
          ))}
        </dl>
      )}
      {exercises.length > 0 && (
        <ul className="space-y-1 text-sm">
          {exercises.slice(0, 4).map((e, i) => (
            <li key={i} className="flex items-baseline justify-between gap-3">
              <span className="min-w-0 truncate text-zinc-300">
                {e.sets} × {e.name}
              </span>
              <span className="shrink-0 tabular-nums text-zinc-500">{e.best}</span>
            </li>
          ))}
          {exercises.length > 4 && <li className="text-xs text-zinc-500">+ {exercises.length - 4} more</li>}
        </ul>
      )}
      {lines.length > 1 && (
        <ul aria-label="Also that day" className="space-y-1 border-t border-zinc-800/70 pt-3 text-sm">
          {lines.slice(1, 5).map((l) => (
            <li key={l.key} className="flex items-baseline justify-between gap-3">
              <span className="min-w-0 truncate text-zinc-300">
                {l.title}
                {l.count > 1 ? `, ${l.count} times` : ""}
              </span>
              <span className="shrink-0 tabular-nums text-zinc-500">{[l.distanceKm ? `${l.distanceKm} km` : null, l.minutes ? hm(l.minutes) : null].filter(Boolean).join(" · ")}</span>
            </li>
          ))}
          {lines.length > 5 && <li className="text-xs text-zinc-500">+ {lines.length - 5} more</li>}
        </ul>
      )}
      <div className="flex items-center gap-2">
        <LikeButton on={day.liked} count={day.likes} target={{ owner: day.owner.handle, key: day.key }} />
        {day.mine && (
          <>
            <Link href={`/share?kind=${one.key[0] === "w" ? "workout" : "activity"}&id=${one.key.slice(2)}`} className="press inline-flex h-10 items-center gap-1.5 rounded-full border border-zinc-700 px-3.5 text-sm font-medium text-zinc-300">
              <ShareIcon className="h-4 w-4" /> Share
            </Link>
            <button type="button" aria-expanded={edit} onClick={() => setEdit(!edit)} className="press ml-auto h-10 px-2 text-xs text-zinc-500 underline-offset-2 hover:underline">
              {seen.length ? "Who sees this" : "Hidden. Change"}
            </button>
          </>
        )}
      </div>
      {edit && (
        <ul className="border-t border-zinc-800/70 pt-2">
          {day.sessions.map((s) => (
            <HideRow key={s.key} item={s} />
          ))}
        </ul>
      )}
    </Card>
  );
}

export function Feed({ first, scope }: { first: FeedDaysResponse; scope: FeedScope }) {
  const [more, setMore] = useKept<FeedDaysResponse | null>(`older ${scope}`, null);
  const { act, pending, error } = useAct();
  const next = more ? more.next : first.next;
  const id = (d: FeedDay) => `${d.owner.handle}/${d.key}`;
  const seen = new Set(first.days.map(id));
  return (
    <div className="space-y-3">
      {[...first.days, ...(more?.days ?? []).filter((d) => !seen.has(id(d)))].map((d) => (
        <DayCard key={id(d)} day={d} />
      ))}
      {error && <p className="text-center text-sm text-amber-300">{error}</p>}
      {next && (
        <Button variant="secondary" className="w-full" disabled={pending} onClick={() => act(() => moreFeedAction(scope, next), (r) => setMore({ days: [...(more?.days ?? []), ...r.days], next: r.next }))}>
          {pending ? "Loading…" : "Show older"}
        </Button>
      )}
    </div>
  );
}
