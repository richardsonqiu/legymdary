"use client";

import { formatPretty, kg, type FeedItem, type FeedResponse, type FeedScope } from "@legymdary/shared";
import Link from "next/link";
import { useState } from "react";
import { ShareIcon } from "@/components/icons";
import { Button, Card } from "@/components/ui";
import { hideActivityAction, moreFeedAction } from "@/lib/social-actions";
import { Avatar } from "./Avatar";
import { LikeButton } from "./LikeButton";
import { useAct } from "./useAct";

const hm = (min: number) => (min >= 60 ? `${Math.floor(min / 60)} h ${min % 60} m` : `${min} min`);

export function FeedCard({ item, linkOwner = true }: { item: FeedItem; linkOwner?: boolean }) {
  const { act, pending, error } = useAct();
  const [hidden, setHidden] = useState(item.hidden);
  const nums = [
    item.distanceKm ? { v: `${item.distanceKm} km`, l: "distance" } : null,
    item.minutes ? { v: hm(item.minutes), l: "time" } : null,
    item.sets ? { v: `${item.sets}`, l: "sets" } : null,
    item.volumeKg ? { v: `${kg(item.volumeKg)} kg`, l: "volume" } : null,
    item.kcal ? { v: `${item.kcal}`, l: "kcal" } : null,
  ]
    .filter((x): x is { v: string; l: string } => !!x)
    .slice(0, 4);
  const [kind, id] = [item.key.slice(0, 1), item.key.slice(2)];
  const who = (
    <>
      <Avatar name={item.owner.name} />
      <span className="min-w-0">
        <span className="block truncate text-sm font-semibold">{item.mine ? "You" : item.owner.name}</span>
        <span className="block truncate text-xs text-zinc-500">
          {formatPretty(item.date)}
          {item.time ? ` · ${item.time}` : ""} · {item.type}
        </span>
      </span>
    </>
  );
  return (
    <Card className="space-y-3.5">
      {linkOwner ? (
        <Link href={`/social/u/${item.owner.handle}`} transitionTypes={["nav-forward"]} className="press flex items-center gap-3">
          {who}
        </Link>
      ) : (
        <div className="flex items-center gap-3">{who}</div>
      )}
      <h3 className="text-lg font-semibold leading-tight tracking-tight">{item.title}</h3>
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
      {item.exercises.length > 0 && (
        <ul className="space-y-1 text-sm">
          {item.exercises.slice(0, 4).map((e, i) => (
            <li key={i} className="flex items-baseline justify-between gap-3">
              <span className="min-w-0 truncate text-zinc-300">
                {e.sets} × {e.name}
              </span>
              <span className="shrink-0 tabular-nums text-zinc-500">{e.best}</span>
            </li>
          ))}
          {item.exercises.length > 4 && <li className="text-xs text-zinc-500">+ {item.exercises.length - 4} more</li>}
        </ul>
      )}
      <div className="flex items-center gap-2">
        <LikeButton on={item.liked} count={item.likes} target={{ owner: item.owner.handle, key: item.key }} />
        {item.mine && (
          <>
            <Link href={`/share?kind=${kind === "w" ? "workout" : "activity"}&id=${id}`} className="press inline-flex h-10 items-center gap-1.5 rounded-full border border-zinc-700 px-3.5 text-sm font-medium text-zinc-300">
              <ShareIcon className="h-4 w-4" /> Share
            </Link>
            <button
              type="button"
              disabled={pending}
              onClick={() => act(() => hideActivityAction(item.key, !hidden), () => setHidden(!hidden))}
              className="press ml-auto h-10 px-2 text-xs text-zinc-500 underline-offset-2 hover:underline"
            >
              {hidden ? "Only you see this. Show it" : "Hide from others"}
            </button>
          </>
        )}
      </div>
      {error && <p className="text-sm text-amber-300">{error}</p>}
    </Card>
  );
}

export function Feed({ first, scope }: { first: FeedResponse; scope: FeedScope }) {
  const [more, setMore] = useState<{ items: FeedItem[]; next: string | null } | null>(null);
  const { act, pending, error } = useAct();
  const next = more ? more.next : first.next;
  const seen = new Set(first.items.map((i) => `${i.owner.handle}/${i.key}`));
  return (
    <div className="space-y-3">
      {[...first.items, ...(more?.items ?? []).filter((i) => !seen.has(`${i.owner.handle}/${i.key}`))].map((i) => (
        <FeedCard key={`${i.owner.handle}/${i.key}`} item={i} />
      ))}
      {error && <p className="text-center text-sm text-amber-300">{error}</p>}
      {next && (
        <Button variant="secondary" className="w-full" disabled={pending} onClick={() => act(() => moreFeedAction(scope, next), (r) => setMore({ items: [...(more?.items ?? []), ...r.items], next: r.next }))}>
          {pending ? "Loading…" : "Show older"}
        </Button>
      )}
    </div>
  );
}
