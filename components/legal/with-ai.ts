import { AI_ASK, AI_OFF } from "@legymdary/shared";
import { confirmAction } from "@/components/dialogs";
import { saveConsentAction } from "@/lib/account-actions";

/** Runs an AI request. If AI is off, asks once to turn it on and runs it again. */
export async function withAi<T extends object>(run: () => Promise<T>): Promise<T> {
  const r = await run();
  if (!("error" in r) || r.error !== AI_OFF) return r;
  if (!(await confirmAction(AI_ASK.title, { message: AI_ASK.message, action: AI_ASK.action, danger: false }))) return r;
  return "error" in (await saveConsentAction({ ai: true })) ? r : run();
}
