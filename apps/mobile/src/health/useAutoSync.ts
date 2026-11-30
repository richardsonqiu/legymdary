import { useEffect, useRef } from "react";
import { AppState, Platform } from "react-native";
import { invalidate } from "../api/hooks";
import { useAuth } from "../auth";
import { getPermissionState, sync } from "./health";
import { getLastSync } from "./sync";

/** At most one quiet sync per this long, like the web's background Garmin sync. */
const EVERY_MS = 15 * 60 * 1000;
const SOURCE = Platform.OS === "ios" ? "apple" : "health_connect";

/**
 * Syncs the phone's health store when the app opens or comes back to the foreground, if the user already
 * connected it and the last sync is over 15 minutes old. Silent: errors are left for "Sync now" to show.
 * The first sync (and a history import) stays on the Health section, where progress is shown.
 */
export function useAutoHealthSync() {
  const { api, user } = useAuth();
  const userId = user?.id != null ? String(user.id) : null;
  const running = useRef(false);

  useEffect(() => {
    if (!userId) return;
    const maybeSync = async () => {
      if (running.current) return;
      running.current = true;
      try {
        const last = await getLastSync(userId, SOURCE);
        if (!last || Date.now() - new Date(last).getTime() < EVERY_MS) return;
        if ((await getPermissionState()) !== "granted") return;
        const r = await sync(api, userId);
        if (!r.empty) invalidate();
      } catch {
        // Offline or Health Connect busy: try again next time the app opens.
      } finally {
        running.current = false;
      }
    };
    void maybeSync();
    const sub = AppState.addEventListener("change", (s) => s === "active" && void maybeSync());
    return () => sub.remove();
  }, [api, userId]);
}
