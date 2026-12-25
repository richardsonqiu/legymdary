import { addDaysStr } from "@legymdary/shared";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { deviceToday, useRecentMeals, usePrs, useRefreshAll } from "../../src/api/hooks";
import { useBodyStats, useInsights, usePlan, useTrends } from "../../src/api/progress";
import { Recovery } from "../../src/insights/Recovery";
import { CalorieBalance } from "../../src/progress/CalorieBalance";
import { DailyTargets, GoalDetails, GoalsSheet, HowItsGoing, PaceCard, StaleWeight, TargetModeCard } from "../../src/progress/Plan";
import { BodyScans, EnergyBalanceCard, ProjectionChart } from "../../src/progress/Parity";
import { Prs } from "../../src/progress/Prs";
import { RecapTiles } from "../../src/progress/RecapTiles";
import { BurnBonusCard, RelockCard, ReviewCard } from "../../src/progress/Review";
import { ExerciseProgress, GymVolume, WeekCompare, WeeklyTraining } from "../../src/progress/Training";
import { BodyTrend, WeighInForm, WeighInList } from "../../src/progress/WeighIns";
import { Button, EmptyState, PhotoBanner, QueryBoundary, Screen, Section, SkeletonRows, StaleBanner, SubTabs, Text } from "../../src/ui";

type Tab = "body" | "recovery" | "goal" | "prs";
const TABS: { value: Tab; label: string }[] = [
  { value: "body", label: "Body" },
  { value: "recovery", label: "Recovery" },
  { value: "goal", label: "Goal" },
  { value: "prs", label: "Records" },
];

/** Progress, with the web's four sub-tabs. */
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
  const trends = useTrends();
  const insights = useInsights(null);
  const prs = usePrs();
  const meals = useRecentMeals();
  const all = useRefreshAll([body, plan, trends, insights, prs]);
  const [editing, setEditing] = useState(false);
  const stats = body.data?.bodyStats ?? [];
  const latest = [...stats].reverse().find((s) => s.weight != null) ?? null;
  const charts = trends.data;
  // The web plots the last 90 days of weigh-ins.
  const since = addDaysStr(today, -90);
  const weights = stats.filter((x) => x.weight != null && x.date >= since).map((x) => ({ date: x.date, weight: x.weight as number }));
  const hasGym = !!charts && (charts.volume.some((w) => w.sets > 0) || charts.exercises.length > 0);

  // Each chart waits until it has something to draw.
  const any =
    stats.length > 0 || !!meals.data?.meals.length || (!!charts && (hasGym || charts.training.weeks.some((w) => w.gymSessions + w.garminSessions > 0)));

  if (tab === "recovery") return <Recovery tabs={<SubTabs tabs={TABS} value={tab} onChange={setTab} />} />;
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
          {any ? (
          <Section title="Recaps">
            <RecapTiles />
          </Section>
          ) : null}
          {any || trends.loading || trends.error ? (
          <Section title="Calorie balance">
            {trends.loading ? (
              <SkeletonRows count={1} height={160} />
            ) : (
              <QueryBoundary loading={false} error={trends.error} hasData={trends.hasData} onRetry={() => void trends.refresh()}>
                {charts ? <CalorieBalance data={charts.balance} /> : null}
              </QueryBoundary>
            )}
          </Section>
          ) : null}
          <Section title="Log body stats">
            <WeighInForm latest={latest} today={today} />
          </Section>
          {stats.length || body.loading || body.error ? (
          <Section title="Body measurements">
            {body.loading ? (
              <SkeletonRows count={2} height={120} />
            ) : (
              <QueryBoundary loading={false} error={body.error} hasData={body.hasData} onRetry={() => void body.refresh()}>
                <BodyTrend stats={stats} today={today} />
              </QueryBoundary>
            )}
          </Section>
          ) : null}
          {/* The Calorie balance section above shows the loading and error states for all of these. */}
          {charts && any ? (
            <>
              <Section title="This week vs last week">
                <WeekCompare data={charts.checkin} />
              </Section>
              <Section title="Weekly training">
                <WeeklyTraining data={charts.training} />
              </Section>
              {hasGym ? (
                <>
                  <Section title="Gym volume">
                    <GymVolume data={charts.volume} />
                  </Section>
                  <Section title="Exercise progress">
                    <ExerciseProgress exercises={charts.exercises} />
                  </Section>
                </>
              ) : null}
            </>
          ) : null}
          <Section title="Body scans">
            <BodyScans />
          </Section>
          {stats.length || body.loading || body.error ? (
          <Section title="Weigh-ins">
            {body.loading ? (
              <SkeletonRows count={3} />
            ) : (
              <QueryBoundary loading={false} error={body.error} hasData={body.hasData} onRetry={() => void body.refresh()}>
                {stats.length === 0 ? <EmptyState icon="progress" title="No entries yet" description="Log your first weigh-in above." /> : <WeighInList stats={stats} />}
              </QueryBoundary>
            )}
          </Section>
          ) : null}
          {!any && charts ? (
            <Text variant="caption" tone="muted" style={{ textAlign: "center" }}>
              Charts for your weight, food and training appear here as you log.
            </Text>
          ) : null}
        </>
      ) : tab === "goal" ? (
        plan.loading ? (
          <SkeletonRows count={2} height={120} />
        ) : (
          <QueryBoundary loading={false} error={plan.error} hasData={plan.hasData} onRetry={() => void plan.refresh()}>
            {plan.data && plan.data.plan.calorieTarget == null ? (
              // Nothing to plan with yet: just the way to start.
              <>
                <DailyTargets data={plan.data} today={today} />
                <Button title="Fill in my details" onPress={() => setEditing(true)} />
                {editing ? <GoalsSheet visible goals={plan.data.goals} weight={plan.data.weight} onClose={() => setEditing(false)} /> : null}
              </>
            ) : plan.data ? (
              <>
                <StaleWeight weightDate={latest?.date ?? null} today={today} onPress={() => setTab("body")} />
                <Section title="Daily targets">
                  <BurnBonusCard data={plan.data} />
                  <RelockCard data={plan.data} />
                  <DailyTargets data={plan.data} today={today} />
                </Section>
                <PaceCard data={plan.data} today={today} />
                {insights.data && insights.data.series.some((p) => p.burned != null) ? (
                  <Section title="Eaten vs burned">
                    <EnergyBalanceCard series={insights.data.series} today={today} />
                  </Section>
                ) : null}
                <HowItsGoing data={plan.data} eatenByDate={insights.data?.series ?? []} weights={weights} today={today} />
                {plan.data.plan.calorieTarget != null && !plan.data.plan.usingOverride ? (
                  <>
                    <Section title="Target review">
                      <ReviewCard data={plan.data} />
                    </Section>
                    <Section title="How your daily target works">
                      <TargetModeCard data={plan.data} />
                    </Section>
                  </>
                ) : null}
                <Section title="Projection">
                  <ProjectionChart
                    weights={weights}
                    goalWeight={plan.data.plan.goalWeight}
                    weeklyRate={plan.data.plan.weeksToGoal && plan.data.plan.goalWeight != null && plan.data.weight != null ? Math.abs(plan.data.plan.goalWeight - plan.data.weight) / plan.data.plan.weeksToGoal : 0}
                    direction={plan.data.plan.direction}
                    today={today}
                    current={plan.data.weight}
                  />
                </Section>
                <Section title="Your goal and details">
                  <GoalDetails onEdit={() => setEditing(true)} />
                </Section>
                {editing ? <GoalsSheet visible goals={plan.data.goals} weight={plan.data.weight} onClose={() => setEditing(false)} /> : null}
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
