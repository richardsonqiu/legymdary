import { AUTO_RULE, DIRECT_SYNC, BADGES, CATEGORIES, CATEGORY_INFO, DEVICE_LABEL, formatPretty, type ConnectionsResponse, type Device } from "@legymdary/shared";
import { File, Paths } from "expo-file-system";
import { useRouter, type Href } from "expo-router";
import * as Sharing from "expo-sharing";
import { Linking, Platform, Pressable, View } from "react-native";
import { ago, BackRow, ConnectionRow, Muted } from "../src/account/ui";
import { useConnections } from "../src/api/account";
import { deviceToday, invalidate, useMutation, useRefreshAll } from "../src/api/hooks";
import { useMyProfile } from "../src/api/social";
import { useBadges, useWeek } from "../src/api/week";
import { API_URL, useAuth } from "../src/auth";
import { BadgeRow } from "../src/badges/parts";
import { useHealthStatus } from "../src/health/useHealthStatus";
import { Avatar, userHref } from "../src/social/parts";
import { GoalRows } from "../src/week/WeekCard";
import { useTheme, useThemeChoice, type ThemeChoice } from "../src/theme";
import { Button, Card, Icon, QueryBoundary, Screen, Section, SkeletonRows, SubTabs, Text, confirm } from "../src/ui";

const THEMES: { value: ThemeChoice; label: string }[] = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "Auto" },
];

const EXPORTS = [
  ["workouts", "Workouts and sets"],
  ["meals", "Food log"],
  ["body", "Body stats"],
  ["garmin", "Watch daily data"],
] as const;

/** You, in one place: who you are on Social, your week, badges, sources, export and sign out. */
export default function Account() {
  const router = useRouter();
  const t = useTheme();
  const { api, user, signOut } = useAuth();
  const { choice, setChoice } = useThemeChoice();
  const { run, isBusy } = useMutation();
  const q = useConnections();
  const c = q.data;
  const me = useMyProfile();
  const week = useWeek();
  const badges = useBadges();
  const p = me.data?.profile;
  const all = useRefreshAll([q, me, week, badges]);
  const go = (to: string) => router.push(to as Href);

  const exportCsv = (type: (typeof EXPORTS)[number][0]) =>
    run(
      `export-${type}`,
      async () => {
        const { uri, headers } = await api.exportCsv(type);
        const file = new File(Paths.cache, `one-up-${type}-${deviceToday()}.csv`);
        const saved = await File.downloadFileAsync(uri, file, { headers, idempotent: true });
        if (!(await Sharing.isAvailableAsync())) throw new Error("Sharing isn't available on this device.");
        // The share sheet saves to Files / Drive or sends it to another app.
        await Sharing.shareAsync(saved.uri, { mimeType: "text/csv", dialogTitle: "Save or share your export", UTI: "public.comma-separated-values-text" });
      },
      "Couldn't export",
    );

  const onSignOut = async () => {
    if (await confirm({ title: "Sign out?", message: "Sign out of One Up on this phone.", confirmText: "Sign out", destructive: true })) await signOut();
  };
  const openWeb = (path: string) => void Linking.openURL(`${API_URL}${path}`);

  return (
    <Screen header={<BackRow />} onRefresh={all.refresh} refreshing={all.refreshing}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
        <Avatar name={p?.displayName || user?.name || user?.email || "?"} size={76} />
        <View style={{ flex: 1 }}>
          <Text variant="title" numberOfLines={1} accessibilityRole="header">
            {p?.displayName ?? user?.name ?? "You"}
          </Text>
          <Text numberOfLines={1} style={{ fontSize: 14, color: t.muted2 }}>
            {p ? `@${p.handle}${p.isPrivate ? " · private" : ""}` : user?.email}
          </Text>
          {p && me.data ? (
            <Text tone="muted" style={{ fontSize: 14 }}>
              {me.data.followers} follower{me.data.followers === 1 ? "" : "s"} · {me.data.following} following
            </Text>
          ) : null}
        </View>
      </View>
      {p ? (
        <View style={{ flexDirection: "row", gap: 8 }}>
          <View style={{ flex: 1 }}>
            <Button small title="Edit profile" variant="secondary" onPress={() => go("/social/profile")} />
          </View>
          <View style={{ flex: 1 }}>
            <Button small title="See public page" variant="secondary" onPress={() => router.push(userHref(p.handle))} />
          </View>
        </View>
      ) : me.data ? (
        <Button title="Set up my Social profile" onPress={() => go("/social/profile")} />
      ) : null}

      {week.data ? (
        <Section title="This week" action="Change goals →" onAction={() => go("/goals")}>
          <Card>
            <GoalRows week={week.data} />
          </Card>
        </Section>
      ) : null}

      {badges.data ? (
        <Section title={`Badges (${badges.data.earned.length})`} action={`All ${BADGES.length} →`} onAction={() => go("/badges")}>
          <Card>{badges.data.earned.length ? <BadgeRow ids={badges.data.earned.map((e) => e.id)} share /> : <Muted>Your first one is close: hit one of your goals this week.</Muted>}</Card>
        </Section>
      ) : null}

      <Section title="Appearance">
        <SubTabs tabs={THEMES} value={choice} onChange={setChoice} />
        <Muted>Auto is dark from 7 PM to 6 AM, like the web.</Muted>
      </Section>

      <Section title="Watch and phone">
        <QueryBoundary loading={false} error={q.error} hasData={q.hasData} onRetry={() => void q.refresh()}>
          {c ? <Sources c={c} /> : <SkeletonRows count={2} height={76} />}
        </QueryBoundary>
      </Section>

      {c ? <SourcePrefs c={c} /> : null}

      <Section title="Plan">
        <ConnectionRow icon="target" title="Goal and plan" status="Target weight, pace, calories and your details" onPress={() => router.dismissTo({ pathname: "/progress", params: { tab: "goal" } } as unknown as Href)} />
      </Section>

      <Section title="Body scans">
        <ConnectionRow icon="scale" title="InBody" status="Add scans. Open on web" onPress={() => openWeb("/stats#inbody")} />
      </Section>

      <Section title="Files">
        <ConnectionRow icon="sheet" title="Import workouts from a spreadsheet" status="Open on web" onPress={() => openWeb("/connect/import")} />
        <Card style={{ gap: 8 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Icon name="download" size={16} color={t.muted} />
            <Text style={{ fontWeight: "500" }}>Export your data (CSV)</Text>
          </View>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            {EXPORTS.map(([type, label]) => (
              <Pressable
                key={type}
                accessibilityRole="button"
                accessibilityLabel={`Export ${label}`}
                disabled={isBusy(`export-${type}`)}
                onPress={() => void exportCsv(type)}
                style={({ pressed }) => ({ width: "48.5%", minHeight: 44, justifyContent: "center", borderRadius: 10, paddingHorizontal: 12, backgroundColor: t.dark ? "rgba(45,45,43,0.6)" : "rgba(228,228,222,0.6)", opacity: pressed || isBusy(`export-${type}`) ? 0.6 : 1 })}
              >
                <Text style={{ fontSize: 14 }}>{label}</Text>
              </Pressable>
            ))}
          </View>
        </Card>
      </Section>

      <ConnectionRow icon="info" title="Privacy and data" status="AI, policies, delete account" onPress={() => go("/privacy")} />

      <Button title="Sign out" variant="secondary" icon={<Icon name="logout" size={18} color={t.text} />} onPress={() => void onSignOut()} />
      {p ? <Muted>Signed in as {user?.email}</Muted> : null}
    </Screen>
  );
}

function Sources({ c }: { c: ConnectionsResponse }) {
  const router = useRouter();
  const g = c.garmin;
  const ios = Platform.OS === "ios";
  const hs = useHealthStatus();
  const phone = ios ? !!c.apple || hs.connected : hs.connected;
  const phoneStatus = ios
    ? c.apple
      ? `Synced ${ago(c.apple.importedAt)}${c.apple.lastDate ? ` · data to ${formatPretty(c.apple.lastDate)}` : ""}`
      : "Not set up"
    : phone
      ? `Connected${hs.last ? ` · synced ${ago(hs.last)}` : ""}`
      : "Not set up";
  return (
    <View style={{ gap: 8 }}>
      {DIRECT_SYNC.garmin ? (
      <ConnectionRow
        icon="watch"
        title="Garmin"
        on={!!g && g.status !== "error"}
        status={g ? (g.lastError ? "Connected, last sync had a problem" : g.lastSyncAt ? `Connected · synced ${ago(g.lastSyncAt)}` : "Connected") : "Not connected"}
        note={g ? undefined : "Syncs calories burned, sleep, recovery and activities on its own"}
        onPress={() => router.push("/garmin" as Href)}
      />
      ) : null}
      <ConnectionRow
        icon={ios ? "apple" : "heart"}
        title={ios ? "Apple Health" : "Health Connect"}
        on={phone}
        status={phoneStatus}
        note={phone ? undefined : ios ? "Apple Watch and iPhone data, synced from this phone" : "Data from your phone and watch apps"}
        onPress={() => router.push("/health" as Href)}
      />
      {DIRECT_SYNC.oura ? (
      <ConnectionRow icon="ring" title="Oura Ring" on={c.oura} status={c.oura ? "Connected. Open on web" : "Not connected. Open on web"} note="Set up and manage on the website" onPress={() => void Linking.openURL(`${API_URL}/oura`)} />
      ) : null}
      {DIRECT_SYNC.garmin ? (
      <ConnectionRow icon="sheet" title="All Garmin data" status="Open on web" note="Browse every day Garmin sent" onPress={() => void Linking.openURL(`${API_URL}/garmin/data`)} />
      ) : null}
      {(c.paused ?? []).map((d) => (
        <ConnectionRow key={d} icon={d === "oura" ? "ring" : "watch"} title={d === "oura" ? "Oura" : "Garmin"} on={false} status="Sync has ended. Your history is kept" note="Manage or delete it on the website" onPress={() => void Linking.openURL(`${API_URL}/${d}`)} />
      ))}
      <Muted>{DIRECT_SYNC.garmin && g && phone ? AUTO_RULE : `Wear a Garmin, Oura or another device? Turn on ${ios ? "Apple Health" : "Health Connect"} in its app, and One Up reads it from there.`}</Muted>
    </View>
  );
}

/** "Which device for what" (the web card), shown when there are two or more sources. */
function SourcePrefs({ c }: { c: ConnectionsResponse }) {
  const { api } = useAuth();
  const { run, busy } = useMutation();
  const devices: Device[] = [c.garmin ? "garmin" : null, c.oura ? "oura" : null, c.apple ? "apple" : null, c.healthConnect ? "health_connect" : null].filter((d): d is Device => !!d);
  if (devices.length < 2) return null;
  const pick = (cat: (typeof CATEGORIES)[number], v: string) =>
    void run(
      cat,
      async () => {
        await api.setSourcePrefs({ ...c.prefs, [cat]: v });
        invalidate();
      },
      "Couldn't save",
    );
  return (
    <Section title="Which device for what">
      <Card style={{ gap: 14 }}>
        <Text tone="muted" style={{ fontSize: 14 }}>
          {AUTO_RULE} Or pick one device for a kind of data; the other fills days it has nothing for.
        </Text>
        {CATEGORIES.map((cat) => (
          <View key={cat} style={{ gap: 6 }}>
            <Text style={{ fontSize: 14, fontWeight: "500" }}>
              {CATEGORY_INFO[cat].label}
              {busy === cat ? "  Saving…" : ""}
            </Text>
            <SubTabs
              tabs={[{ value: "auto", label: "Auto" }, ...devices.map((d) => ({ value: d as string, label: d === "apple" ? "Apple" : DEVICE_LABEL[d] }))]}
              value={devices.includes(c.prefs[cat] as Device) ? c.prefs[cat] : "auto"}
              onChange={(v) => v !== c.prefs[cat] && pick(cat, v)}
            />
            <Muted>{CATEGORY_INFO[cat].covers}</Muted>
          </View>
        ))}
      </Card>
    </Section>
  );
}
