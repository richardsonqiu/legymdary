import { formatPretty, formatShortSafe, groupActivities, isStarting, kg } from "@legymdary/shared";
import { useRouter, type Href } from "expo-router";
import { Platform, Pressable, View } from "react-native";
import { deviceToday, useActiveWorkout, useActivities, useApi, useLastWorkouts, useRefreshAll, useTimeline, useToday } from "../../src/api/hooks";
import { useInsights, useMealRhythm, usePlan } from "../../src/api/progress";
import { useMyProfile } from "../../src/api/social";
import { useWeek, useWeekActions } from "../../src/api/week";
import { useAuth } from "../../src/auth";
import { NudgeCard, RhythmReadyCard, ReviewBanner, SleepCard } from "../../src/home/Extras";
import { FirstSteps, Guide } from "../../src/home/Guide";
import { HomeHeader, HomeScoresView } from "../../src/home/HomeTop";
import { appHref } from "../../src/home/links";
import { RecapBanner } from "../../src/home/RecapBanner";
import { shareHref } from "../../src/share/links";
import { NewBadges } from "../../src/badges/parts";
import { useTheme } from "../../src/theme";
import { TimelineList } from "../../src/timeline/TimelineList";
import { ActivityGroupRow } from "../../src/train/Activities";
import { WatchLinkCards } from "../../src/train/WatchLinkCards";
import { WeekCard } from "../../src/week/WeekCard";
import { WorkoutSummary } from "../../src/train/WorkoutSummary";
import { Button, Card, Icon, QueryBoundary, Screen, Section, SkeletonRows, StaleBanner, Text, type PhotoName } from "../../src/ui";

/** One scene a day, like the web (lib/scenes.ts). */
const SCENES: PhotoName[] = ["sunrise", "mountains", "ocean", "evening"];
const sceneFor = (date: string) => SCENES[((Math.floor(Date.parse(`${date}T00:00:00Z`) / 86_400_000) % SCENES.length) + SCENES.length) % SCENES.length];

/** The web Home, in the same order. */
export default function Home() {
  const router = useRouter();
  const t = useTheme();
  const { user } = useAuth();
  const today = useToday();
  const home = useApi("today:home", (api) => api.home());
  const timeline = useTimeline();
  const active = useActiveWorkout();
  const last = useLastWorkouts(1);
  const activities = useActivities(30);
  const week = useWeek();
  const weekActions = useWeekActions();
  const me = useMyProfile();
  const rhythm = useMealRhythm(deviceToday());
  const insights = useInsights(null);
  const plan = usePlan();
  const all = useRefreshAll([today, home, timeline, active, last, activities, week, me, rhythm, insights, plan]);

  const d = today.data;
  const date = d?.date ?? deviceToday();
  const first = user?.name?.split(" ")[0];
  const lastWorkout = last.data?.workouts.find((w) => w.finished);
  const activity = groupActivities(activities.data?.activities ?? [])[0];
  const prs = home.data?.weekPrs ?? [];
  // Newest first: a watch activity and the last gym session, as on the web.
  const activityFirst = !!activity && (!lastWorkout || activity.date >= lastWorkout.date);

  // Nothing logged yet: the first steps, the week and little else.
  const starting = !!home.data && isStarting(home.data.guide.onboarding);

  return (
    <Screen
      backdrop={sceneFor(date)}
      header={<HomeHeader name={first} avatar={me.data?.profile?.displayName || user?.name || user?.email || "?"} date={formatPretty(date)} onAccount={() => router.push("/account" as Href)} />}
      onRefresh={all.refresh}
      refreshing={all.refreshing}
    >
      <QueryBoundary loading={today.loading} error={today.error} hasData={today.hasData} onRetry={() => void today.refresh()}>
        {d ? <HomeScoresView d={d} /> : null}
      </QueryBoundary>

      {/* The welcome badge has its place in the first steps. */}
      {week.data ? <NewBadges ids={week.data.badges.fresh.filter((id) => id !== "club-1")} onSeen={weekActions.seen} /> : null}

      {home.data ? <FirstSteps steps={home.data.guide.onboarding} /> : null}

      <WatchLinkCards />

      <QueryBoundary loading={week.loading} error={week.error} hasData={week.hasData} onRetry={() => void week.refresh()}>
        {week.data ? <WeekCard week={week.data} active={active.data?.workout} onStart={() => router.navigate(appHref("/log"))} simple={starting} /> : null}
      </QueryBoundary>

      <StaleBanner error={home.hasData ? home.error : null} onRetry={all.refresh} />
      {starting ? null : home.data ? <Guide guide={home.data.guide} /> : home.loading ? <SkeletonRows count={1} height={180} /> : null}

      {plan.data ? <NudgeCard plan={plan.data} /> : null}
      {plan.data ? <ReviewBanner plan={plan.data} /> : null}

      {rhythm.data && !rhythm.data.regularity.calibrating && rhythm.data.regularity.score != null ? (
        <RhythmReadyCard label={rhythm.data.regularity.label} score={rhythm.data.regularity.score} action={rhythm.data.regularity.actions[0] ?? null} />
      ) : null}

      {home.data?.yearRecap ? <RecapBanner recap={{ period: "year", label: home.data.yearRecap.label }} /> : null}
      {home.data?.recap ? <RecapBanner recap={home.data.recap} /> : null}

      {insights.data?.sleepSummary ? <SleepCard s={insights.data.sleepSummary} /> : null}

      {timeline.data?.events.length ? (
        <Section title="Today so far" action="Full timeline →" onAction={() => router.push("/timeline" as Href)}>
          <TimelineList data={timeline.data} limit={3} />
        </Section>
      ) : null}

      {lastWorkout || activity ? (
        <Section title="Last workout" action="History →" onAction={() => router.navigate({ pathname: "/train", params: { tab: "history" } } as unknown as Href)}>
          <Button title="Share as a story or post" variant="secondary" icon={<Icon name="share" size={18} color={t.text} />} onPress={() => router.push(shareHref({ kind: "latest" }))} />
          {activityFirst ? <ActivityGroupRow g={activity} /> : null}
          {lastWorkout ? (
            <Card accessibilityLabel={`Open ${lastWorkout.name}`} onPress={() => router.push({ pathname: "/train/workout/[id]", params: { id: String(lastWorkout.id) } })}>
              <WorkoutSummary workout={lastWorkout} brief />
            </Card>
          ) : null}
          {activity && !activityFirst ? <ActivityGroupRow g={activity} /> : null}
        </Section>
      ) : null}

      {prs.length > 0 ? (
        <Section title="PRs hit this week" action="All PRs →" onAction={() => router.navigate({ pathname: "/progress", params: { tab: "prs" } } as unknown as Href)}>
          {prs.map((p) => (
            <View key={p.exerciseId} style={{ flexDirection: "row", alignItems: "center", gap: 10, borderRadius: 12, borderWidth: 1, borderColor: t.border, backgroundColor: t.card, paddingHorizontal: 12, paddingVertical: 10 }}>
              <View style={{ width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: t.border }}>
                <Icon name="trophy" size={16} color={t.text} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 14, fontWeight: "500" }} numberOfLines={1}>
                  {p.exerciseName}
                </Text>
                <Text variant="caption" style={{ color: t.muted2 }}>
                  {kg(p.weight)} kg × {p.reps} · {formatShortSafe(p.date)}
                </Text>
              </View>
              <View style={{ alignItems: "flex-end" }}>
                <Text style={{ fontSize: 14, fontWeight: "600" }}>{kg(p.e1rm)} kg</Text>
                <Text style={{ fontSize: 10, textTransform: "uppercase", color: t.muted2 }}>est 1RM</Text>
              </View>
            </View>
          ))}
        </Section>
      ) : null}

      {d && !d.wearable ? (
        <Pressable accessibilityRole="button" onPress={() => router.push("/account" as Href)} style={{ flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 16, borderWidth: 1, borderStyle: "dashed", borderColor: t.controlBorder, paddingHorizontal: 16, paddingVertical: 12 }}>
          <Icon name="watch" size={20} color={t.muted2} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 14, fontWeight: "700" }}>Connect {Platform.OS === "ios" ? "Apple Health" : "Health Connect"}</Text>
            <Text variant="caption" style={{ color: t.muted2 }}>
              See calories in vs out, recovery and your real maintenance calories.
            </Text>
          </View>
        </Pressable>
      ) : null}
    </Screen>
  );
}
