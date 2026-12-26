"use client";

import { DELETE_ASK } from "@legymdary/shared";
import { useState, useTransition } from "react";
import { askText, confirmAction } from "@/components/dialogs";
import { Button } from "@/components/ui";
import { deleteAccountAction } from "@/lib/account-actions";

export function DeleteAccount() {
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  async function ask() {
    setError(null);
    if (!(await confirmAction("Delete your account?", { message: DELETE_ASK, action: "Continue" }))) return;
    const typed = await askText("Type DELETE to confirm", { placeholder: "DELETE", action: "Delete my account" });
    if (!typed) return;
    start(async () => {
      try {
        const r = await deleteAccountAction(typed);
        if ("error" in r) return setError(r.error);
        // A full load, so nothing of the old account stays in memory.
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.assign("/");
      } catch {
        setError("Couldn't delete it. Check your connection and try again.");
      }
    });
  }
  return (
    <div className="space-y-2">
      <Button variant="danger" size="lg" className="w-full" disabled={pending} onClick={() => void ask()}>
        {pending ? "Deleting…" : "Delete my account"}
      </Button>
      {error && (
        <p role="alert" className="text-center text-sm text-amber-300">
          {error}
        </p>
      )}
    </div>
  );
}
