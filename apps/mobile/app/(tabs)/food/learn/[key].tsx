import { NUTRIENTS, NUTRIENT_INFO, type NutrientInfo, type NutrientKey } from "@legymdary/shared";
import { useLocalSearchParams, useRouter } from "expo-router";
import { View } from "react-native";
import { useApi } from "../../../../src/api/hooks";
import { LevelBar, LevelWord } from "../../../../src/food/QualityParts";
import { qualityOf } from "../../../../src/food/MealCard";
import { useTheme } from "../../../../src/theme";
import { Button, Card, Collapsible, EmptyState, Screen, Section, Text, type PhotoName } from "../../../../src/ui";

const LEVELS = [
  { key: "low", position: 0.17 },
  { key: "moderate", position: 0.5 },
  { key: "high", position: 0.9 },
] as const;

/** What a nutrient is, where to get it and what its levels mean. With ?meal=, also how that meal rates. */
export default function NutrientLearn() {
  const router = useRouter();
  const t = useTheme();
  const { key, meal: mealParam } = useLocalSearchParams<{ key: string; meal?: string }>();
  const mealId = mealParam && /^\d{1,9}$/.test(mealParam) ? Number(mealParam) : 0;
  const known = NUTRIENTS.some((n) => n.key === key);
  const back = <Button title="Back" variant="ghost" small onPress={() => router.back()} />;
  if (!known) {
    return (
      <Screen title="Nutrition" right={back}>
        <EmptyState icon="info" title="Not found" description="We don't have a page for that nutrient." />
      </Screen>
    );
  }
  const info = NUTRIENT_INFO[key as NutrientKey];
  return (
    <Screen title={info.title} eyebrow="Nutrition" photo={info.image as PhotoName} right={back}>
      {mealId > 0 ? <ThisMeal id={mealId} nutrient={key as NutrientKey} info={info} /> : null}

      <Text variant="body">{info.what}</Text>

      <Card>
        <Collapsible title="Good sources" defaultOpen>
          {info.sources.map((s) => (
            <View key={s} style={{ flexDirection: "row", gap: 8 }}>
              <View style={{ width: 4, height: 4, borderRadius: 2, marginTop: 9, backgroundColor: t.accent }} />
              <Text variant="body" style={{ flex: 1 }}>
                {s}
              </Text>
            </View>
          ))}
        </Collapsible>
      </Card>

      <Section title="Why it matters">
        {info.why.map((w) => (
          <Card key={w.title}>
            <Collapsible title={w.title}>
              <Text variant="body" tone="muted">
                {w.body}
              </Text>
            </Collapsible>
          </Card>
        ))}
      </Section>

      <Section title="What the levels mean">
        <Card style={{ gap: 14 }}>
          {LEVELS.map((l) => (
            <View key={l.key} style={{ gap: 6 }}>
              <Text variant="label" style={{ textTransform: "capitalize" }}>
                {l.key}
              </Text>
              <LevelBar position={l.position} tone="neutral" />
              <Text variant="caption" tone="muted">
                {info.levels[l.key]}
              </Text>
            </View>
          ))}
          <Text variant="caption" tone="muted" style={{ borderTopWidth: 1, borderTopColor: t.border, paddingTop: 12 }}>
            {info.rule}
          </Text>
        </Card>
      </Section>
    </Screen>
  );
}

/** How the meal the user came from rates on this nutrient. Same cache key as the meal screen. */
function ThisMeal({ id, nutrient, info }: { id: number; nutrient: NutrientKey; info: NutrientInfo }) {
  const q = useApi(`meals:one:${id}`, (api) => api.meal(id));
  const meal = q.data?.meal;
  const mine = meal ? qualityOf(meal).nutrients.find((n) => n.key === nutrient) ?? null : null;
  if (!meal || !mine) return null;
  return (
    <Card style={{ gap: 8 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
        <Text variant="body" tone="muted" numberOfLines={1} style={{ flex: 1 }}>
          In {meal.name}
        </Text>
        <LevelWord level={mine.level} tone={mine.tone} />
      </View>
      <LevelBar position={mine.position} tone={mine.tone} />
      {mine.detail ? (
        <Text variant="caption" tone="muted">
          {mine.detail}
        </Text>
      ) : null}
      {mine.level ? <Text variant="body">{info.levels[mine.level]}</Text> : null}
    </Card>
  );
}