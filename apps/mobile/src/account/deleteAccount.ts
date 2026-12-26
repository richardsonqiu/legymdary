import { DELETE_ASK } from "@legymdary/shared";
import type { useAuth } from "../auth";
import { confirm } from "../ui";

/** Asks twice, then deletes the account. True when it is gone; sign out after. */
export async function deleteMyAccount(api: ReturnType<typeof useAuth>["api"]): Promise<boolean> {
  if (!(await confirm({ title: "Delete your account?", message: DELETE_ASK, confirmText: "Continue", destructive: true }))) return false;
  if (!(await confirm({ title: "Delete it for good?", message: "This is the last step.", confirmText: "Delete my account", destructive: true }))) return false;
  await api.deleteAccount();
  return true;
}
