import { baseOf, isDrink, itemsOrWhole, sumMacros, withEaten, type MealDto, type MealItem } from "@legymdary/shared";
import { useState } from "react";
import { View } from "react-native";
import { useFoodActions, useMutation } from "../api/hooks";
import { useTheme } from "../theme";
import { Button, Card, Sheet, Text } from "../ui";
import { AmountPicker } from "./AmountPicker";

/**
 * The amounts for a meal's items: one picker for the whole meal, and one per item when there are
 * several (web MealComposer). `fromPhoto` only changes the wording.
 */
export function PortionPickers({ items, onChange, fromPhoto }: { items: MealItem[]; onChange: (items: MealItem[]) => void; fromPhoto: boolean }) {
  const t = useTheme();
  const kind = items.length > 0 && items.every((it) => isDrink(it)) ? "drink" : "food";
  const eaten = items.map((i) => i.eaten ?? 1);
  const all = eaten.length && eaten.every((v) => v === eaten[0]) ? eaten[0] : null;
  return (
    <View style={{ gap: 12 }}>
      <Card style={{ gap: 10 }}>
        <Text style={{ fontSize: 14, fontWeight: "600" }}>{kind === "drink" ? "How much did you drink?" : "How much did you eat?"}</Text>
        <AmountPicker
          value={all}
          onChange={(x) => onChange(items.map((it) => withEaten(it, x)))}
          kind={kind}
          fullKcal={items.reduce((a, it) => a + baseOf(it).calories, 0)}
          currentKcal={sumMacros(items).calories}
        />
        <Text style={{ fontSize: 12, color: t.muted2 }}>
          1× is the portion {fromPhoto ? "in the photo" : "listed"}. Slide down if you left some, up for seconds. You can change it after your meal too.
        </Text>
      </Card>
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
