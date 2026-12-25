"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ChevronDownIcon, DumbbellIcon, TrashIcon } from "@/components/icons";
import {
  Button,
  Card,
  Field,
  inputClass,
  PageHeader,
} from "@/components/ui";
import { DateField } from "@/components/pickers";
import { confirmAction } from "@/components/dialogs";
import {
  createWorkout,
  deleteTemplate,
  duplicateLastWorkout,
  startWorkoutFromTemplate,
} from "@/lib/actions";
import type { TemplateSummary } from "@/lib/queries";
import { todayStr } from "@legymdary/shared";

export function StartWorkout({
  canDuplicate,
  templates,
  recommended,
}: {
  canDuplicate: boolean;
  templates: TemplateSummary[];
  /** Today's recommended session (server-rendered). */
  recommended?: React.ReactNode;
}) {
  const router = useRouter();
  const [name, setName] = useState("Workout");
  const [date, setDate] = useState(todayStr());
  const [busy, setBusy] = useState<null | "new" | "dup" | number>(null);
  const [pending, start] = useTransition();

  function startNew() {
    setBusy("new");
    start(async () => {
      await createWorkout({ name, date });
      router.refresh();
    });
  }

  function dup() {
    setBusy("dup");
    start(async () => {
      await duplicateLastWorkout();
      router.refresh();
    });
  }

  function fromTemplate(id: number) {
    setBusy(id);
    start(async () => {
      await startWorkoutFromTemplate(id, todayStr());
      router.refresh();
    });
  }

  async function removeTemplate(t: TemplateSummary) {
    if (!(await confirmAction(`Delete “${t.name}”?`, { message: "Workouts you already logged from it stay.", action: "Delete" }))) return;
    start(async () => {
      await deleteTemplate(t.id);
      router.refresh();
    });
  }

  return (
    <div className="space-y-5">
      <PageHeader title="Train" eyebrow="Workout" subtitle="Today's plan, or start your own" image="pullup" imagePosition="center 30%" />
      {recommended}

      {templates.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
            Your templates
          </h2>
          <ul className="space-y-2">
            {templates.map((t) => (
              <li
                key={t.id}
                className="flex items-center gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium">{t.name}</div>
                  <div className="truncate text-xs text-zinc-500">
                    {t.exercises
                      .map((e) => (e.targetSets ? `${e.name} ×${e.targetSets}` : e.name))
                      .join(" · ")}
                  </div>
                </div>
                <button
                  onClick={() => removeTemplate(t)}
                  disabled={pending}
                  aria-label={`Delete template ${t.name}`}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-zinc-600 hover:bg-zinc-800 hover:text-zinc-300"
                >
                  <TrashIcon className="h-4 w-4" />
                </button>
                <Button size="sm" onClick={() => fromTemplate(t.id)} disabled={pending}>
                  {busy === t.id && pending ? "Starting…" : "Start"}
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="space-y-2">
        <Button size="lg" variant={recommended ? "secondary" : "primary"} className="w-full" onClick={startNew} disabled={pending}>
          <DumbbellIcon className="h-5 w-5" />
          {busy === "new" && pending ? "Starting…" : recommended ? "Start an empty workout" : "Start workout"}
        </Button>
        {canDuplicate && (
          <Button variant="secondary" size="lg" className="w-full" onClick={dup} disabled={pending}>
            {busy === "dup" && pending ? "Copying…" : "Repeat last workout"}
          </Button>
        )}
        <details className="group">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-center gap-1 text-sm text-zinc-400 [&::-webkit-details-marker]:hidden">
            Name it or pick another date <ChevronDownIcon className="h-4 w-4 transition-transform group-open:rotate-180" />
          </summary>
          <Card className="mt-1 space-y-4">
            <Field label="Workout name">
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Push Day" className={inputClass} />
            </Field>
            <Field label="Date">
              <DateField label="Date" value={date} onChange={setDate} />
            </Field>
            <Button size="lg" className="w-full" onClick={startNew} disabled={pending}>
              Start workout
            </Button>
          </Card>
        </details>
      </section>
    </div>
  );
}
