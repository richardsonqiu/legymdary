import { relations } from "drizzle-orm";
import {
  index,
  integer,
  primaryKey,
  real,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";
import type { AdapterAccountType } from "next-auth/adapters";

/* ------------------------------------------------------------------ */
/* Auth.js tables (users, OAuth accounts, sessions)                    */
/* ------------------------------------------------------------------ */

export const users = sqliteTable("user", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  name: text("name"),
  email: text("email").notNull(),
  emailVerified: integer("emailVerified", { mode: "timestamp_ms" }),
  image: text("image"),
  // Set only for email/password accounts; null for OAuth (e.g. Google) users.
  passwordHash: text("password_hash"),
});

export const accounts = sqliteTable(
  "account",
  {
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").$type<AdapterAccountType>().notNull(),
    provider: text("provider").notNull(),
    providerAccountId: text("providerAccountId").notNull(),
    refresh_token: text("refresh_token"),
    access_token: text("access_token"),
    expires_at: integer("expires_at"),
    token_type: text("token_type"),
    scope: text("scope"),
    id_token: text("id_token"),
    session_state: text("session_state"),
  },
  (account) => [
    primaryKey({ columns: [account.provider, account.providerAccountId] }),
  ],
);

export const sessions = sqliteTable("session", {
  sessionToken: text("sessionToken").primaryKey(),
  userId: text("userId")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expires: integer("expires", { mode: "timestamp_ms" }).notNull(),
});

export const verificationTokens = sqliteTable(
  "verificationToken",
  {
    identifier: text("identifier").notNull(),
    token: text("token").notNull(),
    expires: integer("expires", { mode: "timestamp_ms" }).notNull(),
  },
  (vt) => [primaryKey({ columns: [vt.identifier, vt.token] })],
);

/** What someone agreed to, and when. No row, or an older terms version = ask before the app opens. */
export const consents = sqliteTable("consents", {
  userId: text("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  /** LEGAL_VERSION of the Terms and Privacy Policy they accepted (this also states they are old enough). */
  termsVersion: text("terms_version"),
  termsAt: integer("terms_at", { mode: "timestamp_ms" }),
  /** Said yes to us keeping health data. */
  healthAt: integer("health_at", { mode: "timestamp_ms" }),
  /** AI features: null = never asked (older phone apps), false = off. */
  ai: integer("ai", { mode: "boolean" }),
  aiAt: integer("ai_at", { mode: "timestamp_ms" }),
  /** Said yes or no to being counted in the anonymous statistics we may sell or share; null = never asked, which means no. */
  share: integer("share", { mode: "boolean" }),
  shareAt: integer("share_at", { mode: "timestamp_ms" }),
  /** LEGAL_VERSION they saw when they chose. */
  shareVersion: text("share_version"),
});

/**
 * Exercise library. Rows with a null userId are the shared built-in library;
 * a non-null userId marks a user's own custom exercise.
 */
export const exercises = sqliteTable(
  "exercises",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    name: text("name").notNull(),
    muscleGroup: text("muscle_group").notNull(),
    equipment: text("equipment").notNull(),
    isCustom: integer("is_custom", { mode: "boolean" }).notNull().default(false),
    userId: text("user_id").references(() => users.id, { onDelete: "cascade" }),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [index("exercises_user_idx").on(t.userId)],
);

/**
 * A workout session. `date` is the calendar day (YYYY-MM-DD) the workout
 * belongs to; `finishedAt` is null while a session is still in progress.
 */
export const workouts = sqliteTable(
  "workouts",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    date: text("date").notNull(),
    notes: text("notes"),
    finishedAt: integer("finished_at", { mode: "timestamp_ms" }),
    /** Set when the workout came from a spreadsheet import (so the import can be undone). */
    importId: integer("import_id"),
    /** The watch activity this session's exercises belong to (Garmin / Oura / Apple id). */
    garminActivityId: text("garmin_activity_id"),
    /** Which planned session it was ("upper", "push", "full_a"…), for the next recommendation. */
    planKey: text("plan_key"),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [index("workouts_user_date_idx").on(t.userId, t.date)],
);

/** An exercise placed inside a workout session, with ordering. */
export const workoutExercises = sqliteTable(
  "workout_exercises",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    workoutId: integer("workout_id")
      .notNull()
      .references(() => workouts.id, { onDelete: "cascade" }),
    exerciseId: integer("exercise_id")
      .notNull()
      .references(() => exercises.id, { onDelete: "cascade" }),
    position: integer("position").notNull().default(0),
    /** Plan for this exercise (from a recommendation or template). */
    targetSets: integer("target_sets"),
    targetReps: text("target_reps"),
    targetWeight: real("target_weight"),
  },
  (t) => [index("workout_exercises_workout_idx").on(t.workoutId)],
);

/** A single logged set: reps + weight (kg), optionally a warmup. */
export const sets = sqliteTable(
  "sets",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    workoutExerciseId: integer("workout_exercise_id")
      .notNull()
      .references(() => workoutExercises.id, { onDelete: "cascade" }),
    reps: integer("reps").notNull(),
    weight: real("weight").notNull(),
    isWarmup: integer("is_warmup", { mode: "boolean" }).notNull().default(false),
    notes: text("notes"),
    position: integer("position").notNull().default(0),
  },
  (t) => [index("sets_workout_exercise_idx").on(t.workoutExerciseId)],
);

/** Body measurements logged per calendar day (one row per day). */
export const bodyStats = sqliteTable(
  "body_stats",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    date: text("date").notNull(),
    weight: real("weight"),
    waist: real("waist"),
    bodyFat: real("body_fat"),
    // "manual" (typed in the app) or "garmin" (imported from a Garmin scale).
    source: text("source").notNull().default("manual"),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [uniqueIndex("body_stats_user_date_unique").on(t.userId, t.date)],
);

/**
 * A logged meal. `date` is the user's local calendar day (YYYY-MM-DD).
 * Calories/macros are usually AI estimates from a photo, editable by the user.
 * `items` is a JSON array of { name, portion, calories, protein, carbs, fat }.
 * `photo` is a small JPEG thumbnail stored as a data URL (a few dozen KB).
 */
export const meals = sqliteTable(
  "meals",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    date: text("date").notNull(),
    mealType: text("meal_type").notNull().default("snack"),
    name: text("name").notNull(),
    calories: real("calories").notNull().default(0),
    protein: real("protein").notNull().default(0),
    carbs: real("carbs").notNull().default(0),
    fat: real("fat").notNull().default(0),
    items: text("items"),
    notes: text("notes"),
    photo: text("photo"),
    aiEstimated: integer("ai_estimated", { mode: "boolean" })
      .notNull()
      .default(false),
    /** When it was eaten, minutes after local midnight (0 to 1439). */
    eatenAt: integer("eaten_at"),
    /** Grams; null when unknown (older or hand-entered meals). */
    fiber: real("fiber"),
    /** Added sugars in grams; null when unknown. */
    sugar: real("sugar"),
    /** 1 whole foods, 2 simply prepared, 3 processed, 4 ultra-processed. */
    processing: integer("processing"),
    /** Short AI note on what the meal does for you. */
    advisor: text("advisor"),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [index("meals_user_date_idx").on(t.userId, t.date)],
);

/**
 * "My menu": meals the user pinned or created to log again with one tap.
 * Same shape as a meal, without a date.
 */
export const savedMeals = sqliteTable(
  "saved_meals",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    calories: real("calories").notNull().default(0),
    protein: real("protein").notNull().default(0),
    carbs: real("carbs").notNull().default(0),
    fat: real("fat").notNull().default(0),
    items: text("items"),
    photo: text("photo"),
    aiEstimated: integer("ai_estimated", { mode: "boolean" }).notNull().default(false),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [index("saved_meals_user_idx").on(t.userId)],
);

/**
 * A meal the user chose to skip (e.g. no breakfast). It frees that slot's share
 * of the day's calories for the other meals, and counts as "logged" so a skipped
 * meal is never mistaken for a forgotten one.
 */
export const skippedMeals = sqliteTable(
  "skipped_meals",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    date: text("date").notNull(),
    mealType: text("meal_type").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [uniqueIndex("skipped_meals_user_date_type_unique").on(t.userId, t.date, t.mealType)],
);

/**
 * One row per user: the profile needed for energy math plus weight / body-fat
 * goals. Everything is optional so the plan can be filled in gradually.
 */
export const goals = sqliteTable("goals", {
  userId: text("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  sex: text("sex"), // "male" | "female"
  birthYear: integer("birth_year"),
  heightCm: real("height_cm"),
  activityLevel: text("activity_level"), // key of ACTIVITY_LEVELS
  targetWeight: real("target_weight"),
  targetBodyFat: real("target_body_fat"),
  weeklyRate: real("weekly_rate"), // kg per week, absolute pace
  targetDate: text("target_date"), // YYYY-MM-DD the user wants to reach the goal by
  calorieOverride: real("calorie_override"),
  /**
   * "steady": the daily target stays the same until you change your goal or
   * update it (extra exercise becomes extra deficit). "adaptive": it follows
   * your burn and weight (changes of 50 kcal or more).
   */
  targetMode: text("target_mode").notNull().default("steady"),
  /** Gym sessions a week you plan (2–6), for the recommended workout. Null = worked out from history. */
  trainingDays: integer("training_days"),
  /** How often the target is reviewed: "weekly" (Mondays) or "monthly" (the 1st). */
  reviewCadence: text("review_cadence").notNull().default("weekly"),
  /** Set when you tap "Update to the plan's number" in steady mode. */
  relockedAt: integer("relocked_at", { mode: "timestamp_ms" }),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

/**
 * The calorie and macro target each day was given. Today's row follows the
 * plan (with small wobbles ignored); once a day is over its row is final, so
 * past days are always judged against the target they actually had.
 * The inputs are kept to explain why the target moved.
 */
export const dailyTargets = sqliteTable(
  "daily_targets",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    date: text("date").notNull(),
    calories: integer("calories").notNull(),
    protein: integer("protein"),
    carbs: integer("carbs"),
    fat: integer("fat"),
    /** Activity bonus added that day (when "adjust for activity" is on). */
    bonus: integer("bonus").notNull().default(0),
    /** Inputs at the time, for "why did it change?". */
    maintenance: integer("maintenance"),
    maintenanceSource: text("maintenance_source"),
    weight: real("weight"),
    weeklyRate: real("weekly_rate"),
    /** Fingerprint of the goal settings (goal, pace or date, custom calories, profile). */
    goalKey: text("goal_key"),
    /** Recalculated from history when this feature first ran (not seen live). */
    backfilled: integer("backfilled", { mode: "boolean" }).notNull().default(false),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [uniqueIndex("daily_targets_user_date_unique").on(t.userId, t.date)],
);

/**
 * Target reviews (weekly or monthly). The target only moves at a review:
 * the suggestion uses averaged inputs (weight trend line, average burn and
 * intake), and a steady target waits for the user to accept it.
 */
export const targetReviews = sqliteTable(
  "target_reviews",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    /** Monday (weekly) or the 1st (monthly) the review belongs to. */
    periodStart: text("period_start").notNull(),
    cadence: text("cadence").notNull(),
    current: integer("current").notNull(),
    suggested: integer("suggested"),
    suggestedProtein: integer("suggested_protein"),
    suggestedCarbs: integer("suggested_carbs"),
    suggestedFat: integer("suggested_fat"),
    /** What was applied (adaptive steps are capped at 100 kcal). */
    applied: integer("applied"),
    /** pending | updated | kept | auto | no_change | not_enough_data | too_early */
    decision: text("decision").notNull(),
    trendKgWeek: real("trend_kg_week"),
    loggedDays: integer("logged_days").notNull().default(0),
    avgIntake: integer("avg_intake"),
    avgBurn: integer("avg_burn"),
    decidedAt: integer("decided_at", { mode: "timestamp_ms" }),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [uniqueIndex("target_reviews_user_period_unique").on(t.userId, t.periodStart)],
);

/** One row per AI call (meal photo analysis) — powers the in-app spend view. */
export const aiUsage = sqliteTable(
  "ai_usage",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    feature: text("feature").notNull().default("meal_photo"),
    model: text("model").notNull(),
    inputTokens: integer("input_tokens").notNull().default(0),
    outputTokens: integer("output_tokens").notNull().default(0),
    costUsd: real("cost_usd").notNull().default(0),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [index("ai_usage_user_created_idx").on(t.userId, t.createdAt)],
);

/** A saved routine (e.g. "Push Day") to start workouts from. */
export const templates = sqliteTable(
  "templates",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    lastUsedAt: integer("last_used_at", { mode: "timestamp_ms" }),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [index("templates_user_idx").on(t.userId)],
);

/** Ordered exercises in a template, with an optional target set count. */
export const templateExercises = sqliteTable(
  "template_exercises",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    templateId: integer("template_id")
      .notNull()
      .references(() => templates.id, { onDelete: "cascade" }),
    exerciseId: integer("exercise_id")
      .notNull()
      .references(() => exercises.id, { onDelete: "cascade" }),
    position: integer("position").notNull().default(0),
    targetSets: integer("target_sets"),
  },
  (t) => [index("template_exercises_template_idx").on(t.templateId)],
);

/**
 * A user's Garmin Connect Personal API link. The API key is stored encrypted
 * (AES-256-GCM); the short-lived bearer token is cached encrypted too.
 */
export const garminConnections = sqliteTable("garmin_connections", {
  userId: text("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  apiKeyEnc: text("api_key_enc").notNull(),
  keyHint: text("key_hint").notNull(),
  tokenEnc: text("token_enc"),
  tokenExpiresAt: integer("token_expires_at", { mode: "timestamp_ms" }),
  status: text("status").notNull().default("ok"), // "ok" | "error"
  lastError: text("last_error"),
  lastSyncAt: integer("last_sync_at", { mode: "timestamp_ms" }),
  /** Add part of the day's extra activity burn to the calorie target. */
  adjustForActivity: integer("adjust_for_activity", { mode: "boolean" })
    .notNull()
    .default(false),
  /** How far back the full-detail importer goes (days). */
  historyDays: integer("history_days").notNull().default(90),
  /** Set when Garmin rate-limits the importer; it resumes after this time. */
  importPausedUntil: integer("import_paused_until", { mode: "timestamp_ms" }),
  connectedAt: integer("connected_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

/**
 * Oura Ring connection (OAuth). Tokens are encrypted like the Garmin key.
 * Oura rotates refresh tokens: every refresh stores the new one.
 */
export const ouraConnections = sqliteTable("oura_connections", {
  userId: text("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  accessTokenEnc: text("access_token_enc").notNull(),
  refreshTokenEnc: text("refresh_token_enc").notNull(),
  expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
  scopes: text("scopes").notNull().default(""),
  status: text("status").notNull().default("ok"), // "ok" | "error"
  lastError: text("last_error"),
  lastSyncAt: integer("last_sync_at", { mode: "timestamp_ms" }),
  /** Oldest day fetched so far (the first sync backfills 90 days). */
  backfilledFrom: text("backfilled_from"),
  connectedAt: integer("connected_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

/**
 * Daily numbers per device, before preferences are applied. garmin_daily
 * holds the result (one row per day) that the rest of the app reads; it is
 * rebuilt from these rows by resolveDays() in lib/sources.ts.
 */
export const sourceDaily = sqliteTable(
  "source_daily",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    date: text("date").notNull(),
    /** "garmin" | "apple" | "oura" */
    source: text("source").notNull(),
    totalKcal: real("total_kcal"),
    activeKcal: real("active_kcal"),
    bmrKcal: real("bmr_kcal"),
    consumedKcal: real("consumed_kcal"),
    steps: integer("steps"),
    intensityMinutes: integer("intensity_minutes"),
    restingHr: integer("resting_hr"),
    stressAvg: integer("stress_avg"),
    bodyBatteryHigh: integer("body_battery_high"),
    bodyBatteryLow: integer("body_battery_low"),
    bodyBatteryCharged: integer("body_battery_charged"),
    bodyBatteryDrained: integer("body_battery_drained"),
    sleepSeconds: integer("sleep_seconds"),
    sleepScore: integer("sleep_score"),
    hrvLastNight: integer("hrv_last_night"),
    hrvWeeklyAvg: integer("hrv_weekly_avg"),
    hrvStatus: text("hrv_status"),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [uniqueIndex("source_daily_user_date_source_unique").on(t.userId, t.date, t.source)],
);

/**
 * Which device to use for what. Each value is a device ("garmin", "apple",
 * "oura") or "auto" (Garmin, then Oura, then Apple). Days the chosen device
 * has no data for fall back to the others.
 */
export const sourcePrefs = sqliteTable("source_prefs", {
  userId: text("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  sleep: text("sleep").notNull().default("auto"),
  recovery: text("recovery").notNull().default("auto"),
  activity: text("activity").notNull().default("auto"),
  workouts: text("workouts").notNull().default("auto"),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

/** One row per user per local calendar day: the device numbers after preferences (see source_daily). */
export const garminDaily = sqliteTable(
  "garmin_daily",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    date: text("date").notNull(),
    totalKcal: real("total_kcal"),
    activeKcal: real("active_kcal"),
    bmrKcal: real("bmr_kcal"),
    consumedKcal: real("consumed_kcal"),
    steps: integer("steps"),
    intensityMinutes: integer("intensity_minutes"),
    restingHr: integer("resting_hr"),
    stressAvg: integer("stress_avg"),
    bodyBatteryHigh: integer("body_battery_high"),
    bodyBatteryLow: integer("body_battery_low"),
    bodyBatteryCharged: integer("body_battery_charged"),
    bodyBatteryDrained: integer("body_battery_drained"),
    sleepSeconds: integer("sleep_seconds"),
    sleepScore: integer("sleep_score"),
    hrvLastNight: integer("hrv_last_night"),
    hrvWeeklyAvg: integer("hrv_weekly_avg"),
    hrvStatus: text("hrv_status"),
    /** Device the day's activity numbers came from: "garmin", "apple" or "oura". */
    source: text("source").notNull().default("garmin"),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [uniqueIndex("garmin_daily_user_date_unique").on(t.userId, t.date)],
);

/** Garmin activities (runs, rides, strength…) as summaries. */
export const garminActivities = sqliteTable(
  "garmin_activities",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    activityId: text("activity_id").notNull(),
    date: text("date").notNull(),
    startTimeLocal: text("start_time_local"),
    name: text("name").notNull(),
    type: text("type"),
    durationSec: real("duration_sec"),
    calories: real("calories"),
    avgHr: real("avg_hr"),
    distanceM: real("distance_m"),
    trainingLoad: real("training_load"),
    /**
     * Hidden because another device is preferred for workouts on that day
     * (see lib/sources.ts). Kept so changing the preference brings it back.
     */
    excluded: integer("excluded", { mode: "boolean" }).notNull().default(false),
    /** Set when the user said "not now" to "which workout was this?" (lib/services/watch-link.ts). */
    linkDismissedAt: integer("link_dismissed_at", { mode: "timestamp_ms" }),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [
    uniqueIndex("garmin_activities_user_activity_unique").on(t.userId, t.activityId),
    index("garmin_activities_user_date_idx").on(t.userId, t.date),
  ],
);

/**
 * Fixed-window rate-limit counters (login, sign-up, AI and Garmin calls).
 * Kept in the database so limits hold across serverless instances.
 */
export const rateLimits = sqliteTable("rate_limits", {
  key: text("key").primaryKey(),
  windowStart: integer("window_start").notNull(),
  count: integer("count").notNull().default(0),
});

/**
 * Bearer tokens for the native apps. Only the sha-256 of the token is stored,
 * so a database leak can't be replayed. Revoke by setting `revokedAt`.
 */
export const apiTokens = sqliteTable(
  "api_tokens",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull(),
    name: text("name"),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    lastUsedAt: integer("last_used_at", { mode: "timestamp_ms" }),
    expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
    revokedAt: integer("revoked_at", { mode: "timestamp_ms" }),
  },
  (t) => [uniqueIndex("api_tokens_hash_idx").on(t.tokenHash), index("api_tokens_user_idx").on(t.userId)],
);

/**
 * Lossless store of every Garmin Personal API response: one row per dataset
 * per day (or per activity / per snapshot). `payload` is the raw JSON, so any
 * field Garmin provides can be analysed later without re-fetching.
 */
export const garminRaw = sqliteTable(
  "garmin_raw",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    dataset: text("dataset").notNull(),
    key: text("key").notNull(), // YYYY-MM-DD, activity id, or "latest"
    date: text("date"), // local calendar day the row belongs to, when known
    payload: text("payload").notNull(),
    fetchedAt: integer("fetched_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [
    uniqueIndex("garmin_raw_user_dataset_key_unique").on(t.userId, t.dataset, t.key),
    index("garmin_raw_user_date_idx").on(t.userId, t.date),
  ],
);

/** Per-user import progress for each Garmin dataset. */
export const garminDatasets = sqliteTable(
  "garmin_datasets",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    dataset: text("dataset").notNull(),
    /** "ok" | "unavailable" (device/account has no such data) | "error" */
    status: text("status").notNull().default("ok"),
    lastError: text("last_error"),
    /** Oldest day fully fetched so far (backfill walks this backwards). */
    backfilledTo: text("backfilled_to"),
    /** Newest day fetched. */
    latestDate: text("latest_date"),
    emptyStreak: integer("empty_streak").notNull().default(0),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [uniqueIndex("garmin_datasets_user_dataset_unique").on(t.userId, t.dataset)],
);

/**
 * Body-composition scans (InBody or similar BIA). One per user per day.
 * Segmental values are JSON: { leftArm, rightArm, trunk, leftLeg, rightLeg }
 * each { kg, pct } (pct = % of the device's ideal for your height/weight).
 */
export const bodyScans = sqliteTable(
  "body_scans",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    date: text("date").notNull(),
    time: text("time"),
    device: text("device").notNull().default("InBody"),
    score: real("score"),
    weight: real("weight"),
    skeletalMuscle: real("skeletal_muscle"),
    fatMass: real("fat_mass"),
    bodyFatPct: real("body_fat_pct"),
    bmi: real("bmi"),
    visceralFat: real("visceral_fat"),
    waistHip: real("waist_hip"),
    totalBodyWater: real("total_body_water"),
    protein: real("protein"),
    mineral: real("mineral"),
    bmr: real("bmr"),
    smi: real("smi"),
    segmentalLean: text("segmental_lean"),
    segmentalFat: text("segmental_fat"),
    bodyType: text("body_type"),
    balance: text("balance"), // JSON { upper, lower, upperLower }
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [uniqueIndex("body_scans_user_date_unique").on(t.userId, t.date)],
);

/**
 * The latest Apple Health export a user uploaded. The export itself is parsed
 * in the browser; its daily rows, nights and workouts are stored in the same
 * tables as Garmin's (garmin_daily source "apple", garmin_activities and
 * garmin_raw keys starting "apple-", body_stats source "apple").
 */
export const appleHealthImports = sqliteTable("apple_health_imports", {
  userId: text("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  firstDate: text("first_date"),
  lastDate: text("last_date"),
  days: integer("days").notNull().default(0),
  nights: integer("nights").notNull().default(0),
  workouts: integer("workouts").notNull().default(0),
  weighIns: integer("weigh_ins").notNull().default(0),
  importedAt: integer("imported_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

/**
 * One spreadsheet import (Connections › Import file). Workouts it created carry
 * its id in workouts.import_id; cardio it created is listed in activity_ids
 * (garmin_activities / garmin_raw keys starting "sheet-"), so it can be undone.
 */
export const sheetImports = sqliteTable(
  "sheet_imports",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    fileName: text("file_name").notNull(),
    workouts: integer("workouts").notNull().default(0),
    sets: integer("sets").notNull().default(0),
    activities: integer("activities").notNull().default(0),
    /** JSON array of the cardio activity ids this import added. */
    activityIds: text("activity_ids").notNull().default("[]"),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [index("sheet_imports_user_idx").on(t.userId)],
);

/** One AI-written daily report per user per day (generated once, cached). */
export const dailyReports = sqliteTable(
  "daily_reports",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    date: text("date").notNull(),
    card: text("card").notNull(), // the computed day card (JSON) the report was written from
    report: text("report").notNull(), // structured report (JSON)
    model: text("model").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [uniqueIndex("daily_reports_user_date_unique").on(t.userId, t.date)],
);

/* ------------------------------------------------------------------ */
/* Social: profiles, follows, thumbs up, shared workouts               */
/* ------------------------------------------------------------------ */

/**
 * A user's public face. No row = not on Social at all: they can't be found,
 * followed or seen. `shared` is a JSON array of the stats they chose to show
 * (SHARE_STATS in @legymdary/shared); it starts empty, so sharing is opt-in.
 */
export const profiles = sqliteTable(
  "profiles",
  {
    userId: text("user_id")
      .primaryKey()
      .references(() => users.id, { onDelete: "cascade" }),
    /** Lowercase letters, numbers and _ . */
    handle: text("handle").notNull(),
    displayName: text("display_name").notNull(),
    bio: text("bio"),
    /** Followers need approval, and only they see activities and stats. */
    isPrivate: integer("is_private", { mode: "boolean" }).notNull().default(false),
    shared: text("shared").notNull().default("[]"),
    /** Earned badges on the profile; off until turned on. */
    showBadges: integer("show_badges", { mode: "boolean" }).notNull().default(false),
    /** On the weekly leaderboard; off until they join. */
    inChallenge: integer("in_challenge", { mode: "boolean" }).notNull().default(false),
    /** ISO code for the country leaderboard, if they chose one. */
    country: text("country"),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [uniqueIndex("profiles_handle_unique").on(t.handle), index("profiles_challenge_idx").on(t.inChallenge, t.country)],
);

export const follows = sqliteTable(
  "follows",
  {
    followerId: text("follower_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    followeeId: text("followee_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    /** "accepted", or "pending" until a private account approves it. */
    status: text("status").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [primaryKey({ columns: [t.followerId, t.followeeId] }), index("follows_followee_idx").on(t.followeeId, t.status)],
);

/** Neither side sees the other anywhere on Social. */
export const blocks = sqliteTable(
  "blocks",
  {
    blockerId: text("blocker_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    blockedId: text("blocked_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [primaryKey({ columns: [t.blockerId, t.blockedId] }), index("blocks_blocked_idx").on(t.blockedId)],
);

/**
 * Thumbs up on a feed item. The feed is read live from workouts and
 * garmin_activities, so an item is named by its owner and a key:
 * "w:<workout id>" or "a:<activity id>".
 */
export const feedLikes = sqliteTable(
  "feed_likes",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    ownerId: text("owner_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    itemKey: text("item_key").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [primaryKey({ columns: [t.userId, t.ownerId, t.itemKey] }), index("feed_likes_item_idx").on(t.ownerId, t.itemKey)],
);

/** Weekly goals (days a week), from the Monday they start. No row = the defaults in @legymdary/shared. */
export const weekGoals = sqliteTable(
  "week_goals",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    from: text("from").notNull(),
    move: integer("move").notNull(),
    food: integer("food").notNull(),
    balance: integer("balance").notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.from] })],
);

/** Badges earned (ids in packages/shared/src/badges.ts). Never taken back. */
export const badges = sqliteTable(
  "badges",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    badgeId: text("badge_id").notNull(),
    earnedOn: text("earned_on").notNull(),
    /** When we congratulated them; null = not yet. */
    seenAt: integer("seen_at", { mode: "timestamp_ms" }),
  },
  (t) => [primaryKey({ columns: [t.userId, t.badgeId] })],
);

/** Single activities the owner keeps off the feed. */
export const feedHidden = sqliteTable(
  "feed_hidden",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    itemKey: text("item_key").notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.itemKey] })],
);

/** A workout published to the library for everyone to try. Exercises are a snapshot, without weights. */
export const sharedWorkouts = sqliteTable(
  "shared_workouts",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    /** The logged workout it came from; publishing that one again updates this row. */
    sourceWorkoutId: integer("source_workout_id"),
    title: text("title").notNull(),
    description: text("description"),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [
    index("shared_workouts_created_idx").on(t.createdAt),
    uniqueIndex("shared_workouts_user_source_unique").on(t.userId, t.sourceWorkoutId),
  ],
);

export const sharedWorkoutExercises = sqliteTable(
  "shared_workout_exercises",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    sharedWorkoutId: integer("shared_workout_id")
      .notNull()
      .references(() => sharedWorkouts.id, { onDelete: "cascade" }),
    /** The built-in exercise; null for the author's own custom one (matched by name when used). */
    exerciseId: integer("exercise_id").references(() => exercises.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    muscleGroup: text("muscle_group").notNull(),
    equipment: text("equipment").notNull(),
    position: integer("position").notNull().default(0),
    sets: integer("sets").notNull(),
    /** "8" or "8–12". */
    reps: text("reps").notNull(),
  },
  (t) => [index("shared_workout_exercises_workout_idx").on(t.sharedWorkoutId)],
);

export const sharedWorkoutLikes = sqliteTable(
  "shared_workout_likes",
  {
    sharedWorkoutId: integer("shared_workout_id")
      .notNull()
      .references(() => sharedWorkouts.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [primaryKey({ columns: [t.sharedWorkoutId, t.userId] })],
);

/** "Report" on a profile or a shared workout, for the app owner to look at. */
export const reports = sqliteTable("reports", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  reporterId: text("reporter_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  /** "profile" (targetId = user id) or "workout" (targetId = shared workout id). */
  kind: text("kind").notNull(),
  targetId: text("target_id").notNull(),
  reason: text("reason"),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const workoutsRelations = relations(workouts, ({ many }) => ({
  workoutExercises: many(workoutExercises),
}));

export const workoutExercisesRelations = relations(
  workoutExercises,
  ({ one, many }) => ({
    workout: one(workouts, {
      fields: [workoutExercises.workoutId],
      references: [workouts.id],
    }),
    exercise: one(exercises, {
      fields: [workoutExercises.exerciseId],
      references: [exercises.id],
    }),
    sets: many(sets),
  }),
);

export const setsRelations = relations(sets, ({ one }) => ({
  workoutExercise: one(workoutExercises, {
    fields: [sets.workoutExerciseId],
    references: [workoutExercises.id],
  }),
}));

export const exercisesRelations = relations(exercises, ({ many }) => ({
  workoutExercises: many(workoutExercises),
}));

export type User = typeof users.$inferSelect;
export type Exercise = typeof exercises.$inferSelect;
export type NewExercise = typeof exercises.$inferInsert;
export type Workout = typeof workouts.$inferSelect;
export type WorkoutExercise = typeof workoutExercises.$inferSelect;
export type SetRow = typeof sets.$inferSelect;
export type BodyStat = typeof bodyStats.$inferSelect;
export type Meal = typeof meals.$inferSelect;
export type SavedMeal = typeof savedMeals.$inferSelect;
export type SheetImport = typeof sheetImports.$inferSelect;
export type SourceDaily = typeof sourceDaily.$inferSelect;
export type SourcePrefs = typeof sourcePrefs.$inferSelect;
export type DailyTarget = typeof dailyTargets.$inferSelect;
export type TargetReview = typeof targetReviews.$inferSelect;
export type Goals = typeof goals.$inferSelect;
export type Template = typeof templates.$inferSelect;
export type GarminDaily = typeof garminDaily.$inferSelect;
export type GarminActivity = typeof garminActivities.$inferSelect;
export type GarminConnection = typeof garminConnections.$inferSelect;
export type BodyScan = typeof bodyScans.$inferSelect;
export type Profile = typeof profiles.$inferSelect;
