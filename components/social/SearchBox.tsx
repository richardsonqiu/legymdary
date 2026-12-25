"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { SearchIcon } from "@/components/icons";
import { inputClass } from "@/components/ui";
import { cn } from "@/lib/utils";

/** Search that lives in the URL (?q=), a moment after typing stops. */
export function SearchBox({ q, placeholder, keep = {}, focus = false }: { q: string; focus?: boolean; placeholder: string; keep?: Record<string, string> }) {
  const router = useRouter();
  const path = usePathname();
  const [value, setValue] = useState(q);
  const [pending, start] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const go = (v: string) => {
    const p = new URLSearchParams({ ...keep, ...(v.trim() ? { q: v.trim() } : {}) });
    start(() => router.replace(p.size ? `${path}?${p}` : path, { scroll: false }));
  };
  return (
    <form
      role="search"
      className="relative"
      onSubmit={(e) => {
        e.preventDefault();
        if (timer.current) clearTimeout(timer.current);
        go(value);
      }}
    >
      <SearchIcon className={cn("pointer-events-none absolute left-3.5 top-3.5 h-5 w-5 text-zinc-500", pending && "animate-pulse")} />
      <input
        type="search"
        autoFocus={focus}
        aria-label={placeholder}
        placeholder={placeholder}
        value={value}
        maxLength={60}
        onChange={(e) => {
          const v = e.target.value;
          setValue(v);
          if (timer.current) clearTimeout(timer.current);
          timer.current = setTimeout(() => go(v), 350);
        }}
        className={cn(inputClass, "pl-11")}
      />
    </form>
  );
}
