import { Linking, Pressable, View } from "react-native";
import { API_URL } from "../auth";
import { useTheme } from "../theme";
import { Icon } from "./Icons";
import { Text } from "./Text";

/** Marks content written or read by AI (same as the web). */
export function AiBadge({ label = "AI-assisted" }: { label?: string }) {
  return (
    <View style={{ flexDirection: "row", alignSelf: "flex-start", alignItems: "center", gap: 4, backgroundColor: "#DED97A", borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 }}>
      <Icon name="insights" size={11} color="#191919" />
      <Text style={{ fontSize: 10, fontWeight: "700", letterSpacing: 0.6, textTransform: "uppercase", color: "#191919" }}>{label}</Text>
    </View>
  );
}

/** The standard note under AI content: it can be wrong, and it isn't medical advice. */
export function AiNote({ lead = "AI-assisted analysis can be inaccurate." }: { lead?: string }) {
  const t = useTheme();
  return (
    <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(`${API_URL}/terms#medical`)}>
      <Text style={{ fontSize: 11, lineHeight: 15, color: t.muted }}>
        {lead} For general fitness and wellness only, not medical advice. <Text style={{ fontSize: 11, color: t.muted, textDecorationLine: "underline" }}>Learn more</Text>
      </Text>
    </Pressable>
  );
}
