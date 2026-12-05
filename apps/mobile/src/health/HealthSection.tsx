import { useCallback, useEffect, useState } from "react";
import { AppState, Linking, Platform, View } from "react-native";
import { errorMessage, invalidate, useMutation } from "../api/hooks";
import { useAuth } from "../auth";
import { Button, Card, StaleBanner, Text, confirm, useToast } from "../ui";
import { formatPretty } from "@legymdary/shared";
import { canReadHistory, getPermissionState, healthName, missingPermissions, requestPermissions, sync, type PermissionState } from "./health";
import { useHealthStatus } from "./useHealthStatus";
import { openHealthApp } from "./openHealthApp";

/** Apple Health is imported in full; Health Connect too when "Access past data" is allowed, else about 30 days. */
const resyncLabel = (fullHistory: boolean) => (fullHistory ? "Re-import all history" : "Resync last 30 days");
/** Health Connect's own permission screen on Android; the app's settings on iOS. */
function openHealthSettings() {
  if (Platform.OS !== "android") return void Linking.openSettings();
  try {
    (require("react-native-health-connect") as typeof import("react-native-health-connect")).openHealthConnectSettings();
  } catch {
    void Linking.openSettings();
  }
}
const HEALTH_CONNECT_STORE = "market://details?id=com.google.android.apps.healthdata";
const HEALTH_CONNECT_WEB = "https://play.google.com/store/apps/details?id=com.google.android.apps.healthdata";

const STATE_TEXT: Record<PermissionState, string> = {
  unavailable: "Not available on this device or build.",
  needs_install: "Health Connect is not installed or needs an update.",
  needed: "Not connected.",
  granted: "Connected.",
};

/** Connect, permission state, last sync time and "Sync now" for the phone's health store. Foreground only. */
export function HealthSection() {
  const { api, user } = useAuth();
  const { run, isBusy } = useMutation();
  const toast = useToast();
  // Same status the Account row shows: server import flag + this phone's permission and last sync.
  const status = useHealthStatus();
  const { state, last, connected } = status;
  const [missing, setMissing] = useState<string[]>([]);
  const [fullHistory, setFullHistory] = useState(Platform.OS === "ios");
  const [denied, setDenied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const userId = user?.id != null ? String(user.id) : null;
  const syncing = isBusy("sync") || isBusy("resync");
  // Set as soon as the confirm sheet closes: the system permission screen can take seconds to open.
  const [connecting, setConnecting] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      await status.refresh();
      const s = await getPermissionState();
      setMissing(s === "granted" ? await missingPermissions() : []);
      if (s === "granted") setFullHistory(await canReadHistory());
    } catch (e) {
      setError(errorMessage(e));
    }
  }, [status.refresh]);
  useEffect(() => void refresh(), [refresh]);
  // The user may have changed access in the system settings or in Health Connect and come back.
  useEffect(() => {
    const sub = AppState.addEventListener("change", (s) => s === "active" && void refresh());
    return () => sub.remove();
  }, [refresh]);

  const runSync = (key: "sync" | "resync") =>
    run(key, async () => {
      if (!userId) return;
      setError(null);
      try {
        // Synced before but access is off on this phone (reinstall, or turned off in Health Connect): ask again first.
        if (state !== "granted" && !(await requestPermissions())) {
          setDenied(true);
          setError("Permission was not given. You can allow it in the health app's settings.");
          return;
        }
        const r = await sync(api, userId, {
          full: key === "resync" && !fullHistory,
          history: key === "resync" && fullHistory,
          onProgress: (p) => setProgress(`Importing your history: back to ${formatPretty(p.from)}${p.workouts ? ` · ${p.workouts} workouts so far` : ""}`),
        });
        if (r.empty) {
          // Denied HealthKit reads come back empty, so an empty read is shown as a likely denial.
          setDenied(true);
          setError(`No health data was found. If you did not allow access, turn it on in ${Platform.OS === "ios" ? "Settings > Health > Data Access" : "Health Connect"}, then tap "${resyncLabel(fullHistory)}".`);
        } else {
          setDenied(false);
          invalidate(); // Home, Progress and Food read what was just stored
          toast.show(`Synced ${r.days} days, ${r.sleep} nights, ${r.workouts} workouts${r.from < r.to ? ` (${formatPretty(r.from)} to ${formatPretty(r.to)})` : ""}`);
        }
      } catch (e) {
        setError(errorMessage(e));
      } finally {
        setProgress(null);
      }
      await refresh();
    });

  const connect = async () => {
    const ok = await confirm({
      title: `Connect ${healthName}?`,
      message: "One Up reads steps, calories, workouts, sleep, heart rate, resting heart rate, HRV, breathing rate, blood oxygen, weight and body fat, and sends them to your account. It never writes to your health data.",
      confirmText: "Continue",
    });
    if (!ok) return;
    let allowed = false;
    setConnecting(true);
    try {
      await run("connect", async () => {
        setError(null);
        try {
          allowed = await requestPermissions();
          setDenied(!allowed);
          if (!allowed) setError("Permission was not given. You can allow it in the health app's settings.");
        } catch (e) {
          setError(errorMessage(e));
        }
        await refresh();
      });
    } finally {
      setConnecting(false);
    }
    if (allowed) await runSync("sync");
  };

  /** Opens the permission screen again for the types still switched off (and past data). */
  const allowMore = () =>
    run("allow", async () => {
      setError(null);
      try {
        await requestPermissions();
      } catch (e) {
        setError(errorMessage(e));
      }
      await refresh();
    });

  const install = () => Linking.openURL(HEALTH_CONNECT_STORE).catch(() => Linking.openURL(HEALTH_CONNECT_WEB));

  return (
    <View accessibilityState={{ busy: syncing }}>
      <Card>
        {toast.node}
        <Text variant="heading">{healthName}</Text>
        <Text variant="body" tone="muted">
          {state == null && !connected ? "Checking..." : connected ? "Connected." : STATE_TEXT[state!]}
          {connected ? ` Last sync: ${last ? new Date(last).toLocaleString() : "never"}.` : ""}
        </Text>
        {syncing ? (
          <Text variant="label" tone="info" accessibilityLiveRegion="polite">
            {progress ?? "Syncing..."}
          </Text>
        ) : null}
        {connected && state != null && state !== "granted" ? (
          <Text variant="caption" tone="warn">
            Your account has {healthName} data, but access is off on this phone. Tap "Sync now" to allow it again.
          </Text>
        ) : null}
        {state === "granted" && Platform.OS === "android" && !fullHistory ? (
          <Text variant="caption" tone="muted">
            Only the last 30 days can be read. To import older data, allow "Access past data" for One Up in Health Connect.
          </Text>
        ) : null}
        {state === "granted" && missing.length > 0 ? (
          <Text variant="caption" tone="warn">
            Not allowed, so not synced: {missing.join(", ")}. Turn them on in Health Connect.
          </Text>
        ) : null}
        <StaleBanner error={error} onRetry={connected ? () => void runSync("sync") : state === "needed" ? () => void connect() : undefined} />
        {state === "needed" && !connected ? (
          <Button
            title={connecting ? `Opening ${healthName}...` : denied ? "Try again" : `Connect ${healthName}`}
            onPress={() => void connect()}
            loading={connecting}
            accessibilityLabel={connecting ? `Opening ${healthName}` : undefined}
          />
        ) : null}
        {state === "needs_install" ? <Button title="Install or update Health Connect" onPress={() => void install()} /> : null}
        {state === "granted" && Platform.OS === "android" && (missing.length > 0 || !fullHistory) ? (
          <Button title="Allow the rest" variant="secondary" loading={isBusy("allow")} disabled={syncing} onPress={() => void allowMore()} />
        ) : null}
        {/* On Android the button below the sync one already opens Health Connect. */}
        {(denied || missing.length > 0 || (state === "granted" && !fullHistory)) && !(Platform.OS === "android" && connected && state === "granted") ? (
          <Button title={Platform.OS === "android" ? "Open Health Connect" : "Open settings"} variant="ghost" onPress={openHealthSettings} />
        ) : null}
        {connected ? (
          <>
            <Button title={syncing ? "Syncing..." : "Sync now"} variant="secondary" onPress={() => void runSync("sync")} loading={isBusy("sync")} disabled={syncing} accessibilityLabel={syncing ? "Syncing" : "Sync now"} />
            {state === "granted" ? (
              <>
                <Button title={`Open ${healthName}`} variant="secondary" disabled={syncing} onPress={() => void run("open", openHealthApp, `Couldn't open ${healthName}`)} />
                <Text variant="caption" tone="muted">
                  Nothing new? Open {healthName} (and your watch's own app), then come back. One Up syncs when you return.
                </Text>
              </>
            ) : null}
            {state === "granted" ? <Button title={resyncLabel(fullHistory)} variant="ghost" onPress={() => void runSync("resync")} loading={isBusy("resync")} disabled={syncing} /> : null}
          </>
        ) : null}
      </Card>
    </View>
  );
}
