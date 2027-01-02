import { addDaysStr } from "@legymdary/shared";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Linking, Pressable, View } from "react-native";
import { deviceToday, useApi, useLastWorkouts } from "../api/hooks";
import { API_URL } from "../auth";
import { useTheme } from "../theme";
import { Button, Card, EmptyState, Icon, QueryBoundary, Section, SkeletonRows, Text } from "../ui";
import { Activities } from "./Activities";
import { Calendar } from "./Calendar";
import { WorkoutSummary } from "./WorkoutSummary";

const SHOWN = 8;

/** The web History tab: calendar, watch activities, then gym sessions, a row each. */
export function History() {
  const router = useRouter();
  const t = useTheme();
  const today = deviceToday();
  const days = useApi("consistency:year", (api) => api.consistency(addDaysStr(today, -380), addDaysStr(today, 1)));
  const history = useLastWorkouts(60);
  const [all, setAll] = useState(false);
  const list = history.data?.workouts ?? [];

  return (
    <>
      <Section title="Calendar">
        {days.loading ? (
          <SkeletonRows count={1} height={280} />
        ) : (
          <QueryBoundary loading={false} error={days.error} hasData={days.hasData} onRetry={() => void days.refresh()}>
            {days.data ? <Calendar days={days.data.days} today={today} /> : null}
          </QueryBoundary>
        )}
      </Section>

      <Activities />

      <Section title="Gym sessions">
        {history.loading ? (
          <SkeletonRows count={3} height={56} />
        ) : (
          <QueryBoundary loading={false} error={history.error} hasData={history.hasData} onRetry={() => void history.refresh()}>
            {list.length === 0 ? <EmptyState icon="calendar" title="No gym sessions logged" description="Finish a workout and it shows here." /> : null}
            {(all ? list : list.slice(0, SHOWN)).map((w) => (
              <Card key={w.id} accessibilityLabel={`Open ${w.name}`} onPress={() => router.push({ pathname: "/train/workout/[id]", params: { id: String(w.id) } })}>
                <WorkoutSummary workout={w} brief />
              </Card>
            ))}
            {!all && list.length > SHOWN ? <Button title={`Show ${list.length - SHOWN} older`} variant="secondary" onPress={() => setAll(true)} /> : null}
          </QueryBoundary>
        )}
      </Section>

      <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(`${API_URL}/connect/import`)} style={{ flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 16, borderWidth: 1, borderStyle: "dashed", borderColor: t.controlBorder, paddingHorizontal: 16, paddingVertical: 12 }}>
        <Icon name="sheet" size={20} color={t.muted2} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 14, fontWeight: "700" }}>Logged workouts somewhere else?</Text>
          <Text variant="caption" style={{ color: t.muted2 }}>
            Import a spreadsheet on the website.
          </Text>
        </View>
      </Pressable>
    </>
  );
}
