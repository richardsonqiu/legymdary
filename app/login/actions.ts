"use server";

import { createPasswordAccount } from "@/lib/signup";

export async function signUp(input: {
  email: string;
  password: string;
}): Promise<{ error?: string }> {
  const r = await createPasswordAccount(input.email, input.password);
  return r.ok ? {} : { error: r.error };
}
