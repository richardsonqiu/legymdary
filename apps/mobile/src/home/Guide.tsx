import { badgeById, type HomeResponse } from "@legymdary/shared";
import * as SecureStore from "expo-secure-store";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import { BadgeArt } from "../badges/parts";
import { useTheme } from "../theme";
import { Card, Icon, Text, useTones } from "../ui";
import { appHref } from "./links";

type GuideData = HomeResponse["guide"];
const HIDE_KEY = "oneup.onboarding.hidden";

/** What is left to do today, and how much was eaten: the web's TodayGuide. */
export function Guide({ guide }: { guide: GuideData }) {
  const router = useRouter();
  const t = useTheme();
  const done = guide.actions.filter((a) => a.done).length;
  const eaten = guide.now.find((x) => x.label === "Eaten today");
  return (
    <Card style={{ gap: 8 }}>
      <View>
        <View style={{ flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: 12 }}>
          <Text accessibilityRole="header" style={{ fontWeight: "600" }}>
            Today
          </Text>
          <Text variant="caption" style={{ color: t.muted2, fontVariant: ["tabular-nums"] }}>
            {done} of {guide.actions.length} done
          </Text>
        </View>
        {eaten ? (
          <Text variant="caption" style={{ color: t.muted2, fontVariant: ["tabular-nums"] }}>
            {eaten.value} {eaten.sub}
          </Text>
        ) : null}
      </View>
      <View>
        {guide.actions.map((a, i) => (
          <Pressable
            key={a.key}
            accessibilityRole="button"
            accessibilityState={{ checked: a.done }}
            onPress={() => router.navigate(appHref(a.href))}
            style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 12, minHeight: 48, borderTopWidth: i ? 1 : 0, borderTopColor: t.border, opacity: pressed ? 0.7 : 1 })}
          >
            <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: a.done ? 0 : 1, alignItems: "center", justifyContent: "center", borderColor: t.controlBorder, backgroundColor: a.done ? t.accent : "transparent" }}>
              {a.done ? <Icon name="check" size={13} color={t.onAccent} /> : null}
            </View>
            <Text style={{ flex: 1, fontSize: 14, fontWeight: a.done ? "400" : "500", color: a.done ? t.muted2 : t.text }}>{a.text}</Text>
            {a.done ? null : <Icon name="chevronRight" size={16} color={t.muted2} />}
          </Pressable>
        ))}
      </View>
    </Card>
  );
}

/** The way into the club: the welcome badge, then the first workout, meal and goal week. Gone once all are done or hidden. */
export function FirstSteps({ steps }: { steps: GuideData["onboarding"] }) {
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
  const next = steps.find((s) => !s.done);
  const club = badgeById("club-1");
  const hide = () => {
    setHidden(true);
    void SecureStore.setItemAsync(HIDE_KEY, "1").catch(() => {});
  };
  return (
    <Card style={{ gap: 12 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        {club ? <BadgeArt badge={club} size={56} /> : null}
        <View style={{ flex: 1 }}>
          <Text style={{ fontWeight: "600" }}>Your first steps in the Club</Text>
          <Text variant="caption" style={{ color: t.muted2 }}>
            {done} of {steps.length} done
          </Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Hide first steps" onPress={hide} hitSlop={12} style={{ alignSelf: "flex-start" }}>
          <Text variant="caption" style={{ color: t.muted2, textDecorationLine: "underline" }}>
            Hide
          </Text>
        </Pressable>
      </View>
      <View>
        {steps.map((s, i) => (
          <Pressable key={s.text} accessibilityRole="button" accessibilityState={{ checked: s.done }} onPress={() => router.navigate(appHref(s.href))} style={{ flexDirection: "row", alignItems: "center", gap: 12, minHeight: 44 }}>
            {i < steps.length - 1 ? <View style={{ position: "absolute", left: 11, top: 34, width: 2, height: 20, backgroundColor: s.done ? t.accent : tones.track }} /> : null}
            <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: s.done ? 0 : s === next ? 2 : 1, alignItems: "center", justifyContent: "center", borderColor: s === next ? t.accent : t.controlBorder, backgroundColor: s.done ? t.accent : "transparent" }}>
              {s.done ? <Icon name="check" size={13} color={t.onAccent} /> : null}
            </View>
            <Text style={{ flex: 1, fontSize: 14, fontWeight: s === next ? "600" : "400", color: s.done ? t.muted2 : t.text }}>{s.text}</Text>
            {s === next ? <Icon name="chevronRight" size={16} color={t.muted2} /> : null}
          </Pressable>
        ))}
      </View>
    </Card>
  );
}
