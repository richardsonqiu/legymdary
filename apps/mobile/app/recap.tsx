import type { Href } from "expo-router";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Pressable, View } from "react-native";
import { useApi } from "../src/api/hooks";
import { Copy, THEMES } from "../src/recap/parts";
import { Frame, Story } from "../src/recap/Story";

type Period = "week" | "month" | "year";
const PERIODS: { value: Period; label: string }[] = [
  { value: "week", label: "Last week" },
  { value: "month", label: "Last month" },
  { value: "year", label: "This year" },
];

/** Last week, last month or this year as a story, like the web's /recap. */
export default function Recap() {
  const router = useRouter();
  const { p } = useLocalSearchParams<{ p?: string }>();
  const [period, setPeriod] = useState<Period>(p === "month" || p === "year" ? p : "week");
  const q = useApi(`recap:${period}`, (api) => api.recap(period));
  const close = () => (router.canGoBack() ? router.back() : router.replace("/progress" as Href));
  const t = THEMES.ink;

  if (!q.data) {
    return (
      <Frame theme={t} onClose={close}>
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 24, gap: 16 }}>
          {q.error ? (
            <>
              <Copy color={t.muted} style={{ textAlign: "center" }}>
                {q.error}
              </Copy>
              <Pressable accessibilityRole="button" onPress={() => void q.refresh()} style={{ minHeight: 40, borderRadius: 20, borderWidth: 2, borderColor: t.fg, paddingHorizontal: 16, justifyContent: "center" }}>
                <Copy size={14} bold color={t.fg}>
                  Try again
                </Copy>
              </Pressable>
            </>
          ) : (
            <ActivityIndicator color={t.fg} accessibilityLabel="Loading your recap" />
          )}
        </View>
      </Frame>
    );
  }
  return (
    <Story
      // A new period starts its own story from the first slide.
      key={period}
      recap={q.data}
      onClose={close}
      links={PERIODS.filter((x) => x.value !== period).map((x) => ({ label: x.label, onPress: () => setPeriod(x.value) }))}
    />
  );
}
