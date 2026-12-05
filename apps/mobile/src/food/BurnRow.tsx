import type { TodayResponse } from "@legymdary/shared";
import { useRouter, type Href } from "expo-router";
import { Pressable, View } from "react-native";
import { useTheme } from "../theme";
import { Icon, Text, useTones, type IconName } from "../ui";

const fmt = (n: number) => Math.round(Math.abs(n)).toLocaleString("en-US");

function Chip({ icon, value, label, color, iconColor }: { icon: IconName; value: string; label?: string; color?: string; iconColor?: string }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 4, borderRadius: 999, backgroundColor: color ? color + "1f" : t.page, paddingHorizontal: 10, paddingVertical: 5 }}>
      <Icon name={icon} size={14} color={iconColor ?? color ?? t.muted} />
      <Text style={{ fontSize: 12, color: color ?? t.text, fontVariant: ["tabular-nums"] }}>
        {value}
        {label ? <Text style={{ fontSize: 12, color: color ?? t.muted2 }}> {label}</Text> : null}
      </Text>
    </View>
  );
}

/**
 * Under the calorie ring: what the watch or phone says you burned, the deficit or surplus, and any
 * calories that burn added to the target (the web FoodDiary's row).
 */
export function BurnRow({ day, isToday }: { day: TodayResponse; isToday: boolean }) {
  const router = useRouter();
  const t = useTheme();
  const tones = useTones();
  // An older server sends no burned number: show nothing rather than a false "no data".
  if (day.burned === undefined) return null;
  const burned = day.burned;
  const net = burned != null ? Math.round(day.eaten.calories - burned) : null;
  return (
    <View style={{ gap: 8, borderTopWidth: 1, borderTopColor: t.border, paddingTop: 12 }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6 }}>
        <Chip icon="flame" iconColor={tones.warn} value={burned != null ? fmt(burned) : "–"} label={isToday ? "burned so far" : "burned"} />
        {net != null ? <Chip icon={net <= 0 ? "arrowDown" : "arrowUp"} color={net <= 0 ? tones.good : tones.warn} value={fmt(net)} label={net <= 0 ? "deficit" : "surplus"} /> : null}
        {isToday && day.targetMode === "steady" ? <Chip icon="lock" value="steady" /> : null}
        {day.bonus ? <Chip icon="flame" color={tones.good} value={`+${fmt(day.bonus)}`} label="activity" /> : null}
        <Pressable
          accessibilityRole="link"
          accessibilityLabel="Calorie balance this week"
          hitSlop={12}
          onPress={() => router.navigate({ pathname: "/progress", params: { tab: "body" } } as unknown as Href)}
          style={{ marginLeft: "auto", flexDirection: "row", alignItems: "center", gap: 2, paddingVertical: 5 }}
        >
          <Text style={{ fontSize: 12, color: t.muted }}>week</Text>
          <Icon name="chevronRight" size={14} color={t.muted} />
        </Pressable>
      </View>
      {day.bonus ? (
        <Text variant="caption" tone="muted">
          You moved more than usual, so you can eat {fmt(day.bonus)} kcal more.
        </Text>
      ) : null}
      {burned == null ? (
        <Text variant="caption" tone="muted">
          {isToday ? "No burn data for today yet. Sync your watch or phone health, then pull down to refresh." : "No burn data for this day."}
        </Text>
      ) : null}
    </View>
  );
}
