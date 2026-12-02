import { useState } from "react";
import { View, type GestureResponderEvent } from "react-native";
import Svg, { Line, Rect } from "react-native-svg";
import { useTheme } from "../theme";
import { Text } from "./Text";

export type BarDatum = { label: string; values: number[] };

const TICKS = 4;
const fmt = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: 1 });

/**
 * Bars per period (weeks), optionally stacked (gym + watch), drawn like LineChart: track-colour grid,
 * dim y labels, touch a bar to read it. `colors[i]` and `names[i]` describe stack layer i.
 */
export function BarChart({
  bars,
  colors,
  names,
  unit = "",
  height = 180,
  accessibilityLabel,
}: {
  bars: BarDatum[];
  colors: string[];
  names?: string[];
  unit?: string;
  height?: number;
  accessibilityLabel?: string;
}) {
  const t = useTheme();
  const [w, setW] = useState(0);
  const [pick, setPick] = useState<number | null>(null);
  const padL = 36;
  const padT = 8;
  const padB = 20;
  const totals = bars.map((b) => b.values.reduce((a, v) => a + v, 0));
  const max = Math.max(1, ...totals) * 1.1;
  const iw = w - padL;
  const slot = bars.length ? iw / bars.length : 0;
  const bw = Math.max(4, slot * 0.62);
  const sy = (v: number) => padT + (1 - v / max) * (height - padT - padB);
  const shown = pick ?? bars.length - 1;
  const touch = (e: GestureResponderEvent) => {
    if (!slot) return;
    setPick(Math.min(bars.length - 1, Math.max(0, Math.floor((e.nativeEvent.locationX - padL) / slot))));
  };
  const b = bars[shown];
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} accessible accessibilityRole="image" accessibilityLabel={accessibilityLabel ?? `Bar chart, ${bars.length} bars`}>
      {b ? (
        <Text variant="caption" style={{ color: t.muted2, marginBottom: 4 }}>
          {b.label}:{" "}
          <Text variant="caption" style={{ color: t.text, fontWeight: "600" }}>
            {names && b.values.length > 1 ? b.values.map((v, i) => `${fmt(v)}${unit} ${names[i]}`).join(" · ") : `${fmt(totals[shown])}${unit}`}
          </Text>
        </Text>
      ) : null}
      {w > 0 && bars.length > 0 ? (
        <View onStartShouldSetResponder={() => true} onResponderGrant={touch} onResponderMove={touch} onResponderRelease={() => setPick(null)} onResponderTerminate={() => setPick(null)}>
          <Svg width={w} height={height}>
            {Array.from({ length: TICKS }, (_, i) => {
              const v = (max * i) / (TICKS - 1);
              return <Line key={i} x1={padL} x2={w} y1={sy(v)} y2={sy(v)} stroke={t.border} strokeWidth={1} />;
            })}
            {bars.map((bar, i) => {
              let acc = 0;
              const x = padL + i * slot + (slot - bw) / 2;
              return bar.values.map((v, j) => {
                const y0 = sy(acc);
                acc += v;
                const y1 = sy(acc);
                return v > 0 ? <Rect key={`${i}-${j}`} x={x} y={y1} width={bw} height={Math.max(1, y0 - y1)} rx={j === bar.values.length - 1 ? 3 : 0} fill={colors[j % colors.length]} opacity={pick == null || pick === i ? 1 : 0.45} /> : null;
              });
            })}
          </Svg>
          {Array.from({ length: TICKS }, (_, i) => {
            const v = (max * i) / (TICKS - 1);
            return (
              <Text key={i} numberOfLines={1} maxFontSizeMultiplier={1.1} pointerEvents="none" style={{ position: "absolute", left: 0, width: padL - 6, top: sy(v) - 7, textAlign: "right", fontSize: 11, lineHeight: 14, color: t.muted2 }}>
                {fmt(Math.round(v))}
              </Text>
            );
          })}
          {/* First and last period under the bars. */}
          <Text pointerEvents="none" style={{ position: "absolute", left: padL, bottom: 0, fontSize: 11, color: t.muted2 }}>
            {bars[0].label}
          </Text>
          <Text pointerEvents="none" style={{ position: "absolute", right: 0, bottom: 0, fontSize: 11, color: t.muted2 }}>
            {bars[bars.length - 1].label}
          </Text>
        </View>
      ) : (
        <View style={{ height }} />
      )}
      {names && names.length > 1 ? (
        <View style={{ flexDirection: "row", gap: 14, marginTop: 6 }}>
          {names.map((n, i) => (
            <View key={n} style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <View style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: colors[i % colors.length] }} />
              <Text variant="caption" tone="muted">
                {n}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}
