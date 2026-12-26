import { foodTone, stepTone, type HomeScores, type TodayResponse } from "@legymdary/shared";
import { useRouter, type Href } from "expo-router";
import { Platform, Pressable, View } from "react-native";
import { Avatar } from "../social/parts";
import { useTheme } from "../theme";
import { Card, FactorChip, Logo, Pill, ScoreRing, Text, TickBar, toneWord, useTones } from "../ui";
import { RECOVERY } from "./links";
import { SyncEnded } from "./SyncEnded";
import { TodayNotice } from "./TodayNotice";

const ADVICE: Record<"push" | "normal" | "easy", string> = {
  push: "Good day for a hard session.",
  normal: "Train as planned.",
  easy: "Go easy today and sleep early.",
};

/** Logo, account button and greeting. */
export function HomeHeader({ name, avatar, date, onAccount }: { name?: string; avatar: string; date: string; onAccount: () => void }) {
  const h = new Date().getHours();
  const greet = h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Logo size={26} />
        <Pressable accessibilityRole="button" accessibilityLabel="Your profile and settings" onPress={onAccount}>
          <Avatar name={avatar} size={44} />
        </Pressable>
      </View>
      <View>
        <Text accessibilityRole="header" style={{ fontSize: 30, fontWeight: "600", letterSpacing: -0.6, lineHeight: 34 }}>
          {greet}
          {name ? `, ${name}.` : "."}
        </Text>
        <Text tone="muted" style={{ marginTop: 4 }}>
          {date}
        </Text>
      </View>
    </View>
  );
}

/** Rings (Readiness, Sleep, Food, Steps, Battery) and the big card, the same as web Home. */
export function HomeScoresView({ d }: { d: TodayResponse }) {
  const router = useRouter();
  const t = useTheme();
  const s: HomeScores | null | undefined = d.scores;
  const target = d.targets?.calories ? d.targets.calories + d.bonus : null;
  const tones = useTones();
  const fuelPct = target ? (d.eaten.calories / target) * 100 : null;
  // Under is fine during the day; over, or far under in the evening, is flagged (see foodTone).
  const now = new Date();
  const fuelTone = fuelPct == null ? null : foodTone(fuelPct, now.getHours() * 60 + now.getMinutes());
  const fuelColor =
    fuelTone === "wayOver" || fuelTone === "wayUnder" ? tones.rose : fuelTone === "over" || fuelTone === "under" ? tones.warn : fuelTone === "ok" ? tones.good : undefined;
  const steps = s?.steps ?? d.steps;
  // A low count is normal early on; it is only flagged late in the day (see stepTone), as on the web.
  const stepsPct = steps != null ? (steps / (s?.stepGoal ?? 8000)) * 100 : null;
  const stepColor =
    stepsPct == null ? undefined : { done: tones.good, ok: t.dark ? "#c4c4bf" : "#42423f", behind: tones.warn, farBehind: tones.rose }[stepTone(stepsPct, now.getHours() * 60 + now.getMinutes())];
  const r = s?.readiness ?? null;
  const hero = r ? r.score : fuelPct != null ? Math.min(100, Math.round(fuelPct)) : null;
  // A connected source with no night yet is explained by TodayNotice instead.
  const missing = !!s?.sources?.length && s.sleepScore == null && s.sleepHours == null;
  const empty = missing
    ? null
    : s?.source === "sync" || d.wearable
      ? "Shows after your watch syncs a night of sleep."
      : s?.source === "apple_upload"
        ? "Upload a fresh Apple Health export to see last night."
        : null;

  // Rings and the big card only once there is something to put in them.
  const synced = d.wearable || (!!s && s.source !== "none");
  const rings = synced || !!r || s?.sleepScore != null || steps != null;
  const big = synced || !!r || target != null;

  return (
    <View style={{ gap: 16 }}>
      {rings ? (
      <View style={{ flexDirection: "row" }}>
        <ScoreRing value={r?.score ?? null} label="Readiness" onPress={() => router.navigate(RECOVERY)} />
        <ScoreRing
          value={s?.sleepScore ?? null}
          display={s?.sleepScore == null && s?.sleepHours != null ? `${s.sleepHours}h` : undefined}
          label="Sleep"
          onPress={() => router.navigate(RECOVERY)}
        />
        <ScoreRing value={fuelPct} display={fuelPct == null ? "–" : `${Math.round(fuelPct)}%`} label="Food" color={fuelColor} onPress={() => router.navigate("/food")} />
        <ScoreRing
          value={stepsPct}
          display={steps == null ? "–" : steps >= 10000 ? `${Math.round(steps / 1000)}k` : `${(steps / 1000).toFixed(1)}k`}
          label="Steps"
          color={stepColor}
          onPress={() => router.navigate(s?.source === "none" ? ("/account" as Href) : RECOVERY)}
        />
        <ScoreRing value={s?.battery ?? null} label="Battery" onPress={() => router.navigate(RECOVERY)} />
      </View>
      ) : null}

      {d.syncEnded ? <SyncEnded /> : null}
      {s ? <TodayNotice today={d.date} scores={s} /> : null}

      {big ? (
      <Card
        onPress={() => router.navigate(r ? RECOVERY : "/food")}
        accessibilityLabel={r ? `Readiness ${r.score} of 100, ${r.label}` : "Today's food"}
        style={{ borderRadius: 28, padding: 20, backgroundColor: t.dark ? "rgba(34,34,33,0.72)" : "rgba(255,255,255,0.78)" }}
      >
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
          <View>
            <Text style={{ fontSize: 11, fontWeight: "600", letterSpacing: 2, color: t.muted, textTransform: "uppercase" }}>
              {r ? "Readiness" : "Today's food"}
            </Text>
            <View style={{ flexDirection: "row", alignItems: "baseline", gap: 4, marginTop: 6 }}>
              <Text style={{ fontSize: 56, fontWeight: "600", letterSpacing: -1.5, lineHeight: 60, fontVariant: ["tabular-nums"] }}>{hero ?? "–"}</Text>
              {hero != null ? <Text style={{ fontSize: 18, color: t.muted }}>{r ? "/100" : "%"}</Text> : null}
            </View>
          </View>
          <Pill>{r ? toneWord(r.score) : hero == null ? "No plan" : `${Math.round(d.eaten.calories).toLocaleString("en-US")} kcal`}</Pill>
        </View>
        <TickBar value={hero ?? 0} />
        <View style={{ gap: 2 }}>
          <Text variant="heading">{r ? r.label : target ? `of ${target.toLocaleString("en-US")} kcal today` : "Set a goal to get a target"}</Text>
          {r ? (
            r.label !== ADVICE[r.band].replace(/\.$/, "") ? <Text tone="muted">{ADVICE[r.band]}</Text> : null
          ) : empty ? (
            <Text tone="muted">{empty}</Text>
          ) : null}
        </View>
        {r && r.factors.length ? (
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {r.factors.map((f) => (
              <FactorChip key={f.label} label={f.label} score={f.score} />
            ))}
          </View>
        ) : null}
      </Card>
      ) : null}
    </View>
  );
}
