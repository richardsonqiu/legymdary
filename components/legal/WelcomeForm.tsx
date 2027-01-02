"use client";

import { Logo } from "@/components/brand/Logo";
import { ShareChoice } from "@/components/legal/ShareChoice";
import { CONSENT_COPY, LEGAL_VERSION, MIN_AGE } from "@legymdary/shared";
import Link from "next/link";
import { signOut } from "next-auth/react";
import { useState, useTransition } from "react";
import { Tick, TermsTick } from "@/components/legal/Consent";
import { Button, Card } from "@/components/ui";
import { saveConsentAction } from "@/lib/account-actions";
import { afterSignIn } from "@/lib/invite";

export function WelcomeForm({ askTerms, ai: aiNow }: { askTerms: boolean; ai: boolean }) {
  const [terms, setTerms] = useState(!askTerms);
  const [health, setHealth] = useState(false);
  const [ai, setAi] = useState(aiNow);
  const [asked, setAsked] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const save = () =>
    start(async () => {
      const r = await saveConsentAction({ ...(askTerms ? { terms: LEGAL_VERSION } : {}), health: true, ai }).catch(() => ({ error: "Couldn't save. Check your connection and try again." }));
      if ("error" in r) return setError(r.error);
      setAsked(true);
    });
  // On a screen of its own, so a yes to this is never mixed up with a yes to the terms.
  if (asked) return <ShareChoice onDone={() => window.location.replace(afterSignIn())} />;
  return (
    <div className="space-y-5">
      <div className="text-center">
        <Logo className="text-4xl" />
        <h1 className="mt-4 text-2xl font-semibold tracking-tight">{CONSENT_COPY.title}</h1>
        <p className="mt-1 text-sm text-zinc-400">{CONSENT_COPY.intro}</p>
      </div>
      <Card className="space-y-5 p-5">
        {askTerms && <TermsTick on={terms} onChange={setTerms} minAge={MIN_AGE} />}
        <Tick on={health} onChange={setHealth} title={CONSENT_COPY.healthTitle}>
          {CONSENT_COPY.health}
        </Tick>
        <Tick on={ai} onChange={setAi} title={CONSENT_COPY.aiTitle}>
          {CONSENT_COPY.ai}
        </Tick>
      </Card>
      {error && (
        <p role="alert" className="text-center text-sm text-amber-300">
          {error}
        </p>
      )}
      <Button size="lg" className="w-full" disabled={!terms || !health || pending} onClick={save}>
        {pending ? "Saving…" : "Continue"}
      </Button>
      <p className="text-center text-xs text-zinc-500">
        Not for you?{" "}
        <button type="button" className="underline underline-offset-2" onClick={() => void signOut({ callbackUrl: "/" })}>
          Sign out
        </button>{" "}
        or{" "}
        <Link href="/delete-account" className="underline underline-offset-2">
          delete your account
        </Link>
        .
      </p>
    </div>
  );
}
