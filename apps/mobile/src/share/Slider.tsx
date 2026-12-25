import { useRef, useState } from "react";
import { PanResponder, View } from "react-native";
import { useTheme } from "../theme";
import { Text, useTones } from "../ui";

/** A labelled slider. Tap or drag; screen readers step it by a tenth. */
export function Slider({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  const t = useTheme();
  const tones = useTones();
  const [width, setWidth] = useState(0);
  const live = useRef({ width, min, max, onChange, start: 0 });
  Object.assign(live.current, { width, min, max, onChange });
  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > Math.abs(g.dy),
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => {
        live.current.start = e.nativeEvent.locationX;
        set(live.current.start);
      },
      onPanResponderMove: (_, g) => set(live.current.start + g.dx),
    }),
  ).current;
  function set(x: number) {
    const { width: w, min: a, max: b, onChange: change } = live.current;
    if (w) change(a + Math.max(0, Math.min(1, x / w)) * (b - a));
  }
  const at = (value - min) / (max - min);
  const step = (d: number) => onChange(Math.max(min, Math.min(max, value + (d * (max - min)) / 10)));
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
      <Text style={{ width: 84, fontSize: 14, color: t.muted }}>{label}</Text>
      <View
        {...pan.panHandlers}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        accessibilityValue={{ min: 0, max: 100, now: Math.round(at * 100) }}
        accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
        onAccessibilityAction={(e) => step(e.nativeEvent.actionName === "increment" ? 1 : -1)}
        style={{ flex: 1, height: 44, justifyContent: "center" }}
      >
        {/* Children ignore touches so locationX is always measured from the track. */}
        <View pointerEvents="none" style={{ height: 4, borderRadius: 2, backgroundColor: tones.track }}>
          <View style={{ height: 4, borderRadius: 2, width: `${at * 100}%`, backgroundColor: t.accent }} />
        </View>
        <View pointerEvents="none" style={{ position: "absolute", left: at * Math.max(0, width - 24), width: 24, height: 24, borderRadius: 12, backgroundColor: t.accent, borderWidth: 2, borderColor: t.card }} />
      </View>
    </View>
  );
}
