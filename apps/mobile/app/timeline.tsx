import { addDaysStr, formatPretty, nowPlacement, timelineSections, type DayPart } from "@legymdary/shared";
import { useRouter, type Href } from "expo-router";
import { useState, type ReactElement } from "react";
import { Pressable, RefreshControl, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { deviceToday, useRefreshAll, useTimeline } from "../src/api/hooks";
import { useTheme } from "../src/theme";
import { EventList, SectionHeader, TimelineEmpty } from "../src/timeline/TimelineList";
import { Icon, QueryBoundary, SkeletonRows, Text, type IconName } from "../src/ui";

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
  const insets = useSafeAreaInsets();
  // Folded sections, per day part.
  const [closed, setClosed] = useState<Partial<Record<DayPart, boolean>>>({});

  // Children of the scroll view; section headers are listed in `sticky` so each
  // stays at the top while you scroll through its section.
  const items: ReactElement[] = [
    <View key="header" style={{ gap: 4, paddingTop: 24 }}>
      <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()} style={{ flexDirection: "row", alignItems: "center", gap: 4, minHeight: 44 }}>
        <Icon name="chevronLeft" size={20} color={t.muted} />
        <Text tone="muted">Home</Text>
      </Pressable>
      <Text accessibilityRole="header" style={{ fontSize: 28, fontWeight: "600", letterSpacing: -0.6 }}>
        Timeline
      </Text>
      <Text tone="muted">Your food, training and sleep in order</Text>
    </View>,
    <ScrollView key="actions" horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }} style={{ marginHorizontal: -20 }}>
      <View style={{ width: 12 }} />
      {ACTIONS.map((a) => (
        <Pressable
          key={a.label}
          accessibilityRole="button"
          onPress={() => (a.to === "/food/add" ? router.push(a.to) : router.dismissTo(a.to))}
          style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: t.text, borderRadius: 999, paddingHorizontal: 16, minHeight: 44, opacity: pressed ? 0.8 : 1 })}
        >
          <Icon name={a.icon} size={16} color={t.page} />
          <Text style={{ color: t.page, fontWeight: "500" }}>{a.label}</Text>
        </Pressable>
      ))}
      <View style={{ width: 12 }} />
    </ScrollView>,
    <View key="day" style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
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
    </View>,
  ];
  const sticky: number[] = [];
  const d = q.data;
  if (q.loading && !q.hasData) items.push(<SkeletonRows key="loading" count={4} height={88} />);
  if (!d) {
    if (q.error) {
      items.push(
        <QueryBoundary key="error" loading={false} error={q.error} hasData={q.hasData} onRetry={() => void q.refresh()}>
          {null}
        </QueryBoundary>,
      );
    }
  } else if (!d.events.length) {
    items.push(<TimelineEmpty key="empty" />);
  } else {
    const sections = timelineSections(d.events);
    const now = d.now;
    const at = nowPlacement(sections, now);
    sections.forEach((sec, si) => {
      const open = !closed[sec.key];
      sticky.push(items.length);
      items.push(
        <SectionHeader key={`h-${sec.key}`} part={sec.key} label={sec.label} count={sec.events.length} open={open} onToggle={() => setClosed((c) => ({ ...c, [sec.key]: open }))} />,
      );
      items.push(
        <View key={`s-${sec.key}`}>
          {open ? (
            <EventList
              events={sec.events}
              now={now}
              nowIdx={at?.section === si ? at.index : -1}
              nowAtEnd={at?.section === si && at.index === -1}
            />
          ) : null}
        </View>,
      );
    });
  }

  // The scroll view starts below the status bar, so stuck headers aren't hidden under it.
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: t.page, marginTop: insets.top }}
      contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 40 + insets.bottom, gap: 16 }}
      stickyHeaderIndices={sticky}
      refreshControl={<RefreshControl refreshing={all.refreshing} onRefresh={all.refresh} tintColor={t.muted} />}
    >
      {items}
    </ScrollView>
  );
}
