import { createHash, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { connectFacebook, facebookConfigured, facebookRedirectUri, FB_STATE_COOKIE } from "@/lib/services/facebook";
import { getSessionUser } from "@/lib/session";

const hash = (s: string) => createHash("sha256").update(s).digest();

/** Facebook sends the user back here. The state must match the cookie from /api/facebook/connect and the signed-in user. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const done = (fb: string) =>
    new Response(null, {
      status: 302,
      headers: { Location: new URL(`/social/people?fb=${fb}`, request.url).toString(), "Set-Cookie": `${FB_STATE_COOKIE}=; Path=/api/facebook; Max-Age=0; HttpOnly; SameSite=Lax` },
    });
  const user = await getSessionUser();
  if (!user?.id) return Response.redirect(new URL("/login", request.url));
  const state = url.searchParams.get("state") ?? "";
  const expected = (await cookies()).get(FB_STATE_COOKIE)?.value ?? "";
  if (!facebookConfigured() || !state || !expected || !timingSafeEqual(hash(state), hash(expected)) || !state.endsWith(`.${user.id}`)) return done("error");
  const code = url.searchParams.get("code");
  if (!code || code.length > 2000) return done("denied");
  try {
    const { shared } = await connectFacebook(user.id, code, facebookRedirectUri(request));
    return done(shared ? "ok" : "nofriends");
  } catch (e) {
    console.error("[facebook] connect failed:", e instanceof Error ? e.message : e);
    return done("error");
  }
}
