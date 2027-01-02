import type { MealItemDto } from "@legymdary/shared";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { useTheme } from "../theme";
import { Icon, Text, useTones } from "../ui";

/** "How we worked it out" for one food, behind a tap (web ItemExplanation): reference, amount, maths, assumptions. */
export function ItemExplanation({ item }: { item: MealItemDto }) {
  const t = useTheme();
  const tones = useTones();
  const [open, setOpen] = useState(false);
  const rows = [
    ["Reference", item.reference],
    ["Amount", item.amount],
    ["Maths", item.calculation],
    ["Assumed", item.assumptions],
  ].filter((r): r is [string, string] => !!r[1]);
  if (!rows.length) return null;
  return (
    <View>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} hitSlop={6} onPress={() => setOpen(!open)} style={{ flexDirection: "row", alignItems: "center", alignSelf: "flex-start", gap: 4, minHeight: 32 }}>
        <Text style={{ fontSize: 11, color: t.muted2 }}>How we worked it out</Text>
        <Icon name={open ? "chevronUp" : "chevronDown"} size={12} color={t.muted2} />
      </Pressable>
      {open ? (
    <View style={{ gap: 2, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8, backgroundColor: t.page }}>
      {rows.map(([k, v]) => (
        <View key={k} style={{ flexDirection: "row", gap: 8 }}>
          <Text style={{ width: 68, fontSize: 11, lineHeight: 15, color: t.muted2 }}>{k}</Text>
          <Text style={{ flex: 1, fontSize: 11, lineHeight: 15, color: k === "Maths" ? t.text : t.muted }}>{v}</Text>
        </View>
      ))}
      {item.edited ? <Text style={{ fontSize: 11, color: tones.warn }}>You edited these numbers. The working above is from the original estimate.</Text> : null}
    </View>
      ) : null}
    </View>
  );
}
