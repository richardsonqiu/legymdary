"use client";

import type { FacebookResponse } from "@legymdary/shared";
import { buttonClass, Card } from "@/components/ui";
import { disconnectFacebookAction } from "@/lib/social-actions";
import { PersonRow } from "./PersonRow";
import { useAct } from "./useAct";

const NOTES: Record<string, string> = {
  denied: "Facebook wasn't connected.",
  nofriends: "You didn't share your friends list, so there's nobody to look for. Connect again and leave it ticked.",
  error: "Facebook didn't finish signing you in. Try again.",
  many: "Too many tries. Wait an hour and try again.",
};

/** Friends from Facebook who also connected here. Hidden until the site has a Facebook app. */
export function FacebookCard({ data, note }: { data: FacebookResponse; note?: string }) {
  const { act, pending, error } = useAct();
  if (!data.available) return null;
  return (
    <Card className="space-y-3">
      <div>
        <p className="font-semibold">Friends from Facebook</p>
        <p className="mt-0.5 text-sm text-zinc-400">
          {!data.connected
            ? "See which Facebook friends are here. Only people who connect Facebook too show up, and we never post anything."
            : data.people.length
              ? "They connected Facebook too."
              : "Nobody yet. Friends show up here once they connect Facebook as well."}
        </p>
      </div>
      {data.people.length > 0 && (
        <ul className="divide-y divide-zinc-800/70">
          {data.people.map((p) => (
            <PersonRow key={`${p.handle}-${p.relation}`} person={p} />
          ))}
        </ul>
      )}
      {(error || (note && NOTES[note])) && <p className="text-sm text-amber-300">{error ?? NOTES[note!]}</p>}
      {data.connected ? (
        <button type="button" disabled={pending} onClick={() => act(disconnectFacebookAction)} className="text-xs text-zinc-500 underline">
          Disconnect Facebook
        </button>
      ) : (
        // A plain link: it leaves the site for Facebook's own page.
        <a href="/api/facebook/connect" className={buttonClass("secondary", "sm")}>
          Connect Facebook
        </a>
      )}
    </Card>
  );
}
