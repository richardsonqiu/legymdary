"use client";

import { CONSENT_COPY } from "@legymdary/shared";
import { useState, useTransition } from "react";
import { Toggle } from "@/components/ui";
import { saveConsentAction } from "@/lib/account-actions";

export function AiToggle({ initial }: { initial: boolean }) {
  const [on, setOn] = useState(initial);
  const [pending, start] = useTransition();
  return (
    <Toggle
      on={on}
      disabled={pending}
      label={CONSENT_COPY.aiTitle}
      hint={CONSENT_COPY.ai}
      onChange={(v) => {
        setOn(v);
        start(async () => {
          const r = await saveConsentAction({ ai: v }).catch(() => ({ error: "" }));
          if ("error" in r) setOn(!v);
        });
      }}
    />
  );
}
