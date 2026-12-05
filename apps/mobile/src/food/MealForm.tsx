import { MEAL_TYPES, baseOf, emptyMealItem, groupByDish, isDrink, sumMacros, withEaten, withTypedMacro, type Macros, type MealItem } from "@legymdary/shared";
import type { ReactNode } from "react";
import { View } from "react-native";
import { useTheme } from "../theme";
import { Button, Card, Segmented, Text, TextField, confirm } from "../ui";
import { AmountPicker } from "./AmountPicker";
import { ItemExplanation } from "./ItemExplanation";
import { MEAL_LABEL } from "./MealCard";

const FIELDS: [keyof Macros, string][] = [
  ["calories", "kcal"],
  ["protein", "P g"],
  ["carbs", "C g"],
  ["fat", "F g"],
];

/** The "How much did you eat?" card for a whole meal (web MealComposer). */
export function EatenCard({ items, onChange, fromPhoto }: { items: MealItem[]; onChange: (items: MealItem[]) => void; fromPhoto: boolean }) {
  const t = useTheme();
  const named = items.filter((i) => i.name.trim());
  if (!named.length) return null;
  const kind = named.every((it) => isDrink(it)) ? "drink" : "food";
  const eaten = named.map((i) => i.eaten ?? 1);
  const all = eaten.every((v) => v === eaten[0]) ? eaten[0] : null;
  return (
    <Card style={{ gap: 10 }}>
      <Text style={{ fontSize: 14, fontWeight: "600" }}>{kind === "drink" ? "How much did you drink?" : "How much did you eat?"}</Text>
      <AmountPicker
        value={all}
        onChange={(x) => onChange(items.map((it) => (it.name.trim() ? withEaten(it, x) : it)))}
        kind={kind}
        fullKcal={named.reduce((a, it) => a + baseOf(it).calories, 0)}
        currentKcal={sumMacros(named).calories}
      />
      <Text style={{ fontSize: 12, color: t.muted2 }}>
        1× is the portion {fromPhoto ? "in the photo" : "listed"}. Slide down if you left some, up for seconds. You can change it after your meal too, or set one item on its own below.
      </Text>
    </Card>
  );
}

/**
 * The add / edit meal form, same order as the web MealComposer: how much, meal type, name, items
 * (each with its own amount slider), notes, Save. The screen owns the state and the save call.
 */
export function MealForm({
  items,
  setItems,
  type,
  setType,
  name,
  setName,
  notes,
  setNotes,
  fromPhoto,
  intro,
  onSave,
  saving,
  aiEstimated,
}: {
  items: MealItem[];
  setItems: (items: MealItem[]) => void;
  type: string;
  setType: (t: string) => void;
  name: string;
  setName: (n: string) => void;
  notes: string;
  setNotes: (n: string) => void;
  fromPhoto: boolean;
  /** Shown above the form: the AI's note and its confidence. */
  intro?: ReactNode;
  onSave: () => void;
  saving: boolean;
  aiEstimated: boolean;
}) {
  const t = useTheme();
  const valid = items.filter((i) => i.name.trim());
  const totals = sumMacros(items);
  const patch = (idx: number, p: Partial<MealItem>) => setItems(items.map((it, i) => (i === idx ? { ...it, ...p } : it)));
  const remove = async (idx: number) => {
    if (await confirm({ title: "Remove this item?", message: items[idx].name || "Item", confirmText: "Remove", destructive: true })) setItems(items.filter((_, i) => i !== idx));
  };
  const groups = groupByDish(items);

  return (
    <View style={{ gap: 12 }}>
      {intro}
      <EatenCard items={items} onChange={setItems} fromPhoto={fromPhoto} />
      <View style={{ gap: 6 }}>
        <Text variant="caption" style={{ fontWeight: "500", textTransform: "uppercase", letterSpacing: 0.3, color: t.muted2 }}>
          Which meal?
        </Text>
        <Segmented value={type} onChange={setType} options={MEAL_TYPES.map((m) => ({ value: m, label: MEAL_LABEL[m] }))} />
      </View>
      <TextField label="Meal name" value={name} onChangeText={setName} placeholder="e.g. Chicken rice" maxLength={120} />

      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
        <Text variant="caption" style={{ fontWeight: "500", textTransform: "uppercase", letterSpacing: 0.3, color: t.muted2 }}>
          Items
        </Text>
        <Text variant="caption" tone="muted" style={{ fontVariant: ["tabular-nums"] }}>
          {Math.round(totals.calories)} kcal · P {Math.round(totals.protein)} · C {Math.round(totals.carbs)} · F {Math.round(totals.fat)}
        </Text>
      </View>

      {groups.map((g) => (
        <View key={g.items[0].index} style={{ gap: 12 }}>
          {g.dish ? (
            <Text variant="caption" style={{ fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.3, color: t.muted2 }}>
              {g.dish}
            </Text>
          ) : null}
          {g.items.map(({ item: it, index: idx }) => (
            <Card key={idx} style={{ gap: 10, padding: 12 }}>
              <TextField label="Food" value={it.name} onChangeText={(v) => patch(idx, { name: v })} placeholder="Food" />
              <TextField label="Portion" value={it.portion} onChangeText={(v) => patch(idx, { portion: v })} placeholder="Portion" />
              <View style={{ flexDirection: "row", gap: 8 }}>
                {FIELDS.map(([k, label]) => (
                  <View key={k} style={{ flex: 1 }}>
                    <TextField
                      label={label}
                      keyboardType="numeric"
                      placeholder="0"
                      style={{ paddingHorizontal: 8 }}
                      value={it[k] ? String(it[k]) : ""}
                      onChangeText={(v) => {
                        const n = Number(v.replace(/[^\d.]/g, ""));
                        setItems(items.map((o, i) => (i === idx ? withTypedMacro(o, k, Number.isFinite(n) ? n : 0) : o)));
                      }}
                    />
                  </View>
                ))}
              </View>
              {it.name.trim() ? (
                <View style={{ borderTopWidth: 1, borderTopColor: t.border, paddingTop: 10 }}>
                  <AmountPicker value={it.eaten ?? 1} onChange={(x) => patch(idx, withEaten(it, x))} kind={isDrink(it) ? "drink" : "food"} fullKcal={baseOf(it).calories} currentKcal={it.calories} compact />
                </View>
              ) : null}
              <ItemExplanation item={it} />
              <Button title="Remove" accessibilityLabel={`Remove ${it.name || "item"}`} small variant="danger" style={{ alignSelf: "flex-end" }} onPress={() => void remove(idx)} />
            </Card>
          ))}
        </View>
      ))}
      <Button title="Add item" variant="ghost" onPress={() => setItems([...items, emptyMealItem()])} />

      <TextField label="Notes (optional)" value={notes} onChangeText={setNotes} maxLength={500} />

      <Button
        title={saving ? "Saving…" : `Save · ${Math.round(sumMacros(valid).calories).toLocaleString("en-US")} kcal`}
        loading={saving}
        disabled={valid.length === 0}
        onPress={onSave}
      />
      {aiEstimated ? (
        <Text variant="caption" tone="muted" style={{ textAlign: "center" }}>
          Estimates can be off by 20% or more. Adjust the portions if you know better.
        </Text>
      ) : null}
    </View>
  );
}
