import { PAUSED_SYNC } from "@legymdary/shared";
import { useRouter, type Href } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { healthName } from "../health/health";
import { Button, Card, Text } from "../ui";

const KEY = "oneup.syncEndedSeen";

/** Home: told once to people whose Garmin or Oura used to sync (web SyncEndedNotice). */
export function SyncEnded() {
  const router = useRouter();
  const [show, setShow] = useState(false);
  useEffect(() => {
    SecureStore.getItemAsync(KEY).then((v) => setShow(v !== "1"), () => setShow(true));
  }, []);
  if (!show) return null;
  const hide = () => {
    setShow(false);
    void SecureStore.setItemAsync(KEY, "1").catch(() => {});
  };
  return (
    <Card style={{ gap: 8 }}>
      <Text style={{ fontWeight: "600" }}>{PAUSED_SYNC.title}</Text>
      <Text tone="muted" style={{ fontSize: 14 }}>
        {PAUSED_SYNC.body}
      </Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        <Button title={`Set up ${healthName}`} small onPress={() => router.push("/health" as Href)} />
        <Button title="Hide" small variant="secondary" onPress={hide} />
      </View>
    </Card>
  );
}
