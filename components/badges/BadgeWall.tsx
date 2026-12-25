"use client";

import { BackCloses } from "@/components/back";
import { BADGE_FAMILIES, BADGES, badgeById, formatPretty, type Badge, type BadgesResponse } from "@legymdary/shared";
import Link from "next/link";
import { useState } from "react";
import { Portal } from "@/components/Portal";
import { ShareIcon, XIcon } from "@/components/icons";
import { buttonClass, Card } from "@/components/ui";
import { BadgeArt } from "./BadgeArt";

const nf = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: n < 100 ? 1 : 0 });

export function Bar({ have, of }: { have: number; of: number }) {
  return (
    <span className="block h-1.5 overflow-hidden rounded-full bg-zinc-800">
      <span className="block h-full rounded-full bg-citron" style={{ width: `${Math.min(100, (have / of) * 100)}%` }} />
    </span>
  );
}

/** Every badge by family: earned ones in colour, the next one with how far you are. */
export function BadgeWall({ data }: { data: BadgesResponse }) {
  const on = new Map(data.earned.map((e) => [e.id, e.on]));
  const [open, setOpen] = useState<Badge | null>(null);
  return (
    <div className="space-y-3">
      {BADGE_FAMILIES.map((f) => {
        const tiers = BADGES.filter((b) => b.family === f.key);
        const next = tiers.find((b) => !on.has(b.id));
        const have = data.have[f.key] ?? 0;
        return (
          <Card key={f.key} className="space-y-3">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="font-semibold">{f.label}</h2>
              <span className="text-xs tabular-nums text-zinc-500">
                {next ? `${nf(have)} of ${nf(next.value)} ${f.unit}` : tiers.length > 1 ? "All earned" : "Earned"}
              </span>
            </div>
            {next && <Bar have={have} of={next.value} />}
            <ul className="grid grid-cols-5 gap-2">
              {tiers.map((b) => (
                <li key={b.id}>
                  <button type="button" onClick={() => setOpen(b)} aria-label={`${b.title}, ${on.has(b.id) ? "earned" : "not earned yet"}`} className="press block w-full">
                    <BadgeArt badge={b} earned={on.has(b.id)} className="w-full" />
                  </button>
                </li>
              ))}
            </ul>
          </Card>
        );
      })}
      {open && <BadgeSheet badge={open} on={on.get(open.id) ?? null} have={data.have[open.family] ?? 0} onClose={() => setOpen(null)} />}
    </div>
  );
}

export function BadgeSheet({ badge: b, on, have, onClose, share = true }: { badge: Badge; /** The day it was earned; null = not yet; left out = earned, day unknown. */ on?: string | null; have?: number; onClose: () => void; share?: boolean }) {
  return (
    <Portal>
      <BackCloses onClose={onClose} />
      <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 sm:items-center" onClick={onClose}>
        <div role="dialog" aria-modal="true" aria-label={b.title} onClick={(e) => e.stopPropagation()} className="animate-celebrate relative w-full max-w-sm rounded-t-3xl bg-zinc-900 p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-center sm:rounded-3xl">
          <button type="button" autoFocus onClick={onClose} aria-label="Close" className="press absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-zinc-800/60">
            <XIcon className="h-5 w-5" />
          </button>
          <BadgeArt badge={b} earned={on !== null} className="mx-auto w-40" />
          <h3 className="mt-4 text-xl font-semibold tracking-tight">{b.title}</h3>
          <p className="mt-1 text-sm text-zinc-400">{b.how}</p>
          {on ? (
            <p className="mt-3 text-xs text-zinc-500">Earned {formatPretty(on)}</p>
          ) : have != null ? (
            <div className="mx-auto mt-4 max-w-48 space-y-1.5 text-xs tabular-nums text-zinc-500">
              <Bar have={have} of={b.value} />
              {nf(have)} of {nf(b.value)}
            </div>
          ) : null}
          {on !== null && share && (
            <Link href={`/share?kind=badge&id=${b.id}`} className={buttonClass("primary", "lg", "mt-5 w-full")}>
              <ShareIcon className="h-5 w-5" /> Share badge
            </Link>
          )}
        </div>
      </div>
    </Portal>
  );
}

/** Earned badges in a row on a profile. Tap one to see what it is for. */
export function BadgeRow({ ids, max = 10, share = false }: { ids: string[]; max?: number; share?: boolean }) {
  const [open, setOpen] = useState<Badge | null>(null);
  const list = ids.map(badgeById).filter((b): b is Badge => !!b);
  return (
    <>
      <ul className="grid grid-cols-5 gap-2">
        {list.slice(0, max).map((b) => (
          <li key={b.id}>
            <button type="button" onClick={() => setOpen(b)} aria-label={b.title} className="press block w-full">
              <BadgeArt badge={b} className="w-full" />
            </button>
          </li>
        ))}
      </ul>
      {open && <BadgeSheet badge={open} share={share} onClose={() => setOpen(null)} />}
    </>
  );
}
