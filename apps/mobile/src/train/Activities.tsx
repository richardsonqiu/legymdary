import { formatPretty, type ActivityDto } from "@legymdary/shared";
import { useRouter } from "expo-router";
import { useActivities } from "../api/hooks";
import { EmptyState, ListRow, QueryBoundary, Section, SkeletonRows } from "../ui";

const SOURCE: Record<string, string> = { apple: "Apple Health", health_connect: "Health Connect", garmin: "Garmin", oura: "Oura" };

function line(a: ActivityDto): string {
  const parts = [formatPretty(a.date)];
  if (a.startTimeLocal && a.startTimeLocal.length >= 16) parts.push(a.startTimeLocal.slice(11, 16));
  if (a.durationSec) parts.push(`${Math.round(a.durationSec / 60)} min`);
  if (a.distanceM) parts.push(`${(a.distanceM / 1000).toFixed(1)} km`);
  if (a.calories) parts.push(`${Math.round(a.calories)} kcal`);
  if (a.avgHr) parts.push(`${Math.round(a.avgHr)} bpm`);
  parts.push(SOURCE[a.source] ?? a.source);
  return parts.join(" · ");
}

/** Workouts from Apple Health, Health Connect, Garmin or Oura in the last 30 days (the web History page's Activities). */
export function Activities() {
  const router = useRouter();
  const q = useActivities(30);
  const list = q.data?.activities ?? [];
  return (
    <Section title="Activities">
      {q.loading ? (
        <SkeletonRows count={2} />
      ) : (
        <QueryBoundary loading={false} error={q.error} hasData={q.hasData} onRetry={() => void q.refresh()}>
          {list.length === 0 ? (
            <EmptyState icon="train" title="No synced workouts" description="Runs, rides and other workouts from your watch show here after a health sync (Progress > Health sync)." />
          ) : (
            list.map((a) => <ListRow key={a.activityId} title={a.name} subtitle={line(a)} onPress={() => router.push({ pathname: "/train/activity/[id]", params: { id: a.activityId } })} />)
          )}
        </QueryBoundary>
      )}
    </Section>
  );
}
