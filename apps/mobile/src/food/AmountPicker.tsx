import { AMOUNT_MAX_SLIDER, AMOUNT_STEP, amountText, amountWords, snapAmount } from "@legymdary/shared";
import { useRef } from "react";
import { Pressable, View } from "react-native";
import Svg, { Circle, ClipPath, Defs, G, Path, Rect } from "react-native-svg";
import { useTheme } from "../theme";
import { Text, useTones } from "../ui";

/**
 * "How much did you eat / drink?" (web components/food/AmountPicker): a plate or glass, the amount in
 * plain words, and − / + for quarter steps. 1 = the portion shown. No drag bar here, unlike the web:
 * on a phone, scrolling past it changed the portion by accident.
 */

function Plate({ fill, size }: { fill: number; size: number }) {
  const t = useTheme();
  const tones = useTones();
  const r = 15;
  const f = Math.max(0, Math.min(1, fill));
  const a = f * 2 * Math.PI;
  const x = 24 + r * Math.sin(a);
  const y = 24 - r * Math.cos(a);
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Circle cx={24} cy={24} r={22} fill={tones.track} stroke={t.controlBorder} strokeWidth={1.5} />
      <Circle cx={24} cy={24} r={17} fill={t.card} stroke={t.border} strokeWidth={1} />
      {f >= 0.999 ? <Circle cx={24} cy={24} r={r} fill={t.accent} /> : f > 0 ? <Path d={`M24 24 L24 ${24 - r} A${r} ${r} 0 ${f > 0.5 ? 1 : 0} 1 ${x.toFixed(2)} ${y.toFixed(2)} Z`} fill={t.accent} /> : null}
    </Svg>
  );
}

const GLASS = "M12 6 L36 6 L32.5 42 Q32.2 44 30 44 L18 44 Q15.8 44 15.5 42 Z";

function Glass({ fill, size, id }: { fill: number; size: number; id: string }) {
  const t = useTheme();
  const tones = useTones();
  const f = Math.max(0, Math.min(1, fill));
  const level = 42 - (42 - 8 - 2) * f;
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Defs>
        <ClipPath id={id}>
          <Path d={GLASS} />
        </ClipPath>
      </Defs>
      <Path d={GLASS} fill={t.card} />
      {f > 0 ? (
        <G clipPath={`url(#${id})`}>
          <Rect x={8} y={level} width={32} height={48 - level} fill={tones.info} opacity={0.85} />
        </G>
      ) : null}
      <Path d={GLASS} fill="none" stroke={t.muted2} strokeWidth={1.6} strokeLinejoin="round" />
    </Svg>
  );
}

function Step({ label, a11y, disabled, size, onPress }: { label: string; a11y: string; disabled: boolean; size: number; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={a11y}
      disabled={disabled}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => ({ width: size, height: size, borderRadius: size / 2, borderWidth: 1, borderColor: t.controlBorder, alignItems: "center", justifyContent: "center", opacity: disabled ? 0.4 : pressed ? 0.6 : 1 })}
    >
      <Text maxFontSizeMultiplier={1.2} style={{ fontSize: 20, lineHeight: 24 }}>
        {label}
      </Text>
    </Pressable>
  );
}

export function AmountPicker({
  value,
  onChange,
  kind,
  fullKcal,
  currentKcal,
  compact,
}: {
  /** Times the portion shown; null when items in the meal differ. */
  value: number | null;
  onChange: (x: number) => void;
  kind: "food" | "drink";
  /** Calories of the full portion (1×), for the "270 of 545 kcal" line. */
  fullKcal?: number | null;
  /** Calories as saved (sum of rounded items), so the label matches the total below. */
  currentKcal?: number | null;
  compact?: boolean;
}) {
  const t = useTheme();
  const tones = useTones();
  // Unique per picker, so two glasses on one screen don't share a clip path.
  const id = useRef(`glass${Math.random().toString(36).slice(2, 8)}`).current;
  const v = value ?? 1;
  const vessels = Math.max(1, Math.min(AMOUNT_MAX_SLIDER, Math.ceil(v - 1e-9)));
  const size = compact ? 30 : 46;
  const words = value == null ? "Items differ. − or + sets them all" : amountWords(v, kind);
  const kcal = value == null ? null : currentKcal != null ? Math.round(currentKcal) : fullKcal != null ? Math.round(fullKcal * v) : null;
  const n = (x: number) => Math.round(x).toLocaleString("en-US");
  let detail = value != null ? `${amountText(v)}× the portion` : "Each item keeps its own amount";
  if (kcal != null && fullKcal != null && v < 1) detail += ` · ${n(kcal)} of ${n(fullKcal)} kcal`;
  else if (kcal != null && v === 1) detail += ` · ${n(kcal)} kcal`;
  else if (kcal != null && fullKcal != null && v > 1) detail += ` · ${n(kcal)} kcal (${n(fullKcal)} per portion)`;

  const set = (x: number) => {
    const next = snapAmount(x);
    if (next !== value) onChange(next);
  };

  return (
    <View style={{ gap: compact ? 6 : 8 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <View style={{ flexDirection: "row", alignItems: "center" }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {Array.from({ length: vessels }, (_, i) => (
            <View key={i} style={{ marginLeft: i ? -6 : 0 }}>
              {kind === "drink" ? <Glass fill={v - i} size={size} id={`${id}${i}`} /> : <Plate fill={v - i} size={size} />}
            </View>
          ))}
          {v > AMOUNT_MAX_SLIDER ? <Text style={{ marginLeft: 8, fontSize: 12, fontWeight: "600" }}>+</Text> : null}
        </View>
        <View style={{ flex: 1 }} accessibilityLiveRegion="polite">
          <Text style={{ fontSize: compact ? 14 : 16, fontWeight: "600" }}>{words}</Text>
          <Text style={{ fontSize: 12, color: t.muted, fontVariant: ["tabular-nums"] }}>{detail}</Text>
        </View>
      </View>

      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Step label="−" a11y="Less" disabled={v <= 0} size={compact ? 36 : 44} onPress={() => set(v - AMOUNT_STEP)} />
        <Text maxFontSizeMultiplier={1.3} style={{ flex: 1, textAlign: "center", fontSize: compact ? 16 : 20, fontWeight: "700", fontVariant: ["tabular-nums"] }}>
          {value == null ? "Mixed" : `${amountText(v)}×`}
        </Text>
        <Step label="+" a11y="More" disabled={v >= 10} size={compact ? 36 : 44} onPress={() => set(v + AMOUNT_STEP)} />
      </View>
    </View>
  );
}
