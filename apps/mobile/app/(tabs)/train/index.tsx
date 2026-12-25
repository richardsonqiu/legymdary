import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { useActiveWorkout, useLastWorkouts, useRefreshAll, useTemplates } from "../../../src/api/hooks";
import { ActiveWorkout } from "../../../src/train/ActiveWorkout";
import { Exercises } from "../../../src/train/Exercises";
import { History } from "../../../src/train/History";
import { RestTimer } from "../../../src/train/RestTimer";
import { StartWorkout } from "../../../src/train/StartWorkout";
import { WatchLinkCards } from "../../../src/train/WatchLinkCards";
import { PhotoBanner, QueryBoundary, Screen, SubTabs } from "../../../src/ui";

type Tab = "workout" | "history" | "exercises";
const TABS: { value: Tab; label: string }[] = [
  { value: "workout", label: "Workout" },
  { value: "history", label: "History" },
  { value: "exercises", label: "Exercises" },
];

/** Train, with the web's three sub-tabs. */
export default function Train() {
  const router = useRouter();
  const params = useLocalSearchParams<{ tab?: string }>();
  const [tab, setTab] = useState<Tab>("workout");
  // A link from Home can ask for a sub-tab; used once, then cleared so tapping away sticks.
  useEffect(() => {
    if (TABS.some((x) => x.value === params.tab)) {
      setTab(params.tab as Tab);
      router.setParams({ tab: undefined });
    }
  }, [params.tab, router]);

  const active = useActiveWorkout();
  const history = useLastWorkouts(30);
  const templates = useTemplates();
  const all = useRefreshAll([active, history, templates]);
  const workout = active.data?.workout ?? null;

  return (
    <Screen
      header={
        <View style={{ gap: 20 }}>
          <SubTabs tabs={TABS} value={tab} onChange={setTab} />
          {tab === "workout" ? (
            <PhotoBanner photo="pullup" eyebrow={workout ? "In progress" : "Workout"} title="Train" subtitle="Today's plan, or start your own" />
          ) : tab === "history" ? (
            <PhotoBanner photo="shadows" title="History" subtitle="Exercise and food, day by day" />
          ) : null}
        </View>
      }
      onRefresh={all.refresh}
      refreshing={all.refreshing}
      floating={tab === "workout" && workout ? <RestTimer /> : undefined}
    >
      {tab === "exercises" || workout ? null : <WatchLinkCards />}
      {tab === "workout" ? (
        <QueryBoundary loading={active.loading} error={active.error} hasData={active.hasData} onRetry={() => void active.refresh()}>
          {workout ? <ActiveWorkout workout={workout} /> : <StartWorkout history={history} templates={templates} />}
        </QueryBoundary>
      ) : tab === "history" ? (
        <History />
      ) : (
        <Exercises />
      )}
    </Screen>
  );
}
