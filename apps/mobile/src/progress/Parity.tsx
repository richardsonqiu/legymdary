import { KCAL_PER_KG, addDaysStr, formatMedium, formatShort, isFullyLogged, kg, type BodyScanDto, type PlanResponse } from "@legymdary/shared";
import { useState } from "react";
import { Linking, Pressable, View } from "react-native";
import Svg, { Circle, Line, Path } from "react-native-svg";
import { API_URL } from "../auth";
import { useBodyScans } from "../api/progress";
import { useTheme } from "../theme";
import { Button, Card, EmptyState, Text } from "../ui";
import { useChartColors } from "./chartColors";

const fmt = (n: number) => Math.round(n).toLocaleString("en-US");
const openWeb = (path: string) => void Linking.openURL(`${API_URL}${path}`);

type SeriesPoint = { date: string; eaten: number | null; burned: number | null };

/** Eaten vs burned for the last 7 days (the web's EnergyBalanceCard), from the insights series. */
export function EnergyBalanceCard({ series, today }: { series: SeriesPoint[]; today: string }) {
  const t = useTheme();
  const c = useChartColors();
  const byDate = new Map(series.map((p) => [p.date, p]));
  const week = Array.from({ length: 7 }, (_, i) => {
    const date = addDaysStr(today, i - 7);
    const p = byDate.get(date);
    return { date, eaten: p?.eaten ?? 0, burned: p?.burned ?? null };
  });
  const now = byDate.get(today);
  // shortcut: the series has no meal count, so "fully logged" is the 1000 kcal rule alone. Upgrade if the API adds counts.
  const full = week.filter((d) => d.burned != null && isFullyLogged({ date: d.date, calories: d.eaten, count: 0 }));
  const avgNet = full.length ? full.reduce((a, d) => a + d.eaten - (d.burned ?? 0), 0) / full.length : null;
  const todayNet = now && now.eaten != null && now.burned != null ? now.eaten - now.burned : null;
  const max = Math.max(1, ...week.flatMap((d) => [d.eaten, d.burned ?? 0]));
  const H = 110;
  const mini = (label: string, value: string, color?: string) => (
    <View style={{ flex: 1 }}>
      <Text numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.15} style={{ fontSize: 11, textTransform: "uppercase", color: t.muted2 }}>
        {label}
      </Text>
      <Text numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 18, fontWeight: "600", fontVariant: ["tabular-nums"], color: color ?? t.text }}>
        {value}
      </Text>
    </View>
  );
  if (!week.some((d) => d.eaten > 0 || d.burned != null) && !now) {
    return <EmptyState icon="food" title="No energy data yet" description="Log meals and connect a watch to compare calories eaten and burned." />;
  }
  return (
    <Card>
      <View style={{ flexDirection: "row", gap: 12 }}>
        {mini("Eaten today", fmt(now?.eaten ?? 0))}
        {mini("Burned so far", now?.burned != null ? fmt(now.burned) : "-")}
        {mini("Net", todayNet != null ? `${todayNet > 0 ? "+" : "−"}${fmt(Math.abs(todayNet))}` : "-", todayNet == null ? undefined : todayNet > 0 ? c.amber : c.emerald)}
      </View>
      <View accessible accessibilityRole="image" accessibilityLabel={`Eaten and burned calories, last 7 days. ${full.length} fully logged days.`} style={{ flexDirection: "row", gap: 6, height: H + 18, alignItems: "flex-end" }}>
        {week.map((d) => (
          <View key={d.date} style={{ flex: 1, alignItems: "center" }}>
            <View style={{ flexDirection: "row", gap: 2, height: H, alignItems: "flex-end" }}>
              <View style={{ width: 9, height: Math.max(2, (d.eaten / max) * H), backgroundColor: c.emeraldBar, borderTopLeftRadius: 3, borderTopRightRadius: 3 }} />
              <View style={{ width: 9, height: Math.max(2, ((d.burned ?? 0) / max) * H), backgroundColor: "#67738c", borderTopLeftRadius: 3, borderTopRightRadius: 3 }} />
            </View>
            <Text maxFontSizeMultiplier={1.1} style={{ fontSize: 10, color: t.muted2, marginTop: 4 }}>
              {formatShort(d.date).split(" ")[0]}
            </Text>
          </View>
        ))}
      </View>
      <View style={{ flexDirection: "row", gap: 16 }}>
        <Text variant="caption" style={{ color: c.emerald }}>
          ■ Eaten
        </Text>
        <Text variant="caption" style={{ color: "#67738c" }}>
          ■ Burned
        </Text>
      </View>
      {avgNet != null ? (
        <Text variant="caption" tone="muted">
          Last {full.length} fully logged day{full.length === 1 ? "" : "s"}: avg {avgNet > 0 ? "+" : "−"}
          {fmt(Math.abs(avgNet))} kcal a day,{" "}
          {Math.abs((avgNet * 7) / KCAL_PER_KG) < 0.05 ? "about maintenance." : `about ${avgNet > 0 ? "+" : "−"}${kg(Math.abs((avgNet * 7) / KCAL_PER_KG))} kg a week.`}
        </Text>
      ) : (
        <Text variant="caption" tone="muted">
          Log all your meals for a few days to see your weekly energy balance.
        </Text>
      )}
    </Card>
  );
}


/** Logged weights plus a straight line to the goal at the planned pace. Same inputs and maths as the web ProjectionChart. */
export function ProjectionChart({ weights, goalWeight, weeklyRate, direction, today, current }: { weights: { date: string; weight: number }[]; goalWeight: number | null; weeklyRate: number; direction: "lose" | "gain" | "maintain"; today: string; current: number | null }) {
  const t = useTheme();
  const [w, setW] = useState(0);
  const rows = weights.length === 0 && current != null ? [{ date: today, weight: current }] : [...weights].sort((a, b) => a.date.localeCompare(b.date));
  if (rows.length === 0) {
    return (
      <View style={{ borderWidth: 1, borderStyle: "dashed", borderColor: t.border, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 40 }}>
        <Text tone="muted" style={{ textAlign: "center", fontSize: 14 }}>
          Log your weight on the Progress tab to see your projection.
        </Text>
      </View>
    );
  }
  const latest = rows[rows.length - 1];
  // The projection starts today: an old weigh-in is carried flat to today first.
  const last = latest.date < today ? { date: today, weight: latest.weight } : latest;
  const proj: { date: string; v: number }[] = [{ date: last.date, v: last.weight }];
  if (goalWeight != null && weeklyRate > 0 && direction !== "maintain") {
    const sign = direction === "lose" ? -1 : 1;
    const weeks = Math.ceil(Math.abs(goalWeight - last.weight) / weeklyRate);
    for (let i = 1; i <= Math.min(weeks, 104); i++) {
      const v = last.weight + sign * weeklyRate * i;
      const done = sign < 0 ? v <= goalWeight : v >= goalWeight;
      proj.push({ date: addDaysStr(last.date, i * 7), v: done ? goalWeight : v });
      if (done) break;
    }
  }
  const day = (s: string) => Date.parse(`${s}T00:00:00Z`) / 86400000;
  const ys = [...rows.map((r) => r.weight), ...proj.map((p) => p.v), ...(goalWeight != null ? [goalWeight] : [])];
  const lo = Math.floor(Math.min(...ys) - 1);
  const hi = Math.ceil(Math.max(...ys) + 1);
  const x0 = day(rows[0].date);
  const x1 = Math.max(day(proj[proj.length - 1].date), day(latest.date), x0 + 1);
  const H = 200;
  const padL = 36;
  const sx = (d: string) => padL + ((day(d) - x0) / (x1 - x0)) * Math.max(1, w - padL - 8);
  const sy = (v: number) => 8 + (1 - (v - lo) / (hi - lo)) * (H - 16);
  const path = (pts: { date: string; v: number }[]) => pts.map((p, i) => `${i ? "L" : "M"}${sx(p.date).toFixed(1)} ${sy(p.v).toFixed(1)}`).join(" ");
  const actual = rows.map((r) => ({ date: r.date, v: r.weight }));
  const end = proj[proj.length - 1];
  const dates = [rows[0].date, addDaysStr(rows[0].date, Math.round((x1 - x0) / 2)), addDaysStr(rows[0].date, Math.round(x1 - x0))];
  return (
    <Card>
      <View onLayout={(e) => setW(e.nativeEvent.layout.width)} accessible accessibilityRole="image" accessibilityLabel={`Weight projection. Now ${kg(last.weight)} kg${goalWeight != null ? `, goal ${kg(goalWeight)} kg` : ""}${proj.length > 1 ? `, reached around ${formatMedium(end.date)}` : ""}.`}>
        {w > 0 ? (
          <>
            <Svg width={w} height={H}>
              {[0, 1, 2, 3].map((i) => (
                <Line key={i} x1={padL} x2={w - 8} y1={sy(lo + ((hi - lo) * i) / 3)} y2={sy(lo + ((hi - lo) * i) / 3)} stroke={t.border} strokeWidth={1} />
              ))}
              {goalWeight != null ? <Line x1={padL} x2={w - 8} y1={sy(goalWeight)} y2={sy(goalWeight)} stroke="#34d399" strokeWidth={1.5} strokeDasharray="4 4" /> : null}
              {actual.length > 1 ? <Path d={path(actual)} fill="none" stroke={t.text} strokeWidth={2} strokeLinejoin="round" /> : null}
              {actual.map((p) => (
                <Circle key={p.date} cx={sx(p.date)} cy={sy(p.v)} r={2} fill={t.text} />
              ))}
              {proj.length > 1 ? <Path d={path(proj)} fill="none" stroke={t.muted} strokeWidth={2} strokeDasharray="5 5" /> : null}
            </Svg>
            {[0, 1, 2, 3].map((i) => {
              const v = lo + ((hi - lo) * i) / 3;
              return (
                <Text key={i} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.1} pointerEvents="none" style={{ position: "absolute", left: 0, width: padL - 6, top: sy(v) - 7, textAlign: "right", fontSize: 11, lineHeight: 14, color: t.muted2 }}>
                  {Math.round(v)}
                </Text>
              );
            })}
            {goalWeight != null ? (
              <Text pointerEvents="none" style={{ position: "absolute", left: padL + 4, top: sy(goalWeight) - 15, fontSize: 10, color: "#34d399" }}>
                goal
              </Text>
            ) : null}
            <View pointerEvents="none" style={{ flexDirection: "row", justifyContent: "space-between", paddingLeft: padL, paddingRight: 8 }}>
              {dates.map((d, i) => (
                <Text key={i} maxFontSizeMultiplier={1.1} style={{ fontSize: 11, color: t.muted2 }}>
                  {formatShort(d)}
                </Text>
              ))}
            </View>
          </>
        ) : (
          <View style={{ height: H }} />
        )}
      </View>
    </Card>
  );
}


const MACRO_TONE = { protein: "#38bdf8", fat: "#fb7185", carbs: "#a78bfa" } as const;

/** "How we got your number" from plan.why. Hidden when the server sends none. */
export function WhyCard({ data }: { data: PlanResponse }) {
  const t = useTheme();
  const [open, setOpen] = useState(false);
  const why = data.why;
  const target = data.plan.calorieTarget;
  if (!why || why.steps.length === 0 || target == null) return null;
  const total = why.macros.reduce((a, m) => a + m.kcal, 0) || 1;
  return (
    <Card>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)} style={{ flexDirection: "row", alignItems: "center", minHeight: 44 }}>
        <Text variant="heading" style={{ flex: 1 }}>
          How we got {fmt(target)} kcal
        </Text>
        <Text variant="caption" tone="muted">
          {open ? "hide" : "show"}
        </Text>
      </Pressable>
      {open ? (
        <>
          {why.steps.map((s) => (
            <View key={s.key} style={{ gap: 2 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}>
                <Text style={{ flexShrink: 1, fontWeight: s.key === "target" || s.key === "locked" ? "700" : "400" }}>{s.title}</Text>
                <Text style={{ flex: 1, textAlign: "right", fontVariant: ["tabular-nums"], fontWeight: "600" }}>{s.value}</Text>
              </View>
              {s.math ? <Text variant="caption" tone="muted">{s.math}</Text> : null}
              {s.note ? <Text variant="caption" tone="muted">{s.note}</Text> : null}
            </View>
          ))}
          {why.macros.length > 0 ? (
            <>
              <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ flexDirection: "row", height: 10, borderRadius: 5, overflow: "hidden", backgroundColor: t.border }}>
                {why.macros.map((m) => (
                  <View key={m.key} style={{ width: `${(m.kcal / total) * 100}%`, backgroundColor: MACRO_TONE[m.key] }} />
                ))}
              </View>
              {why.macros.map((m) => (
                <View key={m.key} style={{ gap: 1 }}>
                  <Text style={{ fontSize: 13 }}>
                    <Text style={{ fontWeight: "700", color: MACRO_TONE[m.key] }}>{m.key[0].toUpperCase() + m.key.slice(1)}</Text> {m.grams} g · {Math.round((m.kcal / total) * 100)}%
                  </Text>
                  <Text variant="caption" tone="muted">{m.math}</Text>
                  <Text variant="caption" tone="muted">{m.note}</Text>
                </View>
              ))}
            </>
          ) : null}
          <Text variant="caption" tone="muted" style={{ fontSize: 10 }}>
            Katch-McArdle and Mifflin-St Jeor equations · about 7,700 kcal per kg of body fat · protein 1.6 to 2.2 g per kg (ISSN position stand) · pace capped at 1% of body weight a week (0.5% to gain).
          </Text>
        </>
      ) : null}
    </Card>
  );
}

const scanNum = (v: number | null, unit: string) => (v != null ? `${kg(v)}${unit}` : "-");

function ScanRow({ s }: { s: BodyScanDto }) {
  const t = useTheme();
  return (
    <View accessible style={{ borderTopWidth: 1, borderTopColor: t.border, paddingTop: 10, gap: 2 }}>
      <Text style={{ fontWeight: "600" }}>
        {formatMedium(s.date)} · {s.device}
      </Text>
      <Text variant="caption" tone="muted">
        Weight {scanNum(s.weight, " kg")} · Fat {scanNum(s.bodyFatPct, "%")} · Muscle {scanNum(s.skeletalMuscle, " kg")}
        {s.score != null ? ` · Score ${Math.round(s.score)}` : ""}
      </Text>
    </View>
  );
}

/** InBody scans, read only. Adding or editing one stays on the web. Hidden when the route is missing. */
export function BodyScans() {
  const q = useBodyScans();
  const scans = q.data?.scans ?? [];
  if (q.error && !q.hasData) return null;
  if (q.loading || !q.data) return null;
  const web = <Button title="Open on web" variant="secondary" small onPress={() => openWeb("/stats")} />;
  if (scans.length === 0) return <EmptyState icon="progress" title="No body scans yet" description="Add an InBody scan on the web and it shows here." action={web} />;
  return (
    <Card>
      {[...scans].reverse().slice(0, 5).map((s) => (
        <ScanRow key={s.id} s={s} />
      ))}
      <Text variant="caption" tone="muted">
        {scans.length} scan{scans.length === 1 ? "" : "s"}. Add or edit scans on the web.
      </Text>
      {web}
    </Card>
  );
}

