import { Pressable, View } from "react-native";
import { useTheme } from "../theme";
import { Text } from "./Text";

/** The web's sub-tabs (components/SubTabs.tsx): the pages inside one bottom tab. */
export function SubTabs<T extends string>({
  tabs,
  value,
  onChange,
  compact,
}: {
  tabs: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  /** The web's smaller chart switch: only as wide as its labels. */
  compact?: boolean;
}) {
  const t = useTheme();
  return (
    <View accessibilityRole="tablist" style={{ flexDirection: "row", alignSelf: compact ? "flex-start" : "stretch", gap: compact ? 2 : 4, borderWidth: 1, borderColor: t.border, borderRadius: 12, padding: compact ? 2 : 4, backgroundColor: t.dark ? "rgba(34,34,33,0.6)" : "rgba(255,255,255,0.6)" }}>
      {tabs.map((tab) => {
        const on = tab.value === value;
        return (
          <Pressable
            key={tab.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(tab.value)}
            hitSlop={compact ? { top: 6, bottom: 6 } : undefined}
            style={{ flex: compact ? undefined : 1, minHeight: compact ? 32 : 36, paddingHorizontal: compact ? 10 : 0, borderRadius: 8, alignItems: "center", justifyContent: "center", backgroundColor: on ? t.accent : "transparent" }}
          >
            <Text style={{ fontSize: compact ? 12 : 14, fontWeight: "500", color: on ? t.onAccent : t.muted }}>{tab.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
