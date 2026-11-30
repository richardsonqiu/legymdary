import * as SecureStore from "expo-secure-store";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AppState, Pressable, Vibration, View } from "react-native";
import { useTheme } from "../theme";
import { Text, useTones } from "../ui";

/**
 * Rest timer, like the web's (components/logger/RestTimer.tsx): starts by itself when a set is logged,
 * 1:00-3:00 presets and ±15 s, vibrates at zero, and survives closing the app (end time is saved).
 */
const PRESETS = [60, 90, 120, 180];
const DURATION_KEY = "legymdary.rest.duration";
const END_KEY = "legymdary.rest.endAt";

type State = { duration: number; endAt: number | null; done: boolean };
let state: State = { duration: 90, endAt: null, done: false };
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
function set(p: Partial<State>) {
  state = { ...state, ...p };
  emit();
}
const save = (key: string, v: string | null) => void (v == null ? SecureStore.deleteItemAsync(key) : SecureStore.setItemAsync(key, v)).catch(() => {});

let loaded = false;
async function load() {
  if (loaded) return;
  loaded = true;
  const [d, e] = await Promise.all([SecureStore.getItemAsync(DURATION_KEY).catch(() => null), SecureStore.getItemAsync(END_KEY).catch(() => null)]);
  const duration = Number(d) > 0 ? Number(d) : state.duration;
  const endAt = Number(e) > Date.now() ? Number(e) : null;
  set({ duration, endAt });
}

/** Called after a set is logged. */
export function startRest(sec = state.duration) {
  const endAt = Date.now() + sec * 1000;
  set({ endAt, done: false });
  save(END_KEY, String(endAt));
}
function stopRest() {
  set({ endAt: null, done: false });
  save(END_KEY, null);
}
function adjust(delta: number) {
  if (state.endAt == null) return;
  const endAt = Math.max(Date.now() + 5000, state.endAt + delta * 1000);
  set({ endAt });
  save(END_KEY, String(endAt));
}
function pick(sec: number) {
  set({ duration: sec });
  save(DURATION_KEY, String(sec));
  startRest(sec);
}

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

function Chip({ label, onPress, active, a11y }: { label: string; onPress: () => void; active?: boolean; a11y?: string }) {
  const t = useTheme();
  const tones = useTones();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={a11y ?? label}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 40,
        minWidth: 52,
        paddingHorizontal: 10,
        borderRadius: 999,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: active ? tones.good : "transparent",
        borderWidth: 1,
        borderColor: active ? tones.good : t.border,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <Text variant="label" style={active ? { color: t.dark ? "#191919" : "#fff" } : undefined}>
        {label}
      </Text>
    </Pressable>
  );
}

/** Floating bar above the tab bar. Collapsed it shows "Rest 1:30" and the presets on tap. */
export function RestTimer() {
  const t = useTheme();
  const tones = useTones();
  const s = useSyncExternalStore(subscribe, () => state);
  const [now, setNow] = useState(() => Date.now());
  const [open, setOpen] = useState(false);
  const fired = useRef<number | null>(null);

  useEffect(() => void load(), []);
  useEffect(() => {
    if (s.endAt == null) return;
    const tick = () => {
      const n = Date.now();
      setNow(n);
      if (s.endAt != null && n >= s.endAt && fired.current !== s.endAt) {
        fired.current = s.endAt;
        Vibration.vibrate([0, 300, 150, 300]);
        set({ endAt: null, done: true });
        save(END_KEY, null);
        setTimeout(() => set({ done: false }), 4000);
      }
    };
    tick();
    const id = setInterval(tick, 250);
    // Coming back from the background: catch up straight away.
    const sub = AppState.addEventListener("change", (a) => a === "active" && tick());
    return () => {
      clearInterval(id);
      sub.remove();
    };
  }, [s.endAt]);

  const running = s.endAt != null;
  const remaining = running ? Math.max(0, Math.ceil((s.endAt! - now) / 1000)) : 0;
  const pct = running ? Math.min(1, remaining / Math.max(s.duration, remaining)) : 0;
  const shell = { backgroundColor: t.card, borderColor: s.done ? tones.good : t.border, borderWidth: 1, borderRadius: 20, overflow: "hidden" as const, elevation: 6, shadowColor: "#000", shadowOpacity: 0.15, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } };

  if (!running && !s.done) {
    return (
      <View style={{ alignItems: "flex-end", gap: 8 }} pointerEvents="box-none">
        {open ? (
          <View style={[shell, { flexDirection: "row", gap: 6, padding: 6 }]}>
            {PRESETS.map((p) => (
              <Chip
                key={p}
                label={fmt(p)}
                a11y={`Rest ${fmt(p)}, start now`}
                active={p === s.duration}
                onPress={() => {
                  setOpen(false);
                  pick(p);
                }}
              />
            ))}
          </View>
        ) : null}
        <Pressable accessibilityRole="button" accessibilityLabel={`Rest timer, ${fmt(s.duration)}. Choose a length`} onPress={() => setOpen((o) => !o)} style={[shell, { paddingHorizontal: 14, minHeight: 44, justifyContent: "center" }]}>
          <Text variant="label">⏱ Rest {fmt(s.duration)}</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={shell} accessibilityLiveRegion="polite">
      {running ? <View style={{ position: "absolute", top: 0, bottom: 0, left: 0, width: `${pct * 100}%`, backgroundColor: tones.track }} /> : null}
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, paddingVertical: 8 }}>
        <View style={{ flex: 1 }}>
          <Text variant="caption" tone="muted" style={{ textTransform: "uppercase", letterSpacing: 0.6 }}>
            {s.done ? "Rest over" : "Resting"}
          </Text>
          <Text variant="title" style={{ fontVariant: ["tabular-nums"] }} accessibilityLabel={s.done ? "Rest over, next set" : `${remaining} seconds left`}>
            {s.done ? "Next set" : fmt(remaining)}
          </Text>
        </View>
        {running ? (
          <>
            <Chip label="−15s" a11y="15 seconds less" onPress={() => adjust(-15)} />
            <Chip label="+15s" a11y="15 seconds more" onPress={() => adjust(15)} />
            <Chip label="Skip" a11y="Stop the rest timer" onPress={stopRest} />
          </>
        ) : null}
      </View>
    </View>
  );
}
