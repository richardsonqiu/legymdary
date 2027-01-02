"use client";

import { SHARE_COPY } from "@legymdary/shared";
import { useState, useTransition } from "react";
import { CheckIcon } from "@/components/icons";
import { Button, buttonClass, Card } from "@/components/ui";
import { saveConsentAction } from "@/lib/account-actions";

/** Yes or no to anonymous statistics, with both answers the same size. */
export function ShareChoice({ onDone }: { onDone: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const choose = (share: boolean) =>
    start(async () => {
      const r = await saveConsentAction({ share }).catch(() => ({ error: "Couldn't save. Check your connection and try again." }));
      if ("error" in r) return setError(r.error);
      onDone();
    });
  return (
    <div className="space-y-5">
      <div className="text-center">
        <h1 className="text-2xl font-semibold tracking-tight">{SHARE_COPY.ask}</h1>
        <p className="mt-1 text-sm text-zinc-400">Your choice. It&apos;s off unless you say yes.</p>
      </div>
      <Card className="space-y-4 p-5 text-sm">
        <p className="text-zinc-200">{SHARE_COPY.body}</p>
        <ul className="space-y-2.5">
          {SHARE_COPY.points.map((p) => (
            <li key={p} className="flex gap-2.5 text-zinc-300">
              <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-teal-300" strokeWidth={2.5} />
              {p}
            </li>
          ))}
        </ul>
      </Card>
      {error && (
        <p role="alert" className="text-center text-sm text-amber-300">
          {error}
        </p>
      )}
      <div className="grid grid-cols-2 gap-3">
        <Button size="lg" variant="secondary" disabled={pending} onClick={() => choose(false)}>
          {SHARE_COPY.no}
        </Button>
        <Button size="lg" variant="secondary" disabled={pending} onClick={() => choose(true)}>
          {SHARE_COPY.yes}
        </Button>
      </div>
      <a href="/privacy#sharing" target="_blank" rel="noopener" className={buttonClass("ghost", "md", "w-full")}>
        {SHARE_COPY.more}
      </a>
      <p className="text-center text-xs text-zinc-500">{SHARE_COPY.foot}</p>
    </div>
  );
}
