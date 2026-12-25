"use client";

import { badgeById, type Badge } from "@legymdary/shared";
import Link from "next/link";
import { useState } from "react";
import { buttonClass } from "@/components/ui";
import { badgesSeenAction } from "@/lib/social-actions";
import { BadgeArt } from "./BadgeArt";

const COLORS = ["#d4f04c", "#ff4326", "#1f3bff", "#ff8ad1", "#ffe14d", "#7ef0d9"];

/** Shown on Home once for badges earned since last time, with confetti. */
export function NewBadges({ ids }: { ids: string[] }) {
  const [gone, setGone] = useState(false);
  const list = ids.map(badgeById).filter((b): b is Badge => !!b);
  if (!list.length || gone) return null;
  const seen = () => void badgesSeenAction(ids).catch(() => {});
  const one = list.length === 1 ? list[0] : null;
  return (
    <div className="animate-celebrate relative overflow-hidden rounded-3xl border border-zinc-800/70 bg-zinc-900 p-5 text-center">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        {Array.from({ length: 28 }, (_, i) => (
          <span key={i} className="confetti-piece" style={{ left: `${(i * 37) % 100}%`, background: COLORS[i % COLORS.length], animationDelay: `${(i % 7) * 60}ms`, ["--dx" as string]: `${((i * 53) % 80) - 40}px`, ["--rot" as string]: `${(i * 97) % 720}deg` }} />
        ))}
      </div>
      <div className="flex justify-center gap-1.5">
        {list.slice(0, 5).map((b) => (
          <BadgeArt key={b.id} badge={b} className={one ? "w-32" : "w-14"} />
        ))}
      </div>
      <p className="mt-3 text-lg font-semibold tracking-tight">{one ? one.title : `${list.length} new badges`}</p>
      <p className="mt-0.5 text-sm text-zinc-400">{one ? one.how : `${list[0].title}, ${list[1].title}${list.length > 2 ? ` and ${list.length - 2} more` : ""}`}</p>
      <div className="mt-4 flex justify-center gap-2">
        <Link href={one ? `/share?kind=badge&id=${one.id}` : "/profile/badges"} onClick={seen} className={buttonClass("primary", "sm")}>
          {one ? "Share it" : "See them"}
        </Link>
        <button type="button" onClick={() => { setGone(true); seen(); }} className={buttonClass("secondary", "sm")}>
          Done
        </button>
      </div>
    </div>
  );
}
