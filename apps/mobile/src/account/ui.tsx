import type { ReactNode } from "react";
import { Pressable, View } from "react-native";
import { useRouter } from "expo-router";
import { useTheme } from "../theme";
import { Icon, Text, useTones, type IconName } from "../ui";

/** "‹ Back" above a pushed page (the swipe-back gesture works too). */
export function BackRow({ label = "Back" }: { label?: string }) {
  const router = useRouter();
  const t = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))} style={{ flexDirection: "row", alignItems: "center", gap: 2, minHeight: 36, alignSelf: "flex-start" }}>
      <Icon name="chevronLeft" size={18} color={t.muted} />
      <Text style={{ color: t.muted }}>{label}</Text>
    </Pressable>
  );
}

/** A row of the web Connections page: icon tile, title, status with a dot, note, chevron. */
export function ConnectionRow({ icon, title, status, on, note, onPress }: { icon: IconName; title: string; status: string; on?: boolean; note?: string; onPress: () => void }) {
  const t = useTheme();
  const tones = useTones();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${status}`}
      onPress={onPress}
      style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 18, borderWidth: 1, borderColor: t.border, backgroundColor: t.card, paddingHorizontal: 16, paddingVertical: 14, opacity: pressed ? 0.7 : 1 })}
    >
      <View style={{ width: 44, height: 44, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: tones.track }}>
        <Icon name={icon} size={20} color={t.text} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ fontWeight: "500" }}>{title}</Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          {on !== undefined ? <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: on ? "#34d399" : t.controlBorder }} /> : null}
          <Text variant="caption" tone="muted" numberOfLines={1} style={{ flex: 1 }}>
            {status}
          </Text>
        </View>
        {note ? (
          <Text variant="caption" style={{ color: t.muted2 }}>
            {note}
          </Text>
        ) : null}
      </View>
      <Icon name="chevronRight" size={16} color={t.muted2} />
    </Pressable>
  );
}

export function Muted({ children }: { children: ReactNode }) {
  const t = useTheme();
  return (
    <Text variant="caption" style={{ color: t.muted2 }}>
      {children}
    </Text>
  );
}

/** "5 minutes ago" for a stored ISO time. */
export function ago(iso: string, now = Date.now()): string {
  const min = Math.max(0, Math.round((now - Date.parse(iso)) / 60_000));
  if (min < 1) return "just now";
  if (min < 60) return `${min} min ago`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} hour${h === 1 ? "" : "s"} ago`;
  const d = Math.round(h / 24);
  return `${d} day${d === 1 ? "" : "s"} ago`;
}
