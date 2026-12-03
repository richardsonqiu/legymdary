import { amountWords, groupByDish, isDrink, type MealItemDto } from "@legymdary/shared";
import { View } from "react-native";
import { useTheme } from "../theme";
import { Text } from "../ui";
import { ItemExplanation } from "./ItemExplanation";

/** Every food in a meal, grouped by dish, with its amount, macros and how it was estimated (web diary row). */
export function MealItems({ items }: { items: MealItemDto[] }) {
  const t = useTheme();
  const shaped = items.map((i) => ({ ...i, portion: i.portion ?? "" }));
  const num = { fontSize: 12, fontVariant: ["tabular-nums" as const], color: t.muted };
  return (
    <View style={{ gap: 10 }}>
      {groupByDish(shaped).map((g, gi) => (
        <View key={gi} style={{ gap: 6 }}>
          {g.dish ? (
            <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}>
              <Text style={{ flex: 1, fontSize: 11, fontWeight: "600", letterSpacing: 0.5, textTransform: "uppercase", color: t.muted2 }}>{g.dish}</Text>
              <Text style={{ fontSize: 11, fontWeight: "600", color: t.muted2 }}>{Math.round(g.items.reduce((a, x) => a + x.item.calories, 0))} kcal</Text>
            </View>
          ) : null}
          {g.items.map(({ item: it, index }) => (
            <View key={index} style={{ gap: 4 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 12 }}>
                <Text style={{ flex: 1, fontSize: 13 }}>
                  {it.name}
                  {it.portion ? <Text style={{ fontSize: 13, color: t.muted2 }}> · {it.portion}</Text> : null}
                </Text>
                <Text style={num}>{Math.round(it.calories)} kcal</Text>
              </View>
              {it.eaten != null && it.eaten !== 1 ? (
                <Text style={{ alignSelf: "flex-start", overflow: "hidden", borderRadius: 8, paddingHorizontal: 6, paddingVertical: 2, fontSize: 11, fontWeight: "600", color: t.onAccent, backgroundColor: t.accent }}>
                  {amountWords(it.eaten, isDrink(it) ? "drink" : "food").toLowerCase()}
                </Text>
              ) : null}
              <Text style={{ fontSize: 11, color: t.muted2, fontVariant: ["tabular-nums"] }}>
                P {Math.round(it.protein)} g · C {Math.round(it.carbs)} g · F {Math.round(it.fat)} g
              </Text>
              <ItemExplanation item={it} />
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}
