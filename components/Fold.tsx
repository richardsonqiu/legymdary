"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { useKept } from "@/components/back";
import { ChevronDownIcon } from "@/components/icons";
import { cn } from "@/lib/utils";

const onHash = (f: () => void) => {
  window.addEventListener("hashchange", f);
  return () => window.removeEventListener("hashchange", f);
};

/**
 * The big picture first: one row with a title and the number that matters, which opens to the rest.
 * Stays as you left it when you come back, and opens by itself for a link to its `id`.
 */
export function Fold({ title, summary, id, defaultOpen = false, extra, plain = false, children }: { /** Unique on the page. */ title: string; summary?: ReactNode; id?: string; defaultOpen?: boolean; /** Small buttons beside the arrow, such as "?". */ extra?: ReactNode; /** No box of its own, for use inside a card. */ plain?: boolean; children: ReactNode }) {
  const [picked, setPicked] = useKept<boolean | null>(`fold:${id ?? title}`, null);
  const linked = useSyncExternalStore(onHash, () => !!id && window.location.hash === `#${id}`, () => false);
  const open = picked ?? (linked || defaultOpen);
  const toggle = () => setPicked(!open);
  return (
    <section id={id} className="scroll-mt-6">
      <div className={cn("flex items-center gap-2", plain ? "min-h-11" : "rounded-2xl border border-zinc-800/70 bg-zinc-900 px-4")}>
        <button type="button" onClick={toggle} aria-expanded={open} className={cn("press min-w-0 flex-1 text-left", plain ? "py-2" : "py-3")}>
          <span className="block text-sm font-medium text-zinc-100">{title}</span>
          {summary && <span className="block truncate text-xs tabular-nums text-zinc-500">{summary}</span>}
        </button>
        {extra}
        <button type="button" tabIndex={-1} aria-hidden="true" onClick={toggle} className="-mr-2 flex h-10 w-8 shrink-0 items-center justify-center text-zinc-500">
          <ChevronDownIcon className={cn("h-4 w-4 transition-transform", open && "rotate-180")} />
        </button>
      </div>
      {/* Stays in the page once opened, so nothing typed is lost by closing it. */}
      {(open || picked !== null) && (
        <div hidden={!open} className={plain ? "pb-1" : "mt-2"}>
          {children}
        </div>
      )}
    </section>
  );
}
