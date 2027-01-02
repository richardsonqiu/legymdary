import { MEAL_TYPES, advisorFallback, bandLabel, type MealDto } from "@legymdary/shared";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { useFoodActions, useMutation } from "../api/hooks";
import { useTheme } from "../theme";
import { Button, Card, Fold, Icon, Segmented, Text, confirm } from "../ui";
import { BandBadge, MEAL_LABEL, MealThumb, qualityOf } from "./MealCard";
import { MealItems } from "./MealItems";
import { PortionSheet } from "./PortionSheet";
import { useBandDot } from "./QualityParts";

const MACROS = [
  { key: "protein", label: "Protein", color: "#38bdf8" },
  { key: "carbs", label: "Carbs", color: "#a78bfa" },
  { key: "fat", label: "Fat", color: "#fb7185" },
] as const;

/**
 * A logged meal in the diary, like the web's: tap to open its numbers, meal insights, how much you
 * ate, edit, pin and delete. The foods and the working are a tap further.
 */
export function DiaryMealCard({ meal }: { meal: MealDto }) {
  const t = useTheme();
  const router = useRouter();
  const actions = useFoodActions();
  const { run, busy } = useMutation();
  const dot = useBandDot();
  const [open, setOpen] = useState(false);
  const [portion, setPortion] = useState(false);
  const [pinned, setPinned] = useState(false);
  const quality = qualityOf(meal);
  const advice = meal.advisor || advisorFallback(quality);
  const adjusted = meal.items.some((i) => i.eaten != null && i.eaten !== 1);

  const pin = async () => {
    if (await run("pin", () => actions.pinMeal(meal.id), "Couldn't pin")) setPinned(true);
  };
  const move = (mealType: string) => {
    if (mealType === meal.mealType) return;
    void run(
      "move",
      () =>
        actions.updateMeal(meal.id, {
          date: meal.date,
          mealType,
          name: meal.name,
          items: meal.items,
          calories: meal.calories,
          protein: meal.protein,
          carbs: meal.carbs,
          fat: meal.fat,
          notes: meal.notes,
          aiEstimated: meal.aiEstimated,
          eatenAt: meal.eatenAt,
          advisor: meal.advisor,
        }),
      "Couldn't move it",
    );
  };
  const remove = async () => {
    if (!(await confirm({ title: "Delete this meal?", message: meal.name, confirmText: "Delete", destructive: true }))) return;
    await run("delete", () => actions.deleteMeal(meal.id), "Couldn't delete");
  };

  return (
    <Card style={{ padding: 0, gap: 0, overflow: "hidden" }}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`${meal.name}, ${Math.round(meal.calories)} kilocalories${quality.band ? `, ${bandLabel(quality.band)}` : ""}`}
        onPress={() => setOpen((o) => !o)}
        style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 12, padding: 12, opacity: pressed ? 0.7 : 1 })}
      >
        <MealThumb id={meal.id} has={meal.hasPhoto} size={48} />
        <View style={{ flex: 1, gap: 2 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <Text numberOfLines={1} style={{ flexShrink: 1, fontSize: 14, fontWeight: "600" }}>
              {meal.name}
            </Text>
            {quality.band ? <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: dot(quality.band) }} /> : null}
          </View>
          <Text style={{ fontSize: 12, color: t.muted2, fontVariant: ["tabular-nums"] }}>
            P {Math.round(meal.protein)} · C {Math.round(meal.carbs)} · F {Math.round(meal.fat)}
            {adjusted ? " · amount adjusted" : ""}
            {meal.aiEstimated ? " · AI est." : ""}
          </Text>
        </View>
        <Text style={{ fontSize: 14, fontWeight: "700", fontVariant: ["tabular-nums"] }}>
          {Math.round(meal.calories)}
          <Text style={{ fontSize: 10, fontWeight: "400", color: t.muted2 }}> kcal</Text>
        </Text>
      </Pressable>

      {open ? (
        <View style={{ gap: 10, borderTopWidth: 1, borderTopColor: t.border, padding: 12 }}>
          <View style={{ flexDirection: "row", gap: 8 }}>
            {MACROS.map((m) => (
              <View key={m.key} accessible accessibilityLabel={`${m.label} ${Math.round(meal[m.key])} grams`} style={{ flex: 1, alignItems: "center", borderRadius: 12, paddingVertical: 8, backgroundColor: t.page }}>
                <Text style={{ fontSize: 18, fontWeight: "600", fontVariant: ["tabular-nums"], color: m.color }}>
                  {Math.round(meal[m.key])}
                  <Text style={{ fontSize: 12, color: t.muted2 }}> g</Text>
                </Text>
                <Text style={{ fontSize: 11, color: t.muted2 }}>{m.label}</Text>
              </View>
            ))}
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push({ pathname: "/food/meal/[id]", params: { id: String(meal.id) } })}
            style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 8, minHeight: 44, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: t.page, opacity: pressed ? 0.7 : 1 })}
          >
            <Icon name="insights" size={16} color={t.muted} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ fontSize: 14, fontWeight: "600" }}>Meal insights</Text>
              {advice ? (
                <Text variant="caption" tone="muted" numberOfLines={2}>
                  {advice}
                </Text>
              ) : null}
            </View>
            <BandBadge band={quality.band} />
            <Icon name="chevronRight" size={16} color={t.muted2} />
          </Pressable>
          {meal.items.length ? (
            <Fold plain title="What's in it" summary={`${meal.items.length} ${meal.items.length === 1 ? "food" : "foods"}`}>
              <MealItems items={meal.items} />
            </Fold>
          ) : null}
          {meal.notes ? <Text style={{ fontSize: 12, color: t.muted2 }}>{meal.notes}</Text> : null}
          <Fold plain title="Which meal was it?" summary={MEAL_LABEL[meal.mealType]}>
            <Segmented value={meal.mealType} onChange={move} options={MEAL_TYPES.map((m) => ({ value: m, label: MEAL_LABEL[m] }))} />
          </Fold>
          <Button title="How much did you eat?" variant="secondary" small icon={<Icon name="pencil" size={16} color={t.text} />} onPress={() => setPortion(true)} />
          <View style={{ flexDirection: "row", gap: 8 }}>
            <Button title="Edit" variant="ghost" small style={{ flex: 1 }} onPress={() => router.push({ pathname: "/food/edit/[id]", params: { id: String(meal.id) } })} />
            <Button title={pinned ? "In My menu" : "Pin"} variant="ghost" small style={{ flex: 1 }} disabled={pinned} loading={busy === "pin"} onPress={() => void pin()} />
            <Button title="Delete" variant="danger" small style={{ flex: 1 }} loading={busy === "delete"} onPress={() => void remove()} />
          </View>
        </View>
      ) : null}
      {portion ? <PortionSheet meal={meal} onClose={() => setPortion(false)} /> : null}
    </Card>
  );
}
