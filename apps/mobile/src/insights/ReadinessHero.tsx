import type { InsightsResponse } from "@legymdary/shared";
import { View } from "react-native";
import { useTheme } from "../theme";
import { ArcGauge, Card, LevelBar, Text, toneWord, useScoreColor, useTones } from "../ui";

/** Readiness: the arc and score, then what moved it (the web's ReadinessHero), or the "unlocks soon" card. */
export function ReadinessHero({ r }: { r: InsightsResponse["readiness"] }) {
  const t = useTheme();
  const tones = useTones();
  const scoreColor = useScoreColor();
  if (!r) {
    return (
      <Card>
        <Text variant="label">Readiness unlocks soon</Text>
        <Text tone="muted">It compares last night's HRV, resting HR and sleep with your own baseline, which needs about 10 to 14 nights of watch data.</Text>
      </Card>
    );
  }
  return (
    <View style={{ gap: 12 }}>
      <Card style={{ borderRadius: 28, padding: 20, alignItems: "center", gap: 8 }}>
        <ArcGauge value={r.score / 100} size={220} stroke={14} color={r.score >= 75 ? tones.good : r.score >= 50 ? t.muted : tones.warn}>
          <Text accessibilityLabel={`Readiness ${r.score} out of 100, ${toneWord(r.score)}`} maxFontSizeMultiplier={1.15} style={{ fontSize: 60, fontWeight: "300", letterSpacing: -2, lineHeight: 64, fontVariant: ["tabular-nums"] }}>
            {r.score}
          </Text>
          <Text variant="label">{toneWord(r.score)}</Text>
        </ArcGauge>
        <Text variant="heading" style={{ textAlign: "center" }}>
          {r.label}
        </Text>
        <View style={{ borderRadius: 999, backgroundColor: t.dark ? "rgba(0,0,0,0.25)" : "rgba(0,0,0,0.06)", paddingHorizontal: 10, paddingVertical: 3 }}>
          <Text style={{ fontSize: 10, fontWeight: "600", textTransform: "uppercase", letterSpacing: 0.8 }} tone="muted">
            {r.confidence} confidence
          </Text>
        </View>
      </Card>
      <Card style={{ gap: 14 }}>
        {r.contributors.map((c, i) => (
          <View key={`${c.label}-${i}`} style={{ gap: 4 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 12 }}>
              <Text style={{ flexShrink: 1 }}>{c.label}</Text>
              <Text variant="caption" style={{ fontWeight: "600", color: scoreColor(c.score) }}>
                {toneWord(c.score)}
              </Text>
            </View>
            <Text variant="caption" tone="muted" style={{ fontVariant: ["tabular-nums"] }}>
              {c.detail}
            </Text>
            <LevelBar value={c.score} />
          </View>
        ))}
      </Card>
    </View>
  );
}
