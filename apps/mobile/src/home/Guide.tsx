import type { HomeResponse } from "@legymdary/shared";
import * as SecureStore from "expo-secure-store";
import { useRouter } from "expo-router";
import { useEffect, useState, type ReactNode } from "react";
import { Pressable, View } from "react-native";
import { useTheme } from "../theme";
import { Card, Icon, Text, useTones } from "../ui";
import { appHref } from "./links";

type GuideData = HomeResponse["guide"];
const HIDE_KEY = "oneup.onboarding.hidden";

/** Getting-started checklist, then Now → Target → Today: the web's TodayGuide. */
export function Guide({ guide }: { guide: GuideData }) {
  const router = useRouter();
  const t = useTheme();
  const tones = useTones();
  const done = guide.actions.filter((a) => a.done).length;
  return (
    <View style={{ gap: 12 }}>
      <Onboarding steps={guide.onboarding} />
      <Card style={{ gap: 20 }}>
        <Step n={1} title="Now">
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {guide.now.map((x) => (
              <View key={x.label} style={{ width: "48.5%", borderRadius: 16, backgroundColor: tint(t.dark), paddingHorizontal: 12, paddingVertical: 10, gap: 2 }}>
                <Text style={{ fontSize: 11, color: t.muted }}>{x.label}</Text>
                <Text style={{ fontWeight: "600", color: x.warn ? tones.warn : t.text, fontVariant: ["tabular-nums"] }}>{x.value}</Text>
                {x.sub ? <Text style={{ fontSize: 12, color: x.warn ? tones.warn : t.muted }}>{x.sub}</Text> : null}
              </View>
            ))}
          </View>
        </Step>

        <Step n={2} title="Target">
          {guide.target ? (
            <View style={{ gap: 8 }}>
              <View>
                <Text style={{ fontWeight: "600" }}>{guide.target.text}</Text>
                {guide.target.detail ? <Text variant="caption" tone="muted">{guide.target.detail}</Text> : null}
              </View>
              {guide.target.tiles.length ? (
                <View style={{ flexDirection: "row", gap: 8 }}>
                  {guide.target.tiles.map((m) => (
                    <View key={m.label} style={{ flex: 1, alignItems: "center", borderRadius: 16, backgroundColor: tint(t.dark), padding: 8 }}>
                      <Text style={{ fontSize: 11, color: t.muted }}>{m.label}</Text>
                      <Text style={{ fontSize: 14, fontWeight: "600", fontVariant: ["tabular-nums"] }}>{m.value}</Text>
                    </View>
                  ))}
                </View>
              ) : null}
            </View>
          ) : (
            <Pressable accessibilityRole="link" onPress={() => router.navigate(appHref("/plan"))} style={{ minHeight: 32, justifyContent: "center" }}>
              <Text style={{ fontSize: 14, fontWeight: "500", color: tones.good, textDecorationLine: "underline" }}>Set a goal (takes a minute)</Text>
            </Pressable>
          )}
        </Step>

        <Step n={3} title={`Today · ${done}/${guide.actions.length} done`}>
          <View style={{ gap: 6 }}>
            {guide.actions.map((a) => (
              <Pressable
                key={a.key}
                accessibilityRole="button"
                accessibilityState={{ checked: a.done }}
                onPress={() => router.navigate(appHref(a.href))}
                style={({ pressed }) => ({
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 12,
                  minHeight: 44,
                  borderRadius: 12,
                  borderWidth: 1,
                  paddingHorizontal: 12,
                  paddingVertical: 10,
                  borderColor: a.done ? "rgba(16,185,129,0.3)" : t.border,
                  backgroundColor: a.done ? "rgba(16,185,129,0.1)" : tint(t.dark),
                  opacity: pressed ? 0.7 : 1,
                })}
              >
                <View style={{ width: 20, height: 20, borderRadius: 10, borderWidth: 1, alignItems: "center", justifyContent: "center", borderColor: a.done ? "#34d399" : t.controlBorder, backgroundColor: a.done ? "#34d399" : "transparent" }}>
                  {a.done ? <Icon name="check" size={14} color="#191919" /> : null}
                </View>
                <Text style={{ flex: 1, fontSize: 14, fontWeight: "500" }}>{a.text}</Text>
              </Pressable>
            ))}
          </View>
        </Step>
      </Card>
    </View>
  );
}

const tint = (dark: boolean) => (dark ? "rgba(255,255,255,0.04)" : "rgba(25,25,25,0.04)");

function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: "row", gap: 12 }}>
      <View style={{ width: 24, height: 24, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: t.accent }}>
        <Text style={{ fontSize: 12, fontWeight: "700", color: t.onAccent }}>{n}</Text>
      </View>
      <View style={{ flex: 1, gap: 8 }}>
        <Text style={{ fontSize: 14, fontWeight: "600", letterSpacing: 0.4, textTransform: "uppercase", color: t.muted }}>{title}</Text>
        {children}
      </View>
    </View>
  );
}

function Onboarding({ steps }: { steps: GuideData["onboarding"] }) {
  const router = useRouter();
  const t = useTheme();
  const tones = useTones();
  // null until the stored choice is read, so a hidden card never flashes.
  const [hidden, setHidden] = useState<boolean | null>(null);
  useEffect(() => {
    SecureStore.getItemAsync(HIDE_KEY).then(
      (v) => setHidden(v === "1"),
      () => setHidden(false),
    );
  }, []);
  const done = steps.filter((s) => s.done).length;
  if (hidden !== false || done === steps.length) return null;
  const hide = () => {
    setHidden(true);
    void SecureStore.setItemAsync(HIDE_KEY, "1").catch(() => {});
  };
  return (
    <Card style={{ borderColor: "rgba(14,165,233,0.3)" }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <Text style={{ fontWeight: "600" }}>
          Getting started · {done}/{steps.length}
        </Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Hide getting started" onPress={hide} hitSlop={12}>
          <Text variant="caption" style={{ color: t.muted2, textDecorationLine: "underline" }}>
            Hide
          </Text>
        </Pressable>
      </View>
      <View style={{ height: 6, borderRadius: 3, backgroundColor: tones.track, overflow: "hidden" }}>
        <View style={{ height: 6, width: `${(done / steps.length) * 100}%`, backgroundColor: "#38bdf8" }} />
      </View>
      <View style={{ gap: 2 }}>
        {steps.map((s) => (
          <Pressable key={s.text} accessibilityRole="button" accessibilityState={{ checked: s.done }} onPress={() => router.navigate(appHref(s.href))} style={{ flexDirection: "row", alignItems: "center", gap: 8, minHeight: 32 }}>
            <View style={{ width: 16, height: 16, borderRadius: 8, borderWidth: 1, alignItems: "center", justifyContent: "center", borderColor: s.done ? "#38bdf8" : t.controlBorder, backgroundColor: s.done ? "#38bdf8" : "transparent" }}>
              {s.done ? <Icon name="check" size={11} color="#191919" /> : null}
            </View>
            <Text style={{ flex: 1, fontSize: 14, color: s.done ? t.muted2 : t.text, textDecorationLine: s.done ? "line-through" : "none" }}>{s.text}</Text>
          </Pressable>
        ))}
      </View>
    </Card>
  );
}
