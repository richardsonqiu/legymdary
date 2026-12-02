import { useState } from "react";
import { deviceToday, useRefreshAll } from "../../src/api/hooks";
import { useBodyStats, useConsistency, usePlan, useProgressCharts } from "../../src/api/progress";
import { HealthSection } from "../../src/health/HealthSection";
import { ConsistencyCard } from "../../src/progress/Consistency";
import { GoalSummary, GoalsSheet, PaceCard } from "../../src/progress/Plan";
import { BurnBonusCard, RelockCard, ReviewCard } from "../../src/progress/Review";
import { BodyTrend, WeighInForm, WeighInList } from "../../src/progress/WeighIns";
import { ExerciseProgress, GymVolume, WeekVsLast, WeeklyTraining } from "../../src/progress/Charts";
import { useRouter } from "expo-router";
import { EmptyState, ListRow, QueryBoundary, Screen, Section, SkeletonRows, StaleBanner } from "../../src/ui";

export default function Progress() {
  const router = useRouter();
  const today = deviceToday();
  const body = useBodyStats();
  const plan = usePlan();
  const consistency = useConsistency();
  const charts = useProgressCharts();
  const all = useRefreshAll([body, plan, consistency, charts]);
  const [editing, setEditing] = useState(false);
  const stats = body.data?.bodyStats ?? [];
  const latest = [...stats].reverse().find((s) => s.weight != null) ?? null;

  return (
    <Screen title="Progress" eyebrow="Trends" photo="runner" subtitle="Body and training over time" onRefresh={all.refresh} refreshing={all.refreshing}>
      {body.hasData ? <StaleBanner error={body.error} onRetry={() => void body.refresh()} /> : null}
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

      <Section title="Goal">
        {plan.loading ? (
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
        )}
      </Section>

      <ListRow title="Your recap" subtitle="Last week, last month or this year at a glance" onPress={() => router.push("/recap")} />

      <Section title="Consistency">
        {consistency.loading ? (
          <SkeletonRows count={1} height={160} />
        ) : (
          <QueryBoundary loading={false} error={consistency.error} hasData={consistency.hasData} onRetry={() => void consistency.refresh()}>
            {consistency.data ? <ConsistencyCard data={consistency.data} today={today} /> : null}
          </QueryBoundary>
        )}
      </Section>

      {charts.loading ? (
        <SkeletonRows count={2} height={160} />
      ) : (
        <QueryBoundary loading={false} error={charts.error} hasData={charts.hasData} onRetry={() => void charts.refresh()}>
          {charts.data ? (
            <>
              <Section title="This week vs last week">
                <WeekVsLast c={charts.data.checkin} />
              </Section>
              <Section title="Weekly training">
                <WeeklyTraining t={charts.data.training} />
              </Section>
              {charts.data.exerciseProgress.exercises.length > 0 ? (
                <>
                  <Section title="Gym volume">
                    <GymVolume weeks={charts.data.weeklyVolume} />
                  </Section>
                  <Section title="Exercise progress">
                    <ExerciseProgress p={charts.data.exerciseProgress} />
                  </Section>
                </>
              ) : null}
            </>
          ) : null}
        </QueryBoundary>
      )}

      <Section title="Health sync">
        <HealthSection />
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
    </Screen>
  );
}
