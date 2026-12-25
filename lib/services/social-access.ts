import { sql, type SQL } from "drizzle-orm";
import { blocks, follows, type profiles } from "@/db/schema";

/** Who may see whom, as conditions on a user id column. Shared by the feed, profiles and leaderboards. */
type UserCol = SQL | typeof profiles.userId;

export const notBlocked = (viewer: string, col: UserCol) =>
  sql`not exists (select 1 from ${blocks} b where (b.blocker_id = ${viewer} and b.blocked_id = ${col}) or (b.blocker_id = ${col} and b.blocked_id = ${viewer}))`;
export const followedBy = (viewer: string, col: UserCol) =>
  sql`exists (select 1 from ${follows} f where f.follower_id = ${viewer} and f.followee_id = ${col} and f.status = 'accepted')`;
