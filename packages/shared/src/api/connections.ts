import { z } from "zod";
import { okResponseSchema, type OkResponse } from "./food";
import type { HealthSource } from "./health";
import type { Requester } from "./progress-client";

/** Garmin and the connections overview, for the apps' Account screens. No secrets are ever returned. */

export const garminStatusSchema = z.object({
  status: z.string(),
  keyHint: z.string(),
  lastError: z.string().nullable(),
  /** ISO times. */
  lastSyncAt: z.string().nullable(),
  connectedAt: z.string(),
  adjustForActivity: z.boolean(),
});
export type GarminStatusDto = z.infer<typeof garminStatusSchema>;
/** GET /api/v1/garmin; connect and disconnect answer with it too. */
export const garminStatusResponseSchema = z.object({ garmin: garminStatusSchema.nullable() });
export type GarminStatusResponse = z.infer<typeof garminStatusResponseSchema>;

export const syncSummarySchema = z.object({
  ok: z.boolean(),
  days: z.number(),
  activities: z.number(),
  weighIns: z.number(),
  error: z.string().optional(),
});
export type SyncSummaryDto = z.infer<typeof syncSummarySchema>;

const prefSchema = z.string();
export const prefsSchema = z.object({ sleep: prefSchema, recovery: prefSchema, activity: prefSchema, workouts: prefSchema });

export const connectionsResponseSchema = z.object({
  garmin: garminStatusSchema.nullable(),
  apple: z.object({ importedAt: z.string(), lastDate: z.string().nullable() }).nullable(),
  /** Android phones that synced Health Connect. */
  healthConnect: z.boolean(),
  /** A ring connected on the web. The apps don't manage it, but it can appear as a source. */
  oura: z.boolean(),
  prefs: prefsSchema,
  /** Devices whose direct sync has ended and whose history is still here. */
  paused: z.array(z.string()).optional(),
});
export type ConnectionsResponse = z.infer<typeof connectionsResponseSchema>;

export const connectGarminRequestSchema = z.object({ apiKey: z.string().min(1).max(4096) });
export const connectGarminResponseSchema = z.object({ sync: syncSummarySchema });
export const disconnectGarminRequestSchema = z.object({ deleteData: z.boolean() });
export const garminSettingsRequestSchema = z.object({ adjustForActivity: z.boolean() });

/** Home's guide, recap banner and this week's PRs: what web Home shows below the scores. */
export const homeResponseSchema = z.object({
  guide: z.object({
    onboarding: z.array(z.object({ text: z.string(), href: z.string(), done: z.boolean() })),
    now: z.array(z.object({ label: z.string(), value: z.string(), sub: z.string().optional(), warn: z.boolean().optional() })),
    target: z.object({ text: z.string(), detail: z.string().nullable(), tiles: z.array(z.object({ label: z.string(), value: z.string() })) }).nullable(),
    actions: z.array(z.object({ key: z.string(), text: z.string(), href: z.string(), done: z.boolean() })),
  }),
  recap: z.object({ period: z.enum(["week", "month"]), label: z.string() }).nullable(),
  /** The year recap, in December and early January. */
  yearRecap: z.object({ label: z.string() }).nullable().optional().catch(undefined),
  weekPrs: z.array(z.object({ exerciseId: z.number(), exerciseName: z.string(), weight: z.number(), reps: z.number(), date: z.string(), e1rm: z.number() })),
});
export type HomeResponse = z.infer<typeof homeResponseSchema>;

export const recommendedResponseSchema = z.object({
  recommendation: z.object({
    title: z.string(),
    planKey: z.string(),
    days: z.number(),
    minutes: z.number(),
    lighter: z.boolean(),
    why: z.array(z.string()),
    exercises: z.array(
      z.object({
        exerciseId: z.number(),
        name: z.string(),
        sets: z.number(),
        reps: z.string(),
        weight: z.number().nullable(),
        restSec: z.number(),
        progression: z.string(),
        last: z.object({ top: z.string() }).passthrough().nullable(),
      }),
    ),
  }),
});
export type RecommendedResponse = z.infer<typeof recommendedResponseSchema>;

export function connectionMethods(request: Requester) {
  return {
    connections: (): Promise<ConnectionsResponse> => request("GET", "/api/v1/connections", connectionsResponseSchema),
    setSourcePrefs: (prefs: z.infer<typeof prefsSchema>): Promise<OkResponse> => request("PUT", "/api/v1/connections", okResponseSchema, prefs),
    /** Checks the key with Garmin, stores it encrypted and imports 30 days. */
    connectGarmin: (apiKey: string): Promise<z.infer<typeof connectGarminResponseSchema>> => request("POST", "/api/v1/garmin", connectGarminResponseSchema, { apiKey }),
    syncGarmin: (): Promise<SyncSummaryDto> => request("POST", "/api/v1/garmin/sync", syncSummarySchema, {}),
    setGarminSettings: (adjustForActivity: boolean): Promise<OkResponse> => request("PATCH", "/api/v1/garmin", okResponseSchema, { adjustForActivity }),
    disconnectGarmin: (deleteData: boolean): Promise<OkResponse> => request("DELETE", "/api/v1/garmin", okResponseSchema, { deleteData }),
    /** Deletes what the phone's health store added; other devices and typed entries stay. */
    deleteHealthData: (source: HealthSource): Promise<OkResponse> => request("DELETE", "/api/v1/health/data", okResponseSchema, { source }),
    home: (): Promise<HomeResponse> => request("GET", "/api/v1/home", homeResponseSchema),
    recommendedWorkout: (): Promise<RecommendedResponse> => request("GET", "/api/v1/workouts/recommended", recommendedResponseSchema),
  };
}
