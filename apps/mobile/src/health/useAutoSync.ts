import { useEffect, useRef } from "react";
import { AppState, Platform } from "react-native";
import { invalidate } from "../api/useApi";
import { useAuth } from "../auth";
import { getPermissionState, sync } from "./health";
import { autoSyncDue } from "./sync";

const SOURCE = Platform.OS === "ios" ? "apple" : "health_connect";

/**
 * Keeps the phone's health data current the way the web keeps Garmin current: when the app
 * opens or comes back, quietly sync if the last one is more than 15 minutes old.
 */
export function useAutoSync() {
  const { api, user } = useAuth();
  const userId = user?.id != null ? String(user.id) : null;
  const running = useRef(false);
  useEffect(() => {
    if (!userId) return;
    const check = async () => {
      if (running.current) return;
      running.current = true;
      try {
        if (!(await autoSyncDue(userId, SOURCE)) || (await getPermissionState()) !== "granted") return;
        // Deleted the imported data (here or on the web)? Don't bring it back on our own.
        const c = await api.connections();
        if (SOURCE === "apple" ? !c.apple : !c.healthConnect) return;
        const r = await sync(api, userId);
        if (!r.empty) invalidate();
      } catch {
        // Offline or the health store is locked: "Sync now" shows the reason.
      } finally {
        running.current = false;
      }
    };
    void check();
    const sub = AppState.addEventListener("change", (s) => s === "active" && void check());
    return () => sub.remove();
  }, [api, userId]);
}
