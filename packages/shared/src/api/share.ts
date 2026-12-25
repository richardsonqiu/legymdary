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
  more: z.array(row).optional(),
  /** A badge (badges.ts) drawn in place of the big number. */
  badge: z.string().optional(),
});
export type ShareCard = z.infer<typeof shareCardSchema>;

export const shareCardsResponseSchema = z.object({ cards: z.array(shareCardSchema), handle: z.string().nullable() });
export type ShareCardsResponse = z.infer<typeof shareCardsResponseSchema>;
export type ShareKind = "streaks" | "workout" | "activity" | "recap" | "invite" | "badge";
/** `id` is the workout, activity or badge; `p` is month or year for a recap. */
export type ShareQuery = { kind: ShareKind; id?: string; p?: "month" | "year" };

export const shareQueryString = (q: ShareQuery) => `kind=${q.kind}${q.id ? `&id=${encodeURIComponent(q.id)}` : ""}${q.p ? `&p=${q.p}` : ""}`;

export function shareMethods(request: Requester) {
  return {
    shareCards: (q: ShareQuery): Promise<ShareCardsResponse> => request("GET", `/api/v1/share-cards?${shareQueryString(q)}`, shareCardsResponseSchema),
  };
}
