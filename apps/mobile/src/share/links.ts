import type { ShareQuery } from "@legymdary/shared";
import type { Href } from "expo-router";

/** The share editor for a workout, activity, your streaks or a recap; `card` opens on that card. */
export const shareHref = (q: ShareQuery & { card?: string }) => ({ pathname: "/share", params: q }) as unknown as Href;
