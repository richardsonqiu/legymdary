"use client";

import { useState } from "react";
import { ChevronDownIcon } from "@/components/icons";
import { groupByDish, type MealItem } from "@legymdary/shared";
import { cn } from "@/lib/utils";

export { groupByDish };

/** "How we worked it out" for one food: reference, amount, maths and assumptions, behind a tap. */
export function ItemExplanation({ item, className }: { item: MealItem; className?: string }) {
  const [open, setOpen] = useState(false);
  const rows: [string, string | null | undefined][] = [
    ["Reference", item.reference],
    ["Amount", item.amount],
    ["Maths", item.calculation],
    ["Assumed", item.assumptions],
  ];
  if (!rows.some(([, v]) => v)) return null;
  return (
    <div className={className}>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="-my-1 flex min-h-8 items-center gap-1 text-[11px] text-zinc-500 hover:text-zinc-300">
        How we worked it out <ChevronDownIcon className={cn("h-3 w-3 transition-transform", open && "rotate-180")} />
      </button>
      {open && (
    <dl className="mt-1 space-y-0.5 rounded-lg bg-zinc-950/60 px-2.5 py-2 text-[11px] leading-snug">
      {rows
        .filter(([, v]) => v)
        .map(([k, v]) => (
          <div key={k} className="flex gap-2">
            <dt className="w-[64px] shrink-0 text-zinc-600">{k}</dt>
            <dd className={cn("min-w-0 text-zinc-400", k === "Maths" && "tabular-nums text-zinc-300")}>{v}</dd>
          </div>
        ))}
      {item.edited && <p className="pt-0.5 text-amber-300/80">You edited these numbers. The working above is from the original estimate.</p>}
    </dl>
      )}
    </div>
  );
}
