"use client";

import { PAUSED_SYNC } from "@legymdary/shared";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore, useTransition } from "react";
import { confirmAction } from "@/components/dialogs";
import { XIcon, WatchIcon } from "@/components/icons";
import { Button, Card } from "@/components/ui";
import { disconnectGarmin, disconnectOura } from "@/lib/actions";

const NAME = { garmin: "Garmin", oura: "Oura" } as const;

/** In place of "Connect Garmin / Oura" while that sync is switched off: what happened, and a way to delete the history. */
export function PausedSource({ device, hasData }: { device: keyof typeof NAME; hasData: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState(false);
  const name = NAME[device];
  async function wipe() {
    if (!(await confirmAction(`Delete ${name} history?`, { message: `Everything One Up imported from ${name} is removed: days, nights and activities. Your own entries stay. It can't be undone.`, action: "Delete" }))) return;
    setError(false);
    start(async () => {
      try {
        await (device === "garmin" ? disconnectGarmin(true) : disconnectOura(true));
        router.refresh();
      } catch {
        setError(true);
      }
    });
  }
  return (
    <Card className="space-y-4 p-5">
      <div>
        <h2 className="font-semibold">{PAUSED_SYNC.title}</h2>
        <p className="mt-1 text-sm text-zinc-400">{PAUSED_SYNC.body}</p>
      </div>
      {hasData && (
        <Button variant="danger" disabled={pending} onClick={() => void wipe()}>
          {pending ? "Deleting…" : `Delete ${name} history`}
        </Button>
      )}
      {error && <p className="text-sm text-amber-300">Couldn&apos;t delete it. Try again.</p>}
    </Card>
  );
}

const KEY = "oneup.sync-ended-seen";
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

/** Home: told once to people whose Garmin or Oura used to sync. */
export function SyncEndedNotice() {
  const seen = useSyncExternalStore(subscribe, () => localStorage.getItem(KEY) === "1", () => true);
  if (seen) return null;
  return (
    <Card className="flex gap-3 p-4">
      <WatchIcon className="mt-0.5 h-5 w-5 shrink-0 text-zinc-500" />
      <div className="min-w-0 flex-1 space-y-1">
        <p className="font-medium">{PAUSED_SYNC.title}</p>
        <p className="text-sm text-zinc-400">{PAUSED_SYNC.body}</p>
        <Link href="/connect" transitionTypes={["nav-forward"]} className="inline-block pt-1 text-sm font-medium text-teal-200">
          Connections →
        </Link>
      </div>
      <button
        type="button"
        aria-label="Hide"
        className="-mr-1 -mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-zinc-500 hover:bg-zinc-800"
        onClick={() => {
          localStorage.setItem(KEY, "1");
          listeners.forEach((l) => l());
        }}
      >
        <XIcon className="h-4 w-4" />
      </button>
    </Card>
  );
}
