import "dotenv/config";
import { eq } from "drizzle-orm";
import { db } from "./index";
import { users } from "./schema";
import { hashPassword } from "../lib/password";

/**
 * Local-only mock account for manual and simulator testing (web + mobile).
 * Creates the user if missing, or resets its password if it exists.
 * Run with: npm run db:seed:test-user   (then `npm run db:seed:demo` for sample data)
 * Refuses to run against a remote database.
 */
export const TEST_USER = {
  email: "test@legymdary.test",
  password: "testpass123",
  name: "Test User",
};

async function main() {
  const url = process.env.DATABASE_URL ?? "file:./local.db";
  if (!url.startsWith("file:")) {
    console.error(`Refusing to create a test user on a non-local database (${url.split("://")[0]}://…).`);
    process.exit(1);
  }

  const passwordHash = await hashPassword(TEST_USER.password);
  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, TEST_USER.email)).limit(1);
  if (existing) {
    await db.update(users).set({ passwordHash, name: TEST_USER.name }).where(eq(users.id, existing.id));
    console.log(`Reset password for ${TEST_USER.email}`);
  } else {
    await db.insert(users).values({ email: TEST_USER.email, name: TEST_USER.name, passwordHash });
    console.log(`Created ${TEST_USER.email}`);
  }
}

main().then(
  () => process.exit(0),
  (e) => {
    console.error(e);
    process.exit(1);
  },
);
