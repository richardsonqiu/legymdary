import { Linking, View } from "react-native";
import { API_URL, useAuth } from "../auth";
import { Button, Card, confirm, Text, useToast } from "../ui";

/** Privacy Policy, Terms and Delete account (same as the web Connections page). */
export function AccountSection() {
  const { api, signOut } = useAuth();
  const toast = useToast();
  async function del() {
    const first = await confirm({
      title: "Delete your account?",
      message: "This deletes your account and all its data now: meals, workouts, body stats and data from every connected device. It can't be undone.",
      confirmText: "Continue",
      destructive: true,
    });
    if (!first) return;
    const sure = await confirm({ title: "Delete everything?", message: "Last check. Your data will be gone for good.", confirmText: "Delete forever", destructive: true });
    if (!sure) return;
    try {
      await api.deleteAccount();
      await signOut();
    } catch {
      toast.show("Couldn't delete the account. Check your connection and try again.");
    }
  }
  return (
    <Card style={{ gap: 10 }}>
      <View style={{ flexDirection: "row", gap: 16 }}>
        <Text style={{ textDecorationLine: "underline" }} onPress={() => void Linking.openURL(`${API_URL}/privacy`)} accessibilityRole="link">
          Privacy Policy
        </Text>
        <Text style={{ textDecorationLine: "underline" }} onPress={() => void Linking.openURL(`${API_URL}/terms`)} accessibilityRole="link">
          Terms of Service
        </Text>
      </View>
      <Text tone="muted" variant="caption">
        For general fitness and wellness, not medical advice.
      </Text>
      <Button title="Delete account" variant="secondary" onPress={() => void del()} />
    </Card>
  );
}
