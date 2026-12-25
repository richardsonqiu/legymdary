import { type TemplateDto } from "@legymdary/shared";
import { useRef, useState } from "react";
import { View } from "react-native";
import { deviceToday, useApi, useLastWorkouts, useMutation, useTemplates, useWorkoutActions } from "../api/hooks";
import { Button, Card, ListRow, QueryBoundary, Section, SkeletonRows, Text, TextField, confirm } from "../ui";
import { TodayWorkout } from "./TodayWorkout";

const templateLine = (t: TemplateDto) => t.exercises.map((e) => (e.targetSets ? `${e.name} ×${e.targetSets}` : e.name)).join(" · ");

/** No workout in progress, in the web's order: today's plan, templates, a blank workout, duplicate last. */
export function StartWorkout({ history, templates }: { history: ReturnType<typeof useLastWorkouts>; templates: ReturnType<typeof useTemplates> }) {
  const actions = useWorkoutActions();
  const { run: runMutation, isBusy } = useMutation();
  // Sync lock: isBusy lags a render, so a fast second tap could start a second workout.
  const locked = useRef(false);
  const run = async <T,>(key: string, fn: () => Promise<T>) => {
    if (locked.current) return undefined;
    locked.current = true;
    try {
      return await runMutation(key, fn);
    } finally {
      locked.current = false;
    }
  };
  const [name, setName] = useState("Workout");
  const [date, setDate] = useState(deviceToday);
  const [named, setNamed] = useState(false);
  // Keyed under workouts, so finishing a session or changing the days refreshes the plan.
  const rec = useApi("workout:recommended", (api) => api.recommendedWorkout());
  const setDays = (n: number) => void runMutation("days", () => actions.setTrainingDays(n));
  const removeTemplate = async (id: number, title: string) => {
    if (await confirm({ title: `Delete "${title}"?`, message: "Workouts you already logged from it stay.", confirmText: "Delete", destructive: true })) {
      await runMutation(`del${id}`, () => actions.deleteTemplate(id));
    }
  };

  const hasLast = (history.data?.workouts.length ?? 0) > 0;
  // One start at a time: a second would fail ("finish the workout in progress") or start twice.
  const starting = ["rec", "new", "repeat", ...(templates.data?.templates ?? []).map((t) => `t${t.id}`)].some(isBusy);
  const templateList = templates.data?.templates ?? [];

  const hasRec = (rec.data?.recommendation.exercises.length ?? 0) > 0;
  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(date);
  const startNew = () => void run("new", () => actions.createWorkout(name.trim() || "Workout", date));

  return (
    <>
      {rec.loading ? (
        <SkeletonRows count={1} height={420} />
      ) : (
        <QueryBoundary loading={false} error={rec.error} hasData={rec.hasData} onRetry={() => void rec.refresh()}>
          {rec.data && rec.data.recommendation.exercises.length > 0 ? (
            <TodayWorkout
              rec={rec.data.recommendation}
              starting={isBusy("rec")}
              busy={starting || isBusy("days")}
              onStart={() => void run("rec", () => actions.startRecommended())}
              onDays={setDays}
            />
          ) : null}
        </QueryBoundary>
      )}

      {templateList.length > 0 ? (
        <Section title="Your templates">
          {templateList.map((t) => (
            <ListRow
              key={t.id}
              title={t.name}
              subtitle={templateLine(t)}
              trailing={
                <View style={{ flexDirection: "row", gap: 6 }}>
                  <Button title="Start" accessibilityLabel={`Start ${t.name}`} small loading={isBusy(`t${t.id}`)} disabled={starting} onPress={() => void run(`t${t.id}`, () => actions.startFromTemplate(t.id, deviceToday()))} />
                  <Button title="Delete" accessibilityLabel={`Delete ${t.name}`} variant="ghost" small loading={isBusy(`del${t.id}`)} onPress={() => void removeTemplate(t.id, t.name)} />
                </View>
              }
            />
          ))}
        </Section>
      ) : null}

      <View style={{ gap: 8 }}>
        <Button title={hasRec ? "Start an empty workout" : "Start workout"} variant={hasRec ? "secondary" : "primary"} loading={isBusy("new")} disabled={starting || !validDate} onPress={startNew} />
        {hasLast ? <Button title="Repeat last workout" variant="secondary" loading={isBusy("repeat")} disabled={starting} onPress={() => void run("repeat", () => actions.repeatLast())} /> : null}
        <Button title="Name it or pick another date" variant="ghost" onPress={() => setNamed(!named)} />
        {named ? (
          <Card style={{ gap: 14 }}>
            <TextField label="Workout name" value={name} onChangeText={setName} placeholder="e.g. Push Day" maxLength={200} />
            <TextField label="Date (YYYY-MM-DD)" value={date} onChangeText={setDate} autoCapitalize="none" keyboardType="numbers-and-punctuation" maxLength={10} />
            <Button title="Start workout" loading={isBusy("new")} disabled={starting || !validDate} onPress={startNew} />
          </Card>
        ) : null}
      </View>
    </>
  );
}
