import { useState } from "react";
import { Linking, View } from "react-native";
import { errorMessage, invalidate, useApi, useMutation } from "../api/hooks";
import { useAuth } from "../auth";
import { Button, Card, StaleBanner, Text, TextField, confirm, useToast } from "../ui";

const KEY_HELP = "https://connect.garmin.com/modern/settings";

/** Garmin Connect with a Personal API key, like the web Garmin page: connect, sync now, disconnect. */
export function GarminSection() {
  const { api } = useAuth();
  const q = useApi("garmin:status", (a) => a.garminStatus());
  const { run, isBusy } = useMutation();
  const toast = useToast(3600);
  const [key, setKey] = useState("");
  const [error, setError] = useState<string | null>(null);
  const g = q.data?.garmin ?? null;

  const after = async () => {
    await q.refresh();
    invalidate(); // Home, Insights, Food and Progress read Garmin data
  };
  const connect = () =>
    run("connect", async () => {
      setError(null);
      try {
        await api.connectGarmin({ apiKey: key.trim() });
        setKey("");
        toast.show("Garmin connected. The last 30 days are syncing.");
        await after();
      } catch (e) {
        setError(errorMessage(e));
      }
    });
  const sync = () =>
    run("sync", async () => {
      setError(null);
      try {
        const r = await api.syncGarmin();
        if (r.error) setError(r.error);
        else toast.show(`Synced ${r.days} days, ${r.activities} activities${r.weighIns ? `, ${r.weighIns} weigh-ins` : ""}`);
        await after();
      } catch (e) {
        setError(errorMessage(e));
      }
    });
  const disconnect = async () => {
    if (!(await confirm({ title: "Disconnect Garmin?", message: "Your key is removed. Imported Garmin data stays unless you delete it next.", confirmText: "Disconnect", destructive: true }))) return;
    const wipe = await confirm({ title: "Delete Garmin data too?", message: "Removes imported days, sleep, activities and weigh-ins from Garmin. Apple Health and Health Connect data stay.", confirmText: "Delete data", cancelText: "Keep data", destructive: true });
    await run("disconnect", async () => {
      try {
        await api.disconnectGarmin(wipe);
        await after();
      } catch (e) {
        setError(errorMessage(e));
      }
    });
  };

  return (
    <Card>
      {toast.node}
      <Text variant="heading">Garmin</Text>
      {q.loading ? (
        <Text variant="body" tone="muted">
          Checking...
        </Text>
      ) : g ? (
        <>
          <Text variant="body" tone="muted">
            Connected (key ••••{g.keyHint}). Last sync: {g.lastSyncAt ? new Date(g.lastSyncAt).toLocaleString() : "never"}.
          </Text>
          {g.status !== "ok" && g.lastError ? (
            <Text variant="caption" tone="warn">
              {g.lastError}
            </Text>
          ) : null}
          <Button title={isBusy("sync") ? "Syncing..." : "Sync now"} variant="secondary" loading={isBusy("sync")} onPress={() => void sync()} />
          <Button title="Disconnect" variant="ghost" loading={isBusy("disconnect")} onPress={() => void disconnect()} />
        </>
      ) : (
        <View style={{ gap: 10 }}>
          <Text variant="body" tone="muted">
            Calories burned, sleep, HRV, Body Battery, activities and scale weigh-ins. In Garmin Connect, open Settings → Personal API Key, create a key and paste it here.
          </Text>
          <TextField label="Personal API key" value={key} onChangeText={setKey} placeholder="Paste your key" autoCapitalize="none" autoCorrect={false} secureTextEntry />
          <Button title="Connect Garmin" loading={isBusy("connect")} disabled={key.trim().length < 16} onPress={() => void connect()} />
          <Button title="Open Garmin Connect" variant="ghost" onPress={() => void Linking.openURL(KEY_HELP)} />
        </View>
      )}
      <StaleBanner error={error ?? (q.hasData ? null : q.error)} onRetry={() => void q.refresh()} />
    </Card>
  );
}
