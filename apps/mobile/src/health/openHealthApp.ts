import { useSyncExternalStore } from "react";
import { Linking, Platform } from "react-native";

/**
 * Apple Health and Health Connect often hold nothing new until their app (or the watch's app) has
 * been opened. One Up cannot make another app hand data over, so it opens the health app and syncs
 * as soon as you come back, however recent the last sync was.
 */
let asked = false;
let syncing = false;
const listeners = new Set<() => void>();

export async function openHealthApp() {
  asked = true;
  try {
    if (Platform.OS === "ios") await Linking.openURL("x-apple-health://");
    else (require("react-native-health-connect") as typeof import("react-native-health-connect")).openHealthConnectSettings();
  } catch (e) {
    asked = false;
    throw e;
  }
}

/** True once, on the first return after openHealthApp. */
export function takeHealthReturn() {
  const was = asked;
  asked = false;
  return was;
}

export function setReturnSyncing(on: boolean) {
  syncing = on;
  listeners.forEach((l) => l());
}

/** Whether the sync after coming back from the health app is running. */
export const useReturnSyncing = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => syncing,
  );
