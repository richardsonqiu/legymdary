import { useState } from "react";
import { View, type GestureResponderEvent } from "react-native";
import Svg, { G, Line, Rect } from "react-native-svg";
import { useTheme } from "../theme";
import { Text } from "./Text";

export type BarDatum = { key: string; values: number[] };

const fmt = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: 1 });
/** A round step so the four gridlines read as whole numbers. */
function niceStep(raw: number) {
  const pow = 10 ** Math.floor(Math.log10(Math.max(raw, 1)));
  return ([1, 2, 5, 10].find((m) => m * pow >= raw) ?? 10) * pow;
}

/**
 * Stacked bars, drawn like the web's Recharts bar charts: faint grid, a few x labels, 200px tall.
 * Touch a bar to read it; otherwise the readout shows the last one.
 */
export function BarChart({
  data,
  colors,
  height = 200,
  xLabel,
  readout,
}: {
  data: BarDatum[];
  /** One per stacked series, bottom first. */
  colors: string[];
  height?: number;
  xLabel: (key: string) => string;
  /** The line above the chart for one bar, e.g. "Week of 3 Nov: 12 sets". Also read by screen readers. */
  readout: (d: BarDatum) => string;
}) {
  const t = useTheme();
  const [w, setW] = useState(0);
  const [pick, setPick] = useState<number | null>(null);
  const padL = 36;
  // Room for the newest label to sit centred under its own bar.
  const padR = 14;
  const padT = 8;
  const padB = 18;
  const top = Math.max(1, ...data.map((d) => d.values.reduce((a, v) => a + v, 0)));
  const step = Math.max(1, niceStep(top / 4));
  const max = step * Math.ceil(top / step);
  const ticks = Array.from({ length: Math.round(max / step) + 1 }, (_, i) => i * step);
  const plot = height - padT - padB;
  const sy = (v: number) => padT + (1 - v / max) * plot;
  const slot = data.length ? (w - padL - padR) / data.length : 0;
  const barW = Math.max(2, slot * 0.7);
  const every = Math.max(1, Math.ceil(data.length / 4));
  const shown = data[pick ?? data.length - 1];
  const touch = (e: GestureResponderEvent) => {
    if (!slot) return;
    setPick(Math.max(0, Math.min(data.length - 1, Math.floor((e.nativeEvent.locationX - padL) / slot))));
  };

  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} accessible accessibilityRole="image" accessibilityLabel={data.map(readout).slice(-4).join(". ")}>
      <Text variant="caption" style={{ color: t.muted2, marginBottom: 4 }}>
        {shown ? readout(shown) : " "}
      </Text>
      <View>
        <View style={{ height }}>
          {w > 0 ? (
            <Svg width={w} height={height}>
              {ticks.map((v) => (
                <Line key={v} x1={padL} x2={w - padR} y1={sy(v)} y2={sy(v)} stroke={t.border} strokeWidth={1} />
              ))}
              {data.map((d, i) => {
                let base = 0;
                const lastFilled = d.values.reduce((a, v, s) => (v > 0 ? s : a), -1);
                return d.values.map((v, s) => {
                  if (v <= 0) return null;
                  const y = sy(base + v);
                  const h = sy(base) - y;
                  base += v;
                  const x = padL + i * slot + (slot - barW) / 2;
                  const r = s === lastFilled ? Math.min(4, barW / 2, h) : 0;
                  const faded = pick != null && pick !== i;
                  return (
                    <G key={`${d.key}-${s}`}>
                      <Rect x={x} y={y} width={barW} height={h} rx={r} fill={colors[s]} opacity={faded ? 0.45 : 1} />
                      {/* Square off the bottom corners of the rounded top segment. */}
                      {r > 0 && h > r ? <Rect x={x} y={y + h - r} width={barW} height={r} fill={colors[s]} opacity={faded ? 0.45 : 1} /> : null}
                    </G>
                  );
                });
              })}
            </Svg>
          ) : null}
        </View>
        {ticks.map((v) => (
          <Text key={v} maxFontSizeMultiplier={1.1} numberOfLines={1} style={{ position: "absolute", left: 0, width: padL - 6, top: sy(v) - 7, textAlign: "right", fontSize: 11, lineHeight: 14, color: t.muted2 }}>
            {fmt(v)}
          </Text>
        ))}
        {data.map((d, i) =>
          // Count back from the newest so the latest week is always labelled.
          (data.length - 1 - i) % every === 0 && w > 0 ? (
            <Text key={d.key} maxFontSizeMultiplier={1.1} numberOfLines={1} style={{ position: "absolute", top: height - 14, left: Math.min(w - 48, Math.max(padL, padL + i * slot + slot / 2 - 24)), width: 48, textAlign: "center", fontSize: 11, lineHeight: 14, color: t.muted2 }}>
              {xLabel(d.key)}
            </Text>
          ) : null,
        )}
        {/* On top, so touches report their position within the whole chart. */}
        <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }} onStartShouldSetResponder={() => true} onResponderGrant={touch} onResponderMove={touch} onResponderRelease={() => setPick(null)} onResponderTerminate={() => setPick(null)} />
      </View>
    </View>
  );
}
