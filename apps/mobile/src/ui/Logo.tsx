import { LOGO, LOGO_MARK, SLOGAN } from "@legymdary/shared";
import { useEffect, useRef, useState } from "react";
import { Animated, Easing, View } from "react-native";
import Svg, { Circle, G, Path } from "react-native-svg";
import { useTheme } from "../theme";
import { Text } from "./Text";

/**
 * The One Up logo, same as the web: a round "one" and a slanted "up" that is
 * also a percent sign, with the accent dot. `size` works like a font size.
 */
export function Logo({ size = 18, mark = false, color }: { size?: number; mark?: boolean; color?: string }) {
  const t = useTheme();
  const g = mark ? LOGO_MARK : LOGO;
  const [x, y, w, h] = g.viewBox;
  const ink = color ?? t.text;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel="one up">
      <Svg width={(w / 1000) * size} height={(h / 1000) * size} viewBox={`${x} ${y} ${w} ${h}`}>
        {"one" in g ? <Path d={g.one} fill="none" stroke={ink} strokeWidth={g.stroke} /> : null}
        <G transform={`matrix(1 0 ${-g.lean} 1 0 0)`}>
          <Path d={g.up} fill="none" stroke={ink} strokeWidth={g.stroke} />
        </G>
        <Circle cx={g.dot.cx} cy={g.dot.cy} r={g.dot.r} fill={t.dark ? "#DED97A" : "#8A851F"} />
      </Svg>
    </View>
  );
}

/**
 * Shown while the app gets ready after the native splash (signing in, waking
 * the server). Same logo and slogan as the splash image, so it reads as one
 * screen; a loading bar appears if it takes a moment and a note if it takes
 * longer, so it never looks frozen.
 */
export function LaunchScreen() {
  const t = useTheme();
  const slide = useRef(new Animated.Value(0)).current;
  const [phase, setPhase] = useState(0);
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(slide, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.ease), useNativeDriver: true }));
    loop.start();
    const a = setTimeout(() => setPhase(1), 800);
    const b = setTimeout(() => setPhase(2), 3500);
    return () => {
      loop.stop();
      clearTimeout(a);
      clearTimeout(b);
    };
  }, [slide]);
  return (
    <View accessibilityRole="progressbar" accessibilityLabel="Loading One Up" style={{ flex: 1, backgroundColor: t.page, alignItems: "center", justifyContent: "center", padding: 24 }}>
      <Logo size={68} />
      <Text tone="muted" style={{ marginTop: 16, fontSize: 14 }}>
        {SLOGAN}
      </Text>
      <View style={{ marginTop: 40, alignItems: "center", gap: 12, opacity: phase >= 1 ? 1 : 0 }}>
        <View style={{ width: 112, height: 4, borderRadius: 2, overflow: "hidden", backgroundColor: t.border }}>
          <Animated.View
            style={{
              width: 45,
              height: 4,
              borderRadius: 2,
              backgroundColor: t.accent,
              transform: [{ translateX: slide.interpolate({ inputRange: [0, 1], outputRange: [-45, 112] }) }],
            }}
          />
        </View>
        <Text tone="muted" style={{ fontSize: 12, opacity: phase >= 2 ? 1 : 0 }}>
          Getting your day ready. One moment.
        </Text>
      </View>
    </View>
  );
}
