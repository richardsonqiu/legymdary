import type { WorkoutDto } from "@legymdary/shared";
import { useState } from "react";
import { errorMessage, useMutation, useWorkoutActions } from "../api/hooks";
import { Button, Card, Text, TextField } from "../ui";

/** Under a finished workout: rename it, keep notes, or save it as a template (the web's workout page has the same). */
export function WorkoutTools({ workout }: { workout: WorkoutDto }) {
  const actions = useWorkoutActions();
  const { run, isBusy } = useMutation();
  const [name, setName] = useState(workout.name);
  const [notes, setNotes] = useState(workout.notes ?? "");
  const [templateName, setTemplateName] = useState(workout.name);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);
  const changed = name.trim() !== workout.name || notes.trim() !== (workout.notes ?? "");

  const attempt = (key: string, fn: () => Promise<unknown>, done: string) =>
    void run(key, fn).then(
      () => setMessage({ text: done, ok: true }),
      (e: unknown) => setMessage({ text: errorMessage(e), ok: false }),
    );

  return (
    <>
      <Card>
        <Text variant="heading">Details</Text>
        <TextField label="Name" value={name} onChangeText={setName} maxLength={200} />
        <TextField label="Notes" value={notes} onChangeText={setNotes} placeholder="How it felt, what to change next time" multiline maxLength={5000} />
        <Button
          title="Save changes"
          variant="secondary"
          disabled={!changed || !name.trim()}
          loading={isBusy("save")}
          onPress={() => attempt("save", () => actions.update(workout.id, { name: name.trim(), notes: notes.trim() || null }), "Saved.")}
        />
      </Card>
      {workout.exercises.length > 0 ? (
        <Card>
          <Text variant="heading">Save as template</Text>
          <Text variant="body" tone="muted">
            Keeps these {workout.exercises.length} exercises and how many working sets you did, so you can start it again from Train.
          </Text>
          <TextField label="Template name" value={templateName} onChangeText={setTemplateName} maxLength={80} />
          <Button
            title="Save as template"
            disabled={!templateName.trim()}
            loading={isBusy("tpl")}
            onPress={() => attempt("tpl", () => actions.saveTemplate(workout.id, templateName.trim()), `Saved "${templateName.trim()}" to your templates.`)}
          />
        </Card>
      ) : null}
      {message ? (
        <Text variant="caption" tone={message.ok ? "good" : "danger"} accessibilityLiveRegion="polite">
          {message.text}
        </Text>
      ) : null}
    </>
  );
}
