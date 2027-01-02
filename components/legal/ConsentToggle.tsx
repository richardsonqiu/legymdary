"use client";

import { CONSENT_COPY, SHARE_COPY } from "@legymdary/shared";
import { useState, useTransition } from "react";
import { Toggle } from "@/components/ui";
import { saveConsentAction } from "@/lib/account-actions";

const COPY = { ai: { label: CONSENT_COPY.aiTitle, hint: CONSENT_COPY.ai }, share: { label: SHARE_COPY.title, hint: SHARE_COPY.hint } };

/** One privacy choice, saved as it is switched. */
export function ConsentToggle({ what, initial }: { what: "ai" | "share"; initial: boolean }) {
  const [on, setOn] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <div>
      <Toggle
        on={on}
        disabled={pending}
        {...COPY[what]}
        onChange={(v) => {
          setOn(v);
          setError(null);
          start(async () => {
            const r = await saveConsentAction({ [what]: v }).catch(() => ({ error: "Couldn't save. Check your connection and try again." }));
            if (!("error" in r)) return;
            setOn(!v);
            setError(r.error);
          });
        }}
      />
      {error && (
        <p role="alert" className="pb-3 text-xs text-amber-300">
          {error}
        </p>
      )}
    </div>
  );
}
