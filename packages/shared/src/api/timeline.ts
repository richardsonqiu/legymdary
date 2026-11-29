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

/** Parts of the day the timeline is grouped into (minutes after midnight, exclusive end). */
export const DAY_PARTS = [
  { key: "morning", label: "Morning", until: 12 * 60 },
  { key: "afternoon", label: "Afternoon", until: 18 * 60 },
  { key: "night", label: "Night", until: Infinity },
] as const;
export type DayPart = (typeof DAY_PARTS)[number]["key"];

/** Events (already morning to night) split into Morning, Afternoon and Night; empty parts are left out. Last night's sleep counts as morning. */
export function timelineSections(events: TimelineEvent[]) {
  return DAY_PARTS.map((p, i) => ({
    key: p.key as DayPart,
    label: p.label,
    events: events.filter((e) => e.start < p.until && (i === 0 || e.start >= DAY_PARTS[i - 1].until)),
  })).filter((s) => s.events.length > 0);
}

/**
 * Where the "Now" marker goes: in the section for the current part of the day,
 * before its first event still to come (index), or after its last (-1). If that
 * part has no events yet, after the last section that is already over, or
 * before the first one.
 */
export function nowPlacement(sections: ReturnType<typeof timelineSections>, now: number | null): { section: number; index: number } | null {
  if (now == null || !sections.length) return null;
  const part = DAY_PARTS.findIndex((p) => now < p.until);
  const order = (k: DayPart) => DAY_PARTS.findIndex((p) => p.key === k);
  const here = sections.findIndex((s) => order(s.key) === part);
  if (here >= 0) return { section: here, index: sections[here].events.findIndex((e) => e.start > now) };
  const before = sections.map((s) => order(s.key)).filter((o) => o < part).length;
  return before > 0 ? { section: before - 1, index: -1 } : { section: 0, index: 0 };
}
