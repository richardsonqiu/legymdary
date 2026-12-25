"use client";

import { CheckIcon } from "@/components/icons";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

/** A tick box with room for a sentence and its links. */
export function Tick({ on, onChange, title, children }: { on: boolean; onChange: (on: boolean) => void; title?: string; children: ReactNode }) {
  return (
    <label className="relative flex cursor-pointer items-start gap-3 text-sm text-zinc-300">
      <input type="checkbox" className="peer sr-only" checked={on} onChange={(e) => onChange(e.target.checked)} />
      <span className={cn("mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border peer-focus-visible:ring-2 peer-focus-visible:ring-teal-300", on ? "border-citron bg-citron text-carbon" : "border-zinc-600")}>
        {on && <CheckIcon className="h-4 w-4" strokeWidth={3} />}
      </span>
      <span className="min-w-0">
        {title && <span className="block font-medium text-zinc-100">{title}</span>}
        {children}
      </span>
    </label>
  );
}

const link = "font-medium text-zinc-100 underline underline-offset-2";
/** The one sentence everyone has to agree to, with the pages in a new tab so nothing typed is lost. */
export function TermsTick({ on, onChange, minAge }: { on: boolean; onChange: (on: boolean) => void; minAge: number }) {
  return (
    <Tick on={on} onChange={onChange}>
      I&apos;m {minAge} or older and I agree to the{" "}
      <a href="/terms" target="_blank" rel="noopener" className={link}>
        Terms
      </a>{" "}
      and the{" "}
      <a href="/privacy" target="_blank" rel="noopener" className={link}>
        Privacy Policy
      </a>
      .
    </Tick>
  );
}
