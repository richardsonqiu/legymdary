import { addDaysStr, daysBetween, formatPretty, type InsightsResponse } from "@legymdary/shared";
import { useState } from "react";
import { ScrollView, View } from "react-native";
import { useTheme } from "../theme";
import { Card, LineChart, SubTabs, Text, useTones } from "../ui";

/** Heads-up lines and your patterns (the web's PatternsAndFlags). */
export function PatternsAndFlags({ d }: { d: InsightsResponse }) {
  const t = useTheme();
  const tones = useTones();
  if (!d.flags.length && !d.patterns.length) return null;
  return (
    <Card>
      {d.flags.map((f, i) => (
        <View key={`${f.text}-${i}`} style={{ borderWidth: 1, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 8, borderColor: f.level === "warn" ? tones.warn : t.border }}>
          <Text tone={f.level === "warn" ? "warn" : "muted"}>{f.text}</Text>
        </View>
      ))}
      {d.patterns.length > 0 ? (
        <View style={{ gap: 4 }}>
          <Text variant="caption" tone="muted" accessibilityRole="header" style={{ fontWeight: "600", textTransform: "uppercase", letterSpacing: 0.6 }}>
            Your patterns
          </Text>
          {d.patterns.map((p, i) => (
            <Text key={`${p}-${i}`}>• {p}</Text>
          ))}
          <Text variant="caption" tone="muted">
            Associations in your own history, not proof of cause.
          </Text>
        </View>
      ) : null}
    </Card>
  );
}

const METRICS = [
  { value: "readiness", label: "Ready", unit: "" },
  { value: "hrv", label: "HRV", unit: " ms" },
  { value: "rhr", label: "RHR", unit: " bpm" },
  { value: "sleepHours", label: "Hours", unit: " h" },
  { value: "eaten", label: "Eaten", unit: " kcal" },
  { value: "burned", label: "Burned", unit: " kcal" },
] as const;
type Key = (typeof METRICS)[number]["value"];

/** One 30-day line with a metric switch (the web's TrendChart). */
export function TrendCard({ series }: { series: InsightsResponse["series"] }) {
  const [key, setKey] = useState<Key>("readiness");
  const meta = METRICS.find((m) => m.value === key)!;
  const pts = series.flatMap((p) => (p[key] != null ? [{ x: daysBetween(series[0].date, p.date), y: p[key] as number }] : []));
  return (
    <Card>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <SubTabs compact tabs={METRICS.map((m) => ({ value: m.value, label: m.label }))} value={key} onChange={setKey} />
      </ScrollView>
      {pts.length < 2 ? (
        <View style={{ borderWidth: 1, borderStyle: "dashed", borderColor: "#8886", borderRadius: 14, paddingVertical: 36, paddingHorizontal: 16 }}>
          <Text tone="muted" style={{ textAlign: "center" }}>
            Not enough {meta.label.toLowerCase()} data yet.
          </Text>
        </View>
      ) : (
        <LineChart points={pts} height={190} unit={meta.unit} xLabel={(x) => formatPretty(addDaysStr(series[0].date, x))} accessibilityLabel={`${meta.label}, last 30 days, latest ${pts[pts.length - 1].y}${meta.unit}`} />
      )}
    </Card>
  );
}
