import type { Shareable } from "@legymdary/shared";
import { formatPretty } from "@legymdary/shared";
import Link from "next/link";
import { ShareIcon } from "@/components/icons";
import { buttonClass, Card } from "@/components/ui";

/** Your newest workout, one tap from a story. The editor can switch to an older one. */
export function ShareLatest({ latest: w }: { latest: Shareable }) {
  return (
    <Card className="flex items-center gap-3">
      <div className="min-w-0 flex-1">
        <h2 className="font-semibold">Share your latest workout</h2>
        <p className="truncate text-sm text-zinc-400">
          {w.title} · {formatPretty(w.date)}
        </p>
      </div>
      <Link href="/share?kind=latest" className={buttonClass("primary", "sm", "shrink-0")}>
        <ShareIcon className="h-4 w-4" /> Make a story
      </Link>
    </Card>
  );
}
