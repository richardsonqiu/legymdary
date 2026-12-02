import { formatPretty, kg } from "@legymdary/shared";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { useApi, useRefreshAll } from "../src/api/hooks";
import { Stat } from "../src/train/WorkoutSummary";
import { Button, Card, EmptyState, QueryBoundary, Screen, Section, Segmented, Text } from "../src/ui";

type Period = "week" | "month" | "year";
const fmt = (n: number) => Math.round(n).toLocaleString("en-US");
const hours = (min: number) => (min >= 120 ? `${(min / 60).toFixed(1)} h` : `${fmt(min)} min`);
const vs = (now: number, before: number, unit: string) =>
  before <= 0 ? "" : now === before ? " (same as before)" : ` (${now > before ? "+" : "−"}${fmt(Math.abs(now - before))} ${unit} vs before)`;

/** Last week, last month or this year in numbers (the web's Recap story). */
export default function Recap() {
  const router = useRouter();
  const { p } = useLocalSearchParams<{ p?: string }>();
  const [period, setPeriod] = useState<Period>(p === "month" || p === "year" ? p : "week");
  const q = useApi(`recap:${period}`, (api) => api.recap(period));
  const all = useRefreshAll([q]);
  const r = q.data;

  return (
    <Screen title="Recap" subtitle={r?.range.label} right={<Button title="Back" variant="ghost" small onPress={() => router.back()} />} onRefresh={all.refresh} refreshing={all.refreshing}>
      <Segmented
        value={period}
        onChange={setPeriod}
        options={[
          { value: "week", label: "Last week" },
          { value: "month", label: "Last month" },
          { value: "year", label: "This year" },
        ]}
      />
      <QueryBoundary loading={q.loading} error={q.error} hasData={q.hasData} onRetry={() => void q.refresh()}>
        {r && !r.hasData ? <EmptyState icon="progress" title="Nothing logged" description="Train or log food in this period and your recap shows up here." /> : null}
        {r && r.hasData ? (
          <>
            <Section title="Training">
              <Card>
                <View style={{ flexDirection: "row", gap: 8 }}>
                  <Stat label="active days" value={`${r.training.activeDays}/${r.training.days}`} />
                  <Stat label="sessions" value={String(r.training.sessions)} />
                  <Stat label="time" value={hours(r.training.minutes)} />
                </View>
                <Text tone="muted">
                  {r.training.gymSessions} gym sessions · {fmt(r.training.sets)} sets · {kg(r.training.volumeKg)} kg lifted
                  {vs(r.training.activeDays, r.training.prevActiveDays, "days")}
                </Text>
                {r.training.types.length ? <Text tone="muted">{r.training.types.map((t) => `${t.name} ${t.pct}%`).join(" · ")}</Text> : null}
                {r.training.longest ? <Text tone="muted">Longest: {r.training.longest.name}, {hours(r.training.longest.minutes)} on {formatPretty(r.training.longest.date)}</Text> : null}
                {r.training.bestRhythm ? <Text tone="muted">Most active on {r.training.bestRhythm}</Text> : null}
              </Card>
            </Section>
            {r.prs.count > 0 ? (
              <Section title="Records">
                <Card>
                  <Text variant="heading">{r.prs.count} new PR{r.prs.count === 1 ? "" : "s"}</Text>
                  {r.prs.best ? (
                    <Text tone="muted">
                      Best: {r.prs.best.name} {kg(r.prs.best.weight)} kg × {r.prs.best.reps} on {formatPretty(r.prs.best.date)}
                    </Text>
                  ) : null}
                </Card>
              </Section>
            ) : null}
            <Section title="Food">
              <Card>
                <View style={{ flexDirection: "row", gap: 8 }}>
                  <Stat label="days logged" value={String(r.food.daysLogged)} />
                  <Stat label="meals" value={String(r.food.meals)} />
                  <Stat label="avg kcal" value={r.food.avgKcal != null ? fmt(r.food.avgKcal) : "-"} />
                </View>
                {r.food.avgProtein != null ? <Text tone="muted">Protein {fmt(r.food.avgProtein)} g a day on average</Text> : null}
                {r.food.goTo ? <Text tone="muted">Go-to: {r.food.goTo.name} ({r.food.goTo.count}×)</Text> : null}
                {r.food.biggest ? <Text tone="muted">Biggest: {r.food.biggest.name}, {fmt(r.food.biggest.kcal)} kcal</Text> : null}
              </Card>
            </Section>
            {r.sleep.nights > 0 || r.steps.total > 0 || r.weight.change != null ? (
              <Section title="Body">
                <Card>
                  {r.sleep.nights > 0 ? (
                    <Text tone="muted">
                      Sleep: {r.sleep.avgHours != null ? `${r.sleep.avgHours.toFixed(1)} h a night` : "-"}
                      {r.sleep.avgScore != null ? ` · score ${fmt(r.sleep.avgScore)}` : ""} over {r.sleep.nights} nights
                    </Text>
                  ) : null}
                  {r.steps.total > 0 ? <Text tone="muted">Steps: {fmt(r.steps.total)}{r.steps.avgPerDay != null ? ` (${fmt(r.steps.avgPerDay)} a day)` : ""}</Text> : null}
                  {r.weight.change != null ? (
                    <Text tone="muted">
                      Weight: {r.weight.change > 0 ? "+" : "−"}
                      {kg(Math.abs(r.weight.change))} kg{r.weight.end != null ? `, now ${kg(r.weight.end)} kg` : ""}
                    </Text>
                  ) : null}
                </Card>
              </Section>
            ) : null}
          </>
        ) : null}
      </QueryBoundary>
    </Screen>
  );
}
