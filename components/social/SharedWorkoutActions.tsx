"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui";
import { sharedWorkoutActionAction, startSharedWorkoutAction, unpublishWorkoutAction } from "@/lib/social-actions";
import { useAct } from "./useAct";

export function SharedWorkoutActions({ id, mine }: { id: number; mine: boolean }) {
  const router = useRouter();
  const { act, pending, error } = useAct();
  const [note, setNote] = useState<string | null>(null);
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <Button size="lg" disabled={pending} onClick={() => act(() => startSharedWorkoutAction(id), () => router.push("/log"))}>
          Start workout
        </Button>
        <Button size="lg" variant="secondary" disabled={pending} onClick={() => act(() => sharedWorkoutActionAction(id, "save"), () => setNote("Saved to your templates."))}>
          Save template
        </Button>
      </div>
      {(error || note) && <p className="text-center text-sm text-zinc-300">{error ?? note}</p>}
      {mine ? (
        <button type="button" disabled={pending} className="block w-full text-center text-xs text-zinc-500 underline" onClick={() => confirm("Take this workout out of the library? Its thumbs up go too.") && act(() => unpublishWorkoutAction(id), () => router.push("/social/workouts"))}>
          Remove from library
        </button>
      ) : (
        <button
          type="button"
          disabled={pending}
          className="block w-full text-center text-xs text-zinc-500 underline"
          onClick={() => {
            const reason = prompt("What is wrong with this workout?");
            if (reason?.trim()) act(() => sharedWorkoutActionAction(id, "report", reason), () => setNote("Reported. Thank you."));
          }}
        >
          Report
        </button>
      )}
    </div>
  );
}
