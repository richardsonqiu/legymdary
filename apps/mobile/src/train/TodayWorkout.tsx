import type { RecommendedResponse } from "@legymdary/shared";
import { useState } from "react";
import { ImageBackground, Pressable, View } from "react-native";
import { useTheme } from "../theme";
import { Button, Card, Fade, Icon, PHOTOS, Text, useTones, type PhotoName } from "../ui";

type Rec = RecommendedResponse["recommendation"];
const kgText = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));
const PAPER = "#f5f5f0";

/** Today's recommended session with its photo, exercises and days a week: the web's RecommendedWorkout. */
export function TodayWorkout({ rec, starting, busy, onStart, onDays }: { rec: Rec; starting: boolean; busy: boolean; onStart: () => void; onDays: (n: number) => void }) {
  const t = useTheme();
  const tones = useTones();
  const [why, setWhy] = useState(false);
  const photo: PhotoName = rec.lighter ? "prep" : rec.planKey === "legs" || rec.planKey === "lower" ? "kettlebells" : "barbell";

  return (
    <Card style={{ padding: 0, overflow: "hidden", gap: 0 }}>
      <ImageBackground source={PHOTOS[photo]} resizeMode="cover" accessibilityIgnoresInvertColors style={{ minHeight: 150, justifyContent: "flex-end" }}>
        <Fade id="today-workout" from="transparent" to="rgba(25,25,25,0.8)" stops={[0.15, 1]} />
        <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 12, padding: 16, paddingTop: 40 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: "rgba(245,245,240,0.75)", fontSize: 11, fontWeight: "600", letterSpacing: 2, textTransform: "uppercase" }}>Today&apos;s workout</Text>
            <Text style={{ color: PAPER, fontSize: 24, fontWeight: "600", letterSpacing: -0.4 }}>{rec.title}</Text>
            <Text style={{ color: "rgba(245,245,240,0.8)", fontSize: 12 }}>
              {rec.exercises.length} exercises · {rec.minutes} min
              {rec.lighter ? <Text style={{ color: "#fde68a", fontSize: 12 }}>  ⚡ lighter day</Text> : null}
            </Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel={`Start ${rec.title}`} disabled={busy} onPress={onStart} style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: t.accent, alignItems: "center", justifyContent: "center", opacity: busy ? 0.6 : 1 }}>
            <Icon name="play" size={24} color={t.onAccent} fill />
          </Pressable>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Why this workout" accessibilityState={{ expanded: why }} onPress={() => setWhy((v) => !v)} hitSlop={10} style={{ position: "absolute", top: 12, right: 12, borderRadius: 999, backgroundColor: "rgba(0,0,0,0.35)", padding: 6 }}>
          <Icon name="info" size={16} color={PAPER} />
        </Pressable>
      </ImageBackground>

      <View style={{ padding: 16, gap: 14 }}>
        {why ? (
          <View style={{ gap: 4 }}>
            {rec.why.map((w) => (
              <Text key={w} variant="caption" tone="muted">
                {w}
              </Text>
            ))}
            <Text variant="caption" style={{ color: t.muted2 }}>
              Weights come from your last session: hit the top of the rep range on every set and it goes up.
            </Text>
          </View>
        ) : null}

        <View>
          {rec.exercises.map((e, i) => (
            <View key={e.exerciseId} style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderTopColor: t.border }}>
              <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: tones.track, alignItems: "center", justifyContent: "center" }}>
                <Text style={{ fontSize: 12, color: t.muted }}>{i + 1}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 14, fontWeight: "500" }} numberOfLines={1}>
                  {e.name}
                </Text>
                <Text variant="caption" tone="muted">
                  {e.sets} × {e.reps}
                  {e.weight != null && e.weight > 0 ? ` @ ${kgText(e.weight)} kg` : ""}
                  <Text variant="caption" style={{ color: t.muted2 }}> · rest {e.restSec >= 120 ? `${Math.round(e.restSec / 60)} min` : `${e.restSec}s`}</Text>
                </Text>
              </View>
              {e.progression.startsWith("+") ? (
                <View style={{ borderRadius: 999, backgroundColor: "rgba(52,211,153,0.15)", paddingHorizontal: 8, paddingVertical: 2 }}>
                  <Text style={{ fontSize: 11, fontWeight: "600", color: t.dark ? "#a7f3d0" : "#047857" }}>↑ {e.progression}</Text>
                </View>
              ) : e.last ? (
                <Text style={{ fontSize: 11, color: t.muted2 }}>+1 rep</Text>
              ) : (
                <View style={{ borderRadius: 999, backgroundColor: "rgba(56,189,248,0.12)", paddingHorizontal: 8, paddingVertical: 2 }}>
                  <Text style={{ fontSize: 11, color: tones.info }}>new</Text>
                </View>
              )}
            </View>
          ))}
        </View>

        <Button title={starting ? "Starting…" : `Start ${rec.title}`} disabled={busy} onPress={onStart} />

        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Icon name="calendar" size={16} color={t.muted} />
          <Text variant="caption" tone="muted">
            Days a week
          </Text>
          <View accessibilityRole="radiogroup" accessibilityLabel="Gym days a week" style={{ flex: 1, flexDirection: "row", gap: 4 }}>
            {[2, 3, 4, 5, 6].map((n) => {
              const on = rec.days === n;
              return (
                <Pressable key={n} accessibilityRole="radio" accessibilityState={{ checked: on }} disabled={busy} onPress={() => !on && onDays(n)} style={{ flex: 1, height: 32, borderRadius: 8, alignItems: "center", justifyContent: "center", backgroundColor: on ? t.accent : tones.track }}>
                  <Text style={{ fontSize: 12, fontWeight: "500", color: on ? t.onAccent : t.muted }}>{n}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>
    </Card>
  );
}
