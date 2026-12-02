import { View } from "react-native";
import { useTheme } from "../theme";
import { Text, useTones } from "../ui";

export type StatTone = "good" | "bad" | null | undefined;

/** "7h 05m" from minutes (same shape as the web's hoursMinutes). */
export const hm = (min: number) => (min < 60 ? `${Math.round(min)} min` : `${Math.floor(min / 60)}h ${String(Math.round(min % 60)).padStart(2, "0")}m`);

/** The web's Insights Metric: a small bordered box with a label, a value and a line under it. */
export function Stat({ label, value, sub, tone }: { label: string; value: string; sub?: string | null; tone?: StatTone }) {
  const t = useTheme();
  const tones = useTones();
  return (
    <View accessible accessibilityLabel={`${label} ${value}${sub ? `, ${sub}` : ""}`} style={{ flex: 1, minWidth: 0, borderWidth: 1, borderColor: t.border, borderRadius: 14, paddingHorizontal: 10, paddingVertical: 8, gap: 2 }}>
      <Text variant="caption" tone="muted" numberOfLines={2} style={{ fontSize: 10, textTransform: "uppercase", letterSpacing: 0.6 }}>
        {label}
      </Text>
      <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={{ fontSize: 18, fontWeight: "600", fontVariant: ["tabular-nums"], color: tone === "good" ? tones.good : tone === "bad" ? tones.warn : t.text }}>
        {value}
      </Text>
      {sub ? (
        <Text variant="caption" tone="muted" style={{ fontSize: 11 }}>
          {sub}
        </Text>
      ) : null}
    </View>
  );
}

/** Stats side by side. */
export function StatRow({ children }: { children: React.ReactNode }) {
  return <View style={{ flexDirection: "row", gap: 8 }}>{children}</View>;
}

/** A tiny column chart: one bar per value (0 to 100) with the number and a label under it. */
export function WeekBars({ items, color }: { items: { key: string; value: number | null; label?: string }[]; color: (v: number) => string }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: "row", height: 96, alignItems: "flex-end", gap: 6 }}>
      {items.map((it) => (
        <View key={it.key} style={{ flex: 1, height: "100%", alignItems: "center", justifyContent: "flex-end", gap: 3 }}>
          <View style={{ width: "100%", height: it.value == null ? "6%" : `${Math.max(8, Math.min(100, it.value)) * 0.7}%`, borderRadius: 3, backgroundColor: it.value == null ? t.border : color(it.value) }} />
          <Text style={{ fontSize: 10, fontVariant: ["tabular-nums"], minHeight: 12 }} tone="muted" numberOfLines={1}>
            {it.value ?? ""}
          </Text>
          {it.label ? (
            <Text style={{ fontSize: 10 }} tone="muted" numberOfLines={1}>
              {it.label}
            </Text>
          ) : null}
        </View>
      ))}
    </View>
  );
}
