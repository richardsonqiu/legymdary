import { EQUIPMENT, MUSCLE_GROUPS, type ExerciseDto } from "@legymdary/shared";
import { useMemo, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useExercises, useMutation, useWorkoutActions } from "../api/hooks";
import { useTheme } from "../theme";
import { Button, Card, Icon, QueryBoundary, Segmented, SkeletonRows, Text, TextField } from "../ui";
import { HowTo } from "./HowTo";

/** The web's exercise library: search, filter by muscle, add your own. */
export function Exercises() {
  const t = useTheme();
  const q = useExercises();
  const actions = useWorkoutActions();
  const { run, isBusy } = useMutation();
  const [query, setQuery] = useState("");
  const [muscle, setMuscle] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [open, setOpen] = useState<ExerciseDto | null>(null);
  const [name, setName] = useState("");
  const [group, setGroup] = useState<string>(MUSCLE_GROUPS[0]);
  const [equipment, setEquipment] = useState<string>(EQUIPMENT[0]);

  const list = useMemo(() => {
    const s = query.trim().toLowerCase();
    return (q.data?.exercises ?? []).filter((e) => (!muscle || e.muscleGroup === muscle) && (!s || e.name.toLowerCase().includes(s)));
  }, [q.data, query, muscle]);

  const create = async () => {
    const done = await run("create", () => actions.createExercise({ name: name.trim(), muscleGroup: group, equipment }), "Couldn't add the exercise");
    if (done) {
      setName("");
      setCreating(false);
    }
  };

  const tag = (text: string) => (
    <View style={{ borderWidth: 1, borderColor: t.border, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 1 }}>
      <Text style={{ fontSize: 11, color: t.muted }}>{text}</Text>
    </View>
  );

  return (
    <>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <View>
          <Text variant="title" accessibilityRole="header">
            Exercise library
          </Text>
          <Text tone="muted" style={{ fontSize: 14 }}>
            {q.data?.exercises.length ?? 0} exercises
          </Text>
        </View>
        <Button title={creating ? "Close" : "New"} variant={creating ? "secondary" : "primary"} small onPress={() => setCreating((c) => !c)} />
      </View>

      {creating ? (
        <Card style={{ gap: 14 }}>
          <TextField label="Name" value={name} onChangeText={setName} placeholder="e.g. Cable Y-Raise" maxLength={200} />
          <Text variant="label">Muscle group</Text>
          <Segmented value={group} onChange={setGroup} options={MUSCLE_GROUPS.map((m) => ({ value: m as string, label: m }))} />
          <Text variant="label">Equipment</Text>
          <Segmented value={equipment} onChange={setEquipment} options={EQUIPMENT.map((m) => ({ value: m as string, label: m }))} />
          <Button title="Add exercise" loading={isBusy("create")} disabled={!name.trim()} onPress={() => void create()} />
        </Card>
      ) : null}

      <TextField accessibilityLabel="Search by name" value={query} onChangeText={setQuery} placeholder="Search by name…" autoCorrect={false} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
        {[null, ...MUSCLE_GROUPS].map((m) => {
          const on = muscle === m;
          return (
            <Pressable key={m ?? "all"} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => setMuscle(m)} style={{ minHeight: 36, justifyContent: "center", borderRadius: 999, borderWidth: 1, paddingHorizontal: 12, borderColor: on ? t.accent : t.controlBorder, backgroundColor: on ? t.accent : t.card }}>
              <Text style={{ fontSize: 14, fontWeight: "500", color: on ? t.onAccent : t.muted }}>{m ?? "All"}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {q.loading ? (
        <SkeletonRows count={6} />
      ) : (
        <QueryBoundary loading={false} error={q.error} hasData={q.hasData} onRetry={() => void q.refresh()}>
          {list.length === 0 ? (
            <Text tone="muted" style={{ textAlign: "center", paddingVertical: 32 }}>
              No exercises match.
            </Text>
          ) : (
            <View style={{ borderWidth: 1, borderColor: t.border, borderRadius: 16, overflow: "hidden", backgroundColor: t.card }}>
              {list.map((e, i) => (
                <Pressable
                  key={e.id}
                  accessibilityRole="button"
                  accessibilityLabel={`${e.name}, how to`}
                  onPress={() => setOpen(e)}
                  style={({ pressed }) => ({ paddingHorizontal: 14, paddingVertical: 12, gap: 6, borderTopWidth: i ? 1 : 0, borderTopColor: t.border, opacity: pressed ? 0.7 : 1 })}
                >
                  <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                    <Text style={{ flex: 1, fontSize: 14, fontWeight: "500" }}>{e.name}</Text>
                    <Icon name="info" size={16} color={t.muted2} />
                  </View>
                  <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
                    {tag(e.muscleGroup)}
                    {tag(e.equipment)}
                    {e.isCustom ? tag("custom") : null}
                  </View>
                </Pressable>
              ))}
            </View>
          )}
        </QueryBoundary>
      )}
      <HowTo exercise={open} onClose={() => setOpen(null)} />
    </>
  );
}
