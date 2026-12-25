import type { Href } from "expo-router";

/** Readiness and sleep: a tab of Progress. */
export const RECOVERY = { pathname: "/progress", params: { tab: "recovery" } } as unknown as Href;

/** Where a web link from the shared guide goes in the app. */
export function appHref(web: string): Href {
  const to: Record<string, unknown> = {
    "/food": "/food",
    "/plan": { pathname: "/progress", params: { tab: "goal" } },
    "/stats": { pathname: "/progress", params: { tab: "body" } },
    "/log": { pathname: "/train", params: { tab: "workout" } },
    "/insights": RECOVERY,
    "/connect": "/account",
    "/profile/badges": "/badges",
    "/profile/goals": "/goals",
  };
  return (to[web] ?? "/") as Href;
}
