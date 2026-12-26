import type { NextAuthConfig } from "next-auth";
import Google from "next-auth/providers/google";

/**
 * Edge-safe Auth.js config (no database adapter). Imported by both the full
 * server instance (auth.ts) and the proxy/middleware. The Google provider is
 * only registered once its credentials are present, so the app still boots in
 * local dev before you've set them.
 */
export default {
  trustHost: true,
  pages: { signIn: "/login" },
  providers: process.env.AUTH_GOOGLE_ID ? [Google] : [],
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user;
      const p = nextUrl.pathname;
      const isPublic = p === "/" || p === "/login";
      // Invite links work signed in or out; the page decides what to show.
      if (p.startsWith("/i/")) return true;
      // The stores and anyone thinking of joining must be able to read these.
      if (p === "/privacy" || p === "/terms" || p === "/delete-account") return true;
      if (isLoggedIn) {
        // Signed-in users shouldn't sit on the landing or login screens.
        if (isPublic) return Response.redirect(new URL("/dashboard", nextUrl));
        return true;
      }
      return isPublic;
    },
  },
} satisfies NextAuthConfig;
