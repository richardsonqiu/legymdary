import type { GarminStatusDto, SyncSummaryDto } from "@legymdary/shared";
import { useState } from "react";
import { Linking, Pressable, Switch, View } from "react-native";
import { ago, BackRow, Muted } from "../src/account/ui";
import { useConnections } from "../src/api/account";
import { invalidate, useMutation, useRefreshAll } from "../src/api/hooks";
import { API_URL, useAuth } from "../src/auth";
import { useTheme } from "../src/theme";
import { Activities } from "../src/train/Activities";
import { Button, Card, choose, Icon, QueryBoundary, Screen, SkeletonRows, Text, TextField, useTones } from "../src/ui";

const KEY_PAGE = "https://connect.garmin.com/app/settings/personalApiToken";

const summary = (s: SyncSummaryDto, verb: string) =>
  `${verb} ✓ ${s.days} days, ${s.activities} activities${s.weighIns ? `, ${s.weighIns} weigh-ins` : ""}.`;

/** Connect Garmin with a Personal API key, like the web Garmin page. */
export default function Garmin() {
  const q = useConnections();
  const all = useRefreshAll([q]);
  const status = q.data?.garmin ?? null;
  return (
    <Screen header={<BackRow />} onRefresh={all.refresh} refreshing={all.refreshing}>
      <View>
        <Text variant="display" accessibilityRole="header">
          Garmin
        </Text>
        <Text tone="muted" style={{ fontSize: 14 }}>
          Calories burned, recovery and activities
        </Text>
      </View>
      <QueryBoundary loading={false} error={q.error} hasData={q.hasData} onRetry={() => void q.refresh()}>
        {q.hasData ? <GarminConnect status={status} /> : <SkeletonRows count={2} height={120} />}
      </QueryBoundary>
      {status ? <Activities source="garmin" title="Recent activities" /> : null}
    </Screen>
  );
}

function GarminConnect({ status }: { status: GarminStatusDto | null }) {
  const { api } = useAuth();
  const t = useTheme();
  const tones = useTones();
  const { run, isBusy } = useMutation();
  const [key, setKey] = useState("");
  const [replacing, setReplacing] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const showForm = !status || replacing;
  const working = isBusy("connect") || isBusy("sync") || isBusy("disconnect");

  const connect = () =>
    void run(
      "connect",
      async () => {
        setMsg(null);
        const { sync } = await api.connectGarmin(key.trim());
        setKey("");
        setReplacing(false);
        setMsg(sync.ok ? { ok: true, text: summary(sync, "Connected") } : { ok: false, text: `Key saved, but the first sync failed: ${sync.error}` });
        invalidate();
      },
      "Couldn't connect",
    );

  const syncNow = () =>
    void run(
      "sync",
      async () => {
        setMsg(null);
        const s = await api.syncGarmin();
        setMsg(s.ok ? { ok: true, text: summary(s, "Synced") } : { ok: false, text: s.error ?? "Sync failed." });
        invalidate();
      },
      "Couldn't sync",
    );

  const remove = (deleteData: boolean) =>
    void run(
      "disconnect",
      async () => {
        await api.disconnectGarmin(deleteData);
        setMsg({ ok: true, text: "Disconnected." });
        invalidate();
      },
      "Couldn't disconnect",
    );
  const disconnect = async () => {
    const how = await choose({
      title: "Disconnect Garmin?",
      message: "Your stored key will be deleted. You can also delete the Garmin data already imported (daily stats, activities, scale weigh-ins).",
      actions: [
        { value: "keep", label: "Disconnect, keep data" },
        { value: "wipe", label: "Disconnect and delete data", destructive: true },
      ],
    });
    if (how) void remove(how === "wipe");
  };

  const setAdjust = (on: boolean) =>
    void run("adjust", async () => {
      await api.setGarminSettings(on);
      invalidate();
    });

  return (
    <View style={{ gap: 16 }}>
      {status ? (
        <Card style={{ gap: 14 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <View style={{ width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: status.status === "ok" ? "rgba(16,185,129,0.15)" : "rgba(245,158,11,0.15)" }}>
              <Icon name="watch" size={20} color={status.status === "ok" ? "#34d399" : tones.warn} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: "500" }}>{status.status === "ok" ? "Garmin connected" : "Garmin needs attention"}</Text>
              <Muted>
                Key ••••{status.keyHint} · {status.lastSyncAt ? `synced ${ago(status.lastSyncAt)}` : "not synced yet"}
              </Muted>
            </View>
          </View>
          {status.lastError ? (
            <Text variant="caption" tone={status.status === "ok" ? "muted" : "warn"}>
              {status.status === "ok" ? `Partial sync: ${status.lastError}` : status.lastError}
            </Text>
          ) : null}
          <View style={{ flexDirection: "row", gap: 8 }}>
            <Button title="Sync now" variant="secondary" style={{ flex: 1 }} icon={<Icon name="refresh" size={16} color={t.text} />} loading={isBusy("sync")} disabled={working || status.status !== "ok"} onPress={syncNow} />
            <Button title={replacing ? "Cancel" : "Replace key"} variant="secondary" style={{ flex: 1 }} disabled={working} onPress={() => setReplacing((r) => !r)} />
          </View>
          <View style={{ flexDirection: "row", gap: 12, borderWidth: 1, borderColor: t.border, borderRadius: 12, padding: 12 }}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ fontSize: 14, fontWeight: "500" }}>Eat back extra activity</Text>
              <Muted>
                On days you burn more than usual, add half of the extra to that day&apos;s calorie target (max +600 kcal). Only when your daily target is set to Adaptive on the Goal page.
              </Muted>
            </View>
            <Switch accessibilityLabel="Eat back extra activity" value={status.adjustForActivity} disabled={isBusy("adjust")} onValueChange={setAdjust} trackColor={{ true: "#c9c35c" }} />
          </View>
          <Pressable accessibilityRole="button" onPress={disconnect} disabled={working} style={{ minHeight: 36, justifyContent: "center", alignItems: "center" }}>
            <Muted>Disconnect Garmin</Muted>
          </Pressable>
        </Card>
      ) : null}

      {showForm ? (
        <Card style={{ gap: 14 }}>
          <View style={{ gap: 4 }}>
            <Text variant="heading">{status ? "Replace your API key" : "Connect your Garmin"}</Text>
            <Text tone="muted" style={{ fontSize: 14 }}>
              Garmin&apos;s free Personal API lets this app read your own data: calories burned, activities, sleep, HRV, Body Battery and scale weigh-ins.
            </Text>
          </View>
          <View style={{ gap: 6 }}>
            <Text style={{ fontSize: 14 }}>1. Open Garmin Connect → Personal API Key (sign in on the web).</Text>
            <Button title="Open Garmin Connect" variant="secondary" small onPress={() => void Linking.openURL(KEY_PAGE)} />
            <Text style={{ fontSize: 14 }}>2. Select Create Key, accept the terms and pick an expiry (1 year is easiest).</Text>
            <Text style={{ fontSize: 14 }}>3. Copy the key (Garmin shows it only once) and paste it below.</Text>
          </View>
          <TextField label="Personal API key" value={key} onChangeText={setKey} placeholder="Paste your key" secureTextEntry autoCapitalize="none" autoCorrect={false} />
          <Button title={isBusy("connect") ? "Connecting… (importing 30 days)" : "Connect Garmin"} disabled={working || !key.trim()} onPress={connect} />
          <Muted>
            Your key is checked with Garmin, then stored encrypted on the server. It&apos;s only used to read your data. Nothing is written to Garmin. Garmin emails you before it expires.
          </Muted>
        </Card>
      ) : null}

      {msg ? (
        <Text accessibilityRole="alert" tone={msg.ok ? "good" : "warn"} style={{ textAlign: "center", fontSize: 14 }}>
          {msg.text}
        </Text>
      ) : null}
      {status ? (
        <Button title="All Garmin data (opens the website)" variant="ghost" small onPress={() => void Linking.openURL(`${API_URL}/garmin/data`)} />
      ) : null}
      <Text style={{ textAlign: "center", fontSize: 10, letterSpacing: 0.6, textTransform: "uppercase", color: t.muted2 }}>Data from Garmin Connect</Text>
    </View>
  );
}
