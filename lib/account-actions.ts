"use server";

import { consentRequestSchema } from "@legymdary/shared";
import { revalidatePath } from "next/cache";
import { signOut } from "@/auth";
import { saveConsent } from "@/lib/consent";
import { deleteAccount } from "@/lib/delete-account";
import { requireUserId } from "@/lib/session";

export async function saveConsentAction(input: unknown): Promise<{ ok: true } | { error: string }> {
  const userId = await requireUserId();
  const r = consentRequestSchema.safeParse(input);
  if (!r.success) return { error: "Couldn't save that. Try again." };
  await saveConsent(userId, r.data);
  revalidatePath("/", "layout");
  return { ok: true };
}

/** `confirm` is what they typed. */
export async function deleteAccountAction(confirm: string): Promise<{ ok: true } | { error: string }> {
  const userId = await requireUserId();
  if (confirm.trim().toUpperCase() !== "DELETE") return { error: "Type DELETE to confirm." };
  await deleteAccount(userId);
  await signOut({ redirect: false });
  return { ok: true };
}
