import { formatPretty } from "@legymdary/shared";
import { useRouter } from "expo-router";
import { View } from "react-native";
import { useShareCards } from "../api/social";
import { useTheme } from "../theme";
import { Button, Card, Icon, Text } from "../ui";
import { shareHref } from "./links";

/** Your newest workout, one tap from a story. The editor can switch to an older one. */
export function ShareLatest() {
  const t = useTheme();
  const router = useRouter();
  const w = useShareCards({ kind: "latest" }).data?.recent?.[0];
  if (!w) return null;
  return (
    <Card>
      <View style={{ gap: 2 }}>
        <Text style={{ fontWeight: "600" }}>Share your latest workout</Text>
        <Text tone="muted" numberOfLines={1} style={{ fontSize: 14 }}>
          {w.title} · {formatPretty(w.date)}
        </Text>
      </View>
      <Button small title="Make a story" icon={<Icon name="share" size={16} color={t.onAccent} />} onPress={() => router.push(shareHref({ kind: "latest" }))} />
    </Card>
  );
}
