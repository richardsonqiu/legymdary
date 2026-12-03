import { MEAL_TYPES, advisorFallback, formatPretty, type MealDto } from "@legymdary/shared";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Image, Pressable, View } from "react-native";
import { deviceToday, useApi, useFoodActions, useMealPhoto, useMutation } from "../../../../src/api/hooks";
import { BandBadge, MEAL_LABEL, qualityOf } from "../../../../src/food/MealCard";
import { MealItems } from "../../../../src/food/MealItems";
import { MealTimeEditor } from "../../../../src/food/MealTimeEditor";
import { PortionSheet } from "../../../../src/food/PortionSheet";
import { LevelBar, LevelWord, QualityScale } from "../../../../src/food/QualityParts";
import { useTheme } from "../../../../src/theme";
import { Button, Card, Icon, Metric, QueryBoundary, Screen, Section, Segmented, Sheet, Text, TextField, confirm } from "../../../../src/ui";

function Photo({ meal }: { meal: MealDto }) {
  const t = useTheme();
  const src = useMealPhoto(meal.id, meal.hasPhoto);
  if (!src) return null;
  return <Image source={src} accessibilityLabel={meal.name} accessibilityIgnoresInvertColors style={{ width: "100%", height: 220, borderRadius: 16, backgroundColor: t.border }} />;
}

export default function MealDetail() {
  const router = useRouter();
  const theme = useTheme();
  const { id: raw } = useLocalSearchParams<{ id: string }>();
  const id = Number(raw);
  // Name starts with "meals" so food writes refresh it.
  const q = useApi(`meals:one:${id}`, (api) => api.meal(id));
  const actions = useFoodActions();
  const [editing, setEditing] = useState(false);
  const [portion, setPortion] = useState(false);
  const [name, setName] = useState("");
  const [type, setType] = useState("snack");
  const [notes, setNotes] = useState("");
  const { run, busy: busyKey } = useMutation();

  const meal = q.data?.meal;
  const startEdit = (m: MealDto) => {
    setName(m.name);
    setType(m.mealType);
    setNotes(m.notes ?? "");
    setEditing(true);
  };
  const saveEdit = async (m: MealDto) => {
    const ok = await run("edit", () =>
        actions.updateMeal(m.id, {
          date: m.date,
          mealType: type,
          name: name.trim() || m.name,
          items: m.items,
          calories: m.calories,
          protein: m.protein,
          carbs: m.carbs,
          fat: m.fat,
          notes: notes.trim() || null,
          aiEstimated: m.aiEstimated,
          eatenAt: m.eatenAt,
          advisor: m.advisor,
        }),
    );
    if (ok) setEditing(false);
  };
  const confirmDelete = async (m: MealDto) => {
    if (!(await confirm({ title: "Delete this meal?", message: m.name, confirmText: "Delete", destructive: true }))) return;
    if (await run("delete", () => actions.deleteMeal(m.id))) router.back();
  };
  const eatAgain = async (m: MealDto) => {
    if (!(await confirm({ title: "Log this again today?", message: m.name, confirmText: "Log it" }))) return;
    if (await run("again", () => actions.relogMeal(m.id, deviceToday()))) router.back();
  };
  const [pinned, setPinned] = useState(false);
  const pin = async (m: MealDto) => {
    if (await run("pin", () => actions.pinMeal(m.id))) setPinned(true);
  };
  const quality = meal ? qualityOf(meal) : null;
  const advisor = meal && quality ? meal.advisor || advisorFallback(quality) : null;
  return (
    <Screen
      title={meal?.name ?? "Meal"}
      eyebrow={meal ? `${MEAL_LABEL[meal.mealType] ?? meal.mealType} · ${formatPretty(meal.date)}` : undefined}
      right={<Button title="Back" variant="ghost" small onPress={() => router.back()} />}
      onRefresh={() => void q.refresh()}
      refreshing={q.refreshing}
    >
      <QueryBoundary loading={q.loading} error={q.error} hasData={q.hasData} onRetry={() => void q.refresh()}>
        {meal && quality ? (
          <>
            <Photo meal={meal} />
            <Card>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <Text variant="title">{Math.round(meal.calories)} kcal</Text>
              </View>
              <Text variant="body" tone="muted">
                Protein {Math.round(meal.protein)} g · Carbs {Math.round(meal.carbs)} g · Fat {Math.round(meal.fat)} g
              </Text>
              {advisor ? (
                <View style={{ gap: 4 }}>
                  <Text variant="caption" style={{ fontWeight: "700", color: theme.muted }}>
                    Advisor
                  </Text>
                  <Text variant="body">{advisor}</Text>
                </View>
              ) : null}
              {quality.score != null ? <QualityScale score={quality.score} /> : <Text variant="body" tone="muted">Too few calories to rate.</Text>}
              {meal.notes ? (
                <Text variant="body" tone="muted">
                  {meal.notes}
                </Text>
              ) : null}
            </Card>

            <Button title="How much did you eat?" icon={<Icon name="pencil" size={18} color={theme.onAccent} />} onPress={() => setPortion(true)} />
            {portion ? <PortionSheet meal={meal} onClose={() => setPortion(false)} /> : null}

            {meal.items.length > 0 ? (
              <Section title="Meal items">
                <Card>
                  <MealItems items={meal.items} />
                </Card>
              </Section>
            ) : null}

            {quality.score != null ? (
              <Section title="Nutrition breakdown">
                <View style={{ alignItems: "flex-end" }}>
                  <BandBadge band={quality.band} />
                </View>
                <Card style={{ padding: 0 }}>
                  {quality.nutrients.map((n, i) => (
                    <Pressable
                      key={n.key}
                      accessibilityRole="button"
                      accessibilityLabel={`${n.label}, ${n.level ?? "not rated"}. Learn more`}
                      onPress={() => router.push({ pathname: "/food/learn/[key]", params: { key: n.key, meal: String(meal.id) } })}
                      style={{ paddingHorizontal: 16, paddingVertical: 12, gap: 8, borderTopWidth: i ? 1 : 0, borderTopColor: theme.border }}
                    >
                      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                        <Text variant="body" style={{ flex: 1 }}>
                          {n.label}
                        </Text>
                        <LevelWord level={n.level} tone={n.tone} />
                        <Icon name="chevronRight" size={16} color={theme.muted2} />
                      </View>
                      <LevelBar position={n.position} tone={n.tone} />
                      {n.detail ? (
                        <Text variant="caption" tone="muted">
                          {n.detail}
                        </Text>
                      ) : null}
                    </Pressable>
                  ))}
                </Card>
                {quality.partial ? (
                  <Text variant="caption" tone="muted">
                    Fiber, sugar and processing come with AI estimates. Re-estimate this meal to rate them.
                  </Text>
                ) : null}
              </Section>
            ) : null}

            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {[
                ["Protein", `${Math.round(meal.protein)} g`],
                ["Carbs", `${Math.round(meal.carbs)} g`],
                ["Fat", `${Math.round(meal.fat)} g`],
                ["Fiber", meal.fiber != null ? `${Math.round(meal.fiber * 10) / 10} g` : "–"],
                ["Added sugar", meal.sugar != null ? `${Math.round(meal.sugar * 10) / 10} g` : "–"],
              ].map(([k, v]) => (
                <View key={k} style={{ width: "31%", flexGrow: 1 }}>
                  <Metric value={v} label={k} />
                </View>
              ))}
            </View>

            <Section title="Type and time">
              <MealTimeEditor key={`${meal.mealType}-${meal.eatenAt}`} meal={meal} />
            </Section>
            <Button title="Eat again today" variant="secondary" loading={busyKey === "again"} onPress={() => void eatAgain(meal)} />
            <Button title={pinned ? "Pinned to My menu" : "Pin to My menu"} variant="secondary" disabled={pinned} loading={busyKey === "pin"} onPress={() => void pin(meal)} />
            <View style={{ flexDirection: "row", gap: 8 }}>
              <Button title="Edit" variant="secondary" style={{ flex: 1 }} onPress={() => startEdit(meal)} />
              <Button title="Delete" variant="danger" style={{ flex: 1 }} onPress={() => void confirmDelete(meal)} />
            </View>

            <Sheet visible={editing} title="Edit meal" onClose={() => setEditing(false)}>
              <TextField label="Name" value={name} onChangeText={setName} />
              <Segmented value={type} onChange={setType} options={MEAL_TYPES.map((m) => ({ value: m, label: MEAL_LABEL[m] }))} />
              <TextField label="Notes" value={notes} onChangeText={setNotes} multiline />
              <Button title="Save" loading={busyKey === "edit"} onPress={() => void saveEdit(meal)} />
            </Sheet>
          </>
        ) : null}
      </QueryBoundary>
    </Screen>
  );
}
