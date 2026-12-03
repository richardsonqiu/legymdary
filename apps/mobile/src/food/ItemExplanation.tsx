import type { MealItemDto } from "@legymdary/shared";
import { View } from "react-native";
import { useTheme } from "../theme";
import { Text, useTones } from "../ui";

/** "How it was estimated" for one food (web ItemExplanation): reference, amount, maths, assumptions. */
export function ItemExplanation({ item }: { item: MealItemDto }) {
  const t = useTheme();
  const tones = useTones();
  const rows = [
    ["Reference", item.reference],
    ["Amount", item.amount],
    ["Maths", item.calculation],
    ["Assumed", item.assumptions],
  ].filter((r): r is [string, string] => !!r[1]);
  if (!rows.length) return null;
  return (
    <View style={{ gap: 2, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8, backgroundColor: t.page }}>
      {rows.map(([k, v]) => (
        <View key={k} style={{ flexDirection: "row", gap: 8 }}>
          <Text style={{ width: 68, fontSize: 11, lineHeight: 15, color: t.muted2 }}>{k}</Text>
          <Text style={{ flex: 1, fontSize: 11, lineHeight: 15, color: k === "Maths" ? t.text : t.muted }}>{v}</Text>
        </View>
      ))}
      {item.edited ? <Text style={{ fontSize: 11, color: tones.warn }}>You edited these numbers. The working above is from the original estimate.</Text> : null}
    </View>
  );
}
