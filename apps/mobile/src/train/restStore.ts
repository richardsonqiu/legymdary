import * as SecureStore from "expo-secure-store";
import { useSyncExternalStore } from "react";

/**
 * The rest timer's state, kept outside the screen so it survives switching tabs, and stored so it
 * survives the app being closed. It counts to a clock time, so time in the background is included.
 */
export const REST_PRESETS = [60, 90, 120, 180];
export type RestState = { duration: number; endAt: number | null };

const DURATION_KEY = "legymdary.rest.duration";
const END_KEY = "legymdary.rest.endAt";

let state: RestState = { duration: 90, endAt: null };
const listeners = new Set<() => void>();
const save = (key: string, v: number | null) =>
  void (v == null ? SecureStore.deleteItemAsync(key) : SecureStore.setItemAsync(key, String(v))).catch(() => {});

function set(next: Partial<RestState>) {
  state = { ...state, ...next };
  if (next.duration != null) save(DURATION_KEY, next.duration);
  if ("endAt" in next) save(END_KEY, next.endAt ?? null);
  listeners.forEach((l) => l());
}

void Promise.all([SecureStore.getItemAsync(DURATION_KEY), SecureStore.getItemAsync(END_KEY)]).then(
  ([d, e]) => {
    const duration = Number(d) > 0 ? Number(d) : state.duration;
    const endAt = Number(e) > Date.now() ? Number(e) : null;
    state = { duration, endAt: state.endAt ?? endAt };
    listeners.forEach((l) => l());
  },
  () => {},
);

export const restTimer = {
  start: (seconds = state.duration) => set({ endAt: Date.now() + seconds * 1000 }),
  /** Picking a preset also becomes the length used after each set. */
  pick: (seconds: number) => set({ duration: seconds, endAt: Date.now() + seconds * 1000 }),
  adjust: (seconds: number) => state.endAt != null && set({ endAt: Math.max(Date.now() + 1000, state.endAt + seconds * 1000) }),
  stop: () => set({ endAt: null }),
};

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};
export const useRestTimer = () => useSyncExternalStore(subscribe, () => state);
