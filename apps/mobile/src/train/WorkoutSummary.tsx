import { formatPretty, formatShort, kg, type WorkoutDto } from "@legymdary/shared";
import { View } from "react-native";
import { useTheme } from "../theme";
import { Icon, Text } from "../ui";

export function Stat({ label, value }: { label: string; value: string }) {
  const t = useTheme();
  return (
    <View style={{ flex: 1, borderWidth: 1, borderColor: t.border, borderRadius: 12, paddingVertical: 8, paddingHorizontal: 6, alignItems: "center", backgroundColor: t.dark ? "rgba(25,25,25,0.4)" : "rgba(245,245,240,0.4)" }}>
      <Text numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 16, fontWeight: "600", fontVariant: ["tabular-nums"] }}>
        {value}
      </Text>
      <Text style={{ fontSize: 10, letterSpacing: 0.4, textTransform: "uppercase", color: t.muted2 }}>{label}</Text>
    </View>
  );
}

export const volumeText = (n: number) => `${kg(n)} kg`;

/** A finished (or in-progress) workout: name, date, totals, and every set by exercise. The web's WorkoutSummary. */
export function WorkoutSummary({ workout, brief = false }: { workout: WorkoutDto; /** Two lines for a list; tapping the card shows the rest. */ brief?: boolean }) {
  const t = useTheme();
  const many = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;
  if (brief) {
    return (
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={{ fontSize: 14, fontWeight: "500" }} numberOfLines={1}>
            {workout.name}
          </Text>
          <Text variant="caption" numberOfLines={1} style={{ color: t.muted2, fontVariant: ["tabular-nums"] }}>
            {[formatShort(workout.date), ...(workout.finished ? [] : ["in progress"]), many(workout.exerciseCount, "exercise"), many(workout.totalSets, "set"), `${Math.round(workout.totalVolume).toLocaleString("en-US")} kg`].join(" · ")}
          </Text>
        </View>
        <Icon name="chevronRight" size={16} color={t.muted2} />
      </View>
    );
  }
  return (
    <View style={{ gap: 12 }}>
      <View>
        <Text style={{ fontWeight: "600" }} numberOfLines={1}>
          {workout.name}
        </Text>
        <Text variant="caption" style={{ color: t.muted2 }}>
          {formatPretty(workout.date)}
          {workout.finished ? "" : " · in progress"}
        </Text>
      </View>
      <View style={{ flexDirection: "row", gap: 8 }}>
        <Stat label="exercises" value={String(workout.exerciseCount)} />
        <Stat label="sets" value={String(workout.totalSets)} />
        <Stat label="volume" value={volumeText(workout.totalVolume)} />
      </View>
      {workout.exercises.length > 0 ? (
        <View style={{ gap: 10 }}>
          {workout.exercises.map((ex) => (
            <View key={ex.workoutExerciseId} style={{ gap: 4 }}>
              <View style={{ flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                <Text style={{ fontSize: 14, fontWeight: "500" }}>{ex.name}</Text>
                <View style={{ borderWidth: 1, borderColor: t.border, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 1 }}>
                  <Text style={{ fontSize: 11, color: t.muted }}>{ex.muscleGroup}</Text>
                </View>
              </View>
              {ex.sets.length === 0 ? (
                <Text variant="caption" style={{ color: t.muted2 }}>
                  No sets logged
                </Text>
              ) : (
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 4 }}>
                  {ex.sets.map((s) => (
                    <View key={s.id} style={{ borderWidth: 1, borderColor: s.isWarmup ? t.border : t.controlBorder, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2, backgroundColor: s.isWarmup ? "transparent" : t.dark ? "rgba(45,45,43,0.5)" : "rgba(228,228,222,0.5)" }}>
                      <Text variant="caption" style={{ color: s.isWarmup ? t.muted2 : t.text, fontVariant: ["tabular-nums"] }}>
                        {kg(s.weight)}×{s.reps}
                        {s.isWarmup ? " ·w" : ""}
                      </Text>
                    </View>
                  ))}
                </View>
              )}
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}
