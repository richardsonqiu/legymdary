import { File, Paths } from "expo-file-system";
import { useRouter } from "expo-router";
import * as Sharing from "expo-sharing";
import { useState } from "react";
import { deviceToday, errorMessage, useMutation } from "../src/api/hooks";
import { useAuth } from "../src/auth";
import { GarminSection } from "../src/connect/GarminSection";
import { HealthSection } from "../src/health/HealthSection";
import { Button, Card, ListRow, Screen, Section, StaleBanner, Text, confirm } from "../src/ui";

/** The same exports as the web account menu (app/api/export). */
const EXPORTS = [
  { type: "workouts", title: "Workouts & sets", subtitle: "Every set you logged" },
  { type: "meals", title: "Food log", subtitle: "Meals, calories and macros" },
  { type: "body", title: "Body stats", subtitle: "Weight, waist and body fat" },
  { type: "garmin", title: "Watch daily data", subtitle: "Steps, burn, sleep and HRV per day" },
] as const;

/** Account: who is signed in, connections, CSV export and sign out (the web's account menu and Connections page). */
export default function Account() {
  const router = useRouter();
  const { api, user, signOut } = useAuth();
  const { run, isBusy } = useMutation();
  const [error, setError] = useState<string | null>(null);

  const exportCsv = (type: (typeof EXPORTS)[number]["type"]) =>
    run(`export-${type}`, async () => {
      setError(null);
      try {
        const { uri, headers } = await api.exportCsv(type);
        const file = new File(Paths.cache, `one-up-${type}-${deviceToday()}.csv`);
        const saved = await File.downloadFileAsync(uri, file, { headers, idempotent: true });
        if (!(await Sharing.isAvailableAsync())) return setError("Sharing isn't available on this device.");
        // The share sheet saves to Files / Drive or sends it to another app.
        await Sharing.shareAsync(saved.uri, { mimeType: "text/csv", dialogTitle: "Save or share your export", UTI: "public.comma-separated-values-text" });
      } catch (e) {
        setError(errorMessage(e));
      }
    });

  return (
    <Screen title="Account" right={<Button title="Back" variant="ghost" small onPress={() => router.back()} />}>
      <Card>
        <Text variant="heading">{user?.name ?? "You"}</Text>
        <Text variant="body" tone="muted">
          {user?.email}
        </Text>
      </Card>

      <ListRow title="Goal and plan" subtitle="Target, pace and daily calories" onPress={() => router.navigate("/progress")} />

      <Section title="Connections">
        <HealthSection />
        <GarminSection />
        <Text variant="caption" tone="muted">
          Oura, an Apple Health export file and spreadsheet imports are set up on the website (Connections). What they bring in shows here too.
        </Text>
      </Section>

      <Section title="Export CSV">
        <StaleBanner error={error} />
        {EXPORTS.map((x) => (
          <ListRow key={x.type} title={x.title} subtitle={isBusy(`export-${x.type}`) ? "Preparing..." : x.subtitle} onPress={() => void exportCsv(x.type)} />
        ))}
      </Section>

      <Button
        title="Sign out"
        variant="ghost"
        onPress={() =>
          void confirm({ title: user?.email ?? "Account", message: "Sign out of One Up on this phone?", confirmText: "Sign out", destructive: true }).then((yes) => {
            if (yes) void signOut();
          })
        }
      />
    </Screen>
  );
}
