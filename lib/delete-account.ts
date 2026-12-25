import { and, eq, inArray, is, like, type SQL } from "drizzle-orm";
import { getTableConfig, SQLiteTable, type SQLiteColumn } from "drizzle-orm/sqlite-core";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { decryptSecret } from "@/lib/garmin/crypto";
import { revokeToken } from "@/lib/oura/client";

const { users, workouts, workoutExercises, sets, templates, templateExercises, sharedWorkouts, sharedWorkoutExercises, sharedWorkoutLikes, reports, rateLimits, ouraConnections } = schema;

/** Every column that points at a user, read from the schema, so a table added later is covered too. */
const owned = (Object.values(schema) as unknown[])
  .filter((t): t is SQLiteTable => is(t, SQLiteTable) && t !== users)
  .flatMap((t) =>
    getTableConfig(t).foreignKeys.flatMap((fk) => {
      const r = fk.reference();
      return r.foreignTable === users ? [{ table: t, column: r.columns[0] as SQLiteColumn }] : [];
    }),
  );

/**
 * Deletes someone's account and everything in it, in one transaction. Rows are named one by one
 * and not left to ON DELETE CASCADE, which SQLite only follows when foreign keys are switched on.
 */
export async function deleteAccount(userId: string): Promise<void> {
  const [oura] = await db.select({ token: ouraConnections.accessTokenEnc }).from(ouraConnections).where(eq(ouraConnections.userId, userId)).limit(1);
  if (oura) {
    try {
      await revokeToken(decryptSecret(oura.token));
    } catch {
      /* best effort: the token goes with the account */
    }
  }
  const [user] = await db.select({ email: users.email }).from(users).where(eq(users.id, userId)).limit(1);

  const mine = db.select({ id: workouts.id }).from(workouts).where(eq(workouts.userId, userId));
  const entries = db.select({ id: workoutExercises.id }).from(workoutExercises).where(inArray(workoutExercises.workoutId, mine));
  const plans = db.select({ id: templates.id }).from(templates).where(eq(templates.userId, userId));
  const published = db.select({ id: sharedWorkouts.id }).from(sharedWorkouts).where(eq(sharedWorkouts.userId, userId));
  const del = (t: SQLiteTable, where: SQL | undefined) => db.delete(t).where(where);

  await db.batch([
    // Rows that hang off theirs, deepest first.
    del(sets, inArray(sets.workoutExerciseId, entries)),
    del(workoutExercises, inArray(workoutExercises.workoutId, mine)),
    del(templateExercises, inArray(templateExercises.templateId, plans)),
    del(sharedWorkoutLikes, inArray(sharedWorkoutLikes.sharedWorkoutId, published)),
    del(sharedWorkoutExercises, inArray(sharedWorkoutExercises.sharedWorkoutId, published)),
    del(reports, and(eq(reports.kind, "profile"), eq(reports.targetId, userId))),
    // Custom exercises last: the workouts above point at them.
    ...[...owned].sort((a, b) => Number(a.table === schema.exercises) - Number(b.table === schema.exercises)).map((o) => del(o.table, eq(o.column, userId))),
    del(rateLimits, like(rateLimits.key, `%:${userId}`)),
    ...(user ? [del(rateLimits, eq(rateLimits.key, `login:email:${user.email}`))] : []),
    del(users, eq(users.id, userId)),
  ]);
}
