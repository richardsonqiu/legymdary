import { timelineClock, type TimelineEvent, type TimelineResponse } from "@legymdary/shared";
import { useRouter, type Href } from "expo-router";
import { Pressable, View } from "react-native";
import { useTheme } from "../theme";
import { Icon, Text, useTones, type IconName } from "../ui";

const KIND_ICON: Record<TimelineEvent["kind"], IconName> = {
  sleep: "bed",
  wake: "sun",
  meal: "food",
  skip: "x",
  workout: "train",
  activity: "flame",
  weigh: "scale",
};
const STAT_ICON: Partial<Record<TimelineEvent["stats"][number]["kind"], IconName>> = {
  duration: "clock",
  kcal: "flame",
  hr: "heart",
  sleep: "moon",
  readiness: "sun",
  sets: "train",
  weight: "scale",
};

function when(e: TimelineEvent) {
  const s = timelineClock(e.start);
  const range = e.end != null && e.end - e.start >= 1 ? `${s} - ${timelineClock(e.end)}` : s;
  return `${e.estimated ? "about " : ""}${range}${e.start < 0 ? " (night before)" : ""}`;
}

/** Where a web link goes in the app (meals open their page; the rest open the tab). */
function route(e: TimelineEvent): Href | null {
  if (e.kind === "meal" && e.href) return { pathname: "/food/meal/[id]", params: { id: e.id.replace("meal-", "") } } as Href;
  if (e.kind === "wake" || e.kind === "sleep") return "/insights";
  if (e.kind === "workout" || e.kind === "activity") return "/train";
  if (e.kind === "weigh") return "/progress";
  return null;
}

/** The day as a vertical timeline, morning to night (same as the web). */
export function TimelineList({ data, limit }: { data: TimelineResponse; limit?: number }) {
  const t = useTheme();
  const tones = useTones();
  const router = useRouter();
  const shown = limit ? data.events.slice(-limit) : data.events;
  // "Now" sits before the first event still to come, or at the end of the day so far.
  const nowIdx = data.now != null && !limit ? shown.findIndex((e) => e.start > data.now!) : -1;
  const nowAtEnd = data.now != null && !limit && nowIdx === -1;
  if (!shown.length) {
    return (
      <View style={{ borderWidth: 1, borderStyle: "dashed", borderColor: t.border, borderRadius: 24, padding: 20 }}>
        <Text tone="muted" style={{ textAlign: "center" }}>
          Nothing logged yet. Log a meal or a workout and it shows here.
        </Text>
      </View>
    );
  }
  const bandColor = (b: TimelineEvent["band"]) => (b === "limited" ? tones.warn : b === "fair" ? t.muted : t.accent);
  return (
    <View>
      <View style={{ position: "absolute", left: 21, top: 24, bottom: nowAtEnd ? 6 : 24, width: 1, backgroundColor: t.border }} />
      {shown.map((e, i) => {
        const to = route(e);
        return (
          <View key={e.id} style={{ paddingLeft: 56, paddingBottom: 16 }}>
            {i === nowIdx ? (
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 10 }}>
                <View style={{ position: "absolute", left: -40, width: 12, height: 12, borderRadius: 6, backgroundColor: t.accent }} />
                <Text style={{ fontSize: 11, fontWeight: "600", letterSpacing: 1.2, color: tones.good, textTransform: "uppercase" }}>Now · {timelineClock(data.now!)}</Text>
              </View>
            ) : null}
            <View
              style={{
                position: "absolute",
                left: 0,
                top: i === nowIdx ? 30 : 0,
                width: 44,
                height: 44,
                borderRadius: 22,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: e.kind === "meal" ? t.accent : t.dark ? "#2d2d2b" : "#e4e4de",
                borderWidth: 4,
                borderColor: t.page,
              }}
            >
              <Icon name={KIND_ICON[e.kind]} size={20} color={e.kind === "meal" ? t.onAccent : t.text} />
            </View>
            <Text variant="caption" tone="muted" style={{ paddingTop: 12, marginBottom: 6, fontVariant: ["tabular-nums"] }}>
              {when(e)}
            </Text>
            <Pressable
              disabled={!to}
              onPress={() => to && router.push(to)}
              accessibilityRole={to ? "button" : undefined}
              accessibilityLabel={`${when(e)}, ${e.title}`}
              style={({ pressed }) => ({
                borderRadius: 24,
                borderWidth: 1,
                borderStyle: e.kind === "skip" ? "dashed" : "solid",
                borderColor: t.border,
                backgroundColor: e.kind === "skip" ? "transparent" : t.card,
                paddingHorizontal: 16,
                paddingVertical: 12,
                gap: 6,
                opacity: pressed ? 0.75 : 1,
              })}
            >
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <Text numberOfLines={1} style={{ fontWeight: "600", flexShrink: 1, color: e.kind === "skip" ? t.muted : t.text }}>
                  {e.title}
                </Text>
                {e.band ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: bandColor(e.band) }} /> : null}
              </View>
              {e.subtitle ? (
                <Text variant="caption" tone="muted">
                  {e.subtitle}
                </Text>
              ) : null}
              {e.stats.length ? (
                <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 12, rowGap: 4 }}>
                  {e.stats.map((s) => (
                    <View key={`${s.kind}-${s.value}`} style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                      {STAT_ICON[s.kind] ? <Icon name={STAT_ICON[s.kind]!} size={14} color={t.muted} /> : null}
                      <Text style={{ fontSize: 14, fontVariant: ["tabular-nums"] }}>{s.value}</Text>
                    </View>
                  ))}
                </View>
              ) : null}
            </Pressable>
          </View>
        );
      })}
      {nowAtEnd ? (
        <View style={{ paddingLeft: 56, flexDirection: "row", alignItems: "center", minHeight: 12 }}>
          <View style={{ position: "absolute", left: 16, width: 12, height: 12, borderRadius: 6, backgroundColor: t.accent }} />
          <Text style={{ fontSize: 11, fontWeight: "600", letterSpacing: 1.2, color: tones.good, textTransform: "uppercase" }}>Now · {timelineClock(data.now!)}</Text>
        </View>
      ) : null}
    </View>
  );
}
