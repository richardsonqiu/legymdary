"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";

/* Going back: to the page you were on, not to a fixed one; and out of a sheet before out of a page. */

/** Pages opened since this tab loaded, for browsers without the Navigation API. */
let depth = 0;
let watching = false;
function watch() {
  if (watching) return;
  watching = true;
  const push = history.pushState;
  history.pushState = function (...a) {
    depth++;
    return push.apply(this, a);
  };
  window.addEventListener("popstate", () => (depth = Math.max(0, depth - 1)));
}
export function BackWatcher() {
  useEffect(watch, []);
  return null;
}

/** Is there a page of ours to go back to? */
function hasPrevious() {
  const nav = (window as { navigation?: { canGoBack: boolean } }).navigation;
  return nav ? nav.canGoBack : depth > 0;
}

/** Back to the page you came from. `fallback` is for a page opened from a link outside the app. */
export function useGoBack() {
  const router = useRouter();
  return useCallback((fallback: string) => (hasPrevious() ? router.back() : router.replace(fallback)), [router]);
}

export function BackButton({ fallback, className, label, children }: { fallback: string; className?: string; label?: string; children: ReactNode }) {
  const back = useGoBack();
  return (
    <Link
      href={fallback}
      prefetch={false}
      aria-label={label}
      className={className}
      onClick={(e) => {
        // A new tab or window still opens the page behind the link.
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        back(fallback);
      }}
    >
      {children}
    </Link>
  );
}

const kept = new Map<string, unknown>();
/** useState that is still there when you come back to the page. `name` must be unique on the page. */
export function useKept<T>(name: string, initial: T): [T, Dispatch<SetStateAction<T>>] {
  const key = `${useRouter().bfcacheId}:${name}`;
  const state = useState<T>(() => (kept.has(key) ? (kept.get(key) as T) : initial));
  useEffect(() => void kept.set(key, state[0]), [key, state]);
  return state;
}

/** <details> that is still open when you come back to the page. */
export function KeptDetails({ name, className, children }: { name: string; className?: string; children: ReactNode }) {
  const [open, setOpen] = useKept(`details:${name}`, false);
  return (
    <details className={className} open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
      {children}
    </details>
  );
}

type Watcher = { onclose: (() => void) | null; destroy: () => void };
const sheets: { current: () => void }[] = [];
/** Put inside an open sheet: the phone's back button or gesture, and Escape, close the sheet and leave the page alone. */
export function BackCloses({ onClose }: { onClose: () => void }) {
  const latest = useRef(onClose);
  useEffect(() => {
    latest.current = onClose;
  });
  useEffect(() => {
    const Make = (window as { CloseWatcher?: new () => Watcher }).CloseWatcher;
    if (Make) {
      let w: Watcher | null = null;
      const arm = () => {
        w = new Make();
        w.onclose = () => {
          // Still open (it asked first)? Then listen again.
          w = null;
          latest.current();
          setTimeout(() => alive && arm());
        };
      };
      let alive = true;
      arm();
      return () => {
        alive = false;
        w?.destroy();
      };
    }
    // Only the top sheet answers, and not while one of our <dialog> pickers lies over it.
    const me = { current: () => latest.current() };
    sheets.push(me);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && sheets.at(-1) === me && !document.querySelector("dialog[open]")) me.current();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      sheets.splice(sheets.indexOf(me), 1);
      window.removeEventListener("keydown", onKey);
    };
  }, []);
  return null;
}
