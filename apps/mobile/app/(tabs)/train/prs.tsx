import { formatPretty, kg } from "@legymdary/shared";
import { useRouter } from "expo-router";
import { usePrs, useRefreshAll } from "../../../src/api/hooks";
import { Button, EmptyState, ListRow, QueryBoundary, Screen, Text } from "../../../src/ui";

/** All-time bests: estimated 1RM per exercise, best first (the web's PRs page). */
export default function PersonalRecords() {
  const router = useRouter();
  const q = usePrs();
  const all = useRefreshAll([q]);
  const prs = q.data?.prs ?? [];

  return (
    <Screen
      title="Personal records"
      subtitle={prs.length ? `${prs.length} exercise${prs.length === 1 ? "" : "s"} · estimated 1RM` : "Your all-time bests"}
      right={<Button title="Back" variant="ghost" small onPress={() => router.back()} />}
      onRefresh={all.refresh}
      refreshing={all.refreshing}
    >
      <QueryBoundary loading={q.loading} error={q.error} hasData={q.hasData} onRetry={() => void q.refresh()}>
        {prs.length === 0 ? (
          <EmptyState icon="train" title="No records yet" description="Log working sets and your best estimated 1RM per exercise shows up here." />
        ) : (
          prs.map((p, i) => (
            <ListRow
              key={p.exerciseId}
              title={`${i === 0 ? "🏆 " : ""}${p.exerciseName}`}
              subtitle={`${p.muscleGroup} · ${kg(p.weight)} kg × ${p.reps} · ${formatPretty(p.date)}`}
              trailing={<Text variant="number">{kg(p.e1rm)} kg</Text>}
            />
          ))
        )}
      </QueryBoundary>
    </Screen>
  );
}
