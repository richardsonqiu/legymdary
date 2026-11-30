import { z } from "zod";

/** /api/v1/garmin: connect Garmin with a Personal API key, like the web Garmin page. No secrets are returned. */
export const garminStatusSchema = z.object({
  status: z.string(),
  lastError: z.string().nullable(),
  lastSyncAt: z.string().nullable(),
  /** Last 4 characters of the key. */
  keyHint: z.string(),
  connectedAt: z.string(),
});
export type GarminStatusDto = z.infer<typeof garminStatusSchema>;
export const garminStatusResponseSchema = z.object({ garmin: garminStatusSchema.nullable() });
export type GarminStatusResponse = z.infer<typeof garminStatusResponseSchema>;

export const garminConnectRequestSchema = z.object({ apiKey: z.string().trim().min(16).max(4096) });
export type GarminConnectRequest = z.infer<typeof garminConnectRequestSchema>;

export const garminSyncResponseSchema = z.object({
  ok: z.boolean(),
  days: z.number(),
  activities: z.number(),
  weighIns: z.number(),
  warnings: z.array(z.string()),
  error: z.string().optional(),
});
export type GarminSyncResponse = z.infer<typeof garminSyncResponseSchema>;
