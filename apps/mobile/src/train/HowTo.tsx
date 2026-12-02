import { guideFor, type ExerciseDto } from "@legymdary/shared";
import { View } from "react-native";
import { Sheet, Text } from "../ui";

/** How to do an exercise: the same shared guide the web shows behind its "?" button. */
export function HowTo({ exercise, onClose }: { exercise: ExerciseDto | null; onClose: () => void }) {
  const g = exercise ? guideFor(exercise.name, exercise.muscleGroup) : null;
  return (
    <Sheet visible={!!exercise} title={exercise?.name} onClose={onClose}>
      <Text variant="caption" tone="muted">
        {exercise ? `${exercise.muscleGroup} · ${exercise.equipment}${exercise.isCustom ? " · your exercise" : ""}` : ""}
      </Text>
      {g ? (
        <>
          {!g.exact ? (
            <Text variant="caption" tone="muted">
              General guide for this kind of movement.
            </Text>
          ) : null}
          <Text variant="label">Works: {g.muscles.join(", ")}</Text>
          <View style={{ gap: 6 }}>
            {g.steps.map((s, i) => (
              <Text key={i} variant="body">
                {i + 1}. {s}
              </Text>
            ))}
          </View>
          {g.tips.length ? (
            <View style={{ gap: 4 }}>
              <Text variant="label">Tips</Text>
              {g.tips.map((s, i) => (
                <Text key={i} variant="body" tone="muted">
                  • {s}
                </Text>
              ))}
            </View>
          ) : null}
          {g.note ? (
            <Text variant="caption" tone="muted">
              {g.note}
            </Text>
          ) : null}
        </>
      ) : (
        <Text variant="body" tone="muted">
          No step-by-step guide for this one yet.
        </Text>
      )}
    </Sheet>
  );
}
