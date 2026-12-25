import { BADGE_FAMILIES, badgeById, GOALS, type GoalKey, type WeekResponse } from "@legymdary/shared";
import { useRouter, type Href } from "expo-router";
import { Pressable, View } from "react-native";
import { BadgeArt, Bar } from "../badges/parts";
import { shareHref } from "../share/links";
import { useTheme } from "../theme";
import { Button, Card, Icon, IconButton, Text, useTones } from "../ui";

const LETTERS = ["M", "T", "W", "T", "F", "S", "S"];
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
export const challengeHref = { pathname: "/social", params: { tab: "challenge" } } as unknown as Href;
export const place = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th")}`;

/** Seven dots a goal and how many of them count so far. */
export function GoalRows({ week }: { week: WeekResponse }) {
  const t = useTheme();
  const tones = useTones();
  const color: Record<GoalKey, string> = { move: t.accent, food: "#38bdf8", balance: "#34d399" };
  const now = Math.round((Date.parse(week.today) - Date.parse(week.from)) / 86_400_000);
  const days = { flex: 1, flexDirection: "row", justifyContent: "space-between" } as const;
  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: "row" }} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <View style={{ width: 76 }} />
        <View style={days}>
          {LETTERS.map((l, i) => (
            <Text key={i} style={{ width: 24, textAlign: "center", fontSize: 11, color: i === now ? t.text : t.muted2, fontWeight: i === now ? "700" : "400" }}>
              {l}
            </Text>
          ))}
        </View>
        <View style={{ width: 50 }} />
      </View>
      {week.goals.map((g) => (
        <View key={g.key} style={{ flexDirection: "row", alignItems: "center" }}>
          <Text style={{ width: 76, fontSize: 13, fontWeight: "500" }}>{GOALS.find((x) => x.key === g.key)?.label ?? g.key}</Text>
          <View style={days}>
            {g.days.map((on, i) => (
              <View
                key={i}
                accessible
                accessibilityLabel={`${DAYS[i]}: ${on ? "done" : on === null ? "still open" : "no"}`}
                style={{ width: 24, height: 24, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: on ? color[g.key] : on === null || i === now ? "transparent" : tones.track, borderWidth: on || (on === false && i !== now) ? 0 : 1, borderStyle: on === null ? "dashed" : "solid", borderColor: on === null ? t.controlBorder : t.muted }}
              >
                {on ? <Icon name="check" size={13} color="#191919" /> : null}
              </View>
            ))}
          </View>
          <Text style={{ width: 50, textAlign: "right", fontSize: 13, fontVariant: ["tabular-nums"], fontWeight: g.hit ? "600" : "400", color: g.hit ? t.text : t.muted }}>{g.hit ? "Hit" : `${g.done} of ${g.target}`}</Text>
        </View>
      ))}
    </View>
  );
}

/** Home's week: three goals, the challenge, the nearest badge and the way into a workout. */
export function WeekCard({ week, active, onStart, simple }: { /** Nothing logged yet: only the goals and the way into a workout. */ simple?: boolean; week: WeekResponse; active?: { name: string; exerciseCount: number } | null; onStart: () => void }) {
  const t = useTheme();
  const tones = useTones();
  const router = useRouter();
  const c = week.challenge;
  const next = week.next ? badgeById(week.next.id) : null;
  const line = { borderTopWidth: 1, borderTopColor: t.border, flexDirection: "row", alignItems: "center", gap: 12, paddingTop: 12 } as const;
  return (
    <Card style={{ gap: 14 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontWeight: "600" }}>{week.goals.every((g) => g.hit) ? "All three goals hit" : "This week"}</Text>
          <Text variant="caption" style={{ color: t.muted2 }}>
            {week.run.current >= 2 ? `${week.run.current} goal weeks in a row${week.run.rest ? ", rest week saved" : ""}` : "Rest days don't count against you"}
          </Text>
        </View>
        <Button small title="Goals" variant="ghost" onPress={() => router.push("/goals" as Href)} />
        {simple ? null : <IconButton icon="share" label="Share your week" onPress={() => router.push(shareHref({ kind: "streaks" }))} />}
      </View>
      <GoalRows week={week} />
      {simple || week.hasBudget ? null : (
        <Pressable accessibilityRole="link" onPress={() => router.navigate({ pathname: "/progress", params: { tab: "goal" } } as unknown as Href)}>
          <Text variant="caption" style={{ color: t.muted2 }}>
            <Text variant="caption" style={{ textDecorationLine: "underline" }}>
              Set a calorie goal
            </Text>{" "}
            to start counting budget days.
          </Text>
        </Pressable>
      )}
      {simple ? null : (
      <Pressable accessibilityRole="button" onPress={() => router.navigate(challengeHref)} style={line}>
        <View style={{ width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: c.hit ? t.accent : tones.track }}>
          {c.hit ? <Icon name="check" size={20} color={t.onAccent} /> : <Text style={{ fontSize: 14, fontWeight: "700", fontVariant: ["tabular-nums"] }}>{`${c.done}/${c.target}`}</Text>}
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 14, fontWeight: "500" }}>Challenge: {c.title}</Text>
          <Text variant="caption" style={{ color: t.muted2 }}>
            {c.hit ? "Done." : `${c.text}.`} {week.points} points{week.rank ? `, ${place(week.rank.place)} of ${week.rank.of} friends` : ""}
          </Text>
        </View>
        <Icon name="chevronRight" size={16} color={t.muted2} />
      </Pressable>
      )}
      {!simple && next && week.next ? (
        <Pressable accessibilityRole="button" onPress={() => router.push("/badges" as Href)} style={line}>
          <BadgeArt badge={next} earned={false} size={44} />
          <View style={{ flex: 1, gap: 6 }}>
            <View style={{ flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: 8 }}>
              <Text numberOfLines={1} style={{ flexShrink: 1, fontSize: 14, fontWeight: "500" }}>
                Next badge: {next.title}
              </Text>
              <Text variant="caption" style={{ color: t.muted2, fontVariant: ["tabular-nums"] }}>
                {week.next.have} of {next.value} {BADGE_FAMILIES.find((f) => f.key === next.family)?.unit}
              </Text>
            </View>
            <Bar have={week.next.have} of={next.value} />
          </View>
        </Pressable>
      ) : null}
      <Button title={active ? "Continue workout" : "Start workout"} icon={<Icon name="train" size={20} color={t.onAccent} />} onPress={onStart} />
      {active ? (
        <Text variant="caption" style={{ textAlign: "center", color: t.muted2 }}>
          {active.name} · {active.exerciseCount} exercise{active.exerciseCount === 1 ? "" : "s"} in progress
        </Text>
      ) : null}
    </Card>
  );
}
