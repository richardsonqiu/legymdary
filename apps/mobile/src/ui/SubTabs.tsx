import { Pressable, View } from "react-native";
import { useTheme } from "../theme";
import { Text } from "./Text";

/** The web's sub-tabs (components/SubTabs.tsx): the pages inside one bottom tab. */
export function SubTabs<T extends string>({ tabs, value, onChange }: { tabs: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  const t = useTheme();
  return (
    <View accessibilityRole="tablist" style={{ flexDirection: "row", gap: 4, borderWidth: 1, borderColor: t.border, borderRadius: 12, padding: 4, backgroundColor: t.dark ? "rgba(34,34,33,0.6)" : "rgba(255,255,255,0.6)" }}>
      {tabs.map((tab) => {
        const on = tab.value === value;
        return (
          <Pressable
            key={tab.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(tab.value)}
            style={{ flex: 1, minHeight: 36, borderRadius: 8, alignItems: "center", justifyContent: "center", backgroundColor: on ? t.accent : "transparent" }}
          >
            <Text style={{ fontSize: 14, fontWeight: "500", color: on ? t.onAccent : t.muted }}>{tab.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
