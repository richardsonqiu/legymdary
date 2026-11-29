"use client";

import { useEffect, useState } from "react";
import { SLOGAN } from "@legymdary/shared";
import { Logo } from "@/components/brand/Logo";

const KEY = "oneup.booted";

/**
 * Opening screen, once per app session: the logo rises in, the % dot pops and
 * the slogan follows, then it fades to the app. Rendered on the server so it
 * shows before JavaScript loads, and it covers the page (catching taps) until
 * the app is ready, so nobody taps a page that can't respond yet. If that takes
 * a while (first open, or a server waking up), a loading bar and a note appear.
 * An inline script hides it (data-booted) when it already played this session.
 */
export function LaunchSplash() {
  const [state, setState] = useState<"show" | "leaving" | "gone">("show");

  useEffect(() => {
    const root = document.documentElement;
    let seen = false;
    try {
      seen = sessionStorage.getItem(KEY) === "1";
      sessionStorage.setItem(KEY, "1");
    } catch {}
    // Already played: CSS hides it via data-booted (also on later in-app visits).
    if (seen) {
      root.dataset.booted = "1";
      return;
    }
    // Running this effect means the page is interactive; leave once the intro has played.
    const since = performance.now();
    const wait = Math.max(0, 1000 - since);
    const a = setTimeout(() => setState("leaving"), wait);
    const b = setTimeout(() => {
      root.dataset.booted = "1";
      setState("gone");
    }, wait + 400);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, []);

  if (state === "gone") return null;
  return (
    <div
      role="status"
      aria-label="Loading One Up"
      className={`launch-splash fixed inset-0 z-[100] flex flex-col items-center justify-center bg-zinc-950 px-6 transition-opacity duration-400 ${state === "leaving" ? "pointer-events-none opacity-0" : "opacity-100"}`}
    >
      <Logo className="launch-logo text-7xl text-zinc-50" />
      <p className="launch-tag mt-4 text-sm text-zinc-500">{SLOGAN}</p>
      <div className="launch-wait mt-10 flex flex-col items-center gap-3" aria-hidden>
        <div className="h-1 w-28 overflow-hidden rounded-full bg-zinc-800">
          <div className="launch-wait-bar h-full w-2/5 rounded-full bg-citron" />
        </div>
        <p className="launch-wait-note text-xs text-zinc-500">Getting your day ready. One moment.</p>
      </div>
    </div>
  );
}
