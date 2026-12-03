import { macroStatus, type MacroKind } from "@legymdary/shared";
import type { ReactNode } from "react";
import { View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { Text } from "./Text";
import { useTones } from "./tones";

/** Circular progress, 0 to 1. Children are centered inside. */
export function ProgressRing({ value, size = 120, stroke = 11, color, children }: { value: number; size?: number; stroke?: number; color?: string; children?: ReactNode }) {
  const tones = useTones();
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(1, value));
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <Svg width={size} height={size} style={{ position: "absolute" }}>
        <Circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={tones.track} strokeWidth={stroke} />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color ?? tones.good}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
          rotation={-90}
          origin={`${size / 2}, ${size / 2}`}
        />
      </Svg>
      <View style={{ maxWidth: size - 2 * stroke - 6, alignItems: "center" }}>{children}</View>
    </View>
  );
}

/** A full ring cut into coloured parts (shares adding to 1), for "where did it come from". */
export function SplitRing({ parts, size = 120, stroke = 11, children }: { parts: { share: number; color: string }[]; size?: number; stroke?: number; children?: ReactNode }) {
  const tones = useTones();
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const gap = 3;
  let from = 0;
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <Svg width={size} height={size} style={{ position: "absolute" }}>
        <Circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={tones.track} strokeWidth={stroke} />
        {parts.map((p, i) => {
          const start = from;
          from += p.share;
          const length = p.share * c - gap;
          return length > 0 ? (
            <Circle key={i} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={p.color} strokeWidth={stroke} strokeDasharray={`${length} ${c - length}`} rotation={-90 + start * 360} origin={`${size / 2}, ${size / 2}`} />
          ) : null;
        })}
      </Svg>
      <View style={{ maxWidth: size - 2 * stroke - 6, alignItems: "center" }}>{children}</View>
    </View>
  );
}

/** Thin horizontal progress bar, 0 to 1. */
export function Bar({ value, color }: { value: number; color: string }) {
  const tones = useTones();
  return (
    <View style={{ height: 6, borderRadius: 3, backgroundColor: tones.track, overflow: "hidden" }}>
      <View style={{ height: 6, borderRadius: 3, backgroundColor: color, width: `${Math.max(0, Math.min(1, value)) * 100}%` }} />
    </View>
  );
}

export function MacroBar({
  label,
  value,
  target,
  share,
  color,
  kind,
}: {
  label: string;
  value: number;
  target?: number | null;
  /** Without a target: this macro's share of the calories, which fills the bar instead. */
  share?: number;
  color: string;
  kind: MacroKind;
}) {
  const tones = useTones();
  const status = target ? macroStatus(kind, value, target) : null;
  const over = status?.tone === "over";
  return (
    <View style={{ gap: 4 }} accessible accessibilityLabel={`${label} ${Math.round(value)} grams${target ? ` of ${target}` : ""}${status ? `, ${status.text}` : ""}${share != null ? `, ${Math.round(share * 100)}% of calories` : ""}`}>
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        <Text variant="caption" tone="muted">
          {label}
        </Text>
        <Text variant="caption" tone="muted">
          <Text variant="caption" tone={over ? "warn" : "default"} style={{ fontWeight: "700" }}>
            {Math.round(value)}
          </Text>
          {target ? ` / ${target}` : ""} g
        </Text>
      </View>
      <Bar value={target ? value / target : (share ?? 0)} color={over ? tones.warn : color} />
      {!target && share != null ? (
        <Text variant="caption" tone="muted" style={{ textAlign: "right" }}>
          {Math.round(share * 100)}% of calories
        </Text>
      ) : null}
      {status ? (
        <Text variant="caption" tone={status.tone === "good" ? "good" : status.tone === "over" ? "warn" : "muted"} style={{ textAlign: "right" }}>
          {status.text}
        </Text>
      ) : null}
    </View>
  );
}
