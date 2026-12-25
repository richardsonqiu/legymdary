import { HANDLE_RE, SHARE_STATS, suggestHandle, type MyProfileResponse, type ShareStat } from "@legymdary/shared";
import { useRouter, type Href } from "expo-router";
import { useState } from "react";
import { Pressable, Switch, View } from "react-native";
import { BackRow } from "../../../src/account/ui";
import { useMutation } from "../../../src/api/hooks";
import { useMyProfile, useSocialActions } from "../../../src/api/social";
import { useTheme } from "../../../src/theme";
import { Button, Card, confirm, QueryBoundary, Screen, Section, Text, TextField } from "../../../src/ui";

function Toggle({ label, hint, on, onChange }: { label: string; hint: string; on: boolean; onChange: (v: boolean) => void }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 16, paddingVertical: 10 }}>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 14, fontWeight: "500" }}>{label}</Text>
        <Text variant="caption" style={{ color: t.muted2 }}>
          {hint}
        </Text>
      </View>
      <Switch accessibilityLabel={label} accessibilityHint={hint} value={on} onValueChange={onChange} trackColor={{ true: t.accent, false: t.controlBorder }} thumbColor={on ? "#191919" : "#ffffff"} ios_backgroundColor={t.controlBorder} />
    </View>
  );
}

/** Who you are on Social, who may see you, and which stats. Every stat starts off. */
export default function ProfileScreen() {
  const me = useMyProfile();
  return (
    <Screen header={<BackRow />}>
      <View>
        <Text variant="display" accessibilityRole="header">
          Your Social profile
        </Text>
        <Text tone="muted" style={{ fontSize: 14 }}>
          Choose what other people see
        </Text>
      </View>
      <QueryBoundary loading={me.loading} error={me.error} hasData={me.hasData} onRetry={() => void me.refresh()}>
        {/* The key keeps what you typed when a background refresh lands. */}
        {me.data ? <Form key={me.data.profile?.handle ?? "new"} me={me.data} /> : null}
      </QueryBoundary>
    </Screen>
  );
}

function Form({ me }: { me: MyProfileResponse }) {
  const router = useRouter();
  const t = useTheme();
  const act = useSocialActions();
  const { run, isBusy } = useMutation();
  const p = me.profile;
  const [name, setName] = useState(p?.displayName ?? me.suggestedName);
  const [handle, setHandle] = useState(p?.handle ?? suggestHandle(me.suggestedName));
  const [bio, setBio] = useState(p?.bio ?? "");
  const [isPrivate, setPrivate] = useState(p?.isPrivate ?? false);
  const [shared, setShared] = useState<ShareStat[]>(p?.shared ?? []);
  const [showBadges, setShowBadges] = useState(p?.showBadges ?? false);
  const all = shared.length === SHARE_STATS.length && showBadges;
  const back = () => (router.canGoBack() ? router.back() : router.replace("/social" as Href));
  const leave = async () => {
    if (!(await confirm({ title: "Leave Social?", message: "Your profile, followers, thumbs up and published workouts are removed. Your training and food data stay.", confirmText: "Leave", destructive: true }))) return;
    if ((await run("leave", act.leave)) !== undefined) router.replace("/social" as Href);
  };
  return (
    <>
      <Card>
        <TextField label="Name" value={name} onChangeText={setName} maxLength={40} />
        <TextField label="Handle" value={handle} onChangeText={(v) => setHandle(v.toLowerCase().replace(/[^a-z0-9_]/g, ""))} maxLength={20} autoCapitalize="none" autoCorrect={false} />
        <Text variant="caption" style={{ color: t.muted2 }}>
          3 to 20 letters, numbers or underscores. People find you by it.
        </Text>
        <TextField label="Bio (optional)" value={bio} onChangeText={setBio} maxLength={160} placeholder="Lifting before work, cooking after" />
      </Card>
      <Section title="What others can see" action={all ? "Turn all off" : "Turn all on"} onAction={() => (setShared(all ? [] : SHARE_STATS.map((s) => s.key)), setShowBadges(!all))}>
        <Card style={{ gap: 0, paddingVertical: 6 }}>
          <Toggle label="Badges" hint="The ones you have earned" on={showBadges} onChange={setShowBadges} />
          {SHARE_STATS.map((s) => (
            <Toggle key={s.key} label={s.label} hint={s.hint} on={shared.includes(s.key)} onChange={(on) => setShared(on ? [...shared, s.key] : shared.filter((k) => k !== s.key))} />
          ))}
        </Card>
        <Text variant="caption" style={{ color: t.muted2 }}>
          Everything is off until you turn it on. Meals, photos, weight and heart rate are never shown.
        </Text>
      </Section>
      <Section title="Who can see you">
        <Card style={{ paddingVertical: 6 }}>
          <Toggle label="Private account" hint="You accept each follower. Others only see your name, bio and workouts you publish" on={isPrivate} onChange={setPrivate} />
        </Card>
      </Section>
      <Button
        title={p ? "Save" : "Join Social"}
        loading={isBusy("save")}
        disabled={!name.trim() || !HANDLE_RE.test(handle)}
        onPress={() => void run("save", () => act.saveProfile({ handle, displayName: name.trim(), bio: bio.trim() || null, isPrivate, shared, showBadges }), "Couldn't save").then((r) => r !== undefined && back())}
      />
      {p ? (
        <Pressable accessibilityRole="button" disabled={isBusy("leave")} onPress={() => void leave()} style={{ minHeight: 44, justifyContent: "center" }}>
          <Text variant="caption" style={{ textAlign: "center", color: t.muted2, textDecorationLine: "underline" }}>
            Leave Social
          </Text>
        </Pressable>
      ) : null}
    </>
  );
}
