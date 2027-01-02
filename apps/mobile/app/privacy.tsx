import { CONSENT_COPY, SHARE_COPY } from "@legymdary/shared";
import { useRouter, type Href } from "expo-router";
import { Switch, View } from "react-native";
import { openLegal } from "../src/account/Consent";
import { deleteMyAccount } from "../src/account/deleteAccount";
import { BackRow, ConnectionRow, Muted } from "../src/account/ui";
import { useMutation } from "../src/api/hooks";
import { useAuth } from "../src/auth";
import { useTheme } from "../src/theme";
import { Button, Card, Screen, Section, Text } from "../src/ui";

const CHOICES = [
  { key: "ai", title: CONSENT_COPY.aiTitle, hint: CONSENT_COPY.ai, unset: true },
  { key: "share", title: SHARE_COPY.title, hint: SHARE_COPY.hint, unset: false },
] as const;

/** AI and anonymous stats on or off, the policies, and leaving (the web's /profile/privacy). */
export default function Privacy() {
  const router = useRouter();
  const t = useTheme();
  const { api, consent, setConsent, signOut } = useAuth();
  const { run, isBusy } = useMutation();
  const set = async (key: "ai" | "share", on: boolean) => {
    const c = await run(key, () => api.saveConsent({ [key]: on }), "Couldn't save");
    if (c) setConsent(c);
  };
  const remove = async () => {
    if (await run("delete", () => deleteMyAccount(api), "Couldn't delete it")) await signOut();
  };
  return (
    <Screen header={<BackRow />}>
      <Text variant="display" accessibilityRole="header">
        Privacy and data
      </Text>
      <Card style={{ gap: 18 }}>
        {CHOICES.map(({ key, title, hint, unset }) => {
          const on = consent?.[key] ?? unset;
          return (
            <View key={key} style={{ flexDirection: "row", alignItems: "center", gap: 16 }}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={{ fontWeight: "500" }}>{title}</Text>
                <Muted>{hint}</Muted>
              </View>
              <Switch accessibilityLabel={title} value={on} disabled={isBusy(key)} onValueChange={(v) => void set(key, v)} trackColor={{ true: t.accent, false: t.controlBorder }} thumbColor={on ? "#191919" : "#ffffff"} ios_backgroundColor={t.controlBorder} />
            </View>
          );
        })}
      </Card>
      <View style={{ gap: 8 }}>
        <ConnectionRow icon="people" title="What others see" status="Your Social profile and stats" onPress={() => router.push("/social/profile" as Href)} />
        <ConnectionRow icon="info" title="How anonymous stats work" status="Opens the website" onPress={() => openLegal("privacy#sharing")} />
        <ConnectionRow icon="info" title="Privacy Policy" status="Opens the website" onPress={() => openLegal("privacy")} />
        <ConnectionRow icon="info" title="Terms" status="Opens the website" onPress={() => openLegal("terms")} />
      </View>
      <Section title="Leave One Up">
        <Button title="Delete my account" variant="danger" loading={isBusy("delete")} onPress={() => void remove()} />
        <Muted>Removes your account and all your data. It can't be undone. Export your data from your profile first if you want a copy.</Muted>
      </Section>
    </Screen>
  );
}
