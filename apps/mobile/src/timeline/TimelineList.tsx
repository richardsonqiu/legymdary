import { timelineClock, type DayPart, type TimelineEvent, type TimelineResponse } from "@legymdary/shared";
import { useRouter, type Href } from "expo-router";
import { Pressable, View } from "react-native";
import { RECOVERY } from "../home/links";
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
  if (e.kind === "wake" || e.kind === "sleep") return RECOVERY;
  if (e.kind === "workout" || e.kind === "activity") return "/train";
  if (e.kind === "weigh") return "/progress";
  return null;
}

/** The empty-day message. */
export function TimelineEmpty() {
  const t = useTheme();
  return (
    <View style={{ borderWidth: 1, borderStyle: "dashed", borderColor: t.border, borderRadius: 24, padding: 20 }}>
      <Text tone="muted" style={{ textAlign: "center" }}>
        Nothing logged yet. Log a meal or a workout and it shows here.
      </Text>
    </View>
  );
}

/** Events with a line through their icons; `nowIdx` puts the Now marker above that event, `nowAtEnd` after the last. */
export function EventList({ events, now = null, nowIdx = -1, nowAtEnd = false }: { events: TimelineEvent[]; now?: number | null; nowIdx?: number; nowAtEnd?: boolean }) {
  const t = useTheme();
  const tones = useTones();
  const router = useRouter();
  const bandColor = (b: TimelineEvent["band"]) => (b === "limited" ? tones.warn : b === "fair" ? t.muted : t.accent);
  return (
    <View>
      <View style={{ position: "absolute", left: 21, top: 24, bottom: nowAtEnd ? 6 : 24, width: 1, backgroundColor: t.border }} />
      {events.map((e, i) => {
        const to = route(e);
        return (
          <View key={e.id} style={{ paddingLeft: 56, paddingBottom: 16 }}>
            {i === nowIdx && now != null ? (
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 10 }}>
                <View style={{ position: "absolute", left: -40, width: 12, height: 12, borderRadius: 6, backgroundColor: t.accent }} />
                <Text style={{ fontSize: 11, fontWeight: "600", letterSpacing: 1.2, color: tones.good, textTransform: "uppercase" }}>Now · {timelineClock(now)}</Text>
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
      {nowAtEnd && now != null ? (
        <View style={{ paddingLeft: 56, flexDirection: "row", alignItems: "center", minHeight: 12 }}>
          <View style={{ position: "absolute", left: 16, width: 12, height: 12, borderRadius: 6, backgroundColor: t.accent }} />
          <Text style={{ fontSize: 11, fontWeight: "600", letterSpacing: 1.2, color: tones.good, textTransform: "uppercase" }}>Now · {timelineClock(now)}</Text>
        </View>
      ) : null}
    </View>
  );
}

/** A flat list of the latest events, for the Home preview. */
export function TimelineList({ data, limit }: { data: TimelineResponse; limit?: number }) {
  if (!data.events.length) return <TimelineEmpty />;
  return <EventList events={limit ? data.events.slice(-limit) : data.events} />;
}

const PART_ICON: Record<DayPart, IconName> = { morning: "sunrise", afternoon: "sun", night: "moon" };

/** Morning / Afternoon / Night header; sticks to the top while you scroll its section, tap to fold it. */
export function SectionHeader({ part, label, count, open, onToggle }: { part: DayPart; label: string; count: number; open: boolean; onToggle: () => void }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ expanded: open }}
      accessibilityLabel={`${label}, ${count} ${count === 1 ? "item" : "items"}`}
      onPress={onToggle}
      style={{ flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: t.page, paddingVertical: 8 }}
    >
      <View style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: t.border, alignItems: "center", justifyContent: "center" }}>
        <Icon name={PART_ICON[part]} size={20} color={t.accent} />
      </View>
      <Text style={{ flex: 1, fontSize: 13, fontWeight: "600", letterSpacing: 2, textTransform: "uppercase", color: t.text }}>{label}</Text>
      <Text tone="muted" style={{ fontSize: 12, fontVariant: ["tabular-nums"] }}>
        {count}
      </Text>
      <View style={{ transform: [{ rotate: open ? "90deg" : "0deg" }] }}>
        <Icon name="chevronRight" size={16} color={t.muted} />
      </View>
    </Pressable>
  );
}
