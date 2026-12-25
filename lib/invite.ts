import { HANDLE_RE } from "@legymdary/shared";

/** Who invited this browser, kept a day so signing up can end on their profile. */
const KEY = "invite";

export function keepInvite(handle: string) {
  document.cookie = `${KEY}=${handle}; path=/; max-age=86400; samesite=lax`;
}

export function invitedBy(): string | null {
  const h = document.cookie.match(/(?:^|; )invite=([^;]*)/)?.[1] ?? "";
  return HANDLE_RE.test(h) ? h : null;
}

export function forgetInvite() {
  document.cookie = `${KEY}=; path=/; max-age=0; samesite=lax`;
}

/** Where to go after signing in: the profile of whoever invited you, else Home. */
export const afterSignIn = () => {
  const h = invitedBy();
  return h ? `/social/u/${h}` : "/dashboard";
};
