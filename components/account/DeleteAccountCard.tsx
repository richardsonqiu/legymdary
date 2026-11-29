"use client";

import { signOut } from "next-auth/react";
import { useState, useTransition } from "react";
import { TrashIcon } from "@/components/icons";
import { Button, Card, inputClass } from "@/components/ui";
import { deleteAccountAction } from "@/lib/actions";
import { cn } from "@/lib/utils";

/** Deletes the account and every piece of data, after typing DELETE. */
export function DeleteAccountCard() {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function del() {
    setError(null);
    start(async () => {
      const r = await deleteAccountAction(text);
      if ("error" in r) setError(r.error);
      else await signOut({ callbackUrl: "/" });
    });
  }

  return (
    <Card className="space-y-2">
      <div className="flex items-center gap-2 text-sm font-medium">
        <TrashIcon className="h-4 w-4 text-zinc-400" /> Delete account
      </div>
      <p className="text-sm text-zinc-400">
        Deletes your account and everything in it right away: meals, workouts, body stats, scans and all data from Garmin, Oura, Apple Health
        and Health Connect. Oura access is revoked. This can&apos;t be undone, so export first if you want a copy.
      </p>
      {!open ? (
        <Button variant="secondary" onClick={() => setOpen(true)}>
          Delete my account
        </Button>
      ) : (
        <div className="space-y-2">
          <label className="block text-sm text-zinc-300" htmlFor="del-confirm">
            Type <b>DELETE</b> to confirm
          </label>
          <input id="del-confirm" value={text} onChange={(e) => setText(e.target.value)} autoComplete="off" className={cn(inputClass, "h-11")} />
          <div className="grid grid-cols-2 gap-2">
            <Button variant="secondary" onClick={() => setOpen(false)} disabled={pending}>
              Cancel
            </Button>
            <Button onClick={del} disabled={pending || text.trim() !== "DELETE"}>
              {pending ? "Deleting…" : "Delete forever"}
            </Button>
          </div>
          {error && <p className="text-sm text-amber-300">{error}</p>}
        </div>
      )}
    </Card>
  );
}
