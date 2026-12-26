"use server";

import { LEGAL_VERSION } from "@legymdary/shared";
import { createPasswordAccount } from "@/lib/signup";

export async function signUp(input: {
  email: string;
  password: string;
  /** The LEGAL_VERSION they ticked. */
  terms: string;
}): Promise<{ error?: string }> {
  if (input.terms !== LEGAL_VERSION) return { error: "Please agree to the Terms and the Privacy Policy first." };
  const r = await createPasswordAccount(input.email, input.password, undefined, input.terms);
  return r.ok ? {} : { error: r.error };
}
