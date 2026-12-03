import { baseOf, isDrink, itemsOrWhole, sumMacros, withEaten, type MealDto, type MealItem } from "@legymdary/shared";
import { useState } from "react";
import { View } from "react-native";
import { useFoodActions, useMutation } from "../api/hooks";
import { useTheme } from "../theme";
import { Button, Card, Sheet, Text } from "../ui";
import { AmountPicker } from "./AmountPicker";
import { EatenCard } from "./MealForm";

/**
 * The amounts for a meal's items: one picker for the whole meal, and one per item when there are
 * several (web MealComposer). `fromPhoto` only changes the wording.
 */
export function PortionPickers({ items, onChange, fromPhoto }: { items: MealItem[]; onChange: (items: MealItem[]) => void; fromPhoto: boolean }) {
  return (
    <View style={{ gap: 12 }}>
      <EatenCard items={items} onChange={onChange} fromPhoto={fromPhoto} />
      {items.length > 1
        ? items.map((it, idx) => (
            <Card key={`${it.name}-${idx}`} style={{ gap: 8, padding: 12 }}>
              <Text style={{ fontSize: 13, fontWeight: "600" }}>{it.name}</Text>
              <AmountPicker
                value={it.eaten ?? 1}
                onChange={(x) => onChange(items.map((o, i) => (i === idx ? withEaten(o, x) : o)))}
                kind={isDrink(it) ? "drink" : "food"}
                fullKcal={baseOf(it).calories}
                currentKcal={it.calories}
                compact
              />
            </Card>
          ))
        : null}
    </View>
  );
}

/** Change how much of a logged meal was eaten. Mount it while open, so it starts from the saved amounts. */
export function PortionSheet({ meal, onClose }: { meal: MealDto; onClose: () => void }) {
  const actions = useFoodActions();
  const { run, busy } = useMutation();
  const [items, setItems] = useState<MealItem[]>(() => itemsOrWhole({ ...meal, items: meal.items.map((i) => ({ ...i, portion: i.portion ?? "" })) }));
  const total = Math.round(sumMacros(items).calories);
  const save = async () => {
    const ok = await run(
      "portion",
      // Totals, fiber and sugar are worked out from the items on the server; the time stays as it was.
      () => actions.updateMeal(meal.id, { date: meal.date, mealType: meal.mealType, name: meal.name, items, notes: meal.notes, aiEstimated: meal.aiEstimated, advisor: meal.advisor }),
      "Couldn't save",
    );
    if (ok) onClose();
  };
  return (
    <Sheet visible title={meal.name} onClose={onClose}>
      <PortionPickers items={items} onChange={setItems} fromPhoto={meal.hasPhoto} />
      <Button title={`Save · ${total.toLocaleString("en-US")} kcal`} loading={busy === "portion"} onPress={() => void save()} />
    </Sheet>
  );
}
