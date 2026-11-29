import { z } from "zod";

/**
 * GET /api/v1/timeline?date=YYYY-MM-DD: the day in order, like a diary.
 * Sleep, meals, gym sessions, watch/ring activities and weigh-ins.
 */
export const TIMELINE_KINDS = ["sleep", "wake", "meal", "skip", "workout", "activity", "weigh"] as const;
export type TimelineKind = (typeof TIMELINE_KINDS)[number];

export const TIMELINE_STATS = ["duration", "kcal", "hr", "distance", "sleep", "readiness", "protein", "sets", "volume", "weight", "bodyFat"] as const;

export const timelineEventSchema = z.object({
  id: z.string(),
  kind: z.enum(TIMELINE_KINDS),
  /** Minutes after local midnight; negative for the evening before (a 23:30 bedtime is -30). */
  start: z.number(),
  end: z.number().nullable(),
  title: z.string(),
  subtitle: z.string().nullable(),
  stats: z.array(z.object({ kind: z.enum(TIMELINE_STATS), value: z.string() })),
  /** Meal quality band, for meals. */
  band: z.enum(["limited", "fair", "good", "nutritious"]).nullable(),
  /** The meal's photo URL (web path), when it has one. */
  photo: z.string().nullable(),
  /** Where tapping goes on the web (meal page, activity page, history). */
  href: z.string().nullable(),
  /** The time was guessed (older meals). */
  estimated: z.boolean(),
});
export type TimelineEvent = z.infer<typeof timelineEventSchema>;

export const timelineResponseSchema = z.object({
  date: z.string(),
  /** Morning to night (oldest first). */
  events: z.array(timelineEventSchema),
  /** Minutes after midnight now, when `date` is today (for a "Now" marker). */
  now: z.number().nullable(),
});
export type TimelineResponse = z.infer<typeof timelineResponseSchema>;

/** "07:36", or "23:30" for -30 (the evening before). */
export function timelineClock(min: number): string {
  const m = ((Math.round(min) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}
