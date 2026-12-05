import { noNightMessage, type HomeScores } from "@legymdary/shared";
import { useRouter, type Href } from "expo-router";
import { Platform, View } from "react-native";
import { invalidate, useMutation } from "../api/hooks";
import { useAuth } from "../auth";
import { getPermissionState, healthName, sync } from "../health/health";
import { openHealthApp, useReturnSyncing } from "../health/openHealthApp";
import { useTheme } from "../theme";
import { Button, Icon, Text, useTones, useToast } from "../ui";

/** The phone's own health store, as the server names it. */
const PHONE = Platform.OS === "ios" ? "Apple Health" : "Health Connect";

/**
 * Home, when a connected watch, ring or phone has no night for today: say that nothing is
 * here yet (never show yesterday's), with the way to fetch it (web TodayDataNotice).
 */
export function TodayNotice({ today, scores }: { today: string; scores: HomeScores }) {
  const router = useRouter();
  const t = useTheme();
  const tones = useTones();
  const toast = useToast();
  const { api, user } = useAuth();
  const { run, isBusy } = useMutation();
  const returnSyncing = useReturnSyncing();
  const sources = scores.sources ?? [];
  if (!sources.length || scores.sleepScore != null || scores.sleepHours != null) return null;
  const m = noNightMessage({ date: today, today, lastNight: null, todaySynced: !!scores.todaySynced, sources, onPhone: PHONE });
  const phone = sources.includes(PHONE);
  const garmin = sources.includes("Garmin");

  const syncPhone = () =>
    void run(
      "phone",
      async () => {
        // Not allowed on this phone yet: the Health screen asks for access.
        if (user?.id == null || (await getPermissionState()) !== "granted") return router.push("/health" as Href);
        const r = await sync(api, String(user.id));
        if (r.empty) toast.show(`${healthName} has nothing new yet`);
        invalidate();
      },
      "Couldn't sync",
    );
  const syncGarmin = () =>
    void run(
      "garmin",
      async () => {
        const r = await api.syncGarmin();
        if (!r.ok) toast.show(r.error ?? "Garmin sync failed.");
        invalidate();
      },
      "Couldn't sync",
    );

  return (
    <View style={{ flexDirection: "row", gap: 12, borderRadius: 24, borderWidth: 1, borderStyle: "dashed", borderColor: t.controlBorder, backgroundColor: t.dark ? "rgba(34,34,33,0.72)" : "rgba(255,255,255,0.78)", padding: 16 }}>
      {toast.node}
      <Icon name="watch" size={20} color={tones.info} />
      <View style={{ flex: 1, gap: 6 }}>
        <Text style={{ fontWeight: "600" }}>{m.title}</Text>
        <Text tone="muted" style={{ fontSize: 14 }}>
          {m.body}
        </Text>
        {phone || garmin ? (
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {phone ? <Button title={`Open ${healthName}`} small onPress={() => void run("open", openHealthApp, `Couldn't open ${healthName}`)} /> : null}
            {phone ? <Button title={`Sync ${healthName} now`} small variant="secondary" loading={isBusy("phone") || returnSyncing} onPress={syncPhone} /> : null}
            {garmin ? <Button title="Sync Garmin now" small variant="secondary" loading={isBusy("garmin")} onPress={syncGarmin} /> : null}
          </View>
        ) : null}
      </View>
    </View>
  );
}
