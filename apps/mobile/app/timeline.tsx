import { addDaysStr, formatPretty } from "@legymdary/shared";
import { useRouter, type Href } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { deviceToday, useRefreshAll, useTimeline } from "../src/api/hooks";
import { useTheme } from "../src/theme";
import { TimelineList } from "../src/timeline/TimelineList";
import { Icon, QueryBoundary, Screen, SkeletonRows, Text, type IconName } from "../src/ui";

const ACTIONS: { label: string; to: Href; icon: IconName }[] = [
  { label: "Log a meal", to: "/food/add", icon: "food" },
  { label: "Start a workout", to: "/train", icon: "train" },
  { label: "Weigh in", to: "/progress", icon: "scale" },
];

/** The day in order: sleep, meals, gym sessions, activities and weigh-ins. */
export default function TimelineScreen() {
  const t = useTheme();
  const router = useRouter();
  const today = deviceToday();
  const [date, setDate] = useState(today);
  const q = useTimeline(date === today ? undefined : date);
  const all = useRefreshAll([q]);
  const isToday = date === today;

  return (
    <Screen
      header={
        <View style={{ gap: 4 }}>
          <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()} style={{ flexDirection: "row", alignItems: "center", gap: 4, minHeight: 44 }}>
            <Icon name="chevronLeft" size={20} color={t.muted} />
            <Text tone="muted">Home</Text>
          </Pressable>
          <Text accessibilityRole="header" style={{ fontSize: 28, fontWeight: "600", letterSpacing: -0.6 }}>
            Timeline
          </Text>
          <Text tone="muted">Your food, training and sleep in order</Text>
        </View>
      }
      onRefresh={all.refresh}
      refreshing={all.refreshing}
    >
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }} style={{ marginHorizontal: -20 }}>
        <View style={{ width: 12 }} />
        {ACTIONS.map((a) => (
          <Pressable
            key={a.label}
            accessibilityRole="button"
            onPress={() => router.push(a.to)}
            style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: t.text, borderRadius: 999, paddingHorizontal: 16, minHeight: 44, opacity: pressed ? 0.8 : 1 })}
          >
            <Icon name={a.icon} size={16} color={t.page} />
            <Text style={{ color: t.page, fontWeight: "500" }}>{a.label}</Text>
          </Pressable>
        ))}
        <View style={{ width: 12 }} />
      </ScrollView>

      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Previous day" onPress={() => setDate(addDaysStr(date, -1))} style={{ minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center" }}>
          <Icon name="chevronLeft" color={t.muted} />
        </Pressable>
        <Text variant="label">{isToday ? "Today" : formatPretty(date)}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Next day"
          accessibilityState={{ disabled: isToday }}
          disabled={isToday}
          onPress={() => setDate(addDaysStr(date, 1))}
          style={{ minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center", opacity: isToday ? 0.3 : 1 }}
        >
          <Icon name="chevronRight" color={t.muted} />
        </Pressable>
      </View>

      {q.loading && !q.hasData ? <SkeletonRows count={4} height={88} /> : null}
      <QueryBoundary loading={false} error={q.error} hasData={q.hasData} onRetry={() => void q.refresh()}>
        {q.data ? <TimelineList data={q.data} /> : null}
      </QueryBoundary>
    </Screen>
  );
}
