"use server";

import { badgesSeenRequestSchema, challengeRequestSchema, weekGoalsSchema, likeRequestSchema, personActionSchema, profileRequestSchema, publishWorkoutRequestSchema, sharedWorkoutActionSchema, watchLinkRequestSchema, type FeedDaysResponse, type FeedScope, type PersonAction, type SharedWorkoutAction, type WatchLinkRequest } from "@legymdary/shared";
import { revalidatePath } from "next/cache";
import { hideActivity, getFeedDays, leaveSocial, likeActivity, personAction, publishWorkout, saveProfile, sharedWorkoutAction, startSharedWorkout, unpublishWorkout } from "@/lib/services/social";
import { disconnectFacebook } from "@/lib/services/facebook";
import { RateLimitError, UserError } from "@/lib/services/util";
import { joinChallenge, markBadgesSeen, saveWeekGoals } from "@/lib/services/week";
import { dismissWatchLink, linkWorkout, unlinkWorkout } from "@/lib/services/watch-link";
import { requireUserId, userToday } from "@/lib/session";

/** Web actions for Social and watch links. The phone app calls the same services through /api/v1. */

type Result<T = object> = ({ ok: true } & T) | { error: string };

async function run<T extends object | void>(fn: (userId: string) => Promise<T>): Promise<Result<Exclude<T, void>>> {
  const userId = await requireUserId();
  try {
    const r = await fn(userId);
    // Not refresh(): that only updates the page you are on, and the preloaded tabs would keep showing the old one.
    revalidatePath("/", "layout");
    return { ok: true, ...(r ?? {}) } as Result<Exclude<T, void>>;
  } catch (e) {
    if (e instanceof UserError || e instanceof RateLimitError) return { error: e.message };
    throw e;
  }
}

export async function saveProfileAction(input: unknown): Promise<Result> {
  const p = profileRequestSchema.safeParse(input);
  if (!p.success) return { error: p.error.issues[0]?.path[0] === "handle" ? "Handles are 3 to 20 letters, numbers or underscores." : "Check the name and bio." };
  return run((userId) => saveProfile(userId, p.data));
}

export async function leaveSocialAction(): Promise<Result> {
  return run(leaveSocial);
}

export async function personActionAction(handle: string, action: PersonAction, reason?: string): Promise<Result> {
  const p = personActionSchema.safeParse({ action, reason });
  if (!p.success) return { error: "Invalid action" };
  return run((userId) => personAction(userId, String(handle), p.data.action, p.data.reason));
}

export async function likeActivityAction(owner: string, key: string, on: boolean): Promise<Result> {
  const p = likeRequestSchema.safeParse({ owner, key, on });
  if (!p.success) return { error: "Invalid activity" };
  return run((userId) => likeActivity(userId, p.data.owner, p.data.key, p.data.on));
}

export async function hideActivityAction(key: string, on: boolean): Promise<Result> {
  return run((userId) => hideActivity(userId, String(key), !!on));
}

export async function moreFeedAction(scope: FeedScope, before: string): Promise<Result<FeedDaysResponse>> {
  const userId = await requireUserId();
  try {
    return { ok: true, ...(await getFeedDays(userId, scope === "everyone" ? "everyone" : "following", await userToday(), String(before))) };
  } catch (e) {
    if (e instanceof UserError) return { error: e.message };
    throw e;
  }
}

export async function saveWeekGoalsAction(input: unknown): Promise<Result> {
  const p = weekGoalsSchema.safeParse(input);
  if (!p.success) return { error: "Pick a number of days for each goal." };
  return run(async (userId) => saveWeekGoals(userId, p.data, await userToday()));
}

export async function badgesSeenAction(ids: string[]): Promise<Result> {
  const p = badgesSeenRequestSchema.safeParse({ ids });
  if (!p.success) return { error: "Unknown badge" };
  return run((userId) => markBadgesSeen(userId, p.data.ids));
}

export async function joinChallengeAction(input: unknown): Promise<Result> {
  const p = challengeRequestSchema.safeParse(input);
  if (!p.success) return { error: "Pick a country from the list." };
  return run((userId) => joinChallenge(userId, p.data));
}

export async function disconnectFacebookAction(): Promise<Result> {
  return run(disconnectFacebook);
}

export async function publishWorkoutAction(input: unknown): Promise<Result<{ id: number }>> {
  const p = publishWorkoutRequestSchema.safeParse(input);
  if (!p.success) return { error: "Give it a title of up to 80 letters." };
  return run((userId) => publishWorkout(userId, p.data));
}

export async function unpublishWorkoutAction(id: number): Promise<Result> {
  return run((userId) => unpublishWorkout(userId, Number(id)));
}

export async function sharedWorkoutActionAction(id: number, action: SharedWorkoutAction, reason?: string): Promise<Result> {
  const p = sharedWorkoutActionSchema.safeParse({ action, reason });
  if (!p.success) return { error: "Invalid action" };
  return run((userId) => sharedWorkoutAction(userId, Number(id), p.data.action, p.data.reason));
}

export async function startSharedWorkoutAction(id: number): Promise<Result<{ id: number }>> {
  return run(async (userId) => {
    const w = await startSharedWorkout(userId, Number(id), await userToday());
    return w;
  });
}

export async function watchLinkAction(input: WatchLinkRequest): Promise<Result> {
  const p = watchLinkRequestSchema.safeParse(input);
  if (!p.success) return { error: "Invalid activity" };
  return run(async (userId) => {
    const b = p.data;
    if (b.action === "link") await linkWorkout(userId, b.workoutId, b.activityId);
    else if (b.action === "unlink") await unlinkWorkout(userId, b.workoutId);
    else await dismissWatchLink(userId, b.activityId);
    for (const path of ["/dashboard", "/log", "/history", "/social"]) revalidatePath(path);
  });
}
