import type { InsightsSleepSummary, NudgeDto, PlanResponse } from "@legymdary/shared";
import * as SecureStore from "expo-secure-store";
import { useRouter, type Href } from "expo-router";
import { RECOVERY } from "./links";
import { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import { BurnBonusCard } from "../progress/Review";
import { useTheme } from "../theme";
import { Card, Icon, Text, useTones } from "../ui";
import { appHref } from "./links";

const fmt = (n: number) => Math.round(Math.abs(n)).toLocaleString("en-US");
const hm = (min: number) => `${Math.floor(min / 60)} h ${String(Math.round(min % 60)).padStart(2, "0")} min`;

/** Remember a dismissal on this phone (the web uses localStorage). A missing store just shows the card again. */
function useSeen(key: string) {
  const [seen, setSeen] = useState(true);
  useEffect(() => {
    SecureStore.getItemAsync(key).then(
      (v) => setSeen(v === "1"),
      () => setSeen(false),
    );
  }, [key]);
  const mark = () => {
    setSeen(true);
    void SecureStore.setItemAsync(key, "1").catch(() => {});
  };
  return [seen, mark] as const;
}

/** "Your meal rhythm is ready", once, until opened or dismissed (the web's RhythmReadyCard). */
export function RhythmReadyCard({ label, score, action }: { label: string; score: number; action: string | null }) {
  const router = useRouter();
  const t = useTheme();
  const tones = useTones();
  const [seen, mark] = useSeen("oneup.rhythm.seen");
  if (seen) return null;
  return (
    <View style={{ borderRadius: 24, borderWidth: 1, borderColor: tones.good + "55", backgroundColor: tones.good + "14", padding: 16 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Your meal rhythm is ready. See your meal timing"
        onPress={() => {
          mark();
          router.push("/food" as Href);
        }}
        style={{ flexDirection: "row", gap: 12, paddingRight: 28 }}
      >
        <View style={{ width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: t.accent }}>
          <Icon name="food" size={20} color={t.onAccent} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 11, fontWeight: "700", letterSpacing: 1, textTransform: "uppercase", color: tones.good }}>New insight</Text>
          <Text style={{ fontWeight: "600" }}>Your meal rhythm is ready</Text>
          <Text variant="caption" tone="muted" style={{ fontSize: 14 }}>
            {label} · {score}/100{action ? `. ${action}` : ""}
          </Text>
          <Text style={{ marginTop: 4, fontSize: 14, fontWeight: "600", color: tones.good }}>See your meal timing →</Text>
        </View>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Dismiss" hitSlop={8} onPress={mark} style={{ position: "absolute", right: 8, top: 8, padding: 8 }}>
        <Icon name="x" size={16} color={t.muted} />
      </Pressable>
    </View>
  );
}

const STAGE_COLOR = { deep: "#6366f1", rem: "#a78bfa", light: "#7dd3fc", awake: "#fbbf24" } as const;
const ORDER = ["deep", "light", "rem", "awake"] as const;

/** Last night in one card: time asleep, score, stage bar, top driver (the web's compact SleepSummaryCard). */
export function SleepCard({ s }: { s: InsightsSleepSummary }) {
  const router = useRouter();
  const tones = useTones();
  const t = useTheme();
  const total = s.stages.reduce((a, x) => a + x.minutes, 0) || 1;
  const top = s.drivers[0];
  const verdict = s.verdict === "poor" ? tones.warn : s.verdict === "fair" ? tones.info : tones.good;
  return (
    <Card onPress={() => router.navigate(RECOVERY)} accessibilityLabel="Last night's sleep. Full report">
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" }}>
        <Text style={{ fontSize: 11, fontWeight: "700", letterSpacing: 1.5, textTransform: "uppercase", color: t.muted }}>Last night</Text>
        <Text variant="caption" tone="muted">Full report →</Text>
      </View>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", gap: 12 }}>
        <View style={{ flexShrink: 1 }}>
          <Text style={{ fontSize: 28, fontWeight: "600", fontVariant: ["tabular-nums"] }}>{hm(s.minutes)}</Text>
          <Text variant="caption" tone="muted">
            {s.pctOfNeed}% of your {s.needHours} h need
          </Text>
        </View>
        {s.score != null ? (
          <View style={{ alignItems: "flex-end" }}>
            <Text style={{ fontSize: 28, fontWeight: "600", fontVariant: ["tabular-nums"] }}>{s.score}</Text>
            <Text style={{ fontSize: 12, fontWeight: "600", textTransform: "capitalize", color: verdict }}>{s.verdict}</Text>
          </View>
        ) : null}
      </View>
      <View accessible accessibilityLabel="Sleep stages" style={{ flexDirection: "row", height: 8, borderRadius: 4, overflow: "hidden", backgroundColor: tones.track }}>
        {ORDER.map((k) => {
          const x = s.stages.find((st) => st.key === k);
          return x ? <View key={k} style={{ width: `${(x.minutes / total) * 100}%`, backgroundColor: STAGE_COLOR[k] }} /> : null;
        })}
      </View>
      {top ? (
        <View style={{ flexDirection: "row", gap: 8 }}>
          <View style={{ marginTop: 6, width: 8, height: 8, borderRadius: 4, backgroundColor: top.tone === "good" ? tones.good : tones.warn }} />
          <Text style={{ flex: 1, fontSize: 14 }}>{top.text}</Text>
        </View>
      ) : null}
    </Card>
  );
}

/** The web's "Weekly review ready" banner, shown while a review waits for a decision. */
export function ReviewBanner({ plan }: { plan: PlanResponse }) {
  const router = useRouter();
  const tones = useTones();
  const r = plan.review;
  if (!r || r.decision !== "pending" || r.suggested == null) return null;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push(appHref("/plan"))}
      style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 16, borderWidth: 1, borderColor: tones.info + "55", backgroundColor: tones.info + "14", paddingHorizontal: 16, paddingVertical: 12, opacity: pressed ? 0.8 : 1 })}
    >
      <Icon name="calendar" size={20} color={tones.info} />
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 14, fontWeight: "700" }}>{plan.reviewCadence === "monthly" ? "Monthly" : "Weekly"} review ready</Text>
        <Text variant="caption" style={{ color: tones.info }}>
          {fmt(r.current)} → {fmt(r.suggested)} kcal suggested
        </Text>
      </View>
      <Icon name="chevronRight" size={16} color={tones.info} />
    </Pressable>
  );
}

function TrackNudge({ n }: { n: Exclude<NudgeDto, { kind: "burn" }> }) {
  const tones = useTones();
  const t = useTheme();
  const [seen, mark] = useSeen(`oneup.nudge.${n.id}`);
  if (seen) return null;
  const on = n.kind === "onTrack";
  const color = on ? tones.good : tones.warn;
  const title = on ? `On track: ${n.streak} good days running` : `${n.overDays} of ${n.of} days over target`;
  const body = on
    ? `You are ${fmt(n.weekBalance)} kcal ${n.direction === "lose" ? "under" : "over"} for the week${n.kgChange != null ? `, ${n.kgChange > 0 ? "+" : "−"}${Math.abs(n.kgChange).toFixed(1)} kg` : ""}.`
    : `About ${fmt(n.avgOver)} kcal over on those days${n.lowActivity ? ". Activity has been low." : "."}`;
  return (
    <View style={{ borderRadius: 24, borderWidth: 1, borderColor: color + "55", backgroundColor: color + "14", padding: 16, paddingRight: 44 }}>
      <Text style={{ fontWeight: "600" }}>{title}</Text>
      <Text variant="caption" tone="muted" style={{ fontSize: 14 }}>{body}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Dismiss" hitSlop={8} onPress={mark} style={{ position: "absolute", right: 8, top: 8, padding: 8 }}>
        <Icon name="x" size={16} color={t.muted} />
      </Pressable>
    </View>
  );
}

/** The web's one-at-a-time popup, as an inline card: big-burn offer, on track, or off track. */
export function NudgeCard({ plan }: { plan: PlanResponse }) {
  const n = plan.nudge;
  if (!n) return null;
  return n.kind === "burn" ? <BurnBonusCard data={plan} /> : <TrackNudge n={n} />;
}
