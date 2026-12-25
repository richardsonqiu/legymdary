import { GOALS, type WeekGoals, type WeekResponse } from "@legymdary/shared";
import { useRouter } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { BackRow } from "../src/account/ui";
import { useMutation } from "../src/api/hooks";
import { useWeek, useWeekActions } from "../src/api/week";
import { useTheme } from "../src/theme";
import { Button, Card, QueryBoundary, Screen, Text } from "../src/ui";

/** Days a week for each goal (the web's /profile/goals). */
export default function Goals() {
  const week = useWeek();
  return (
    <Screen header={<BackRow />}>
      <View>
        <Text variant="display" accessibilityRole="header">
          Weekly goals
        </Text>
        <Text tone="muted" style={{ fontSize: 14 }}>
          Hit one and the week counts towards a badge
        </Text>
      </View>
      <QueryBoundary loading={week.loading} error={week.error} hasData={week.hasData} onRetry={() => void week.refresh()}>
        {week.data ? <Form week={week.data} /> : null}
      </QueryBoundary>
    </Screen>
  );
}

function Form({ week }: { week: WeekResponse }) {
  const router = useRouter();
  const t = useTheme();
  const act = useWeekActions();
  const { run, isBusy } = useMutation();
  const [g, setG] = useState<WeekGoals>(() => week.nextGoals ?? (Object.fromEntries(week.goals.map((x) => [x.key, x.target])) as WeekGoals));
  return (
    <>
      <Card style={{ gap: 0, paddingVertical: 6 }}>
        {GOALS.map((x) => {
          const step = (d: number) => setG({ ...g, [x.key]: Math.max(x.min, Math.min(x.max, g[x.key] + d)) });
          return (
            <View key={x.key} style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: "500" }}>{x.label}</Text>
                <Text variant="caption" style={{ color: t.muted2 }}>
                  {x.what}.
                </Text>
              </View>
              <Button small title="−" accessibilityLabel={`${x.label}, one day less`} variant="secondary" disabled={g[x.key] <= x.min} onPress={() => step(-1)} />
              <View style={{ width: 40, alignItems: "center" }} accessible accessibilityLabel={`${g[x.key]} days`}>
                <Text variant="title" style={{ fontVariant: ["tabular-nums"] }}>
                  {g[x.key]}
                </Text>
                <Text style={{ fontSize: 11, color: t.muted2 }}>days</Text>
              </View>
              <Button small title="+" accessibilityLabel={`${x.label}, one day more`} variant="secondary" disabled={g[x.key] >= x.max} onPress={() => step(1)} />
            </View>
          );
        })}
      </Card>
      <Button title="Save goals" loading={isBusy("save")} onPress={() => void run("save", () => act.saveGoals(g), "Couldn't save").then((r) => r !== undefined && router.back())} />
      <Text variant="caption" style={{ textAlign: "center", color: t.muted2 }}>
        Your first choice counts from this week. Later changes start on Monday, so a week stays fair.
      </Text>
    </>
  );
}
