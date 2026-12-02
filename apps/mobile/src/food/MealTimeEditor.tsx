import { MEAL_TYPES, fmtClock, localDateMinutes, type MealDto } from "@legymdary/shared";
import { useState } from "react";
import { View } from "react-native";
import { useFoodActions, useMutation } from "../api/hooks";
import { deviceTimeZone } from "../auth";
import { Button, Segmented, Text, TextField } from "../ui";
import { MEAL_LABEL } from "./MealCard";

/** "7:30" / "07:30" / "1930" to minutes after midnight; undefined when it isn't a time. */
export function parseClock(v: string): number | undefined {
  const m = v.trim().match(/^(\d{1,2}):?(\d{2})$/);
  if (!m) return undefined;
  const h = Number(m[1]);
  const min = Number(m[2]);
  return h < 24 && min < 60 ? h * 60 + min : undefined;
}

/** Meal type chips and the time it was eaten, saved in place like the web MealTimeEditor. */
export function MealTimeEditor({ meal }: { meal: MealDto }) {
  const actions = useFoodActions();
  const { run, busy } = useMutation();
  const estimated = meal.eatenAt == null;
  // Older meals have no eating time: the web guesses it from when the meal was logged.
  const minutes = meal.eatenAt ?? localDateMinutes(new Date(meal.createdAt), deviceTimeZone()).minutes;
  const [type, setType] = useState(meal.mealType);
  const [time, setTime] = useState(fmtClock(minutes));
  const [error, setError] = useState<string | null>(null);

  const save = async (nextType: string, nextTime: string) => {
    const eatenAt = parseClock(nextTime);
    if (eatenAt === undefined) return setError("Use 24-hour time, like 07:30 or 19:15.");
    setError(null);
    await run("time", () =>
      actions.updateMeal(meal.id, {
        date: meal.date,
        mealType: nextType,
        name: meal.name,
        items: meal.items,
        calories: meal.calories,
        protein: meal.protein,
        carbs: meal.carbs,
        fat: meal.fat,
        notes: meal.notes,
        aiEstimated: meal.aiEstimated,
        eatenAt,
        advisor: meal.advisor,
      }),
    );
  };
  const dirty = type !== meal.mealType || time !== fmtClock(minutes);

  return (
    <View style={{ gap: 10 }}>
      <Segmented
        value={type}
        onChange={(v) => {
          setType(v);
          void save(v, time);
        }}
        options={MEAL_TYPES.map((m) => ({ value: m, label: MEAL_LABEL[m] }))}
      />
      <TextField label={`Time eaten (24h)${estimated ? ", guessed" : ""}`} value={time} onChangeText={setTime} placeholder="e.g. 12:30" keyboardType="numbers-and-punctuation" maxLength={5} />
      {error ? (
        <Text variant="caption" tone="danger">
          {error}
        </Text>
      ) : null}
      {dirty ? <Button title="Save time" small loading={busy === "time"} onPress={() => void save(type, time)} /> : null}
    </View>
  );
}
