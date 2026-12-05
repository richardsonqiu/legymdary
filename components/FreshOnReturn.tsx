"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Away longer than this, the page asks the server again. */
const AWAY_MS = 5 * 60_000;

/**
 * A tab or home-screen app left open overnight still shows yesterday's numbers when you come
 * back. Refresh when it returns after a while, or on a new day.
 */
export function FreshOnReturn() {
  const router = useRouter();
  useEffect(() => {
    let left: { at: number; day: string } | null = null;
    const onChange = () => {
      if (document.visibilityState === "hidden") {
        left = { at: Date.now(), day: new Date().toDateString() };
      } else if (left && (Date.now() - left.at >= AWAY_MS || left.day !== new Date().toDateString())) {
        left = null;
        router.refresh();
      }
    };
    document.addEventListener("visibilitychange", onChange);
    return () => document.removeEventListener("visibilitychange", onChange);
  }, [router]);
  return null;
}
