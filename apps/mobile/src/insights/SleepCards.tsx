import type { InsightsResponse, InsightsSleepSummary } from "@legymdary/shared";
import { View } from "react-native";
import { useTheme } from "../theme";
import { Card, Tag, Text, useTones } from "../ui";
import { hm, Stat, StatRow, WeekBars, type StatTone } from "./Stat";

const NAME = { deep: "Deep", rem: "REM", light: "Light", awake: "Awake" } as const;
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const dayName = (ymd: string) => DAYS[new Date(`${ymd}T00:00:00Z`).getUTCDay()];

function useSleepColors() {
  const tones = useTones();
  const t = useTheme();
  return {
    stage: { deep: "#6366f1", rem: tones.violet, light: t.dark ? "#7dd3fc" : "#0284c7", awake: tones.warn },
    verdict: { excellent: tones.good, good: tones.good, fair: tones.info, poor: tones.warn },
    bar: (v: number) => (v >= 80 ? tones.good : v >= 60 ? tones.info : tones.warn),
  };
}

const tag = (rating: string) => (rating === "excellent" || rating === "good" ? "good" : rating === "fair" ? "info" : "warn") as "good" | "info" | "warn";

/** Last night: score, stages, what shaped it and the last 7 nights (the web's SleepSummaryCard). */
export function SleepSummaryCard({ s }: { s: InsightsSleepSummary }) {
  const t = useTheme();
  const tones = useTones();
  const c = useSleepColors();
  const total = s.stages.reduce((a, x) => a + x.minutes, 0) || 1;
  const order = ["deep", "light", "rem", "awake"] as const;
  const bedSub = s.bedVsUsualMin == null ? null : Math.abs(s.bedVsUsualMin) < 10 ? "your usual" : `${hm(Math.abs(s.bedVsUsualMin))} ${s.bedVsUsualMin > 0 ? "later" : "earlier"} than usual`;
  const trend = s.weekAvgScore != null && s.prevWeekAvgScore != null ? `${s.weekAvgScore} avg this week, ${s.weekAvgScore >= s.prevWeekAvgScore ? "up from" : "down from"} ${s.prevWeekAvgScore}` : null;
  const chips: { label: string; value: string; sub?: string | null; tone?: StatTone }[] = [];
  if (s.efficiency != null) chips.push({ label: "Sleep efficiency", value: `${s.efficiency}%`, sub: "time asleep in bed", tone: s.efficiency >= 90 ? "good" : s.efficiency < 80 ? "bad" : null });
  if (s.awakeMin != null) chips.push({ label: "Awake", value: `${s.awakeMin} min`, sub: [s.awakeCount != null ? `${s.awakeCount} wake-ups` : null, s.restless != null ? `${s.restless} restless moments` : null].filter(Boolean).join(", ") || null, tone: s.awakeMin <= 20 ? "good" : s.awakeMin >= 45 ? "bad" : null });
  if (s.bed) chips.push({ label: "Bed to wake", value: `${s.bed} to ${s.wake ?? "?"}`, sub: bedSub, tone: s.bedVsUsualMin != null && s.bedVsUsualMin >= 45 ? "bad" : null });
  const r = s.recovery;
  if (r.hrv != null) chips.push({ label: "Overnight HRV", value: `${r.hrv} ms`, sub: r.hrvUsual != null ? `usual ${r.hrvUsual} ms` : null, tone: r.hrvUsual != null ? (r.hrv >= r.hrvUsual ? "good" : r.hrv < r.hrvUsual * 0.85 ? "bad" : null) : null });
  if (r.rhr != null) chips.push({ label: "Sleeping heart rate", value: `${r.rhr} bpm`, sub: r.rhrUsual != null ? `usual ${r.rhrUsual} bpm` : null, tone: r.rhrUsual != null ? (r.rhr <= r.rhrUsual + 1 ? "good" : r.rhr >= r.rhrUsual + 5 ? "bad" : null) : null });
  if (r.bodyBatteryCharged != null) chips.push({ label: "Body Battery gained", value: `+${r.bodyBatteryCharged}`, sub: r.bodyBatteryWake != null ? `${r.bodyBatteryWake} at wake` : null });
  const rows: (typeof chips)[] = [];
  for (let i = 0; i < chips.length; i += 2) rows.push(chips.slice(i, i + 2));

  return (
    <Card style={{ gap: 18 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 16 }}>
        <Text style={{ flex: 1, fontSize: 15, lineHeight: 21 }}>{s.headline}</Text>
        {s.score != null ? (
          <View style={{ alignItems: "flex-end" }}>
            <Text maxFontSizeMultiplier={1.2} style={{ fontSize: 36, fontWeight: "600", lineHeight: 40, fontVariant: ["tabular-nums"] }}>
              {s.score}
            </Text>
            <Text variant="caption" style={{ color: c.verdict[s.verdict], fontWeight: "600", textTransform: "capitalize" }}>
              {s.verdict}
            </Text>
          </View>
        ) : null}
      </View>

      <View style={{ gap: 10 }}>
        <View accessible accessibilityLabel={`Sleep stages: ${s.stages.map((x) => `${NAME[x.key]} ${hm(x.minutes)}`).join(", ")}`} style={{ flexDirection: "row", height: 12, borderRadius: 6, overflow: "hidden", backgroundColor: tones.track }}>
          {order.map((k) => {
            const st = s.stages.find((x) => x.key === k);
            return st ? <View key={k} style={{ width: `${(st.minutes / total) * 100}%`, backgroundColor: c.stage[k] }} /> : null;
          })}
        </View>
        {s.stages.map((st) => (
          <View key={st.key} style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: c.stage[st.key] }} />
              <Text>{NAME[st.key]}</Text>
            </View>
            <View style={{ alignItems: "flex-end", flexShrink: 1 }}>
              <Text tone="muted" style={{ fontVariant: ["tabular-nums"] }}>
                {hm(st.minutes)} · {st.pct}%
              </Text>
              {st.typical ? (
                <Text variant="caption" style={{ color: st.status === "ok" ? tones.good : tones.warn }}>
                  {st.status === "ok" ? "typical" : st.status === "low" ? "low" : "high"} ({st.typical[0]} to {st.typical[1]}%)
                </Text>
              ) : null}
            </View>
          </View>
        ))}
      </View>

      {rows.map((row, i) => (
        <StatRow key={i}>
          {row.map((x) => (
            <Stat key={x.label} {...x} />
          ))}
          {row.length === 1 ? <View style={{ flex: 1 }} /> : null}
        </StatRow>
      ))}

      {s.parts.length > 0 ? (
        <View style={{ gap: 6 }}>
          <Text variant="caption" tone="muted" style={{ textTransform: "uppercase", letterSpacing: 0.6 }}>
            How Garmin rated it
          </Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            {s.parts.map((p) => (
              <Tag key={p.label} tone={tag(p.rating)}>
                {`${p.label}: ${p.rating}`}
              </Tag>
            ))}
          </View>
        </View>
      ) : null}

      {s.drivers.length > 0 ? (
        <View style={{ gap: 6 }}>
          <Text variant="caption" tone="muted" style={{ textTransform: "uppercase", letterSpacing: 0.6 }}>
            What shaped it
          </Text>
          {s.drivers.map((d, i) => (
            <View key={i} style={{ flexDirection: "row", gap: 8 }}>
              <View style={{ width: 8, height: 8, borderRadius: 4, marginTop: 7, backgroundColor: d.tone === "good" ? tones.good : tones.warn }} />
              <Text style={{ flex: 1 }}>{d.text}</Text>
            </View>
          ))}
        </View>
      ) : null}

      {s.tip ? (
        <View style={{ borderWidth: 1, borderColor: t.border, borderRadius: 16, padding: 12 }}>
          <Text>{s.tip}</Text>
        </View>
      ) : null}

      <View style={{ gap: 6 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
          <Text variant="caption" tone="muted" style={{ textTransform: "uppercase", letterSpacing: 0.6 }}>
            Last 7 nights
          </Text>
          {trend ? (
            <Text variant="caption" tone="muted" style={{ flexShrink: 1, textAlign: "right" }}>
              {trend}
            </Text>
          ) : null}
        </View>
        <WeekBars items={s.week.map((n) => ({ key: n.date, value: n.score, label: dayName(n.date) }))} color={c.bar} />
      </View>

      {s.vsUsual.hours != null ? (
        <Text variant="caption" tone="muted">
          Your usual is {s.vsUsual.hours} h{s.vsUsual.score != null ? ` and a score of ${s.vsUsual.score}` : ""} (last 14 nights).
        </Text>
      ) : null}
    </Card>
  );
}

/** Fallback when there is no full sleep summary: four numbers and a line of context (the web's SleepRecoveryCard). */
export function SleepRecoveryCard({ d }: { d: InsightsResponse }) {
  const s = d.sleep;
  if (!s) return null;
  const perf = s.hours != null ? Math.round((s.hours / s.needHours) * 100) : null;
  const usual = (u: number | null, unit: string) => (u == null ? null : `usual ${Math.round(u)}${unit}`);
  const ctx = [s.bedtime ? `Bed ${s.bedtime}${s.wake ? ` to ${s.wake}` : ""}` : null, d.sleepDebtHours != null && d.sleepDebtHours > 0 ? `${d.sleepDebtHours} h short on sleep this week` : null, d.sleepConsistency ? `Bedtime varies by ${Math.round(d.sleepConsistency.bedSd)} min` : null].filter(Boolean) as string[];
  return (
    <Card>
      {s.headline ? <Text variant="heading">{s.headline}</Text> : null}
      <StatRow>
        <Stat label="Sleep" value={s.hours != null ? `${s.hours} h` : "-"} sub={perf != null ? `${perf}% of ${s.needHours} h need` : null} tone={perf == null ? null : perf >= 90 ? "good" : perf < 75 ? "bad" : null} />
        <Stat label="Sleep score" value={s.score != null ? String(s.score) : "-"} tone={s.score == null ? null : s.score >= 80 ? "good" : s.score < 60 ? "bad" : null} />
      </StatRow>
      <StatRow>
        <Stat label="HRV" value={s.hrv != null ? `${Math.round(s.hrv)} ms` : "-"} sub={usual(s.hrvUsual, " ms")} tone={s.hrv != null && s.hrvUsual != null ? (s.hrv >= s.hrvUsual * 0.97 ? "good" : s.hrv < s.hrvUsual * 0.85 ? "bad" : null) : null} />
        <Stat label="Resting HR" value={s.restingHr != null ? `${Math.round(s.restingHr)}` : "-"} sub={usual(s.restingHrUsual, " bpm")} tone={s.restingHr != null && s.restingHrUsual != null ? (s.restingHr <= s.restingHrUsual + 1 ? "good" : s.restingHr >= s.restingHrUsual + 5 ? "bad" : null) : null} />
      </StatRow>
      {ctx.length > 0 ? (
        <Text variant="caption" tone="muted">
          {ctx.join("  ·  ")}
        </Text>
      ) : null}
    </Card>
  );
}
