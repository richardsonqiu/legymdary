import { useActiveWorkout, useLastWorkouts, useRefreshAll, useTemplates } from "../../../src/api/hooks";
import { ActiveWorkout } from "../../../src/train/ActiveWorkout";
import { StartWorkout } from "../../../src/train/StartWorkout";
import { View } from "react-native";
import { RestTimer } from "../../../src/train/RestTimer";
import { QueryBoundary, Screen } from "../../../src/ui";

export default function Train() {
  const active = useActiveWorkout();
  const history = useLastWorkouts(30);
  const templates = useTemplates();
  const all = useRefreshAll([active, history, templates]);
  const workout = active.data?.workout ?? null;

  return (
    <View style={{ flex: 1 }}>
    <Screen title="Train" eyebrow={workout ? "In progress" : "Workout"} photo="pullup" subtitle="Today's plan, or start your own" onRefresh={all.refresh} refreshing={all.refreshing}>
      <QueryBoundary loading={active.loading} error={active.error} hasData={active.hasData} onRetry={() => void active.refresh()}>
        {workout ? (
          <>
            <ActiveWorkout workout={workout} />
            {/* Room for the floating rest timer, so it never covers the last "Add set". */}
            <View style={{ height: 88 }} />
          </>
        ) : (
          <StartWorkout history={history} templates={templates} />
        )}
      </QueryBoundary>
    </Screen>
      {workout ? (
        <View pointerEvents="box-none" style={{ position: "absolute", left: 16, right: 16, bottom: 12 }}>
          <RestTimer />
        </View>
      ) : null}
    </View>
  );
}
