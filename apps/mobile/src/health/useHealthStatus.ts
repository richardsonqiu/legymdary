import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { AppState, Platform } from "react-native";
import { useConnections } from "../api/account";
import { useAuth } from "../auth";
import { healthConnected } from "./status";
import { getPermissionState, type PermissionState } from "./health";
import { getLastSync } from "./sync";

const SOURCE = Platform.OS === "ios" ? "apple" : "health_connect";

/**
 * The single source of truth for the phone's health connection: the server's "has imported data" flag
 * plus this phone's permission and last sync. Used by the Account row and the Health screen.
 */
export function useHealthStatus() {
  const { user } = useAuth();
  const userId = user?.id != null ? String(user.id) : null;
  const q = useConnections();
  const imported = Platform.OS === "ios" ? !!q.data?.apple : !!q.data?.healthConnect;
  const [state, setState] = useState<PermissionState | null>(null);
  const [last, setLast] = useState<string | null>(null);
  const refresh = useCallback(async () => {
    try {
      setState(await getPermissionState());
    } catch {
      setState("unavailable");
    }
    if (userId) setLast(await getLastSync(userId, SOURCE));
  }, [userId]);
  useFocusEffect(useCallback(() => void refresh(), [refresh]));
  useEffect(() => {
    const sub = AppState.addEventListener("change", (s) => s === "active" && void refresh());
    return () => sub.remove();
  }, [refresh]);
  return { state, last, imported, connected: healthConnected(state, imported), refresh, connections: q };
}
