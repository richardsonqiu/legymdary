import { formatPretty, kg, type ProgressChartsResponse } from "@legymdary/shared";
import { useMemo, useState } from "react";
import { View } from "react-native";
import { BarChart, Card, EmptyState, LineChart, Segmented, Text, useTones } from "../ui";

/** The web Progress page charts (components/charts/*, WeeklyCheckin) for the phone. */

const short = (week: string) => {
  const d = new Date(`${week}T12:00:00`);
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
};
const TYPE_NAMES: Record<string, string> = { strength_training: "Strength", running: "Running", cycling: "Cycling", walking: "Walking", hiking: "Hiking", lap_swimming: "Swimming", indoor_cycling: "Indoor cycling", hiit: "HIIT", yoga: "Yoga" };
const typeName = (t: string) => TYPE_NAMES[t] ?? t.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());

function Delta({ now, before, unit = "", digits = 0 }: { now: number | null; before: number | null; unit?: string; digits?: number }) {
  if (now == null || before == null) return null;
  const d = now - before;
  if (Math.abs(d) < 10 ** -digits / 2) return <Text variant="caption" tone="muted">same</Text>;
  return (
    <Text variant="caption" tone={d > 0 ? "good" : "muted"}>
      {d > 0 ? "+" : "−"}
      {Math.abs(d).toFixed(digits)}
      {unit}
    </Text>
  );
}

function Row({ label, now, before, unit, digits }: { label: string; now: number | null; before: number | null; unit?: string; digits?: number }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "baseline", gap: 8, paddingVertical: 4 }}>
      <Text variant="body" tone="muted" style={{ flex: 1 }}>
        {label}
      </Text>
      <Text variant="number">{now == null ? "–" : `${now.toLocaleString("en-US", { maximumFractionDigits: digits ?? 0 })}${unit ?? ""}`}</Text>
      <View style={{ width: 64, alignItems: "flex-end" }}>
        <Delta now={now} before={before} unit={unit} digits={digits} />
      </View>
    </View>
  );
}

/** This week (Monday to today) against the whole of last week. */
export function WeekVsLast({ c }: { c: ProgressChartsResponse["checkin"] }) {
  const a = c.thisWeek;
  const b = c.lastWeek;
  return (
    <Card style={{ gap: 0 }}>
      <Text variant="caption" tone="muted" style={{ marginBottom: 4 }}>
        Since {formatPretty(c.weekStart)}, against last week
      </Text>
      <Row label="Gym workouts" now={a.workouts} before={b.workouts} />
      <Row label="Working sets" now={a.sets} before={b.sets} />
      <Row label="Volume" now={Math.round(a.volume)} before={Math.round(b.volume)} unit=" kg" />
      <Row label="Watch activities" now={a.activities} before={b.activities} />
      <Row label="Days with food logged" now={a.daysLogged} before={b.daysLogged} />
      <Row label="Average calories" now={a.avgCalories != null ? Math.round(a.avgCalories) : null} before={b.avgCalories != null ? Math.round(b.avgCalories) : null} />
      <Row label="Average protein" now={a.avgProtein != null ? Math.round(a.avgProtein) : null} before={b.avgProtein != null ? Math.round(b.avgProtein) : null} unit=" g" />
      <Row label="Weight" now={c.weightNow} before={c.weightWeekAgo} unit=" kg" digits={1} />
    </Card>
  );
}

/** Gym sessions logged here plus watch activities, per week; and the last 90 days by type. */
export function WeeklyTraining({ t }: { t: ProgressChartsResponse["training"] }) {
  const tones = useTones();
  const [mode, setMode] = useState<"min" | "sessions">("min");
  if (!t.weeks.some((w) => w.gymSessions || w.garminSessions)) {
    return <EmptyState icon="train" title="No training yet" description="Logged workouts and synced watch activities show here by week." />;
  }
  const bars = t.weeks.map((w) => ({ label: short(w.week), values: mode === "min" ? [w.gymMin, w.garminMin] : [w.gymSessions, w.garminSessions] }));
  return (
    <Card>
      <Segmented
        value={mode}
        onChange={setMode}
        options={[
          { value: "min", label: "Minutes" },
          { value: "sessions", label: "Sessions" },
        ]}
      />
      <BarChart bars={bars} colors={[tones.good, tones.info]} names={["gym", "watch"]} unit={mode === "min" ? " min" : ""} />
      {t.types.length ? (
        <View style={{ gap: 2 }}>
          <Text variant="caption" tone="muted" style={{ textTransform: "uppercase", letterSpacing: 0.6, marginTop: 4 }}>
            Watch activities · last 90 days
          </Text>
          {t.types.map((x) => (
            <View key={x.type} style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 3 }}>
              <Text variant="body">{typeName(x.type)}</Text>
              <Text variant="caption" tone="muted">
                {[`${x.count}×`, `${Math.floor(x.minutes / 60)} h ${Math.round(x.minutes % 60)} min`, x.km ? `${x.km.toFixed(1)} km` : null, x.kcal ? `${Math.round(x.kcal)} kcal` : null].filter(Boolean).join(" · ")}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </Card>
  );
}

/** Working sets per week from logged workouts. */
export function GymVolume({ weeks }: { weeks: ProgressChartsResponse["weeklyVolume"] }) {
  const tones = useTones();
  return (
    <Card>
      <Text variant="caption" tone="muted">
        Sets per week, from your logged workouts
      </Text>
      <BarChart bars={weeks.map((w) => ({ label: short(w.week), values: [w.sets] }))} colors={[tones.good]} unit=" sets" height={150} />
    </Card>
  );
}

const METRICS = [
  { value: "bestE1rm", label: "Est. 1RM" },
  { value: "topWeight", label: "Top weight" },
  { value: "volume", label: "Volume" },
] as const;
type Metric = (typeof METRICS)[number]["value"];

/** One exercise over time: best estimated 1RM, heaviest set or volume per session. */
export function ExerciseProgress({ p }: { p: ProgressChartsResponse["exerciseProgress"] }) {
  const [id, setId] = useState<number | null>(p.exercises[0]?.id ?? null);
  const [metric, setMetric] = useState<Metric>("bestE1rm");
  const current = id != null && p.exercises.some((e) => e.id === id) ? id : (p.exercises[0]?.id ?? null);
  const points = useMemo(() => (current == null ? [] : (p.byExercise[String(current)] ?? []).map((pt) => ({ x: new Date(`${pt.date}T12:00:00`).getTime(), y: pt[metric] }))), [p, current, metric]);
  if (!p.exercises.length) return <EmptyState icon="train" title="No sessions yet" description="Log a workout and each exercise gets its own chart." />;
  return (
    <Card>
      <Segmented value={String(current)} onChange={(v) => setId(Number(v))} options={p.exercises.slice(0, 12).map((e) => ({ value: String(e.id), label: e.name }))} />
      <Segmented value={metric} onChange={setMetric} options={METRICS.map((m) => ({ value: m.value, label: m.label }))} />
      {points.length ? (
        <LineChart points={points} unit=" kg" xLabel={(x) => formatPretty(new Date(x).toISOString().slice(0, 10))} accessibilityLabel={`${METRICS.find((m) => m.value === metric)?.label} over time`} />
      ) : (
        <Text variant="body" tone="muted">
          No sessions for this exercise yet.
        </Text>
      )}
      {points.length === 1 ? (
        <Text variant="caption" tone="muted">
          One session so far ({kg(points[0].y)} kg). The line appears after the next one.
        </Text>
      ) : null}
    </Card>
  );
}
