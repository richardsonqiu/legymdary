import { inviteText } from "@legymdary/shared";
import { useRouter } from "expo-router";
import { Share, View } from "react-native";
import { API_URL } from "../auth";
import { shareHref } from "../share/links";
import { useTheme } from "../theme";
import { Button, Card, Text } from "../ui";

/** Your invite link for any app, and a picture of it for an Instagram story. */
export function InviteCard({ handle }: { handle: string }) {
  const t = useTheme();
  const router = useRouter();
  // In one message: Android ignores a separate url.
  const send = () => void Share.share({ message: `${inviteText(handle)} ${API_URL}/i/${handle}` }).catch(() => {});
  return (
    <Card>
      <View style={{ gap: 2 }}>
        <Text style={{ fontWeight: "600" }}>Bring your friends</Text>
        <Text tone="muted" style={{ fontSize: 14 }}>
          Send your link on WhatsApp, Instagram or anywhere. It opens your profile, ready to follow.
        </Text>
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        <Button small title="Invite friends" onPress={send} />
        <Button small title="Invite story" variant="secondary" onPress={() => router.push(shareHref({ kind: "invite" }))} />
      </View>
      <Text variant="caption" style={{ color: t.muted2 }}>
        For a story, add this link with Instagram&apos;s Link sticker:{" "}
        <Text selectable variant="caption">
          {`${API_URL}/i/${handle}`}
        </Text>
      </Text>
    </Card>
  );
}
