import { z } from "zod";
import { okResponseSchema, ymdSchema, type OkResponse } from "./food";
import type { Requester } from "./progress-client";
import { workoutIdResponseSchema, type WorkoutIdResponse } from "./workouts";

/** Social: profiles, follows, the activity feed, thumbs up and the shared workout library. */

/** What someone can choose to show on Social. Nothing is shown until it is turned on. */
export const SHARE_STATS = [
  { key: "activities", label: "Workouts and activities", hint: "Each session in the feed: name, time, distance, calories burned, exercises and weights" },
  { key: "training_streak", label: "Move goal", hint: "How many weeks you hit your move goal" },
  { key: "food_streak", label: "Food goal", hint: "How many weeks you hit your food logging goal" },
  { key: "calorie_consistency", label: "Calorie consistency", hint: "How often you land within 10% of your target. Your calories stay hidden" },
  { key: "calories", label: "Average calories", hint: "Your average calories and protein a day, last 30 days" },
  { key: "prs", label: "Personal records", hint: "Your three best lifts" },
  { key: "steps", label: "Steps", hint: "Average steps a day, last 30 days" },
  { key: "sleep", label: "Sleep", hint: "Average hours a night, last 30 days" },
] as const;
export type ShareStat = (typeof SHARE_STATS)[number]["key"];
export const SHARE_STAT_KEYS = SHARE_STATS.map((s) => s.key) as [ShareStat, ...ShareStat[]];

export const HANDLE_RE = /^[a-z0-9_]{3,20}$/;
/** "Rich Q!" -> "rich_q", a starting point for a handle. */
export const suggestHandle = (name: string) => {
  const h = name.normalize("NFKD").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 20);
  return h.length >= 3 ? h : "";
};

/** The message that goes with an invite link (`<site>/i/<handle>`). */
export const inviteText = (handle: string) => `Train with me on One Up. I'm @${handle}.`;

const handleSchema = z.string().trim().toLowerCase().regex(HANDLE_RE);

export const profileRequestSchema = z.object({
  handle: handleSchema,
  displayName: z.string().trim().min(1).max(40),
  bio: z.string().trim().max(160).nullable(),
  isPrivate: z.boolean(),
  shared: z.array(z.enum(SHARE_STAT_KEYS)).max(SHARE_STAT_KEYS.length),
  /** Left out by older apps: then it stays as it was. */
  showBadges: z.boolean().optional(),
});
export type ProfileRequest = z.infer<typeof profileRequestSchema>;

export const myProfileResponseSchema = z.object({
  profile: profileRequestSchema.nullable(),
  followers: z.number(),
  following: z.number(),
  requests: z.number(),
  suggestedName: z.string(),
});
export type MyProfileResponse = z.infer<typeof myProfileResponseSchema>;

/** You to them: nothing, asked (private account), following, or it is you. */
export const relationSchema = z.enum(["none", "requested", "following", "self"]);
export type Relation = z.infer<typeof relationSchema>;

export const personSchema = z.object({ handle: z.string(), name: z.string(), bio: z.string().nullable(), isPrivate: z.boolean(), relation: relationSchema });
export type Person = z.infer<typeof personSchema>;
export const peopleResponseSchema = z.object({ people: z.array(personSchema) });
export const facebookResponseSchema = z.object({ /** False until the site has a Facebook app set up. */ available: z.boolean(), connected: z.boolean(), people: z.array(personSchema) });
export type FacebookResponse = z.infer<typeof facebookResponseSchema>;
export type PeopleResponse = z.infer<typeof peopleResponseSchema>;

export const feedItemSchema = z.object({
  /** "w:12" (a logged workout) or "a:apple-…" (a watch activity). */
  key: z.string(),
  owner: z.object({ handle: z.string(), name: z.string() }),
  mine: z.boolean(),
  title: z.string(),
  /** "Strength", "Running"… */
  type: z.string(),
  date: ymdSchema,
  /** HH:MM where it happened, when known. */
  time: z.string().nullable(),
  minutes: z.number().nullable(),
  distanceKm: z.number().nullable(),
  kcal: z.number().nullable(),
  sets: z.number(),
  volumeKg: z.number(),
  exercises: z.array(z.object({ name: z.string(), sets: z.number(), best: z.string() })),
  likes: z.number(),
  liked: z.boolean(),
  /** Off the feed; only ever true on your own. */
  hidden: z.boolean(),
});
export type FeedItem = z.infer<typeof feedItemSchema>;
export const feedResponseSchema = z.object({ items: z.array(feedItemSchema), next: z.string().nullable() });
export type FeedResponse = z.infer<typeof feedResponseSchema>;

/** Everything one person did in a day, as one post. `key` is "d:<date>"; a thumbs up on it is for the whole day. */
export const feedDaySchema = z.object({
  key: z.string(),
  owner: z.object({ handle: z.string(), name: z.string() }),
  mine: z.boolean(),
  date: ymdSchema,
  minutes: z.number().nullable(),
  distanceKm: z.number().nullable(),
  kcal: z.number().nullable(),
  sets: z.number(),
  volumeKg: z.number(),
  likes: z.number(),
  liked: z.boolean(),
  /** The main session first. */
  sessions: z.array(feedItemSchema),
});
export type FeedDay = z.infer<typeof feedDaySchema>;
export const feedDaysResponseSchema = z.object({ days: z.array(feedDaySchema), next: z.string().nullable() });
export type FeedDaysResponse = z.infer<typeof feedDaysResponseSchema>;

const isLift = (s: FeedItem) => s.key.startsWith("w:");
/** Lines for a day's post: a logged workout or a session of 20 minutes and up stands alone, small ones of a kind are added up ("Walking, 6 times"). */
export function feedLines(sessions: FeedItem[]): { key: string; title: string; minutes: number | null; distanceKm: number | null; count: number; items: FeedItem[] }[] {
  const big = sessions.filter((s) => isLift(s) || (s.minutes ?? 0) >= 20);
  const small = new Map<string, FeedItem[]>();
  for (const s of sessions) if (!big.includes(s)) small.set(s.type, [...(small.get(s.type) ?? []), s]);
  const sum = (xs: (number | null)[]) => xs.reduce<number>((a, b) => a + (b ?? 0), 0) || null;
  const line = (items: FeedItem[], title: string) => ({ key: items[0].key, title, minutes: sum(items.map((i) => i.minutes)), distanceKm: Math.round((sum(items.map((i) => i.distanceKm)) ?? 0) * 100) / 100 || null, count: items.length, items });
  return [...big.map((s) => line([s], s.title)), ...[...small].map(([type, items]) => line(items, items.length > 1 ? type : items[0].title))];
}
export type FeedScope = "following" | "everyone";

export const sharedWorkoutSchema = z.object({
  id: z.number(),
  title: z.string(),
  description: z.string().nullable(),
  author: z.object({ handle: z.string(), name: z.string() }),
  mine: z.boolean(),
  createdAt: z.string(),
  likes: z.number(),
  liked: z.boolean(),
  exercises: z.array(z.object({ name: z.string(), muscleGroup: z.string(), equipment: z.string(), sets: z.number(), reps: z.string() })),
});
export type SharedWorkout = z.infer<typeof sharedWorkoutSchema>;
export const sharedWorkoutsResponseSchema = z.object({ workouts: z.array(sharedWorkoutSchema) });
export type SharedWorkoutsResponse = z.infer<typeof sharedWorkoutsResponseSchema>;
export const sharedWorkoutResponseSchema = z.object({ workout: sharedWorkoutSchema });
export type SharedWorkoutResponse = z.infer<typeof sharedWorkoutResponseSchema>;
export type WorkoutSort = "popular" | "new";

/** One number on a profile. Only the ones the person turned on are ever sent. */
export const profileStatSchema = z.object({ key: z.enum(SHARE_STAT_KEYS), label: z.string(), value: z.string(), sub: z.string().nullable() });
export type ProfileStat = z.infer<typeof profileStatSchema>;

export const userProfileResponseSchema = z.object({
  person: personSchema,
  followers: z.number(),
  following: z.number(),
  /** A private account you don't follow: stats and activities are left out. */
  locked: z.boolean(),
  stats: z.array(profileStatSchema),
  recent: z.array(feedItemSchema),
  /** The same activities, one post a day. */
  days: z.array(feedDaySchema).optional(),
  /** Ids of earned badges, newest first; left out unless they show them. */
  badges: z.array(z.string()).nullable().optional(),
  workouts: z.array(sharedWorkoutSchema),
});
export type UserProfileResponse = z.infer<typeof userProfileResponseSchema>;

export const personActionSchema = z.object({
  /** accept, decline and remove are about them following you. */
  action: z.enum(["follow", "unfollow", "accept", "decline", "remove", "block", "unblock", "report"]),
  reason: z.string().max(300).optional(),
});
export type PersonAction = z.infer<typeof personActionSchema>["action"];

const itemKeySchema = z.string().regex(/^(w:\d{1,12}|a:[\w-]{1,40})$/);
const dayKeySchema = z.string().regex(/^d:\d{4}-\d{2}-\d{2}$/);
export const likeRequestSchema = z.object({ owner: handleSchema, key: z.union([itemKeySchema, dayKeySchema]), on: z.boolean() });
export type LikeRequest = z.infer<typeof likeRequestSchema>;
export const hideRequestSchema = z.object({ key: itemKeySchema, on: z.boolean() });
export type HideRequest = z.infer<typeof hideRequestSchema>;

export const publishWorkoutRequestSchema = z.object({
  workoutId: z.number().int().positive(),
  title: z.string().trim().min(1).max(80),
  description: z.string().trim().max(500).nullable(),
});
export type PublishWorkoutRequest = z.infer<typeof publishWorkoutRequestSchema>;
export const sharedWorkoutActionSchema = z.object({ action: z.enum(["like", "unlike", "save", "report"]), reason: z.string().max(300).optional() });
export type SharedWorkoutAction = z.infer<typeof sharedWorkoutActionSchema>["action"];

/* ---------------- Watch activity <-> logged workout ---------------- */

/** A synced watch activity with no exercises yet, and the logged workouts it could belong to. */
export const watchLinkPromptSchema = z.object({
  activity: z.object({
    activityId: z.string(),
    name: z.string(),
    date: ymdSchema,
    time: z.string().nullable(),
    minutes: z.number().nullable(),
    kcal: z.number().nullable(),
    /** "garmin" | "apple" | "health_connect" | "oura" */
    source: z.string(),
  }),
  /** Best match first. Empty: nothing was logged, so ask what they did. */
  candidates: z.array(
    z.object({ id: z.number(), name: z.string(), date: ymdSchema, time: z.string().nullable(), exercises: z.number(), sets: z.number(), overlaps: z.boolean() }),
  ),
});
export type WatchLinkPrompt = z.infer<typeof watchLinkPromptSchema>;
export const watchLinksResponseSchema = z.object({ prompts: z.array(watchLinkPromptSchema) });
export type WatchLinksResponse = z.infer<typeof watchLinksResponseSchema>;
const activityIdSchema = z.string().regex(/^[\w-]{1,40}$/);
export const watchLinkRequestSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("link"), activityId: activityIdSchema, workoutId: z.number().int().positive() }),
  z.object({ action: z.literal("unlink"), workoutId: z.number().int().positive() }),
  z.object({ action: z.literal("dismiss"), activityId: activityIdSchema }),
]);
export type WatchLinkRequest = z.infer<typeof watchLinkRequestSchema>;

/** Client methods for Social and watch links. Spread into the client in client.ts. */
export function socialMethods(request: Requester) {
  const user = (handle: string) => `/api/v1/social/users/${encodeURIComponent(handle)}`;
  return {
    myProfile: (): Promise<MyProfileResponse> => request("GET", "/api/v1/social/profile", myProfileResponseSchema),
    saveProfile: (body: ProfileRequest): Promise<OkResponse> => request("PUT", "/api/v1/social/profile", okResponseSchema, body),
    leaveSocial: (): Promise<OkResponse> => request("DELETE", "/api/v1/social/profile", okResponseSchema, {}),
    feed: (scope: FeedScope, before?: string): Promise<FeedResponse> =>
      request("GET", `/api/v1/social/feed?scope=${scope}${before ? `&before=${encodeURIComponent(before)}` : ""}`, feedResponseSchema),
    feedDays: (scope: FeedScope, before?: string): Promise<FeedDaysResponse> =>
      request("GET", `/api/v1/social/feed?by=day&scope=${scope}${before ? `&before=${encodeURIComponent(before)}` : ""}`, feedDaysResponseSchema),
    searchPeople: (q: string): Promise<PeopleResponse> => request("GET", `/api/v1/social/people?q=${encodeURIComponent(q)}`, peopleResponseSchema),
    peopleList: (list: "followers" | "following" | "requests" | "blocked"): Promise<PeopleResponse> => request("GET", `/api/v1/social/people?list=${list}`, peopleResponseSchema),
    facebookFriends: (): Promise<FacebookResponse> => request("GET", "/api/v1/social/facebook", facebookResponseSchema),
    disconnectFacebook: (): Promise<OkResponse> => request("DELETE", "/api/v1/social/facebook", okResponseSchema, {}),
    userProfile: (handle: string): Promise<UserProfileResponse> => request("GET", user(handle), userProfileResponseSchema),
    personAction: (handle: string, action: PersonAction, reason?: string): Promise<OkResponse> => request("POST", user(handle), okResponseSchema, { action, reason }),
    likeActivity: (body: LikeRequest): Promise<OkResponse> => request("POST", "/api/v1/social/like", okResponseSchema, body),
    hideActivity: (body: HideRequest): Promise<OkResponse> => request("POST", "/api/v1/social/hide", okResponseSchema, body),
    sharedWorkouts: (q: string, sort: WorkoutSort): Promise<SharedWorkoutsResponse> =>
      request("GET", `/api/v1/social/workouts?sort=${sort}&q=${encodeURIComponent(q)}`, sharedWorkoutsResponseSchema),
    sharedWorkout: (id: number): Promise<SharedWorkoutResponse> => request("GET", `/api/v1/social/workouts/${id}`, sharedWorkoutResponseSchema),
    publishWorkout: (body: PublishWorkoutRequest): Promise<WorkoutIdResponse> => request("POST", "/api/v1/social/workouts", workoutIdResponseSchema, body),
    unpublishWorkout: (id: number): Promise<OkResponse> => request("DELETE", `/api/v1/social/workouts/${id}`, okResponseSchema, {}),
    sharedWorkoutAction: (id: number, action: SharedWorkoutAction, reason?: string): Promise<OkResponse> => request("POST", `/api/v1/social/workouts/${id}`, okResponseSchema, { action, reason }),
    /** Starts a shared workout with its sets and reps as targets. Fails (400) while another workout is unfinished. */
    startSharedWorkout: (id: number): Promise<WorkoutIdResponse> => request("POST", `/api/v1/social/workouts/${id}/start`, workoutIdResponseSchema, {}),
    watchLinks: (): Promise<WatchLinksResponse> => request("GET", "/api/v1/watch-links", watchLinksResponseSchema),
    watchLink: (body: WatchLinkRequest): Promise<OkResponse> => request("POST", "/api/v1/watch-links", okResponseSchema, body),
    /** Opens (or reopens) the workout holding a watch activity's exercises. */
    logForActivity: (activityId: string): Promise<WorkoutIdResponse> => request("POST", `/api/v1/activities/${encodeURIComponent(activityId)}/workout`, workoutIdResponseSchema, {}),
  };
}
