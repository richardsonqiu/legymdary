import { BANDS, type Band, type Level, type Tone } from "@legymdary/shared";
import { View } from "react-native";
import { useTheme } from "../theme";
import { Text, useTones } from "../ui";

/** Dot colour per quality band, like the web BAND_DOT. */
export function useBandDot() {
  const t = useTheme();
  const tones = useTones();
  return (b: Band) => (b === "limited" ? tones.warn : b === "fair" ? t.muted : tones.good);
}

/** Limited | Fair | Good | Nutritious with a knob at the score. */
export function QualityScale({ score }: { score: number | null }) {
  const t = useTheme();
  const tones = useTones();
  const pos = score == null ? null : Math.max(2, Math.min(98, score));
  return (
    <View accessible accessibilityLabel={score == null ? "Not rated" : `Quality ${Math.round(score)} out of 100`}>
      <View>
        <View style={{ flexDirection: "row", gap: 6 }}>
          {BANDS.map((b) => (
            <View key={b.key} style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: score != null && score >= b.min ? tones.good : tones.track }} />
          ))}
        </View>
        {pos != null ? (
          <View
            style={{ position: "absolute", top: -5, left: `${pos}%`, marginLeft: -8, width: 16, height: 16, borderRadius: 8, borderWidth: 3, borderColor: t.page, backgroundColor: t.accent }}
          />
        ) : null}
      </View>
      <View style={{ flexDirection: "row", marginTop: 8 }}>
        {BANDS.map((b, i) => {
          const active = score != null && score >= b.min && (i === BANDS.length - 1 || score < BANDS[i + 1].min);
          return (
            <Text key={b.key} variant="caption" numberOfLines={1} style={{ flex: 1, textAlign: "center", color: active ? t.text : t.muted2, fontWeight: active ? "700" : "400" }}>
              {b.label}
            </Text>
          );
        })}
      </View>
    </View>
  );
}

/** A three-part bar (low | moderate | high) filled up to the position. */
export function LevelBar({ position, tone }: { position: number | null; tone: Tone }) {
  const t = useTheme();
  const tones = useTones();
  const color = tone === "good" ? tones.good : tone === "watch" ? tones.warn : t.muted;
  return (
    <View style={{ flexDirection: "row", gap: 4 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {[0, 1, 2].map((i) => {
        const fill = position == null ? 0 : Math.max(0, Math.min(1, (position - i / 3) * 3));
        return (
          <View key={i} style={{ flex: 1, height: 6, borderRadius: 3, overflow: "hidden", backgroundColor: tones.track }}>
            <View style={{ width: `${fill * 100}%`, height: 6, backgroundColor: color }} />
          </View>
        );
      })}
    </View>
  );
}

export function LevelWord({ level, tone }: { level: Level | null; tone: Tone }) {
  const t = useTheme();
  const tones = useTones();
  if (!level) return <Text variant="label" style={{ color: t.muted2 }}>Not rated</Text>;
  return (
    <Text variant="label" style={{ color: tone === "good" ? tones.good : tone === "watch" ? tones.warn : t.text, textTransform: "capitalize" }}>
      {level}
    </Text>
  );
}
