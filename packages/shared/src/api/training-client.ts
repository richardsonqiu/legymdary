import { okResponseSchema, type OkResponse } from "./food";
import type { Requester } from "./progress-client";
import {
  activitiesResponseSchema,
  activityDetailResponseSchema,
  prsResponseSchema,
  workoutIdResponseSchema,
  workoutResponseSchema,
  type ActivitiesResponse,
  type ActivityDetailResponse,
  type PrsResponse,
  type SaveTemplateRequest,
  type TrainingDaysRequest,
  type UpdateWorkoutRequest,
  type WorkoutIdResponse,
  type WorkoutResponse,
} from "./workouts";

/** Client methods for training features the web had and the phone lacked. Spread into the client in client.ts. */
export function trainingMethods(request: Requester) {
  return {
    /** Starts a copy of the last finished workout (same exercises). Fails (400) when there is none or one is unfinished. */
    repeatLastWorkout: (): Promise<WorkoutIdResponse> => request("POST", "/api/v1/workouts/repeat-last", workoutIdResponseSchema, {}),
    updateWorkout: (id: number, body: UpdateWorkoutRequest): Promise<WorkoutResponse> => request("PATCH", `/api/v1/workouts/${id}`, workoutResponseSchema, body),
    saveTemplate: (body: SaveTemplateRequest): Promise<WorkoutIdResponse> => request("POST", "/api/v1/templates", workoutIdResponseSchema, body),
    deleteTemplate: (id: number): Promise<OkResponse> => request("DELETE", `/api/v1/templates/${id}`, okResponseSchema, {}),
    setTrainingDays: (body: TrainingDaysRequest): Promise<OkResponse> => request("PUT", "/api/v1/plan/training-days", okResponseSchema, body),
    prs: (): Promise<PrsResponse> => request("GET", "/api/v1/prs", prsResponseSchema),
    /** Synced watch / Apple Health / Health Connect workouts, newest first. */
    activities: (days = 30): Promise<ActivitiesResponse> => request("GET", `/api/v1/activities?days=${days}`, activitiesResponseSchema),
    /** One synced workout in detail (heart-rate zones, splits, training effect...). */
    activity: (id: string): Promise<ActivityDetailResponse> => request("GET", `/api/v1/activities/${encodeURIComponent(id)}`, activityDetailResponseSchema),
  };
}
