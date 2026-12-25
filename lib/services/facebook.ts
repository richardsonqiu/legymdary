import { randomBytes } from "node:crypto";
import type { FacebookResponse } from "@legymdary/shared";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { facebookFriends, facebookLinks, profiles } from "@/db/schema";
import { notBlocked } from "./social-access";
import { peopleWhere } from "./social";
import { UserError } from "./util";

/**
 * "Friends from Facebook". Facebook only names friends who also connected this
 * app and agreed to share their friends list, so the list starts empty. We ask
 * once, keep the matching ids and throw the token away.
 *
 * Set-up: one app at https://developers.facebook.com with Facebook Login, the
 * redirect URI <site>/api/facebook/callback, and FACEBOOK_APP_ID /
 * FACEBOOK_APP_SECRET. `user_friends` needs Meta's App Review before people
 * outside the app's own testers can use it.
 */

const VERSION = process.env.FACEBOOK_GRAPH_VERSION || "v24.0";
const DIALOG = (process.env.FACEBOOK_DIALOG_BASE || "https://www.facebook.com").replace(/\/+$/, "");
const GRAPH = (process.env.FACEBOOK_GRAPH_BASE || "https://graph.facebook.com").replace(/\/+$/, "");
export const FB_STATE_COOKIE = "facebook_oauth_state";

export const facebookConfigured = () => !!process.env.FACEBOOK_APP_ID && !!process.env.FACEBOOK_APP_SECRET;
export const facebookRedirectUri = (request: Request) => process.env.FACEBOOK_REDIRECT_URI || `${new URL(request.url).origin}/api/facebook/callback`;
export const newState = (userId: string) => `${randomBytes(24).toString("base64url")}.${userId}`;

export function dialogUrl(state: string, redirectUri: string): string {
  const u = new URL(`${DIALOG}/${VERSION}/dialog/oauth`);
  u.search = new URLSearchParams({ client_id: process.env.FACEBOOK_APP_ID!, redirect_uri: redirectUri, state, scope: "public_profile,user_friends", response_type: "code" }).toString();
  return u.toString();
}

const ID_RE = /^\d{1,32}$/;

async function graph(path: string, params: Record<string, string>, token?: string): Promise<Record<string, unknown>> {
  const res = await fetch(`${GRAPH}/${VERSION}/${path}?${new URLSearchParams(params)}`, { headers: token ? { authorization: `Bearer ${token}` } : {}, signal: AbortSignal.timeout(15_000) });
  const json = (await res.json().catch(() => null)) as Record<string, unknown> | null;
  if (!res.ok || !json) throw new Error(`Facebook answered ${res.status} to ${path}`);
  return json;
}

/** Finishes sign-in: who they are and which friends connected before them. False when they didn't share their friends list. */
export async function connectFacebook(userId: string, code: string, redirectUri: string): Promise<{ shared: boolean }> {
  const t = await graph("oauth/access_token", { client_id: process.env.FACEBOOK_APP_ID!, client_secret: process.env.FACEBOOK_APP_SECRET!, redirect_uri: redirectUri, code });
  const token = String(t.access_token ?? "");
  const [me, perms] = await Promise.all([graph("me", { fields: "id" }, token), graph("me/permissions", {}, token)]);
  const id = String(me.id ?? "");
  if (!ID_RE.test(id)) throw new Error("Facebook sent no id");
  const shared = Array.isArray(perms.data) && perms.data.some((p) => p?.permission === "user_friends" && p?.status === "granted");
  if (!shared) return { shared: false };
  const ids: string[] = [];
  let after = "";
  for (let page = 0; page < 20; page++) {
    const f = await graph("me/friends", { fields: "id", limit: "500", ...(after ? { after } : {}) }, token);
    if (Array.isArray(f.data)) ids.push(...f.data.map((x) => String(x?.id ?? "")).filter((x) => ID_RE.test(x)));
    const paging = f.paging as { next?: string; cursors?: { after?: string } } | undefined;
    after = paging?.next ? (paging.cursors?.after ?? "") : "";
    if (!after) break;
  }
  await disconnectFacebook(userId);
  // The same Facebook account on another One Up account moves here.
  const [old] = await db.select({ userId: facebookLinks.userId }).from(facebookLinks).where(eq(facebookLinks.facebookId, id)).limit(1);
  if (old) await disconnectFacebook(old.userId);
  await db.insert(facebookLinks).values({ userId, facebookId: id });
  const unique = [...new Set(ids)];
  for (let i = 0; i < unique.length; i += 200) await db.insert(facebookFriends).values(unique.slice(i, i + 200).map((friendFacebookId) => ({ userId, friendFacebookId })));
  return { shared: true };
}

export async function disconnectFacebook(userId: string): Promise<void> {
  const mine = db.select({ id: facebookLinks.facebookId }).from(facebookLinks).where(eq(facebookLinks.userId, userId));
  await db.delete(facebookFriends).where(sql`${facebookFriends.userId} = ${userId} or ${facebookFriends.friendFacebookId} in ${mine}`);
  await db.delete(facebookLinks).where(eq(facebookLinks.userId, userId));
}

/** Facebook friends who are on Social here and connected too. */
export async function facebookPeople(viewer: string): Promise<FacebookResponse> {
  if (!facebookConfigured()) return { available: false, connected: false, people: [] };
  const [[me], [link]] = await Promise.all([
    db.select({ id: profiles.userId }).from(profiles).where(eq(profiles.userId, viewer)).limit(1),
    db.select().from(facebookLinks).where(eq(facebookLinks.userId, viewer)).limit(1),
  ]);
  if (!me) throw new UserError("Set up your Social profile first.");
  if (!link) return { available: true, connected: false, people: [] };
  const friend = sql`exists (select 1 from ${facebookLinks} l where l.user_id = ${profiles.userId} and (
    exists (select 1 from ${facebookFriends} a where a.user_id = ${viewer} and a.friend_facebook_id = l.facebook_id)
    or exists (select 1 from ${facebookFriends} b where b.user_id = l.user_id and b.friend_facebook_id = ${link.facebookId})))`;
  return { available: true, connected: true, people: await peopleWhere(viewer, and(friend, notBlocked(viewer, profiles.userId))!) };
}
