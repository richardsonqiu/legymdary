import { formatMedium, type InsightsResponse } from "@legymdary/shared";
import { useRouter, type Href } from "expo-router";
import { Pressable, View } from "react-native";
import { Card, LevelBar, Text, useTones } from "../ui";
import { Stat, StatRow, WeekBars } from "./Stat";

const n0 = (v: number) => Math.round(v).toLocaleString("en-US");
const signed = (v: number | null, unit: string) => (v == null ? null : `${v > 0 ? "+" : ""}${v} ${unit}`);

/** Body Battery: how well last night recharged you, and how the day drained it (the web's BodyBatteryCard). */
export function BodyBatteryCard({ b }: { b: NonNullable<InsightsResponse["bodyBattery"]> }) {
  const tones = useTones();
  const wake = b.wake;
  const color = wake == null ? undefined : wake >= 70 ? tones.good : wake < 40 ? tones.warn : undefined;
  const have = b.week.filter((v) => v != null).length;
  const diff = b.usualWake != null && wake != null ? Math.round(wake - b.usualWake) : null;
  return (
    <Card style={{ gap: 16 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", gap: 12 }}>
        <View>
          <Text variant="caption" tone="muted" style={{ textTransform: "uppercase", letterSpacing: 0.6 }}>
            At wake
          </Text>
          <View style={{ flexDirection: "row", alignItems: "baseline", gap: 4 }}>
            <Text maxFontSizeMultiplier={1.2} style={{ fontSize: 40, fontWeight: "600", fontVariant: ["tabular-nums"], ...(color ? { color } : null) }}>
              {wake ?? "-"}
            </Text>
            <Text tone="muted">/ 100</Text>
          </View>
        </View>
        {diff != null ? (
          <View style={{ alignItems: "flex-end" }}>
            <Text variant="caption" tone="muted">
              Usual {b.usualWake}
            </Text>
            <Text variant="label" style={{ color: diff >= 0 ? tones.good : tones.warn }}>
              {diff >= 0 ? "+" : "-"}
              {Math.abs(diff)} vs usual
            </Text>
          </View>
        ) : null}
      </View>
      {wake != null ? <LevelBar value={wake} /> : null}
      <StatRow>
        <Stat label="Charged overnight" value={b.charged != null ? `+${b.charged}` : "-"} />
        <Stat label="Drained yesterday" value={b.drainedYesterday != null ? `-${b.drainedYesterday}` : "-"} />
        <Stat label="Yesterday's range" value={b.lowYesterday != null && b.highYesterday != null ? `${b.lowYesterday} to ${b.highYesterday}` : "-"} />
      </StatRow>
      {have >= 3 ? (
        <View style={{ gap: 6 }}>
          <Text variant="caption" tone="muted" style={{ textTransform: "uppercase", letterSpacing: 0.6 }}>
            Wake level, last 7 days
          </Text>
          <WeekBars items={b.week.map((v, i) => ({ key: String(i), value: v }))} color={(v) => (v >= 70 ? tones.good : v >= 40 ? tones.info : tones.warn)} />
        </View>
      ) : null}
    </Card>
  );
}

/** Yesterday: strain, load, steps, what you did and what you ate (the web's YesterdayCard). */
export function YesterdayCard({ d }: { d: InsightsResponse }) {
  const router = useRouter();
  const y = d.yesterday;
  const ratio = d.load?.ratio ?? null;
  const list = y.activityList ?? [];
  const e = d.energy7d;
  return (
    <Card>
      <StatRow>
        <Stat label="Strain" value={String(Math.round(y.strain))} sub="of 21" />
        <Stat label="Load ratio" value={ratio != null ? String(ratio) : "-"} sub={ratio == null ? "needs 3 weeks" : ratio > 1.5 ? "spike" : ratio < 0.8 ? "low" : "balanced"} tone={ratio == null ? null : ratio > 1.5 ? "bad" : ratio >= 0.8 && ratio <= 1.3 ? "good" : null} />
        <Stat label="Steps" value={y.steps != null ? n0(y.steps) : "-"} />
      </StatRow>
      {list.length > 0 || y.strengthSets > 0 ? (
        <View style={{ gap: 6 }}>
          {list.map((a, i) => (
            <Pressable
              key={`${a.id ?? a.name}-${i}`}
              accessibilityRole={a.id ? "button" : undefined}
              disabled={!a.id}
              onPress={() => a.id && router.push(`/train/activity/${a.id}` as Href)}
              style={{ minHeight: 36, flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 12 }}
            >
              <Text numberOfLines={1} style={{ flex: 1 }}>
                {a.name}
                {a.id ? " ›" : ""}
              </Text>
              <Text variant="caption" tone="muted" style={{ flexShrink: 0 }}>
                {a.min} min{a.load != null ? ` · load ${a.load}` : ""}
                {a.kcal != null ? ` · ${Math.round(a.kcal)} kcal` : ""}
              </Text>
            </Pressable>
          ))}
          {y.strengthSets > 0 ? (
            <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 12 }}>
              <Text style={{ flex: 1 }}>Strength (logged here)</Text>
              <Text variant="caption" tone="muted">
                {y.strengthSets} sets{y.strengthVolumeKg != null ? ` · ${n0(y.strengthVolumeKg)} kg` : ""}
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}
      <StatRow>
        <Stat label="Eaten" value={y.meals ? n0(y.eatenKcal) : "-"} sub={y.fullyLogged ? null : y.meals ? "partly logged" : "not logged"} />
        <Stat label="Burned" value={y.burnedKcal != null ? n0(y.burnedKcal) : "-"} sub={y.netKcal != null ? `net ${y.netKcal > 0 ? "+" : ""}${n0(y.netKcal)}` : null} />
        <Stat label="Protein" value={y.meals ? `${y.protein} g` : "-"} sub={y.meals ? `${y.carbs} carbs, ${y.fat} fat` : null} />
      </StatRow>
      {e.avgNetKcal != null ? (
        <Text variant="caption" tone="muted">
          Last {e.fullyLoggedDays} logged days: {e.avgNetKcal > 0 ? "+" : ""}
          {Math.round(e.avgNetKcal)} kcal a day{e.impliedKgPerWeek != null ? `, about ${e.impliedKgPerWeek} kg a week` : ""}.
        </Text>
      ) : null}
    </Card>
  );
}

/** Latest body scan and what changed since the one before (the web's BodyCompositionCard). */
export function BodyCompositionCard({ b }: { b: NonNullable<InsightsResponse["bodyComposition"]> }) {
  const sp = b.sincePrevious;
  return (
    <Card>
      <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}>
        <Text variant="caption" tone="muted">
          Latest scan {formatMedium(b.date)}
        </Text>
        <Text variant="caption" tone="muted">
          {b.daysAgo === 0 ? "today" : `${b.daysAgo} days ago`}
        </Text>
      </View>
      <StatRow>
        <Stat label="Muscle" value={b.skeletalMuscleKg != null ? `${b.skeletalMuscleKg} kg` : "-"} sub={sp ? signed(sp.muscleKg, "kg") : null} tone={sp?.muscleKg == null ? null : sp.muscleKg >= 0 ? "good" : "bad"} />
        <Stat label="Fat mass" value={b.fatMassKg != null ? `${b.fatMassKg} kg` : "-"} sub={sp ? signed(sp.fatKg, "kg") : null} tone={sp?.fatKg == null ? null : sp.fatKg <= 0 ? "good" : "bad"} />
        <Stat label="Body fat" value={b.bodyFatPct != null ? `${b.bodyFatPct}%` : "-"} sub={b.visceralFatLevel != null ? `visceral ${b.visceralFatLevel}` : null} />
      </StatRow>
      {sp?.verdict ? (
        <Text>
          {sp.verdict} over {sp.days} days.
        </Text>
      ) : null}
      {b.segmental?.advice ? (
        <Text variant="caption" tone="warn">
          {b.segmental.advice.charAt(0).toUpperCase() + b.segmental.advice.slice(1)}.
        </Text>
      ) : null}
    </Card>
  );
}
