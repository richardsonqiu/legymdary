import { useEffect, useState } from "react";
import { Platform, Pressable, Vibration, View } from "react-native";
import { useTheme } from "../theme";
import { IconButton, Text } from "../ui";
import { REST_PRESETS, restTimer, useRestTimer } from "./restStore";

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
/** iOS fixes each buzz's length and reads the numbers as waits; Android alternates wait and buzz. */
const BUZZ = Platform.OS === "ios" ? [0, 400, 400] : [0, 200, 100, 200];

/** Floating above the tab bar while a workout is open, like the web's RestTimer. */
export function RestTimer() {
  const t = useTheme();
  const { duration, endAt } = useRestTimer();
  const [now, setNow] = useState(() => Date.now());
  const [done, setDone] = useState(false);
  const [presets, setPresets] = useState(false);

  useEffect(() => {
    if (endAt == null) return;
    setDone(false);
    const tick = () => {
      const time = Date.now();
      setNow(time);
      if (time < endAt) return;
      clearInterval(id);
      // Came back long after it ended: just clear it.
      if (time - endAt < 5000) {
        Vibration.vibrate(BUZZ);
        setDone(true);
      }
      restTimer.stop();
    };
    const id = setInterval(tick, 250);
    tick();
    return () => clearInterval(id);
  }, [endAt]);

  useEffect(() => {
    if (!done) return;
    const id = setTimeout(() => setDone(false), 4000);
    return () => clearTimeout(id);
  }, [done]);

  const running = endAt != null;
  const remaining = running ? Math.max(0, Math.ceil((endAt - now) / 1000)) : 0;
  const pct = running ? Math.min(1, remaining / Math.max(duration, remaining)) : 0;
  // Solid: without the web's backdrop blur, any transparency shows the text underneath.
  const surface = t.card;

  if (!running && !done) {
    return (
      <View pointerEvents="box-none" style={{ alignItems: "flex-end", paddingHorizontal: 16, paddingBottom: 12, gap: 8 }}>
        {presets ? (
          <View style={{ flexDirection: "row", gap: 6, borderRadius: 14, borderWidth: 1, borderColor: t.border, backgroundColor: surface, padding: 6 }}>
            {REST_PRESETS.map((p) => (
              <Pressable
                key={p}
                accessibilityRole="button"
                accessibilityLabel={`Rest ${fmt(p)}`}
                accessibilityState={{ selected: p === duration }}
                onPress={() => {
                  setPresets(false);
                  restTimer.pick(p);
                }}
                style={{ minWidth: 52, height: 40, borderRadius: 10, alignItems: "center", justifyContent: "center", backgroundColor: p === duration ? t.accent : "transparent" }}
              >
                <Text style={{ fontSize: 13, fontWeight: "500", fontVariant: ["tabular-nums"], color: p === duration ? t.onAccent : t.text }}>{fmt(p)}</Text>
              </Pressable>
            ))}
          </View>
        ) : null}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Rest timer, ${fmt(duration)}`}
          accessibilityState={{ expanded: presets }}
          onPress={() => setPresets((s) => !s)}
          style={{ height: 44, borderRadius: 22, borderWidth: 1, borderColor: t.controlBorder, backgroundColor: surface, paddingHorizontal: 14, justifyContent: "center" }}
        >
          <Text style={{ fontSize: 13, fontWeight: "500", color: t.muted }}>⏱ Rest {fmt(duration)}</Text>
        </Pressable>
      </View>
    );
  }

  const step = (label: string, seconds: number) => (
    <Pressable accessibilityRole="button" accessibilityLabel={`${seconds > 0 ? "Add" : "Remove"} 15 seconds`} onPress={() => restTimer.adjust(seconds)} style={{ height: 44, paddingHorizontal: 10, justifyContent: "center" }}>
      <Text style={{ fontSize: 13, fontWeight: "500", color: t.muted }}>{label}</Text>
    </Pressable>
  );
  return (
    <View style={{ paddingHorizontal: 16, paddingBottom: 12 }}>
      <View style={{ borderRadius: 16, borderWidth: 1, overflow: "hidden", borderColor: done ? "rgba(52,211,153,0.5)" : t.controlBorder, backgroundColor: surface }}>
        {running ? <View style={{ position: "absolute", top: 0, bottom: 0, left: 0, width: `${pct * 100}%`, backgroundColor: t.dark ? "rgba(245,245,240,0.1)" : "rgba(25,25,25,0.07)" }} /> : null}
        {done ? <View style={{ position: "absolute", top: 0, bottom: 0, left: 0, right: 0, backgroundColor: "rgba(16,185,129,0.15)" }} /> : null}
        <View style={{ flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 12, paddingVertical: 8 }}>
          <View style={{ flex: 1 }} accessible accessibilityLiveRegion={done ? "assertive" : "none"} accessibilityLabel={done ? "Rest over" : `Resting, ${fmt(remaining)} left`}>
            <Text style={{ fontSize: 10, letterSpacing: 0.5, textTransform: "uppercase", color: t.muted2 }}>{done ? "Rest over" : "Resting"}</Text>
            <Text style={{ fontSize: 20, fontWeight: "600", fontVariant: ["tabular-nums"] }}>{done ? "Next set 💪" : fmt(remaining)}</Text>
          </View>
          {running ? (
            <>
              {step("−15s", -15)}
              {step("+15s", 15)}
            </>
          ) : null}
          <IconButton
            icon="x"
            label="Stop rest timer"
            onPress={() => {
              setDone(false);
              restTimer.stop();
            }}
          />
        </View>
      </View>
    </View>
  );
}
