import { bandLabel, type MealDto } from "@legymdary/shared";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { useFoodActions, useMutation } from "../api/hooks";
import { useTheme } from "../theme";
import { Button, Card, Icon, Text, confirm } from "../ui";
import { BandBadge, MealThumb, qualityOf } from "./MealCard";
import { MealItems } from "./MealItems";
import { PortionSheet } from "./PortionSheet";
import { useBandDot } from "./QualityParts";

/**
 * A logged meal in the diary, like the web's: tap to open its foods, meal insights, how much you
 * ate, pin and delete.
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
  const adjusted = meal.items.some((i) => i.eaten != null && i.eaten !== 1);

  const pin = async () => {
    if (await run("pin", () => actions.pinMeal(meal.id), "Couldn't pin")) setPinned(true);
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
          {meal.items.length ? <MealItems items={meal.items} /> : null}
          {meal.notes ? <Text style={{ fontSize: 12, color: t.muted2 }}>{meal.notes}</Text> : null}
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push({ pathname: "/food/meal/[id]", params: { id: String(meal.id) } })}
            style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 8, minHeight: 44, borderRadius: 12, paddingHorizontal: 12, backgroundColor: t.page, opacity: pressed ? 0.7 : 1 })}
          >
            <Icon name="insights" size={16} color={t.muted} />
            <Text style={{ flex: 1, fontSize: 14, fontWeight: "600" }}>Meal insights</Text>
            <BandBadge band={quality.band} />
            <Icon name="chevronRight" size={16} color={t.muted2} />
          </Pressable>
          <Button title="How much did you eat?" variant="secondary" small icon={<Icon name="pencil" size={16} color={t.text} />} onPress={() => setPortion(true)} />
          <View style={{ flexDirection: "row", gap: 8 }}>
            <Button title={pinned ? "In My menu" : "Pin"} variant="ghost" small style={{ flex: 1 }} disabled={pinned} loading={busy === "pin"} onPress={() => void pin()} />
            <Button title="Delete" variant="danger" small style={{ flex: 1 }} loading={busy === "delete"} onPress={() => void remove()} />
          </View>
        </View>
      ) : null}
      {portion ? <PortionSheet meal={meal} onClose={() => setPortion(false)} /> : null}
    </Card>
  );
}
