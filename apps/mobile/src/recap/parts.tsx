import { useEffect, useRef, useState, type ReactNode } from "react";
import { Animated, Easing, Platform, Text as RNText, View, type TextStyle } from "react-native";
import { Text } from "../ui";

/** The web recap's colour themes (components/recap/RecapStory.tsx). */
export type Theme = { bg: string; fg: string; muted: string; accent: string; ghost: string; light?: boolean };
export const THEMES = {
  ink: { bg: "#111111", fg: "#f6f1e9", muted: "#b9b2a6", accent: "#f2683c", ghost: "rgba(242,104,60,0.22)" },
  orange: { bg: "#f2683c", fg: "#1b1410", muted: "#3a2418", accent: "#fff3e6", ghost: "rgba(27,20,16,0.12)", light: true },
  cream: { bg: "#ece5da", fg: "#1c1a17", muted: "#5c564c", accent: "#c4484f", ghost: "rgba(28,26,23,0.10)", light: true },
  forest: { bg: "#1f3a2b", fg: "#eef5d8", muted: "#b5c9a4", accent: "#c9f06b", ghost: "rgba(201,240,107,0.14)" },
  yellow: { bg: "#f1c84b", fg: "#1d1708", muted: "#4d3f12", accent: "#1d1708", ghost: "rgba(29,23,8,0.10)", light: true },
  indigo: { bg: "#27237a", fg: "#f1efff", muted: "#bdb8ee", accent: "#ff8fd0", ghost: "rgba(255,143,208,0.16)" },
  teal: { bg: "#0f4b4f", fg: "#eafffb", muted: "#a5d9d2", accent: "#7ef0d9", ghost: "rgba(126,240,217,0.14)" },
  night: { bg: "#0d1430", fg: "#eef1ff", muted: "#a7b0d8", accent: "#9fb4ff", ghost: "rgba(159,180,255,0.14)" },
  lime: { bg: "#d4f04c", fg: "#141a05", muted: "#3b4612", accent: "#141a05", ghost: "rgba(20,26,5,0.10)", light: true },
} satisfies Record<string, Theme>;

const EASE = Easing.bezier(0.2, 0.9, 0.25, 1);

type SerifWeight = "bold" | "black";
/**
 * The web's serif stack starts with Iowan Old Style, which iOS ships; Android uses its own serif.
 * iOS has no Black cut, so both weights are Bold there, as in Safari.
 */
const face = (weight: SerifWeight, italic: boolean): TextStyle =>
  Platform.OS === "ios"
    ? { fontFamily: italic ? "IowanOldStyle-BoldItalic" : "IowanOldStyle-Bold" }
    : { fontFamily: "serif", fontWeight: weight === "black" ? "900" : "700", fontStyle: italic ? "italic" : "normal" };

export function Serif({
  size,
  line = 1.1,
  weight = "bold",
  italic = false,
  color,
  style,
  fit,
  children,
}: {
  size: number;
  line?: number;
  weight?: SerifWeight;
  italic?: boolean;
  color: string;
  style?: TextStyle;
  /** Shrink to stay on one line (big numbers). */
  fit?: boolean;
  children: ReactNode;
}) {
  return (
    <RNText
      maxFontSizeMultiplier={1}
      numberOfLines={fit ? 1 : undefined}
      adjustsFontSizeToFit={fit}
      // Serif digits and accents get clipped under a line height of about 1.1.
      style={[face(weight, italic), { fontSize: size, lineHeight: Math.round(size * Math.max(line, 1.1)), letterSpacing: -size * 0.02, color }, style]}
    >
      {children}
    </RNText>
  );
}

/** Body copy on a slide. */
export function Copy({ color, size = 15, bold, style, children }: { color: string; size?: number; bold?: boolean; style?: TextStyle; children: ReactNode }) {
  return (
    <Text maxFontSizeMultiplier={1.15} style={[{ fontSize: size, lineHeight: Math.round(size * 1.4), fontWeight: bold ? "700" : "400", color }, style]}>
      {children}
    </Text>
  );
}

export function Kicker({ t, children }: { t: Theme; children: ReactNode }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
      <View style={{ width: 20, height: 1, backgroundColor: t.accent }} />
      <Text maxFontSizeMultiplier={1.15} style={{ flexShrink: 1, fontSize: 11, fontWeight: "700", letterSpacing: 2.2, textTransform: "uppercase", color: t.fg }}>
        {children}
      </Text>
    </View>
  );
}

/** One run from 0 to 1 when the slide appears; already done when motion is reduced. */
function useEnter(duration: number, delay: number, still: boolean, native = true) {
  const v = useRef(new Animated.Value(still ? 1 : 0)).current;
  useEffect(() => {
    if (still) return v.setValue(1);
    const a = Animated.timing(v, { toValue: 1, duration, delay, easing: EASE, useNativeDriver: native });
    a.start();
    return () => a.stop();
  }, [v, duration, delay, still, native]);
  return v;
}

/** The web's recap-in: each line of a slide fades up, one after another. */
export function In({ order, still, children }: { order: number; still: boolean; children: ReactNode }) {
  const v = useEnter(520, Math.min(order, 5) * 80, still);
  return <Animated.View style={{ opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] }}>{children}</Animated.View>;
}

export function CountUp({ value, duration, still }: { value: number; duration: number; still: boolean }) {
  const [shown, setShown] = useState(still ? value : 0);
  useEffect(() => {
    if (still) return setShown(value);
    let frame = 0;
    const start = Date.now();
    const tick = () => {
      const p = Math.min(1, (Date.now() - start) / duration);
      setShown(Math.round(value * (1 - (1 - p) ** 3)));
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, duration, still]);
  return <>{shown.toLocaleString("en-US")}</>;
}

/** Minutes per weekday or month, rising from the bottom; the best one in the accent. */
export function RhythmBars({ items, t, highlight, still }: { items: { label: string; value: number }[]; t: Theme; highlight: string | null; still: boolean }) {
  const v = useEnter(700, 250, still);
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <View style={{ flexDirection: "row", alignItems: "flex-end", gap: items.length > 7 ? 4 : 6, height: 112 }}>
      {items.map((i) => (
        <View key={i.label} accessible accessibilityLabel={`${i.label}: ${Math.round(i.value)} minutes`} style={{ flex: 1, height: 112, justifyContent: "flex-end", alignItems: "center", gap: 6 }}>
          <Animated.View
            style={{
              width: "100%",
              // 90px is the room above the label.
              height: Math.max(6, (i.value / max) * 90),
              borderRadius: 6,
              backgroundColor: i.label === highlight ? t.accent : t.ghost.replace(/0\.\d+\)/, "0.45)"),
              transformOrigin: "bottom",
              transform: [{ scaleY: v }],
            }}
          />
          <Text maxFontSizeMultiplier={1} numberOfLines={1} style={{ fontSize: 10, fontWeight: "600", textTransform: "uppercase", color: t.muted }}>
            {i.label.slice(0, 3)}
          </Text>
        </View>
      ))}
    </View>
  );
}

/** A trend slide's bars, the highest in the accent. */
export function TrendBars({ items, t, still }: { items: { label: string; value: number }[]; t: Theme; still: boolean }) {
  const v = useEnter(700, 250, still);
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <View style={{ flexDirection: "row", alignItems: "flex-end", gap: items.length > 7 ? 4 : 6, height: 128 }}>
      {items.map((i, k) => (
        <View key={k} accessible accessibilityLabel={`${i.label}: ${Math.round(i.value).toLocaleString("en-US")}`} style={{ flex: 1, justifyContent: "flex-end", alignItems: "center", gap: 6 }}>
          <Animated.View
            style={{ width: "100%", height: Math.max(4, (i.value / max) * 106), borderRadius: 6, backgroundColor: i.value === max ? t.accent : t.fg, opacity: i.value === max ? 1 : 0.28, transformOrigin: "bottom", transform: [{ scaleY: v }] }}
          />
          <Text maxFontSizeMultiplier={1} numberOfLines={1} style={{ fontSize: 10, fontWeight: "600", textTransform: "uppercase", color: t.muted }}>
            {i.label.slice(0, items.length > 8 ? 1 : 3)}
          </Text>
        </View>
      ))}
    </View>
  );
}

/** A thin share bar that grows from the left. */
export function GrowBar({ pct, track, fill, still }: { pct: number; track: string; fill: string; still: boolean }) {
  const v = useEnter(800, 250, still, false);
  return (
    <View style={{ height: 6, borderRadius: 3, backgroundColor: track, marginTop: 4 }}>
      <Animated.View style={{ height: 6, borderRadius: 3, backgroundColor: fill, width: v.interpolate({ inputRange: [0, 1], outputRange: ["0%", `${pct}%`] }) }} />
    </View>
  );
}
