import { and, eq, inArray, isNull } from "drizzle-orm";
import type { db as Db } from "./index";
import { exercises, profiles, sharedWorkoutExercises, sharedWorkouts, users } from "./schema";

/**
 * Ready-made workouts, so the shared library is useful before many people have published.
 * They belong to one clearly named "One Up" account that nobody can sign in to (no password,
 * an address that can't exist). Thumbs up on them are people's own; none are made up.
 */
export const STARTER_USER_ID = "one-up-starter";

type Item = [name: string, sets: number, reps: string];
/** `key` is stable and negative: it stands in for the logged workout, so a re-run updates instead of adding. */
export const STARTER_WORKOUTS: { key: number; title: string; description: string; items: Item[] }[] = [
  { key: -1, title: "Full body A", description: "A good first gym session. Do it, rest a day, then do Full body B.\nRest 2 minutes between sets. Stop each set with one or two reps left.", items: [["Back Squat", 3, "6–10"], ["Barbell Bench Press", 3, "6–10"], ["Barbell Row", 3, "8–12"], ["Lateral Raise", 2, "12–15"], ["Cable Crunch", 2, "10–15"]] },
  { key: -2, title: "Full body B", description: "The other half of Full body A. Two or three sessions a week in turn is plenty to start.", items: [["Romanian Deadlift", 3, "6–10"], ["Overhead Press", 3, "6–10"], ["Lat Pulldown", 3, "8–12"], ["Walking Lunge", 2, "10–12"], ["Dumbbell Curl", 2, "10–15"]] },
  { key: -3, title: "Push day", description: "Chest, shoulders and triceps. Rest 2 to 3 minutes on the first two lifts, 1 to 2 on the rest.", items: [["Barbell Bench Press", 4, "6–8"], ["Overhead Press", 3, "6–10"], ["Incline Dumbbell Press", 3, "8–12"], ["Lateral Raise", 3, "12–15"], ["Triceps Pushdown", 3, "10–15"]] },
  { key: -4, title: "Pull day", description: "Back and biceps. Can't do a pull-up yet? Swap it for Lat Pulldown.", items: [["Pull-Up", 4, "5–10"], ["Barbell Row", 3, "6–10"], ["Seated Cable Row", 3, "8–12"], ["Face Pull", 3, "12–15"], ["Barbell Curl", 3, "8–12"]] },
  { key: -5, title: "Leg day", description: "Heavy first, then machines. Warm up the squat with two or three lighter sets.", items: [["Back Squat", 4, "5–8"], ["Romanian Deadlift", 3, "8–10"], ["Leg Press", 3, "10–12"], ["Lying Leg Curl", 3, "10–15"], ["Standing Calf Raise", 4, "10–15"]] },
  { key: -6, title: "Dumbbells only", description: "The whole body with one pair of dumbbells and a bench. Good for home or a hotel gym.", items: [["Bulgarian Split Squat", 3, "8–12"], ["Dumbbell Bench Press", 3, "8–12"], ["Dumbbell Row", 3, "8–12"], ["Seated Dumbbell Press", 3, "8–12"], ["Hammer Curl", 2, "10–15"]] },
  { key: -7, title: "No weights, just a bar", description: "Push, pull and core with your own body. Rest 90 seconds between sets.", items: [["Push-Up", 4, "8–20"], ["Pull-Up", 4, "3–10"], ["Triceps Dip", 3, "6–12"], ["Hanging Leg Raise", 3, "8–12"]] },
  { key: -8, title: "Arms in 30 minutes", description: "Go back and forth between a biceps and a triceps lift with 1 minute of rest.", items: [["Barbell Curl", 3, "8–12"], ["Skull Crusher", 3, "8–12"], ["Hammer Curl", 3, "10–12"], ["Triceps Pushdown", 3, "10–15"]] },
];

/** Adds or updates them. Safe to run on every deploy. */
export async function seedStarterWorkouts(db: typeof Db): Promise<number> {
  await db.insert(users).values({ id: STARTER_USER_ID, name: "One Up", email: "starter@one-up.invalid" }).onConflictDoNothing();
  await db.insert(profiles).values({ userId: STARTER_USER_ID, handle: "oneup", displayName: "One Up", bio: "Ready-made workouts from the app" }).onConflictDoNothing();
  const names = [...new Set(STARTER_WORKOUTS.flatMap((w) => w.items.map((i) => i[0])))];
  const library = new Map((await db.select().from(exercises).where(and(isNull(exercises.userId), inArray(exercises.name, names)))).map((e) => [e.name, e]));
  for (const w of STARTER_WORKOUTS) {
    const items = w.items.map(([name, sets, reps], position) => {
      const e = library.get(name);
      if (!e) throw new Error(`Starter workout "${w.title}" needs the built-in exercise "${name}"`);
      return { position, exerciseId: e.id, name, muscleGroup: e.muscleGroup, equipment: e.equipment, sets, reps };
    });
    const text = { title: w.title, description: w.description };
    const [row] = await db
      .insert(sharedWorkouts)
      // An old date keeps them below what people publish in "Newest".
      .values({ userId: STARTER_USER_ID, sourceWorkoutId: w.key, createdAt: new Date(Date.UTC(2026, 0, 1) - w.key * -1000), ...text })
      .onConflictDoUpdate({ target: [sharedWorkouts.userId, sharedWorkouts.sourceWorkoutId], set: text })
      .returning({ id: sharedWorkouts.id });
    await db.batch([db.delete(sharedWorkoutExercises).where(eq(sharedWorkoutExercises.sharedWorkoutId, row.id)), db.insert(sharedWorkoutExercises).values(items.map((i) => ({ sharedWorkoutId: row.id, ...i })))]);
  }
  return STARTER_WORKOUTS.length;
}
