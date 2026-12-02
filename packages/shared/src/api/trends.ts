import { z } from "zod";
import type { Requester } from "./progress-client";

/** The charts on Progress › Body: what the web stats page draws, for the apps. */

const period = z.enum(["week", "month", "year"]);

export const balanceSchema = z.object({
  period,
  from: z.string(),
  to: z.string(),
  days: z.number(),
  counted: z.number(),
  eaten: z.number(),
  burned: z.number(),
  balance: z.number(),
  avgDaily: z.number().nullable(),
  estimateKg: z.number().nullable(),
  scale: z.object({ change: z.number(), from: z.number(), to: z.number(), weighIns: z.number() }).nullable(),
  vsTarget: z.number().nullable(),
  vsTargetDays: z.number(),
  compareDays: z.number(),
  estimatedBurn: z.boolean(),
  bars: z.array(z.object({ label: z.string(), value: z.number().nullable(), date: z.string() })),
});

export const balanceOverviewSchema = z.object({
  byPeriod: z.object({ week: balanceSchema, month: balanceSchema, year: balanceSchema }),
  verdicts: z.object({ week: z.string().nullable(), month: z.string().nullable(), year: z.string().nullable() }),
  direction: z.enum(["lose", "gain", "maintain"]),
  /** The plan's daily deficit or surplus. */
  planDaily: z.number().nullable(),
});
export type BalanceOverview = z.infer<typeof balanceOverviewSchema>;

export const trendsResponseSchema = z.object({
  balance: balanceOverviewSchema,
  checkin: z.object({
    metrics: z.array(z.object({ label: z.string(), value: z.string(), change: z.string(), trend: z.enum(["up", "down", "none"]), note: z.string().nullable() })),
    small: z.array(z.object({ label: z.string(), value: z.string(), sub: z.string() })),
    tips: z.array(z.string()),
  }),
  training: z.object({
    /** Oldest first, 12 weeks; `week` is its Monday. "garmin" counts every synced activity. */
    weeks: z.array(z.object({ week: z.string(), gymSessions: z.number(), gymMin: z.number(), garminSessions: z.number(), garminMin: z.number() })),
    types: z.array(z.object({ type: z.string(), count: z.number(), minutes: z.number(), km: z.number(), kcal: z.number() })),
  }),
  /** Working sets per week, oldest first. */
  volume: z.array(z.object({ week: z.string(), sets: z.number() })),
  exercises: z.array(
    z.object({
      id: z.number(),
      name: z.string(),
      points: z.array(z.object({ date: z.string(), topWeight: z.number(), volume: z.number(), bestE1rm: z.number() })),
    }),
  ),
});
export type TrendsResponse = z.infer<typeof trendsResponseSchema>;

export function trendMethods(request: Requester) {
  return {
    trends: (): Promise<TrendsResponse> => request("GET", "/api/v1/stats/trends", trendsResponseSchema),
  };
}
