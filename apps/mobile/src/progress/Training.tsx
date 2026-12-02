import { addDaysStr, daysBetween, formatMedium, formatShort, kg, type TrendsResponse } from "@legymdary/shared";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { deviceToday } from "../api/hooks";
import { useTheme } from "../theme";
import { BarChart, Card, EmptyState, Icon, LineChart, Sheet, SubTabs, Text } from "../ui";
import { useChartColors } from "./chartColors";

const titleCase = (s: string) => s.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

function Empty({ children }: { children: string }) {
  const t = useTheme();
  return (
    <View style={{ borderWidth: 1, borderStyle: "dashed", borderColor: t.border, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 36 }}>
      <Text style={{ textAlign: "center", fontSize: 14, color: t.muted2 }}>{children}</Text>
    </View>
  );
}

/** "This week vs last week" (web WeeklyCheckin). The numbers and tips come from the server. */
export function WeekCompare({ data }: { data: TrendsResponse["checkin"] }) {
  const t = useTheme();
  const c = useChartColors();
  const label = { fontSize: 11, textTransform: "uppercase", letterSpacing: 0.4, color: t.muted2 } as const;
  return (
    <Card style={{ gap: 16 }}>
      <View style={{ flexDirection: "row", gap: 12 }}>
        {data.metrics.map((m) => (
          <View key={m.label} accessible style={{ flex: 1 }}>
            <Text style={label}>{m.label}</Text>
            <Text numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 20, fontWeight: "600", fontVariant: ["tabular-nums"], marginTop: 2 }}>
              {m.value}
            </Text>
            <Text style={{ fontSize: 11, color: m.trend === "up" ? c.emerald : t.muted2 }}>{m.change}</Text>
            {m.note ? <Text style={{ fontSize: 11, color: t.muted2 }}>{m.note}</Text> : null}
          </View>
        ))}
      </View>
      <View style={{ flexDirection: "row", gap: 12, borderTopWidth: 1, borderTopColor: t.border, paddingTop: 12 }}>
        {data.small.map((m) => (
          <View key={m.label} accessible style={{ flex: 1 }}>
            <Text style={label}>{m.label}</Text>
            <Text numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 16, fontWeight: "600", fontVariant: ["tabular-nums"], marginTop: 2 }}>
              {m.value}
            </Text>
            <Text style={{ fontSize: 11, color: t.muted2 }}>{m.sub}</Text>
          </View>
        ))}
      </View>
      {data.tips.length ? (
        <View style={{ gap: 4 }}>
          {data.tips.map((tip) => (
            <Text key={tip} style={{ fontSize: 12, color: t.muted2 }}>
              • {tip}
            </Text>
          ))}
        </View>
      ) : null}
    </Card>
  );
}

/** Gym sessions logged here plus synced watch / phone activities, per week. */
export function WeeklyTraining({ data }: { data: TrendsResponse["training"] }) {
  const t = useTheme();
  const c = useChartColors();
  const [metric, setMetric] = useState<"minutes" | "sessions">("minutes");
  const { weeks, types } = data;
  if (weeks.every((w) => w.gymSessions + w.garminSessions === 0)) {
    return (
      <Card>
        <Empty>Log a workout or connect a watch to see your weekly training.</Empty>
      </Card>
    );
  }
  const minutes = metric === "minutes";
  const last4 = weeks.slice(-4);
  const avgMin = Math.round(last4.reduce((a, w) => a + w.gymMin + w.garminMin, 0) / last4.length);
  const avgSessions = Math.round((last4.reduce((a, w) => a + w.gymSessions + w.garminSessions, 0) / last4.length) * 10) / 10;
  const bold = { fontWeight: "700", fontSize: 12, color: t.text } as const;

  return (
    <Card style={{ gap: 16 }}>
      <View style={{ gap: 8 }}>
        <Text style={{ fontSize: 12, color: t.muted }}>
          Last 4 weeks: <Text style={bold}>{avgSessions}</Text> sessions ·{" "}
          <Text style={bold}>
            {Math.floor(avgMin / 60)}h {avgMin % 60}m
          </Text>{" "}
          a week
        </Text>
        <View style={{ flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
          {[
            ["Gym (logged here)", c.gym],
            ["Synced", c.synced],
          ].map(([name, color]) => (
            <View key={name} style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
              <View style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: color }} />
              <Text style={{ fontSize: 11, color: t.muted }}>{name}</Text>
            </View>
          ))}
          <View style={{ marginLeft: "auto" }}>
            <SubTabs
              compact
              tabs={[
                { value: "minutes", label: "Minutes" },
                { value: "sessions", label: "Sessions" },
              ]}
              value={metric}
              onChange={setMetric}
            />
          </View>
        </View>
      </View>
      <BarChart
        data={weeks.map((w) => ({ key: w.week, values: minutes ? [w.gymMin, w.garminMin] : [w.gymSessions, w.garminSessions] }))}
        colors={[c.gym, c.synced]}
        xLabel={formatShort}
        readout={(d) => `Week of ${formatShort(d.key)}: gym ${d.values[0]}${minutes ? " min" : ""}, synced ${d.values[1]}${minutes ? " min" : ""}`}
      />
      {types.length ? (
        <View>
          <Text style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: 0.4, color: t.muted2, marginBottom: 4 }}>Synced activities · last 90 days</Text>
          {types.slice(0, 6).map((x, i) => (
            <View key={x.type} accessible style={{ flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: 12, paddingVertical: 7, borderTopWidth: i ? 1 : 0, borderTopColor: t.border }}>
              <Text style={{ fontSize: 14, flexShrink: 1 }}>
                {titleCase(x.type)} <Text style={{ fontSize: 12, color: t.muted2 }}>× {x.count}</Text>
              </Text>
              <Text style={{ fontSize: 12, color: t.muted, fontVariant: ["tabular-nums"] }}>
                {Math.floor(x.minutes / 60)}h {x.minutes % 60}m{x.km > 0 ? ` · ${x.km} km` : ""} · {x.kcal.toLocaleString("en-US")} kcal
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </Card>
  );
}

export function GymVolume({ data }: { data: TrendsResponse["volume"] }) {
  const t = useTheme();
  const c = useChartColors();
  return (
    <Card>
      <Text style={{ fontSize: 12, color: t.muted2 }}>Sets per week, from your logged workouts</Text>
      {data.every((w) => w.sets === 0) ? (
        <Empty>Log workouts to see your weekly sets.</Empty>
      ) : (
        <BarChart data={data.map((w) => ({ key: w.week, values: [w.sets] }))} colors={[c.bar]} xLabel={formatShort} readout={(d) => `Week of ${formatShort(d.key)}: ${d.values[0]} sets`} />
      )}
    </Card>
  );
}

const METRICS = [
  { value: "topWeight", label: "Top set" },
  { value: "volume", label: "Volume" },
  { value: "bestE1rm", label: "Est 1RM" },
] as const;
type Metric = (typeof METRICS)[number]["value"];
const RANGES = [
  { value: "30", label: "30d" },
  { value: "90", label: "90d" },
  { value: "0", label: "All" },
];

/** One exercise over time. The web's dropdown is a sheet here. */
export function ExerciseProgress({ exercises }: { exercises: TrendsResponse["exercises"] }) {
  const t = useTheme();
  const [id, setId] = useState<number | null>(null);
  const [metric, setMetric] = useState<Metric>("topWeight");
  const [range, setRange] = useState("90");
  const [picking, setPicking] = useState(false);
  if (!exercises.length) return <EmptyState icon="progress" title="No exercise history yet" description="Log a few workouts and your per-exercise progress will appear here." />;

  const exercise = exercises.find((e) => e.id === id) ?? exercises[0];
  const min = Number(range) > 0 ? addDaysStr(deviceToday(), -Number(range)) : "0000-00-00";
  const points = exercise.points.filter((p) => p.date >= min).map((p) => ({ date: p.date, value: Math.round(p[metric] * 10) / 10 }));
  const first = points[0]?.date;
  const label = METRICS.find((m) => m.value === metric)!.label;

  return (
    <Card>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Exercise: ${exercise.name}. Change`}
        onPress={() => setPicking(true)}
        style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, minHeight: 44, borderRadius: 12, borderWidth: 1, borderColor: t.controlBorder, paddingHorizontal: 12 }}
      >
        <Text numberOfLines={1} style={{ flex: 1, fontSize: 14, fontWeight: "500" }}>
          {exercise.name}
        </Text>
        <View style={{ transform: [{ rotate: "90deg" }] }}>
          <Icon name="chevronRight" size={18} color={t.muted} />
        </View>
      </Pressable>
      <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: 8 }}>
        <SubTabs compact tabs={[...METRICS]} value={metric} onChange={setMetric} />
        <SubTabs compact tabs={RANGES} value={range} onChange={setRange} />
      </View>
      {points.length === 0 ? (
        <Empty>No data in this range.</Empty>
      ) : (
        <>
          <LineChart
            // A new series: drop any point picked on the old one.
            key={`${exercise.id}-${metric}-${range}`}
            points={points.map((p) => ({ x: daysBetween(first!, p.date), y: p.value }))}
            unit=" kg"
            xLabel={(x) => formatMedium(addDaysStr(first!, x))}
            accessibilityLabel={`${exercise.name} ${label} chart, latest ${kg(points[points.length - 1].value)} kg`}
          />
          <Text variant="caption" tone="muted">
            {formatMedium(first!)} to {formatMedium(points[points.length - 1].date)}
          </Text>
        </>
      )}
      <Sheet visible={picking} title="Exercise" onClose={() => setPicking(false)}>
        <View>
          {exercises.map((e) => (
            <Pressable
              key={e.id}
              accessibilityRole="button"
              accessibilityState={{ selected: e.id === exercise.id }}
              onPress={() => {
                setId(e.id);
                setPicking(false);
              }}
              style={{ minHeight: 48, flexDirection: "row", alignItems: "center", gap: 8 }}
            >
              <Text style={{ flex: 1, fontWeight: e.id === exercise.id ? "600" : "400" }}>{e.name}</Text>
              {e.id === exercise.id ? <Icon name="check" size={18} color={t.text} /> : null}
            </Pressable>
          ))}
        </View>
      </Sheet>
    </Card>
  );
}
