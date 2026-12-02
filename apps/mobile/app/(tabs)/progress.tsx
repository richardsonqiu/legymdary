import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { deviceToday, useRefreshAll } from "../../src/api/hooks";
import { useBodyStats, usePlan } from "../../src/api/progress";
import { GoalSummary, GoalsSheet, PaceCard } from "../../src/progress/Plan";
import { Prs } from "../../src/progress/Prs";
import { RecapTiles } from "../../src/progress/RecapTiles";
import { BurnBonusCard, RelockCard, ReviewCard } from "../../src/progress/Review";
import { BodyTrend, WeighInForm, WeighInList } from "../../src/progress/WeighIns";
import { EmptyState, PhotoBanner, QueryBoundary, Screen, Section, SkeletonRows, StaleBanner, SubTabs } from "../../src/ui";

type Tab = "body" | "goal" | "prs";
const TABS: { value: Tab; label: string }[] = [
  { value: "body", label: "Body" },
  { value: "goal", label: "Goal" },
  { value: "prs", label: "PRs" },
];

/** Progress, with the web's three sub-tabs. */
export default function Progress() {
  const router = useRouter();
  const params = useLocalSearchParams<{ tab?: string }>();
  const [tab, setTab] = useState<Tab>("body");
  useEffect(() => {
    if (TABS.some((x) => x.value === params.tab)) {
      setTab(params.tab as Tab);
      router.setParams({ tab: undefined });
    }
  }, [params.tab, router]);

  const today = deviceToday();
  const body = useBodyStats();
  const plan = usePlan();
  const all = useRefreshAll([body, plan]);
  const [editing, setEditing] = useState(false);
  const stats = body.data?.bodyStats ?? [];
  const latest = [...stats].reverse().find((s) => s.weight != null) ?? null;

  return (
    <Screen
      header={
        <View style={{ gap: 20 }}>
          <SubTabs tabs={TABS} value={tab} onChange={setTab} />
          {tab === "body" ? (
            <PhotoBanner photo="runner" eyebrow="Trends" title="Progress" subtitle="Body and training over time" />
          ) : tab === "goal" ? (
            <PhotoBanner photo="mountains" eyebrow="Plan" title="Goal" subtitle="Where you are heading, and what to eat" />
          ) : (
            <PhotoBanner photo="stack" title="Personal records" subtitle="Your all-time bests" />
          )}
        </View>
      }
      onRefresh={all.refresh}
      refreshing={all.refreshing}
    >
      {tab === "body" ? (
        <>
          {body.hasData ? <StaleBanner error={body.error} onRetry={() => void body.refresh()} /> : null}
          <Section title="Recaps">
            <RecapTiles />
          </Section>
          <Section title="Log body stats">
            <WeighInForm latest={latest} today={today} />
          </Section>
          <Section title="Body measurements">
            {body.loading ? (
              <SkeletonRows count={2} height={120} />
            ) : (
              <QueryBoundary loading={false} error={body.error} hasData={body.hasData} onRetry={() => void body.refresh()}>
                <BodyTrend stats={stats} today={today} />
              </QueryBoundary>
            )}
          </Section>
          <Section title="Weigh-ins">
            {body.loading ? (
              <SkeletonRows count={3} />
            ) : (
              <QueryBoundary loading={false} error={body.error} hasData={body.hasData} onRetry={() => void body.refresh()}>
                {stats.length === 0 ? <EmptyState icon="progress" title="No entries yet" description="Log your first weigh-in above." /> : <WeighInList stats={stats} />}
              </QueryBoundary>
            )}
          </Section>
        </>
      ) : tab === "goal" ? (
        plan.loading ? (
          <SkeletonRows count={2} height={120} />
        ) : (
          <QueryBoundary loading={false} error={plan.error} hasData={plan.hasData} onRetry={() => void plan.refresh()}>
            {plan.data ? (
              <>
                <BurnBonusCard data={plan.data} />
                <GoalSummary data={plan.data} today={today} onEdit={() => setEditing(true)} />
                <RelockCard data={plan.data} />
                <ReviewCard data={plan.data} />
                <PaceCard data={plan.data} today={today} />
                {editing ? <GoalsSheet visible goals={plan.data.goals} onClose={() => setEditing(false)} /> : null}
              </>
            ) : null}
          </QueryBoundary>
        )
      ) : (
        <Prs />
      )}
    </Screen>
  );
}
