import { WEEKLY_TARGET, addDaysStr, formatPretty, isActiveDay, isLoggedDay, startOfWeekStr, type ConsistencyResponse } from "@legymdary/shared";
import { useRouter } from "expo-router";
import { View } from "react-native";
import { shareHref } from "../share/links";
import { useTheme } from "../theme";
import { Button, Card, Icon, Text } from "../ui";

const LETTERS = ["M", "T", "W", "T", "F", "S", "S"];

function Dot({ on, future, today, label, color }: { on: boolean; future: boolean; today: boolean; label: string; color: string }) {
  const t = useTheme();
  const filled = on && !future;
  return (
    <View
      accessible
      accessibilityLabel={`${label}: ${future ? "upcoming" : on ? "done" : "not yet"}`}
      style={{
        width: 24,
        height: 24,
        borderRadius: 12,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: filled ? color : "transparent",
        borderWidth: filled ? 0 : 1,
        borderColor: today && !on ? t.muted : t.controlBorder,
        borderStyle: future ? "dashed" : "solid",
      }}
    >
      {filled ? <Icon name="check" size={13} color="#191919" /> : null}
    </View>
  );
}

/** This week's exercise and food days, both streaks and the start button. Mirrors the web StreaksCard. */
export function ConsistencyCard({
  data,
  today,
  active,
  onStart,
}: {
  data: ConsistencyResponse;
  today: string;
  active?: { name: string; exerciseCount: number } | null;
  onStart: () => void;
}) {
  const t = useTheme();
  const router = useRouter();
  const byDate = new Map(data.days.map((d) => [d.date, d]));
  const start = startOfWeekStr(today);
  const week = Array.from({ length: 7 }, (_, i) => {
    const date = addDaysStr(start, i);
    return { date, active: isActiveDay(byDate.get(date)), logged: isLoggedDay(byDate.get(date)), future: date > today };
  });
  const { weekStreak: ws, foodStreak: fs } = data;
  const left = Math.max(0, WEEKLY_TARGET - ws.thisWeek);
  const row = (title: string, key: "active" | "logged", color: string) => (
    <View style={{ flexDirection: "row", alignItems: "center" }}>
      <Text style={{ width: 62, fontSize: 12, color: t.muted }}>{title}</Text>
      <View style={{ flex: 1, flexDirection: "row", justifyContent: "space-between" }}>
        {week.map((d) => (
          <Dot key={d.date} on={d[key]} future={d.future} today={d.date === today} label={`${title} ${formatPretty(d.date)}`} color={color} />
        ))}
      </View>
    </View>
  );
  const chip = (emoji: string, n: number, text: string) => (
    <View style={{ borderRadius: 999, backgroundColor: t.dark ? "rgba(255,255,255,0.06)" : "rgba(25,25,25,0.06)", paddingHorizontal: 10, paddingVertical: 4 }}>
      <Text variant="caption" tone="muted">
        {emoji} <Text variant="caption" style={{ fontWeight: "700" }}>{n}</Text> {text}
      </Text>
    </View>
  );
  return (
    <Card style={{ gap: 14 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" }}>
        <Text style={{ fontWeight: "600" }}>This week</Text>
        <Text style={{ fontSize: 14 }} tone={left === 0 ? "good" : "muted"}>
          {left === 0 ? `✓ ${ws.thisWeek} workouts, goal hit` : `${ws.thisWeek} of ${WEEKLY_TARGET} workouts`}
        </Text>
      </View>
      <View style={{ gap: 10 }}>
        <View style={{ flexDirection: "row" }}>
          <View style={{ width: 62 }} />
          <View style={{ flex: 1, flexDirection: "row", justifyContent: "space-between" }}>
            {week.map((d, i) => (
              <Text key={d.date} style={{ width: 24, textAlign: "center", fontSize: 11, color: d.date === today ? t.text : t.muted2, fontWeight: d.date === today ? "700" : "400" }}>
                {LETTERS[i]}
              </Text>
            ))}
          </View>
        </View>
        {row("Exercise", "active", "#2dd4bf")}
        {row("Food", "logged", "#38bdf8")}
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {chip("🔥", ws.current, `week${ws.current === 1 ? "" : "s"} training streak`)}
        {chip("🥗", fs.current, `day${fs.current === 1 ? "" : "s"} logging food`)}
      </View>
      <Button small title="Share streaks" variant="secondary" icon={<Icon name="share" size={16} color={t.text} />} onPress={() => router.push(shareHref({ kind: "streaks" }))} />
      <Button title={active ? "Continue workout" : "Start workout"} icon={<Icon name="train" size={20} color={t.onAccent} />} onPress={onStart} />
      {active ? (
        <Text variant="caption" style={{ textAlign: "center", color: t.muted2 }}>
          {active.name} · {active.exerciseCount} exercise{active.exerciseCount === 1 ? "" : "s"} in progress
        </Text>
      ) : null}
    </Card>
  );
}
