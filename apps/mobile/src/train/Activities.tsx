import { formatShort, splitWalks, type ActivityDto, type ActivityGroup } from "@legymdary/shared";
import { useRouter } from "expo-router";
import { useState, type ReactNode } from "react";
import { Pressable, View } from "react-native";
import { useActivities } from "../api/hooks";
import { useTheme } from "../theme";
import { Button, EmptyState, Icon, QueryBoundary, Section, SkeletonRows, Text } from "../ui";

const SOURCE: Record<string, string> = { apple: "Apple Health", health_connect: "Health Connect", garmin: "Garmin", oura: "Oura" };

/** "29 Nov · 55m · 8 km · 140 bpm · Garmin", as on the web's activity rows. */
function line(a: Omit<ActivityDto, "name" | "type" | "activityId" | "startTimeLocal" | "calories">, when = formatShort(a.date)): string {
  const parts = [when];
  if (a.durationSec) {
    const m = Math.round(a.durationSec / 60);
    parts.push(m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`);
  }
  if (a.distanceM) parts.push(`${Math.round(a.distanceM / 100) / 10} km`);
  if (a.avgHr) parts.push(`${Math.round(a.avgHr)} bpm`);
  parts.push(SOURCE[a.source] ?? a.source);
  return parts.join(" · ");
}

export function ActivityRow({ a, when }: { a: ActivityDto; /** Instead of the date. */ when?: string }) {
  const t = useTheme();
  const router = useRouter();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${a.name}, ${line(a, when)}`} onPress={() => router.push({ pathname: "/train/activity/[id]", params: { id: a.activityId } })} style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1, flexDirection: "row", alignItems: "center", gap: 12, borderWidth: 1, borderColor: t.border, backgroundColor: t.card, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 12 })}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ fontSize: 14, fontWeight: "500" }} numberOfLines={1}>
          {a.name}
        </Text>
        <Text variant="caption" tone="muted" numberOfLines={1}>
          {line(a, when)}
        </Text>
      </View>
      {a.calories ? (
        <Text style={{ fontSize: 14, fontWeight: "600", fontVariant: ["tabular-nums"] }}>
          {Math.round(a.calories)}
          <Text style={{ fontSize: 11, color: t.muted2 }}> kcal</Text>
        </Text>
      ) : null}
    </Pressable>
  );
}

/** A row that opens to the ones it adds up. */
function Fold({ title, sub, kcal, children }: { title: string; sub: string; kcal: number | null; children: ReactNode }) {
  const t = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <View style={{ gap: 8 }}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${title}, ${sub}`} accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)} style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1, flexDirection: "row", alignItems: "center", gap: 12, borderWidth: 1, borderColor: t.border, backgroundColor: t.card, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 12 })}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={{ fontSize: 14, fontWeight: "500" }} numberOfLines={1}>
            {title}
          </Text>
          <Text variant="caption" tone="muted" numberOfLines={1}>
            {sub}
          </Text>
        </View>
        {kcal ? (
          <Text style={{ fontSize: 14, fontWeight: "600", fontVariant: ["tabular-nums"] }}>
            {Math.round(kcal)}
            <Text style={{ fontSize: 11, color: t.muted2 }}> kcal</Text>
          </Text>
        ) : null}
        <Icon name={open ? "chevronUp" : "chevronDown"} size={16} color={t.muted2} />
      </Pressable>
      {open ? <View style={{ gap: 8, marginLeft: 16 }}>{children}</View> : null}
    </View>
  );
}

/** One session, or a day's walks as one row that opens. */
export function ActivityGroupRow({ g }: { g: ActivityGroup<ActivityDto> }) {
  if (g.items.length === 1) return <ActivityRow a={g.items[0]} />;
  return (
    <Fold title={g.title} sub={line({ ...g, avgHr: null, source: g.items[0].source })} kcal={g.calories}>
      {g.items.map((a) => (
        <ActivityRow key={a.activityId} a={a} when={a.startTimeLocal?.slice(11, 16) || undefined} />
      ))}
    </Fold>
  );
}

const SHOWN = 8;

/** Workouts from Apple Health, Health Connect or Garmin in the last 30 days, then walks, a row a week. */
export function Activities({ source, title = "Activities" }: { source?: string; title?: string } = {}) {
  const [all, setAll] = useState(false);
  const q = useActivities(30);
  const { workouts: list, walks } = splitWalks((q.data?.activities ?? []).filter((a) => !source || a.source === source));
  return (
    <Section title={title}>
      {q.loading ? (
        <SkeletonRows count={2} />
      ) : (
        <QueryBoundary loading={false} error={q.error} hasData={q.hasData} onRetry={() => void q.refresh()}>
          {list.length + walks.length === 0 ? (
            <EmptyState icon="train" title="No synced workouts" description="Runs, rides and other workouts from Garmin or your phone's health app show here after a sync." />
          ) : (
            (all ? list : list.slice(0, SHOWN)).map((g) => <ActivityGroupRow key={g.key} g={g} />)
          )}
          {!all && list.length > SHOWN ? <Button title={`Show ${list.length - SHOWN} older`} variant="secondary" onPress={() => setAll(true)} /> : null}
          {walks.length ? (
            <Text tone="muted" accessibilityRole="header" style={{ fontSize: 14, fontWeight: "500", marginTop: 8 }}>
              Walks
            </Text>
          ) : null}
          {walks.map((w) => (
            <Fold key={w.key} title={w.title} sub={line({ ...w, date: w.from, avgHr: null, source: w.days[0].items[0].source }, `Week of ${formatShort(w.from)}`)} kcal={w.calories}>
              {w.days.map((g) => (
                <ActivityGroupRow key={g.key} g={g} />
              ))}
            </Fold>
          ))}
        </QueryBoundary>
      )}
    </Section>
  );
}
