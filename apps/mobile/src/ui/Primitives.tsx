import { useState, type ReactNode } from "react";
import { Pressable, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { useTheme } from "../theme";
import { Icon, type IconName } from "./Icons";
import { Text } from "./Text";
import { useTones } from "./tones";

/** Small rounded label. tone picks the color; "neutral" is a quiet outline. */
export function Tag({ children, tone = "neutral" }: { children: string; tone?: "neutral" | "good" | "warn" | "info" | "violet" | "rose" }) {
  const t = useTheme();
  const tones = useTones();
  const color = tone === "neutral" ? t.muted : tones[tone];
  return (
    <View style={{ alignSelf: "flex-start", borderRadius: 999, borderWidth: 1, borderColor: tone === "neutral" ? t.border : color, paddingHorizontal: 8, paddingVertical: 2 }}>
      <Text variant="caption" style={{ color, fontWeight: "600" }}>
        {children}
      </Text>
    </View>
  );
}

/** A value with a small label under it and an optional icon, like the web calorie-balance chips. */
export function Metric({ value, label, icon, color }: { value: string; label: string; icon?: IconName; color?: string }) {
  const t = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={`${label} ${value}`}
      style={{ flex: 1, minWidth: 0, alignItems: "center", gap: 2, borderRadius: 16, borderWidth: 1, borderColor: t.border, backgroundColor: t.card, paddingVertical: 10, paddingHorizontal: 8 }}
    >
      {icon ? <Icon name={icon} size={16} color={color ?? t.muted} /> : null}
      <Text variant="number" numberOfLines={1}>
        {value}
      </Text>
      <Text variant="caption" tone="muted" numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

/** A tappable card with a dashed border: "Connect Garmin" style prompts. */
export function DashedLink({ title, body, icon, onPress }: { title: string; body?: string; icon?: IconName; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={body ? `${title}. ${body}` : title}
      onPress={onPress}
      style={({ pressed }) => [
        { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 56, borderRadius: 16, borderWidth: 1, borderStyle: "dashed", borderColor: t.controlBorder, paddingHorizontal: 16, paddingVertical: 12 },
        pressed && { opacity: 0.7 },
      ]}
    >
      {icon ? <Icon name={icon} size={20} color={t.muted2} /> : null}
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="label">{title}</Text>
        {body ? (
          <Text variant="caption" tone="muted">
            {body}
          </Text>
        ) : null}
      </View>
      <Icon name="chevronRight" size={16} color={t.muted2} />
    </Pressable>
  );
}

/** A header row that shows or hides its children. */
export function Collapsible({ title, children, defaultOpen = false }: { title: string; children: ReactNode; defaultOpen?: boolean }) {
  const t = useTheme();
  const [open, setOpen] = useState(defaultOpen);
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={title}
        onPress={() => setOpen((o) => !o)}
        style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 44, gap: 12 }}
      >
        <Text variant="label" style={{ flex: 1 }}>
          {title}
        </Text>
        <Icon name={open ? "chevronUp" : "chevronDown"} size={18} color={t.muted2} />
      </Pressable>
      {open ? <View style={{ gap: 8, paddingBottom: 4 }}>{children}</View> : null}
    </View>
  );
}

export type Stage = { label: string; value: number; color: string };

/** One bar split into colored parts by size (sleep stages), with a legend under it. */
export function StageBar({ stages, format = (v) => String(Math.round(v)) }: { stages: Stage[]; format?: (v: number) => string }) {
  const tones = useTones();
  const total = stages.reduce((s, x) => s + Math.max(0, x.value), 0);
  return (
    <View style={{ gap: 8 }} accessible accessibilityLabel={stages.map((s) => `${s.label} ${format(s.value)}`).join(", ")}>
      <View style={{ flexDirection: "row", height: 10, borderRadius: 5, overflow: "hidden", backgroundColor: tones.track, gap: 1 }}>
        {total > 0 ? stages.filter((s) => s.value > 0).map((s) => <View key={s.label} style={{ flex: s.value, backgroundColor: s.color }} />) : null}
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 14, rowGap: 4 }}>
        {stages.map((s) => (
          <View key={s.label} style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: s.color }} />
            <Text variant="caption" tone="muted">
              {s.label} {format(s.value)}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

/** Half-circle gauge, 0 to 1. Children sit in the middle of the arc. */
export function ArcGauge({ value, size = 160, stroke = 12, color, children }: { value: number; size?: number; stroke?: number; color?: string; children?: ReactNode }) {
  const tones = useTones();
  const r = (size - stroke) / 2;
  const cx = size / 2;
  const cy = size / 2;
  const pct = Math.max(0, Math.min(1, value));
  const full = `M ${stroke / 2} ${cy} A ${r} ${r} 0 0 1 ${size - stroke / 2} ${cy}`;
  // The arc is half a circle, so its length is PI * r.
  const len = Math.PI * r;
  return (
    <View style={{ width: size, height: cy + stroke / 2, alignItems: "center" }}>
      <Svg width={size} height={cy + stroke / 2} style={{ position: "absolute" }}>
        <Path d={full} fill="none" stroke={tones.track} strokeWidth={stroke} strokeLinecap="round" />
        {pct > 0 ? <Path d={full} fill="none" stroke={color ?? tones.good} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={`${len * pct} ${len}`} /> : null}
      </Svg>
      <View style={{ position: "absolute", bottom: 0, alignItems: "center", maxWidth: size - 2 * stroke }}>{children}</View>
    </View>
  );
}
