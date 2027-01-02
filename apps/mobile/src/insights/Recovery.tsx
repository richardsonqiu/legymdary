import { addDaysStr, formatPretty, noNightMessage, type InsightsResponse } from "@legymdary/shared";
import { useRouter, type Href } from "expo-router";
import { useState, type ReactNode } from "react";
import { Pressable, View } from "react-native";
import { useRefreshAll } from "../api/hooks";
import { useInsights } from "../api/progress";
import { CoachBrief } from "./CoachBrief";
import { PatternsAndFlags, TrendCard } from "./PatternsAndTrends";
import { ReadinessHero } from "./ReadinessHero";
import { BodyBatteryCard, BodyCompositionCard, YesterdayCard } from "./RecoveryCards";
import { SleepRecoveryCard, SleepSummaryCard } from "./SleepCards";
import { Button, EmptyState, Fold, IconButton, PhotoBanner, QueryBoundary, Screen, Section, SkeletonRows, StaleBanner, Text } from "../ui";
/** Sleep, readiness and patterns: the Recovery tab of Progress. */
export function Recovery({ tabs }: { tabs: ReactNode }) {
  const router = useRouter();
  const [picked, setPicked] = useState<string | null>(null);
  const q = useInsights(picked);
  const all = useRefreshAll([q]);
  const d = q.data;
  // The picked day, or the data's day while following the latest. Keeps the navigator on screen while a day loads or fails.
  const shown = picked ?? d?.date ?? null;

  // Nothing measures sleep yet: only the way to connect something.
  const bare = !!d && !d.readiness && !d.sleep && !d.sources.length && d.coverage.sleepDays === 0;

  return (
    <Screen
      header={
        <View style={{ gap: 20 }}>
          {tabs}
          <PhotoBanner photo="sleep" eyebrow="Insights" title="Recovery" subtitle="Sleep and training vs your usual" />
        </View>
      }
      onRefresh={all.refresh}
      refreshing={all.refreshing}
    >
      {q.hasData ? <StaleBanner error={q.error} onRetry={() => void q.refresh()} /> : null}
      {bare ? null : (
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <IconButton icon="chevronLeft" label="Previous day" disabled={!shown} onPress={() => shown && setPicked(addDaysStr(shown, -1))} />
        <Pressable accessibilityRole="button" accessibilityLabel="Jump to the latest day" onPress={() => setPicked(null)} style={{ minHeight: 44, justifyContent: "center" }}>
          <Text variant="heading" style={{ textAlign: "center" }}>{shown ? formatPretty(shown) : "Latest"}</Text>{d && d.date < d.latest ? <Text variant="caption" tone="muted" style={{ textAlign: "center" }}>{d.latest === d.today ? "Back to today" : "Back to latest"}</Text> : null}
        </Pressable>
        <IconButton icon="chevronRight" label="Next day" disabled={!shown || (d != null && d.date >= d.latest)} onPress={() => shown && setPicked(addDaysStr(shown, 1) >= (d?.latest ?? "9999") ? null : addDaysStr(shown, 1))} />
      </View>
      )}

      {q.loading ? <SkeletonRows count={4} height={96} /> : null}
      <QueryBoundary loading={false} error={q.error} hasData={q.hasData} onRetry={() => void q.refresh()}>
        {d && bare ? (
          <NoNight d={d} onLastNight={setPicked} />
        ) : d ? (
          <>
            {!d.readiness && !d.sleep ? <NoNight d={d} onLastNight={setPicked} /> : null}

            {!d.readiness && !d.sleep ? null : (
              <Section title="Readiness">
                <ReadinessHero r={d.readiness} />
              </Section>
            )}

            <CoachBrief key={d.date} date={d.date} />

            {d.sleep || d.sleepSummary ? (
              <Section title="Last night">{d.sleepSummary ? <SleepSummaryCard s={d.sleepSummary} /> : <SleepRecoveryCard d={d} />}</Section>
            ) : null}

            <PatternsAndFlags d={d} />

            <Section title="More">
              <Fold title={d.date < d.latest ? "The day before" : "Yesterday"} summary={[`Strain ${d.yesterday.strain} of 21`, d.yesterday.steps != null ? `${d.yesterday.steps.toLocaleString("en-US")} steps` : null].filter(Boolean).join(" · ")}>
                <YesterdayCard d={d} />
              </Fold>
              {d.bodyBattery ? (
                <Fold title="Body Battery" summary={d.bodyBattery.wake != null ? `${d.bodyBattery.wake} at wake` : null}>
                  <BodyBatteryCard b={d.bodyBattery} />
                </Fold>
              ) : null}
              {d.bodyComposition ? (
                <Fold title="Body composition" summary={`Scan from ${formatPretty(d.bodyComposition.date)}`}>
                  <BodyCompositionCard b={d.bodyComposition} />
                  <Button title="All scans" small variant="ghost" onPress={() => router.navigate({ pathname: "/progress", params: { tab: "body" } } as unknown as Href)} />
                </Fold>
              ) : null}
              <Fold title="30-day trends" summary="Readiness, sleep and heart rate">
                <TrendCard series={d.series} />
              </Fold>
            </Section>
            <Text variant="caption" tone="muted" style={{ textAlign: "center" }}>
              Based on {d.coverage.sleepDays} nights of sleep, {d.coverage.hrvDays} of HRV and {d.coverage.loggedDays} fully logged food days in the last 4 months.
            </Text>
          </>
        ) : null}
      </QueryBoundary>
    </Screen>
  );
}

/** Shown instead of Readiness and Last night when the day has no night of sleep (same words as the web). */
function NoNight({ d, onLastNight }: { d: InsightsResponse; onLastNight: (date: string) => void }) {
  const router = useRouter();
  const m = noNightMessage({ date: d.date, today: d.today, lastNight: d.lastNight, todaySynced: d.todaySynced, sources: d.sources });
  return (
    <EmptyState
      icon="insights"
      title={m.title}
      description={m.body}
      action={m.lastNight ? <Button title={`Last recorded night: ${formatPretty(m.lastNight)}`} variant="secondary" onPress={() => onLastNight(m.lastNight!)} /> : !d.sources.length ? <Button title="Connect a device" onPress={() => router.push("/account" as Href)} /> : undefined}
    />
  );
}
