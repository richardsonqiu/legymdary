import { formatShort, type ActivityDto } from "@legymdary/shared";
import { useRouter } from "expo-router";
import { Pressable, View } from "react-native";
import { useActivities } from "../api/hooks";
import { useTheme } from "../theme";
import { EmptyState, QueryBoundary, Section, SkeletonRows, Text } from "../ui";

const SOURCE: Record<string, string> = { apple: "Apple Health", health_connect: "Health Connect", garmin: "Garmin", oura: "Oura" };

/** "29 Nov · 55m · 8 km · 140 bpm · Garmin", as on the web's activity rows. */
function line(a: ActivityDto): string {
  const parts = [formatShort(a.date)];
  if (a.durationSec) {
    const m = Math.round(a.durationSec / 60);
    parts.push(m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`);
  }
  if (a.distanceM) parts.push(`${Math.round(a.distanceM / 100) / 10} km`);
  if (a.avgHr) parts.push(`${Math.round(a.avgHr)} bpm`);
  parts.push(SOURCE[a.source] ?? a.source);
  return parts.join(" · ");
}

export function ActivityRow({ a }: { a: ActivityDto }) {
  const t = useTheme();
  const router = useRouter();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${a.name}, ${line(a)}`} onPress={() => router.push({ pathname: "/train/activity/[id]", params: { id: a.activityId } })} style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1, flexDirection: "row", alignItems: "center", gap: 12, borderWidth: 1, borderColor: t.border, backgroundColor: t.card, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 12 })}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ fontSize: 14, fontWeight: "500" }} numberOfLines={1}>
          {a.name}
        </Text>
        <Text variant="caption" tone="muted" numberOfLines={1}>
          {line(a)}
        </Text>
      </View>
      {a.calories ? (
        <Text style={{ fontSize: 14, fontWeight: "600", fontVariant: ["tabular-nums"] }}>
          {Math.round(a.calories)}
          <Text style={{ fontSize: 11, color: t.muted2 }}> kcal</Text>
        </Text>
      ) : null}
    </Pressable>
  );
}

/** Workouts from Apple Health, Health Connect or Garmin in the last 30 days, each session once. */
export function Activities({ source, limit, title = "Activities" }: { source?: string; limit?: number; title?: string } = {}) {
  const q = useActivities(30);
  const list = (q.data?.activities ?? []).filter((a) => !source || a.source === source).slice(0, limit);
  return (
    <Section title={title}>
      {q.loading ? (
        <SkeletonRows count={2} />
      ) : (
        <QueryBoundary loading={false} error={q.error} hasData={q.hasData} onRetry={() => void q.refresh()}>
          {list.length === 0 ? (
            <EmptyState icon="train" title="No synced workouts" description="Runs, rides and other workouts from Garmin or your phone's health app show here after a sync." />
          ) : (
            list.map((a) => <ActivityRow key={a.activityId} a={a} />)
          )}
        </QueryBoundary>
      )}
    </Section>
  );
}
