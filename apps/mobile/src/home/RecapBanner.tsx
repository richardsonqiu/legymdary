import { useRouter, type Href } from "expo-router";
import { Platform, Pressable, View } from "react-native";
import { Text } from "../ui";

/** The web's serif on iOS is the system Georgia; Android's generic serif. */
export const SERIF = Platform.OS === "ios" ? "Georgia-Bold" : "serif";

export function RecapBanner({ recap }: { recap: { period: string; label: string } }) {
  const router = useRouter();
  const year = recap.period === "year";
  const fg = year ? "#eef5d8" : "#f1efff";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={recap.label}
      onPress={() => router.push({ pathname: "/recap", params: { p: year ? "year" : "month" } } as unknown as Href)}
      style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 14, backgroundColor: year ? "#1f3a2b" : "#27237a", opacity: pressed ? 0.8 : 1 })}
    >
      <View style={{ flex: 1 }}>
        <Text style={{ color: fg, fontSize: 10, fontWeight: "700", letterSpacing: 1.8 }}>REWIND.</Text>
        <Text style={{ color: fg, fontSize: 20, lineHeight: 26, fontFamily: SERIF }}>{recap.label}</Text>
      </View>
      <Text style={{ color: fg, fontSize: 22 }}>→</Text>
    </Pressable>
  );
}
