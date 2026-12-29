import { z } from "zod";
import type { Requester } from "./progress-client";

/**
 * What a share image (and a generic recap slide) says. The server fills it in,
 * share/layout.ts turns it into a picture, and the web and the phone draw that.
 */
const row = z.object({ value: z.string(), label: z.string() });
export const shareCardSchema = z.object({
  id: z.string(),
  /** Name of the colours it looks best in (SHARE_PALETTES). */
  palette: z.string(),
  eyebrow: z.string(),
  title: z.string(),
  hero: z.object({ value: z.string(), unit: z.string(), label: z.string() }).nullable(),
  stats: z.array(row),
  bars: z.array(z.object({ label: z.string(), value: z.number() })).nullable(),
  /** What the bars count: "minutes a month". */
  barsLabel: z.string(),
  /** One per day, 0 to 3: nothing, food only, trained, both. */
  grid: z.array(z.number()).nullable(),
  list: z.array(row).nullable(),
  /** A closing sentence. */
  line: z.string().nullable(),
  /** Further numbers to pick in the editor; off until ticked. */
  more: z.array(row.extend({ /** Heading it stands under in the editor. */ group: z.string().optional() })).optional(),
  /** A chart to pick in the editor; off until ticked. */
  moreBars: z.object({ label: z.string(), bars: z.array(z.object({ label: z.string(), value: z.number() })) }).optional(),
  /** Numbers next to things people know (share/compare.ts), to pick in the editor; off until ticked. */
  compare: z.array(z.object({ icon: z.string(), text: z.string(), note: z.string() })).optional(),
  /** A badge (badges.ts) drawn in place of the big number. */
  badge: z.string().optional(),
  /** What kind of workout it is (share/sports.ts), for the design drawn for it. */
  sport: z.string().optional(),
});
export type ShareCard = z.infer<typeof shareCardSchema>;

/** A workout or activity you can make a picture of. */
export const shareableSchema = z.object({ kind: z.enum(["workout", "activity"]), id: z.string(), title: z.string(), date: z.string(), sub: z.string() });
export type Shareable = z.infer<typeof shareableSchema>;
export const shareCardsResponseSchema = z.object({
  cards: z.array(shareCardSchema),
  handle: z.string().nullable(),
  /** Your latest workouts, newest first, to switch to. Only with a workout or activity. */
  recent: z.array(shareableSchema).optional(),
  /** Which of them this is. */
  id: z.string().nullable().optional(),
});
export type ShareCardsResponse = z.infer<typeof shareCardsResponseSchema>;
/** "latest" is your newest workout or activity. */
export type ShareKind = "latest" | "streaks" | "workout" | "activity" | "recap" | "invite" | "badge";
/** `id` is the workout, activity or badge; `p` is month or year for a recap. */
export type ShareQuery = { kind: ShareKind; id?: string; p?: "month" | "year" };

export const shareQueryString = (q: ShareQuery) => `kind=${q.kind}${q.id ? `&id=${encodeURIComponent(q.id)}` : ""}${q.p ? `&p=${q.p}` : ""}`;

export function shareMethods(request: Requester) {
  return {
    shareCards: (q: ShareQuery): Promise<ShareCardsResponse> => request("GET", `/api/v1/share-cards?${shareQueryString(q)}`, shareCardsResponseSchema),
  };
}
