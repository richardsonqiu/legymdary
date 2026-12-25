import type { RecapResponse } from "@legymdary/shared";
import { useFocusEffect, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AccessibilityInfo, Animated, AppState, Easing, Platform, Pressable, ScrollView, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Text as SvgText } from "react-native-svg";
import { shareHref } from "../share/links";
import { Icon, Logo, Text } from "../ui";
import { Copy, In, Kicker, Serif, THEMES, type Theme } from "./parts";
import { buildSlides, topNumbers, type Slide } from "./slides";

const DURATION = 6500;

export type PeriodLink = { label: string; onPress: () => void };

/** Reduce Motion or a screen reader: no timed slides, the reader moves on by tapping. */
function useStill() {
  const [still, setStill] = useState(false);
  useEffect(() => {
    let motion = false;
    let reader = false;
    const update = () => setStill(motion || reader);
    void AccessibilityInfo.isReduceMotionEnabled().then((v) => ((motion = v), update()));
    void AccessibilityInfo.isScreenReaderEnabled().then((v) => ((reader = v), update()));
    const a = AccessibilityInfo.addEventListener("reduceMotionChanged", (v) => ((motion = v), update()));
    const b = AccessibilityInfo.addEventListener("screenReaderChanged", (v) => ((reader = v), update()));
    return () => {
      a.remove();
      b.remove();
    };
  }, []);
  return still;
}

/** The full-screen frame every state of the recap sits in: colour, big background word, brand row. */
export function Frame({ theme, ghost, onClose, onShare, top, children }: { theme: Theme; ghost?: string; onClose: () => void; onShare?: () => void; top?: ReactNode; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  return (
    <View style={{ flex: 1, backgroundColor: theme.bg, overflow: "hidden", paddingTop: insets.top + 4, paddingBottom: insets.bottom + 8 }}>
      <StatusBar style={theme.light ? "dark" : "light"} />
      <View pointerEvents="none" style={{ position: "absolute", right: -96, top: -96, width: 288, height: 288, borderRadius: 144, backgroundColor: theme.ghost }} />
      {ghost ? (
        <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ position: "absolute", left: 0, top: height * 0.18 }}>
          <Svg width={width} height={180}>
            <SvgText x={width + 24} y={140} textAnchor="end" fill="none" stroke={theme.ghost} strokeWidth={1.5} fontSize={150} fontFamily={Platform.OS === "ios" ? "Iowan Old Style" : "serif"} fontStyle="italic" fontWeight="900">
              {ghost}
            </SvgText>
          </Svg>
        </View>
      ) : null}
      {top}
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingTop: 12, zIndex: 2 }}>
        <Text maxFontSizeMultiplier={1.15} style={{ fontSize: 11, fontWeight: "700", letterSpacing: 2, color: theme.fg }}>
          REWIND<Text style={{ fontSize: 11, fontWeight: "700", color: theme.accent }}>.</Text>
        </Text>
        <View style={{ flexDirection: "row", gap: 8 }}>
          {onShare ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Share this slide as an image" onPress={onShare} hitSlop={8} style={{ height: 32, borderRadius: 16, flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, backgroundColor: `${theme.fg}22` }}>
              <Icon name="share" size={14} color={theme.fg} />
              <Text maxFontSizeMultiplier={1.15} style={{ fontSize: 13, fontWeight: "700", color: theme.fg }}>
                Share as image
              </Text>
            </Pressable>
          ) : null}
        <Pressable accessibilityRole="button" accessibilityLabel="Close recap" onPress={onClose} hitSlop={10} style={{ width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: `${theme.fg}22` }}>
          <Icon name="x" size={16} color={theme.fg} />
        </Pressable>
        </View>
      </View>
      {children}
    </View>
  );
}

function Outro({ recap, links, still, onShare }: { recap: RecapResponse; links: PeriodLink[]; still: boolean; onShare: () => void }) {
  const t = THEMES.orange;
  const top = topNumbers(recap);
  const { noun } = recap.range;
  const pill = { minHeight: 40, borderRadius: 20, paddingHorizontal: 16, justifyContent: "center" } as const;
  return (
    <>
      <In order={0} still={still}>
        <Kicker t={t}>{recap.hasData ? `Your ${noun} in ${top.length} numbers` : "Not much to show yet"}</Kicker>
      </In>
      <In order={1} still={still}>
        {recap.hasData ? (
          <View style={{ marginTop: 20, gap: 16 }}>
            {top.map((x) => (
              <View key={x.l} accessible>
                <Serif size={48} weight="black" fit color={t.fg}>
                  {x.v}
                </Serif>
                <Text maxFontSizeMultiplier={1.15} style={{ fontSize: 14, fontWeight: "600", letterSpacing: 0.7, textTransform: "uppercase", color: t.muted }}>
                  {x.l}
                </Text>
              </View>
            ))}
          </View>
        ) : (
          <Serif size={30} line={1.2} color={t.fg} style={{ marginTop: 20 }}>
            Log a few workouts, meals or nights of sleep and your recap fills in.
          </Serif>
        )}
      </In>
      <In order={2} still={still}>
        <View style={{ marginTop: 32, flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {recap.hasData ? (
            <Pressable accessibilityRole="button" onPress={onShare} style={[pill, { backgroundColor: t.fg }]}>
              <Copy size={14} bold color={t.bg}>
                Share
              </Copy>
            </Pressable>
          ) : null}
          {links.map((l) => (
            <Pressable key={l.label} accessibilityRole="button" onPress={l.onPress} style={[pill, { borderWidth: 2, borderColor: t.fg }]}>
              <Copy size={14} bold color={t.fg}>
                {l.label}
              </Copy>
            </Pressable>
          ))}
        </View>
      </In>
      {recap.nextYear ? (
        <In order={3} still={still}>
          <Copy bold color={t.muted} style={{ marginTop: 24, maxWidth: 310 }}>
            Your {recap.nextYear} opens on 1 December: every month side by side, goal weeks, strength gains, top meals and more. Keep logging.
          </Copy>
        </In>
      ) : null}
    </>
  );
}

/**
 * The recap as a story (web RecapStory): slides that advance on their own, tap the right side to
 * go on and the left to go back, hold to pause.
 */
export function Story({ recap, links, onClose }: { recap: RecapResponse; links: PeriodLink[]; onClose: () => void }) {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const still = useStill();
  const slides = useMemo<Slide[]>(
    () => [
      ...(recap.hasData ? buildSlides(recap) : []),
      { key: "outro", theme: THEMES.orange, ghost: "FIN", body: () => null },
    ],
    [recap],
  );
  const last = slides.length - 1;
  const [i, setI] = useState(0);
  const [held, setHeld] = useState(false);
  const [away, setAway] = useState(false);
  const progress = useRef(new Animated.Value(0)).current;
  const at = useRef(0);
  const index = Math.min(i, last);
  const s = slides[index];
  // The share editor opened on top: hold the slide until it closes.
  const [covered, setCovered] = useState(false);
  useFocusEffect(
    useCallback(() => {
      setCovered(false);
      return () => setCovered(true);
    }, []),
  );
  const paused = held || away || covered;
  const share = () => router.push(shareHref({ kind: "recap", p: recap.range.period === "year" ? "year" : "month", card: s.key === "intro" || s.key === "outro" ? "summary" : s.key }));

  // Past either end nothing happens: restarting the bar without a new slide would leave it empty.
  const go = useCallback(
    (step: 1 | -1) => {
      const to = Math.max(0, Math.min(last, index + step));
      if (to === index) return;
      at.current = 0;
      progress.setValue(0);
      setI(to);
    },
    [index, last, progress],
  );

  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => setAway(state !== "active"));
    return () => sub.remove();
  }, []);

  useEffect(() => {
    const id = progress.addListener(({ value }) => (at.current = value));
    return () => progress.removeListener(id);
  }, [progress]);

  // Fill the current segment, then move on. Pausing stops the fill where it is.
  useEffect(() => {
    if (index >= last || still) {
      progress.setValue(1);
      return;
    }
    if (paused) return;
    progress.setValue(at.current >= 1 ? 0 : at.current);
    const run = Animated.timing(progress, { toValue: 1, duration: DURATION * (1 - (at.current >= 1 ? 0 : at.current)), easing: Easing.linear, useNativeDriver: false });
    run.start(({ finished }) => {
      if (finished) go(1);
    });
    return () => run.stop();
  }, [index, last, still, paused, progress, go]);

  const segments = (
    <View style={{ flexDirection: "row", gap: slides.length > 16 ? 2 : 4, paddingHorizontal: 12 }}>
      {slides.map((sl, k) => (
        <View key={sl.key} style={{ flex: 1, height: 3, borderRadius: 2, overflow: "hidden", backgroundColor: `${s.theme.fg}33` }}>
          {k < index ? <View style={{ flex: 1, backgroundColor: s.theme.fg }} /> : null}
          {k === index ? <Animated.View style={{ height: 3, backgroundColor: s.theme.fg, width: progress.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }) }} /> : null}
        </View>
      ))}
    </View>
  );

  return (
    <Frame theme={s.theme} ghost={s.ghost} onClose={onClose} onShare={recap.hasData && s.key !== "outro" ? share : undefined} top={segments}>
      {/* Scrolls only if a slide is taller than a small screen. */}
      <ScrollView key={s.key} alwaysBounceVertical={false} showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1 }}>
        <Pressable
          accessible={false}
          delayLongPress={220}
          // Releasing after a hold only resumes: RN skips onPress once onLongPress has fired.
          onLongPress={() => setHeld(true)}
          onPressOut={() => setHeld(false)}
          onPress={(e) => go(e.nativeEvent.pageX < width * 0.3 ? -1 : 1)}
          style={{ flexGrow: 1, justifyContent: "center", paddingHorizontal: 24, paddingVertical: 24 }}
        >
          {s.key === "outro" ? <Outro recap={recap} links={links} still={still} onShare={share} /> : s.body(still)}
        </Pressable>
      </ScrollView>
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={`Slide ${index + 1} of ${slides.length}`}
        accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
        onAccessibilityAction={(e) => go(e.nativeEvent.actionName === "decrement" ? -1 : 1)}
        style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16 }}
      >
        <Text maxFontSizeMultiplier={1.15} style={{ fontSize: 10, fontWeight: "700", letterSpacing: 1.8, color: s.theme.muted }}>
          {index + 1} / {slides.length}
        </Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <Logo size={12} color={s.theme.muted} />
          <Text maxFontSizeMultiplier={1.15} style={{ fontSize: 10, fontWeight: "700", letterSpacing: 1.8, textTransform: "uppercase", color: s.theme.muted }}>
            · {recap.range.label}
          </Text>
        </View>
      </View>
    </Frame>
  );
}
