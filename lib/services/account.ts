import { eq, inArray, like } from "drizzle-orm";
import { getTableConfig, SQLiteTable } from "drizzle-orm/sqlite-core";
import { is } from "drizzle-orm";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { decryptSecret } from "@/lib/garmin/crypto";
import { revokeToken } from "@/lib/oura/client";

/**
 * Deletes a user's account and every piece of their data, immediately.
 *
 * Doesn't rely on database cascades (SQLite only enforces them when foreign
 * keys are switched on): child rows without a user column are deleted
 * through their parents first, then every table that has a user column,
 * then the user. Oura access is revoked with Oura on the way out.
 */
export async function deleteAccount(userId: string): Promise<void> {
  const [oura] = await db.select().from(schema.ouraConnections).where(eq(schema.ouraConnections.userId, userId)).limit(1);
  if (oura) {
    try {
      await revokeToken(decryptSecret(oura.accessTokenEnc));
    } catch {
      /* best effort: the data below is deleted either way */
    }
  }
  const [user] = await db.select({ email: schema.users.email }).from(schema.users).where(eq(schema.users.id, userId)).limit(1);

  // Rows reachable only through a parent.
  const workoutIds = db.select({ id: schema.workouts.id }).from(schema.workouts).where(eq(schema.workouts.userId, userId));
  const weIds = db.select({ id: schema.workoutExercises.id }).from(schema.workoutExercises).where(inArray(schema.workoutExercises.workoutId, workoutIds));
  await db.delete(schema.sets).where(inArray(schema.sets.workoutExerciseId, weIds));
  await db.delete(schema.workoutExercises).where(inArray(schema.workoutExercises.workoutId, workoutIds));
  const templateIds = db.select({ id: schema.templates.id }).from(schema.templates).where(eq(schema.templates.userId, userId));
  await db.delete(schema.templateExercises).where(inArray(schema.templateExercises.templateId, templateIds));

  // Every table with a user column (custom exercises last, after the rows that point at them).
  const tables = (Object.values(schema) as unknown[]).filter((t): t is SQLiteTable => is(t, SQLiteTable) && t !== schema.users);
  const withUser = tables
    .map((t) => ({ t, col: getTableConfig(t).columns.find((c) => c.name === "user_id" || c.name === "userId") }))
    .filter((x) => x.col)
    .sort((a, b) => Number(a.t === schema.exercises) - Number(b.t === schema.exercises));
  for (const { t, col } of withUser) await db.delete(t).where(eq(col!, userId));


  await db.delete(schema.rateLimits).where(like(schema.rateLimits.key, `%${userId}%`));
  if (user?.email) await db.delete(schema.verificationTokens).where(eq(schema.verificationTokens.identifier, user.email));
  await db.delete(schema.users).where(eq(schema.users.id, userId));
}
