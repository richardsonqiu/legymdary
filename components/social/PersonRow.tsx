"use client";

import type { Person, PersonAction, Relation } from "@legymdary/shared";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LockIcon } from "@/components/icons";
import { Button } from "@/components/ui";
import { askText, confirmAction } from "@/components/dialogs";
import { personActionAction } from "@/lib/social-actions";
import { Avatar } from "./Avatar";
import { useAct } from "./useAct";

export function FollowButton({ handle, relation, isPrivate }: { handle: string; relation: Relation; isPrivate: boolean }) {
  const [rel, setRel] = useState(relation);
  const { act, pending, error } = useAct();
  if (rel === "self") return null;
  const on = rel !== "none";
  async function toggle() {
    if (rel === "following" && isPrivate && !(await confirmAction("Unfollow?", { message: "They will have to accept you again.", action: "Unfollow" }))) return;
    act(() => personActionAction(handle, on ? "unfollow" : "follow"), () => setRel(on ? "none" : isPrivate ? "requested" : "following"));
  }
  return (
    <span className="shrink-0 text-right">
      <Button size="sm" variant={on ? "secondary" : "primary"} disabled={pending} onClick={toggle} aria-pressed={on}>
        {rel === "following" ? "Following" : rel === "requested" ? "Requested" : "Follow"}
      </Button>
      {error && <span className="mt-1 block max-w-40 text-xs text-amber-300">{error}</span>}
    </span>
  );
}

export function PersonRow({ person: p, actions }: { person: Person; actions?: { label: string; action: PersonAction }[] }) {
  const { act, pending, error } = useAct();
  return (
    <li className="py-3">
      <div className="flex items-center gap-3">
        <Link href={`/social/u/${p.handle}`} transitionTypes={["nav-forward"]} className="press flex min-w-0 flex-1 items-center gap-3">
          <Avatar name={p.name} />
          <span className="min-w-0">
            <span className="flex items-center gap-1 text-sm font-semibold">
              <span className="truncate">{p.name}</span>
              {p.isPrivate && <LockIcon className="h-3.5 w-3.5 shrink-0 text-zinc-500" aria-label="Private" />}
            </span>
            <span className="block truncate text-xs text-zinc-500">
              @{p.handle}
              {p.bio ? ` · ${p.bio}` : ""}
            </span>
          </span>
        </Link>
        {actions ? (
          <span className="flex shrink-0 gap-1.5">
            {actions.map((a, i) => (
              <Button key={a.action} size="sm" variant={i ? "secondary" : "primary"} disabled={pending} onClick={() => act(() => personActionAction(p.handle, a.action))}>
                {a.label}
              </Button>
            ))}
          </span>
        ) : (
          <FollowButton handle={p.handle} relation={p.relation} isPrivate={p.isPrivate} />
        )}
      </div>
      {error && <p className="mt-1 text-xs text-amber-300">{error}</p>}
    </li>
  );
}

/** Follow-back removal, block and report, tucked under "More". */
export function PersonMenu({ handle }: { handle: string }) {
  const router = useRouter();
  const { act, pending, error } = useAct();
  const [done, setDone] = useState<string | null>(null);
  return (
    <details className="text-sm text-zinc-400">
      <summary className="cursor-pointer py-2 text-xs text-zinc-500">More</summary>
      <div className="flex flex-wrap gap-2 pt-1">
        <Button size="sm" variant="secondary" disabled={pending} onClick={() => act(() => personActionAction(handle, "remove"), () => setDone("They no longer follow you."))}>
          Remove follower
        </Button>
        <Button
          size="sm"
          variant="danger"
          disabled={pending}
          onClick={async () => {
            if (await confirmAction(`Block @${handle}?`, { message: "You won't see each other anywhere on Social.", action: "Block" })) act(() => personActionAction(handle, "block"), () => router.push("/social/people"));
          }}
        >
          Block
        </Button>
        <Button
          size="sm"
          variant="danger"
          disabled={pending}
          onClick={async () => {
            const reason = await askText("What is wrong with this account?", { placeholder: "Spam, rude, pretending to be someone", action: "Report" });
            if (reason) act(() => personActionAction(handle, "report", reason), () => setDone("Reported. Thank you."));
          }}
        >
          Report
        </Button>
      </div>
      {(error || done) && <p className="mt-2 text-xs text-zinc-400">{error ?? done}</p>}
    </details>
  );
}
