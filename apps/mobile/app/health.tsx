import { AUTO_RULE } from "@legymdary/shared";
import { Platform, View } from "react-native";
import { BackRow, Muted } from "../src/account/ui";
import { useConnections } from "../src/api/account";
import { invalidate, useMutation } from "../src/api/hooks";
import { useAuth } from "../src/auth";
import { healthName } from "../src/health/health";
import { HealthSection } from "../src/health/HealthSection";
import { Button, Screen, Text, confirm } from "../src/ui";

const SOURCE = Platform.OS === "ios" ? "apple" : "health_connect";

/** The phone's health store: connect, sync, and remove what it imported. */
export default function Health() {
  const { api } = useAuth();
  const { run, isBusy } = useMutation();
  const q = useConnections();
  const imported = Platform.OS === "ios" ? !!q.data?.apple : !!q.data?.healthConnect;

  const remove = async () => {
    if (!(await confirm({ title: `Delete ${healthName} data?`, message: `Removes the days, nights, workouts and weigh-ins imported from ${healthName}. Garmin data and your own entries stay.`, confirmText: "Delete", destructive: true }))) return;
    await run("remove", async () => {
      await api.deleteHealthData(SOURCE);
      invalidate();
    });
  };

  return (
    <Screen header={<BackRow />}>
      <View>
        <Text variant="display" accessibilityRole="header">
          {healthName}
        </Text>
        <Text tone="muted" style={{ fontSize: 14 }}>
          Steps, calories, sleep, heart data, weight and workouts
        </Text>
      </View>
      <HealthSection />
      <Muted>One Up syncs on its own when you open it (at most every 15 minutes). {AUTO_RULE}</Muted>
      {imported ? <Button title={`Delete imported ${healthName} data`} variant="ghost" loading={isBusy("remove")} onPress={() => void remove()} /> : null}
    </Screen>
  );
}
