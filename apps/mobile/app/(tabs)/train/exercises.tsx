import { EQUIPMENT, MUSCLE_GROUPS, guideFor, type ExerciseDto } from "@legymdary/shared";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { View } from "react-native";
import { errorMessage, useExercises, useMutation, useRefreshAll, useWorkoutActions } from "../../../src/api/hooks";
import { Button, Card, EmptyState, ListRow, QueryBoundary, Screen, Segmented, Sheet, Text, TextField, useToast } from "../../../src/ui";

const ALL = "All";
const SHOWN = 60;

/** How to do an exercise: the same shared guide the web shows behind its "?" button. */
function HowTo({ exercise, onClose }: { exercise: ExerciseDto | null; onClose: () => void }) {
  const g = exercise ? guideFor(exercise.name, exercise.muscleGroup) : null;
  return (
    <Sheet visible={!!exercise} title={exercise?.name} onClose={onClose}>
      <Text variant="caption" tone="muted">
        {exercise ? `${exercise.muscleGroup} · ${exercise.equipment}${exercise.isCustom ? " · your exercise" : ""}` : ""}
      </Text>
      {g ? (
        <>
          {!g.exact ? (
            <Text variant="caption" tone="muted">
              General guide for this kind of movement.
            </Text>
          ) : null}
          <Text variant="label">Works: {g.muscles.join(", ")}</Text>
          <View style={{ gap: 6 }}>
            {g.steps.map((s, i) => (
              <Text key={i} variant="body">
                {i + 1}. {s}
              </Text>
            ))}
          </View>
          {g.tips.length ? (
            <View style={{ gap: 4 }}>
              <Text variant="label">Tips</Text>
              {g.tips.map((s, i) => (
                <Text key={i} variant="body" tone="muted">
                  • {s}
                </Text>
              ))}
            </View>
          ) : null}
          {g.note ? (
            <Text variant="caption" tone="muted">
              {g.note}
            </Text>
          ) : null}
        </>
      ) : (
        <Text variant="body" tone="muted">
          No step-by-step guide for this one yet.
        </Text>
      )}
    </Sheet>
  );
}

/** Add a custom exercise to the library (web: Exercises → New). */
function NewExercise({ onDone }: { onDone: (name: string) => void }) {
  const actions = useWorkoutActions();
  const { run, isBusy } = useMutation();
  const [name, setName] = useState("");
  const [muscleGroup, setMuscleGroup] = useState<string>(MUSCLE_GROUPS[0]);
  const [equipment, setEquipment] = useState<string>(EQUIPMENT[0]);
  const [error, setError] = useState<string | null>(null);
  const save = () =>
    run("create", async () => {
      setError(null);
      try {
        await actions.createExercise({ name: name.trim(), muscleGroup, equipment });
        onDone(name.trim());
      } catch (e) {
        setError(errorMessage(e));
      }
    });
  return (
    <Card>
      <Text variant="heading">New exercise</Text>
      <TextField label="Name" value={name} onChangeText={setName} placeholder="e.g. Cable Y-Raise" maxLength={100} />
      <Text variant="label">Muscle group</Text>
      <Segmented value={muscleGroup} onChange={setMuscleGroup} options={MUSCLE_GROUPS.map((g) => ({ value: g, label: g }))} />
      <Text variant="label">Equipment</Text>
      <Segmented value={equipment} onChange={setEquipment} options={EQUIPMENT.map((g) => ({ value: g, label: g }))} />
      {error ? (
        <Text variant="caption" tone="danger">
          {error}
        </Text>
      ) : null}
      <Button title="Add to library" loading={isBusy("create")} disabled={!name.trim()} onPress={() => void save()} />
    </Card>
  );
}

/** The exercise library, like the web's Train → Exercises: search, filter by muscle, how-to, add your own. */
export default function Exercises() {
  const router = useRouter();
  const q = useExercises();
  const all = useRefreshAll([q]);
  const toast = useToast();
  const [search, setSearch] = useState("");
  const [group, setGroup] = useState<string>(ALL);
  const [creating, setCreating] = useState(false);
  const [open, setOpen] = useState<ExerciseDto | null>(null);
  const exercises = q.data?.exercises ?? [];
  const list = useMemo(() => {
    const s = search.trim().toLowerCase();
    return exercises.filter((e) => (group === ALL || e.muscleGroup === group) && (!s || e.name.toLowerCase().includes(s)));
  }, [exercises, search, group]);

  return (
    <Screen
      title="Exercises"
      subtitle={`${exercises.length} exercises`}
      right={<Button title="Back" variant="ghost" small onPress={() => router.back()} />}
      onRefresh={all.refresh}
      refreshing={all.refreshing}
    >
      {toast.node}
      <Button title={creating ? "Close" : "New exercise"} variant={creating ? "ghost" : "secondary"} onPress={() => setCreating((c) => !c)} />
      {creating ? (
        <NewExercise
          onDone={(name) => {
            setCreating(false);
            toast.show(`Added ${name}`);
          }}
        />
      ) : null}
      <TextField label="Search" value={search} onChangeText={setSearch} placeholder="Search by name…" autoCorrect={false} />
      <Segmented value={group} onChange={setGroup} options={[ALL, ...MUSCLE_GROUPS].map((g) => ({ value: g, label: g }))} />
      <QueryBoundary loading={q.loading} error={q.error} hasData={q.hasData} onRetry={() => void q.refresh()}>
        {list.length === 0 ? (
          <EmptyState icon="train" title="No exercises found" description="Try another search, or add it as a new exercise." />
        ) : (
          list.slice(0, SHOWN).map((e) => <ListRow key={e.id} title={e.name} subtitle={`${e.muscleGroup} · ${e.equipment}${e.isCustom ? " · yours" : ""}`} onPress={() => setOpen(e)} />)
        )}
        {list.length > SHOWN ? (
          <Text variant="caption" tone="muted">
            Showing {SHOWN} of {list.length}. Search to narrow it down.
          </Text>
        ) : null}
      </QueryBoundary>
      <HowTo exercise={open} onClose={() => setOpen(null)} />
    </Screen>
  );
}
