"use client";

import Link from "next/link";
import { useState } from "react";
import { PeopleIcon, ShareIcon } from "@/components/icons";
import { Button, buttonClass, Field, inputClass } from "@/components/ui";
import { confirmAction } from "@/components/dialogs";
import { publishWorkoutAction, watchLinkAction } from "@/lib/social-actions";
import { useAct } from "./useAct";

/** Under a finished workout: make an image, publish it to the library, or take it apart from its watch activity. */
export function WorkoutActions({ workoutId, name, linked }: { workoutId: number; name: string; linked: boolean }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState(name);
  const [description, setDescription] = useState("");
  const [published, setPublished] = useState<number | null>(null);
  const { act, pending, error } = useAct();
  return (
    <div className="mt-4 space-y-3 border-t border-zinc-800/70 pt-3">
      <div className="flex flex-wrap items-center gap-2">
        <Link href={`/share?kind=workout&id=${workoutId}`} className={buttonClass("secondary", "sm")}>
          <ShareIcon className="h-4 w-4" /> Make a story
        </Link>
        {published ? (
          <Link href={`/social/workouts/${published}`} className={buttonClass("secondary", "sm")}>
            Published. View it
          </Link>
        ) : (
          <Button size="sm" variant="secondary" aria-expanded={open} onClick={() => setOpen(!open)}>
            <PeopleIcon className="h-4 w-4" /> Publish
          </Button>
        )}
        {linked && (
          <button type="button" disabled={pending} className="ml-auto h-9 text-xs text-zinc-500 underline" onClick={async () => {
              if (await confirmAction("Separate this workout from its watch activity?", { action: "Separate", danger: false })) act(() => watchLinkAction({ action: "unlink", workoutId }));
            }}>
            Unlink watch
          </button>
        )}
      </div>
      {open && !published && (
        <form
          className="space-y-3 rounded-2xl bg-zinc-950/50 p-3"
          onSubmit={(e) => {
            e.preventDefault();
            act(() => publishWorkoutAction({ workoutId, title, description: description.trim() || null }), (r) => setPublished(r.id));
          }}
        >
          <p className="text-xs text-zinc-400">Everyone on Social can find it, save it and give it a thumbs up. They see exercises, sets and reps, never your weights.</p>
          <Field label="Title">
            <input className={inputClass} value={title} maxLength={80} required onChange={(e) => setTitle(e.target.value)} />
          </Field>
          <Field label="Tips (optional)">
            <textarea className={`${inputClass} h-24 py-3`} value={description} maxLength={500} placeholder="Who it suits, rest times, what to focus on" onChange={(e) => setDescription(e.target.value)} />
          </Field>
          <Button type="submit" size="sm" disabled={pending}>
            {pending ? "Publishing…" : "Publish workout"}
          </Button>
        </form>
      )}
      {error && (
        <p className="text-sm text-amber-300">
          {error}{" "}
          {/profile/i.test(error) && (
            <Link href="/social/profile" className="underline">
              Set it up
            </Link>
          )}
        </p>
      )}
    </div>
  );
}
