import { rateLimit } from "@/lib/rate-limit";
import { dialogUrl, facebookConfigured, facebookRedirectUri, FB_STATE_COOKIE, newState } from "@/lib/services/facebook";
import { getSessionUser } from "@/lib/session";

/** Starts "Connect Facebook": a one-time state bound to this user (10 minutes, httpOnly), then Facebook's own page. */
export async function GET(request: Request) {
  const user = await getSessionUser();
  if (!user?.id) return Response.redirect(new URL("/login", request.url));
  const fail = (code: string) => Response.redirect(new URL(`/social/people?fb=${code}`, request.url));
  if (!facebookConfigured()) return fail("off");
  if (!(await rateLimit(`facebook:connect:${user.id}`, 10, 60 * 60 * 1000)).ok) return fail("many");
  const state = newState(user.id);
  const headers = new Headers({ Location: dialogUrl(state, facebookRedirectUri(request)), "Cache-Control": "no-store" });
  const secure = new URL(request.url).protocol === "https:";
  headers.append("Set-Cookie", `${FB_STATE_COOKIE}=${encodeURIComponent(state)}; Path=/api/facebook; Max-Age=600; HttpOnly; SameSite=Lax${secure ? "; Secure" : ""}`);
  return new Response(null, { status: 302, headers });
}
