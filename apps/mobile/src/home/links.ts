import type { Href } from "expo-router";

/** Where a web link from the shared guide goes in the app. */
export function appHref(web: string): Href {
  const to: Record<string, unknown> = {
    "/food": "/food",
    "/plan": { pathname: "/progress", params: { tab: "goal" } },
    "/stats": { pathname: "/progress", params: { tab: "body" } },
    "/log": { pathname: "/train", params: { tab: "workout" } },
    "/insights": "/insights",
    "/connect": "/account",
  };
  return (to[web] ?? "/") as Href;
}
