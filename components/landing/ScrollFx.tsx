"use client";

import { useEffect } from "react";

const clamp = (v: number) => Math.max(0, Math.min(1, v));

/**
 * Scroll effects for the landing page, Apple-style, driven by one CSS
 * variable per element (--p, 0 to 1) so the work stays in CSS transforms:
 *
 * - data-fx="leave": how far the element has scrolled up and away
 *   (0 in place, 1 gone). The hero uses it for a dolly zoom: the card pulls
 *   back while its photo pushes in.
 * - data-fx="enter": how far the element has come into view (0 just below
 *   the screen, 1 once its top reaches the upper third). Photos zoom out to
 *   rest, cards settle, the curve draws.
 *
 * Also turns on gentle section snapping for the page. Without JavaScript,
 * or with reduced motion, everything simply shows in its final state.
 */
export function ScrollFx() {
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add("landing-snap");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduce.matches) return () => root.classList.remove("landing-snap");

    const els = [...document.querySelectorAll<HTMLElement>("[data-fx]")];
    let frame = 0;
    const update = () => {
      frame = 0;
      const vh = window.innerHeight;
      for (const el of els) {
        const r = el.getBoundingClientRect();
        if (r.bottom < -vh || r.top > vh * 2) continue; // far off screen
        const p = el.dataset.fx === "leave" ? clamp(-r.top / Math.max(1, r.height)) : clamp((vh - r.top) / (vh * 0.7));
        el.style.setProperty("--p", p.toFixed(3));
      }
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    root.classList.add("fx-ready");
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      root.classList.remove("landing-snap", "fx-ready");
    };
  }, []);
  return null;
}
