import { z } from "zod";
import { BADGES } from "../badges";
import { COUNTRIES } from "../countries";
import { GOALS } from "../week";
import { okResponseSchema, ymdSchema, type OkResponse } from "./food";
import type { Requester } from "./progress-client";

/** Weekly goals, the weekly challenge, badges and leaderboards. */

const goalKey = z.enum(GOALS.map((g) => g.key) as ["move", "food", "balance"]);
const goalNumber = (k: (typeof GOALS)[number]["key"]) => {
  const g = GOALS.find((x) => x.key === k)!;
  return z.number().int().min(g.min).max(g.max);
};
export const weekGoalsSchema = z.object({ move: goalNumber("move"), food: goalNumber("food"), balance: goalNumber("balance") });

/** Badges travel by id; the pictures and words are in badges.ts. */
export const weekResponseSchema = z.object({
  from: ymdSchema,
  today: ymdSchema,
  goals: z.array(z.object({ key: goalKey, target: z.number(), done: z.number(), hit: z.boolean(), /** Monday first; null is still to come. */ days: z.array(z.boolean().nullable()) })),
  /** Set for next Monday when it differs from this week's. */
  nextGoals: weekGoalsSchema.nullable(),
  /** False without a calorie target: there is no budget to hit yet. */
  hasBudget: z.boolean(),
  challenge: z.object({ key: z.string(), title: z.string(), text: z.string(), target: z.number(), unit: z.string(), done: z.number(), hit: z.boolean() }),
  points: z.number(),
  run: z.object({ current: z.number(), best: z.number(), rest: z.boolean() }),
  badges: z.object({ earned: z.number(), total: z.number(), /** Earned and not shown to you yet. */ fresh: z.array(z.string()) }),
  /** The badge closest to done. */
  next: z.object({ id: z.string(), have: z.number() }).nullable(),
  /** Null until you join the leaderboard. */
  rank: z.object({ place: z.number(), of: z.number() }).nullable(),
  joined: z.boolean(),
});
export type WeekResponse = z.infer<typeof weekResponseSchema>;

export const badgesResponseSchema = z.object({
  earned: z.array(z.object({ id: z.string(), on: ymdSchema })),
  /** What you have so far, by family. */
  have: z.record(z.string(), z.number()),
});
export type BadgesResponse = z.infer<typeof badgesResponseSchema>;

export const boardScopeSchema = z.enum(["friends", "country", "global"]);
export type BoardScope = z.infer<typeof boardScopeSchema>;
export const boardResponseSchema = z.object({
  from: ymdSchema,
  scope: boardScopeSchema,
  joined: z.boolean(),
  country: z.string().nullable(),
  /** From the connection, to preselect; never saved unless you choose it. */
  suggestedCountry: z.string().nullable(),
  people: z.number(),
  /** The top 50, and you wherever you are. */
  rows: z.array(z.object({ place: z.number(), handle: z.string(), name: z.string(), country: z.string().nullable(), points: z.number(), hit: z.object({ move: z.boolean(), food: z.boolean(), balance: z.boolean() }), me: z.boolean() })),
});
export type BoardResponse = z.infer<typeof boardResponseSchema>;

const CODES = new Set(COUNTRIES.map((c) => c.code));
export const challengeRequestSchema = z.object({ on: z.boolean(), country: z.string().refine((c) => CODES.has(c)).nullable() });
export type ChallengeRequest = z.infer<typeof challengeRequestSchema>;
const IDS = new Set(BADGES.map((b) => b.id));
export const badgesSeenRequestSchema = z.object({ ids: z.array(z.string().refine((i) => IDS.has(i))).max(BADGES.length) });

export function weekMethods(request: Requester) {
  return {
    week: (): Promise<WeekResponse> => request("GET", "/api/v1/week", weekResponseSchema),
    /** A first choice counts at once; later changes start on Monday. */
    saveWeekGoals: (body: z.infer<typeof weekGoalsSchema>): Promise<OkResponse> => request("PUT", "/api/v1/week", okResponseSchema, body),
    badges: (): Promise<BadgesResponse> => request("GET", "/api/v1/badges", badgesResponseSchema),
    badgesSeen: (ids: string[]): Promise<OkResponse> => request("POST", "/api/v1/badges", okResponseSchema, { ids }),
    leaderboard: (scope: BoardScope, last = false): Promise<BoardResponse> => request("GET", `/api/v1/social/leaderboard?scope=${scope}${last ? "&week=last" : ""}`, boardResponseSchema),
    joinChallenge: (body: ChallengeRequest): Promise<OkResponse> => request("PUT", "/api/v1/social/leaderboard", okResponseSchema, body),
  };
}
