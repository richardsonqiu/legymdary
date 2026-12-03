import { formatPretty, itemsOrWhole, type MealDto, type MealItem } from "@legymdary/shared";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Image } from "react-native";
import { useApi, useFoodActions, useMealPhoto, useMutation } from "../../../../src/api/hooks";
import { MEAL_LABEL } from "../../../../src/food/MealCard";
import { MealForm } from "../../../../src/food/MealForm";
import { Button, QueryBoundary, Screen } from "../../../../src/ui";

function EditForm({ meal }: { meal: MealDto }) {
  const router = useRouter();
  const actions = useFoodActions();
  const { run, busy } = useMutation();
  const photo = useMealPhoto(meal.id, meal.hasPhoto);
  const [type, setType] = useState(meal.mealType);
  const [name, setName] = useState(meal.name);
  const [notes, setNotes] = useState(meal.notes ?? "");
  // A meal typed in by hand has no items: show it as one, so its amount can still be changed.
  const [items, setItems] = useState<MealItem[]>(() => itemsOrWhole({ ...meal, items: meal.items.map((i) => ({ ...i, portion: i.portion ?? "" })) }));
  const save = async () => {
    const valid = items.filter((i) => i.name.trim());
    const ok = await run("edit", () =>
      actions.updateMeal(meal.id, {
        date: meal.date,
        mealType: type,
        name: name.trim() || valid[0]?.name || MEAL_LABEL[type] || "Meal",
        items: valid,
        notes: notes.trim() || null,
        aiEstimated: meal.aiEstimated,
        eatenAt: meal.eatenAt,
        advisor: meal.advisor,
      }),
    );
    if (ok) router.back();
  };
  return (
    <>
      {photo ? <Image source={photo} accessibilityLabel={meal.name} accessibilityIgnoresInvertColors style={{ width: "100%", height: 200, borderRadius: 16 }} /> : null}
      <MealForm
        items={items}
        setItems={setItems}
        type={type}
        setType={setType}
        name={name}
        setName={setName}
        notes={notes}
        setNotes={setNotes}
        fromPhoto={meal.hasPhoto}
        aiEstimated={meal.aiEstimated}
        saving={busy === "edit"}
        onSave={() => void save()}
      />
    </>
  );
}

/** Edit meal: the same editor as Add meal, for a logged meal (web MealComposer with an id). */
export default function EditMeal() {
  const router = useRouter();
  const { id: raw } = useLocalSearchParams<{ id: string }>();
  const id = Number(raw);
  const q = useApi(`meals:one:${id}`, (api) => api.meal(id));
  const meal = q.data?.meal;
  return (
    <Screen title="Edit meal" eyebrow={meal ? formatPretty(meal.date) : undefined} right={<Button title="Cancel" variant="ghost" small onPress={() => router.back()} />}>
      <QueryBoundary loading={q.loading} error={q.error} hasData={q.hasData} onRetry={() => void q.refresh()}>
        {meal ? <EditForm meal={meal} /> : null}
      </QueryBoundary>
    </Screen>
  );
}
