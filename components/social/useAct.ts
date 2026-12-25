"use client";

import { useState, useTransition } from "react";

/** Runs a server action, keeping its error message and whether it is still going. */
export function useAct() {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  function act<T extends { ok: true } | { error: string }>(fn: () => Promise<T>, done?: (r: Exclude<T, { error: string }>) => void, failed?: () => void) {
    setError(null);
    start(async () => {
      const r = await fn().catch(() => ({ error: "Couldn't reach the server. Try again." }));
      if ("error" in r) {
        setError(r.error);
        failed?.();
      } else done?.(r as Exclude<T, { error: string }>);
    });
  }
  return { act, pending, error };
}
