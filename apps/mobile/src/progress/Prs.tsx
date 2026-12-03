import { formatMedium, kg } from "@legymdary/shared";
import { View } from "react-native";
import { usePrs } from "../api/hooks";
import { useTheme } from "../theme";
import { EmptyState, Icon, QueryBoundary, SkeletonRows, Text } from "../ui";

/** A bad date in one imported workout must not take the whole tab down: show the stored text instead. */
const dateText = (s: string) => {
  try {
    return formatMedium(s);
  } catch {
    return s || "no date";
  }
};

/** All-time bests by estimated 1RM, best first (the web's PRs tab). */
export function Prs() {
  const t = useTheme();
  const q = usePrs();
  const prs = q.data?.prs ?? [];
  if (q.loading) return <SkeletonRows count={5} />;
  return (
    <QueryBoundary loading={false} error={q.error} hasData={q.hasData} onRetry={() => void q.refresh()}>
      {prs.length === 0 ? <EmptyState icon="trophy" title="No records yet" description="Log working sets and your best estimated 1RM per exercise shows up here." /> : null}
      <View style={{ gap: 10 }}>
        {prs.map((p, i) => (
          <View key={p.exerciseId} style={{ flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 16, borderWidth: 1, borderColor: t.border, backgroundColor: t.card, padding: 14 }}>
            <View style={{ width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: i === 0 ? t.accent : t.border }}>
              {i === 0 ? <Icon name="trophy" size={20} color={t.onAccent} /> : <Text style={{ fontSize: 14, fontWeight: "600", color: t.muted }}>{i + 1}</Text>}
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ fontWeight: "500" }} numberOfLines={1}>
                {p.exerciseName}
              </Text>
              <Text variant="caption" style={{ color: t.muted2 }}>
                {p.muscleGroup} · {kg(p.weight)} kg × {p.reps} · {dateText(p.date)}
              </Text>
            </View>
            <View style={{ alignItems: "flex-end" }}>
              <Text style={{ fontSize: 18, fontWeight: "600", fontVariant: ["tabular-nums"] }}>
                {kg(p.e1rm)}
                <Text style={{ fontSize: 11, color: t.muted2 }}> kg</Text>
              </Text>
              <Text style={{ fontSize: 10, textTransform: "uppercase", color: t.muted2 }}>est 1RM</Text>
            </View>
          </View>
        ))}
      </View>
    </QueryBoundary>
  );
}
