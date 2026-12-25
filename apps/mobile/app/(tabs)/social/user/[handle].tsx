import { useLocalSearchParams, useRouter, type Href } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { BackRow } from "../../../../src/account/ui";
import { useMutation } from "../../../../src/api/hooks";
import { useSocialActions, useUserProfile } from "../../../../src/api/social";
import { BadgeRow } from "../../../../src/badges/parts";
import { Avatar, DayCard, FollowButton, ReportSheet, SharedWorkoutCard } from "../../../../src/social/parts";
import { useTheme } from "../../../../src/theme";
import { Button, Card, Collapsible, confirm, Icon, QueryBoundary, Screen, Section, Text } from "../../../../src/ui";

/** Someone's profile: the stats they chose to show, recent activities and published workouts. */
export default function UserScreen() {
  const router = useRouter();
  const t = useTheme();
  const { handle: raw } = useLocalSearchParams<{ handle: string }>();
  const handle = String(raw).toLowerCase();
  const q = useUserProfile(handle);
  const act = useSocialActions();
  const { run, isBusy } = useMutation();
  const [reporting, setReporting] = useState(false);
  const u = q.data;
  const p = u?.person;
  const self = p?.relation === "self";
  const block = async () => {
    if (!(await confirm({ title: `Block @${handle}?`, message: "You won't see each other anywhere on Social.", confirmText: "Block", destructive: true }))) return;
    if ((await run("block", () => act.person(handle, "block"))) !== undefined) router.back();
  };
  return (
    <Screen header={<BackRow />} onRefresh={() => void q.refresh()} refreshing={q.refreshing}>
      <QueryBoundary loading={q.loading} error={q.error} hasData={q.hasData} onRetry={() => void q.refresh()}>
        {u && p ? (
          <>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
              <Avatar name={p.name} size={64} />
              <View style={{ flex: 1 }}>
                <Text variant="title" numberOfLines={1} accessibilityRole="header">
                  {p.name}
                </Text>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                  <Text style={{ fontSize: 14, color: t.muted2 }}>@{p.handle}</Text>
                  {p.isPrivate ? <Icon name="lock" size={14} color={t.muted2} /> : null}
                </View>
                <Text tone="muted" style={{ fontSize: 13 }}>
                  {u.followers} follower{u.followers === 1 ? "" : "s"} · {u.following} following
                </Text>
              </View>
              <FollowButton handle={p.handle} relation={p.relation} isPrivate={p.isPrivate} />
            </View>
            {p.bio ? <Text tone="muted">{p.bio}</Text> : null}
            {self ? (
              <Card style={{ flexDirection: "row", alignItems: "center" }}>
                <Text tone="muted" style={{ flex: 1, fontSize: 14 }}>
                  {p.isPrivate ? "This is what your followers see." : "This is what others see."}
                </Text>
                <Button small title="Change" variant="secondary" onPress={() => router.push("/social/profile" as Href)} />
              </Card>
            ) : null}

            {u.locked ? (
              <Card>
                <Text tone="muted" style={{ fontSize: 14 }}>
                  This account is private. Follow {p.name} to ask to see their stats and activities.
                </Text>
              </Card>
            ) : u.stats.length ? (
              <Section title="Stats">
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                  {u.stats.map((s, i) => (
                    <Card key={i} style={{ flexBasis: "47%", flexGrow: 1, gap: 4 }}>
                      <Text variant="caption" style={{ color: t.muted2 }}>
                        {s.label}
                      </Text>
                      <Text variant="title" adjustsFontSizeToFit numberOfLines={1} style={{ fontSize: 20 }}>
                        {s.value}
                      </Text>
                      {s.sub ? (
                        <Text variant="caption" style={{ color: t.muted2 }}>
                          {s.sub}
                        </Text>
                      ) : null}
                    </Card>
                  ))}
                </View>
              </Section>
            ) : (
              <Text style={{ fontSize: 14, color: t.muted2 }}>{self ? "You aren't sharing any stats yet." : `${p.name} doesn't share stats.`}</Text>
            )}
            {u.badges?.length ? (
              <Section title={`Badges (${u.badges.length})`}>
                <Card>
                  <BadgeRow ids={u.badges} />
                </Card>
              </Section>
            ) : null}
            {u.days?.length ? (
              <Section title="Recent activities">
                {u.days.map((d) => (
                  <DayCard key={d.key} day={d} linkOwner={false} />
                ))}
              </Section>
            ) : null}
            {u.workouts.length ? (
              <Section title="Published workouts">
                {u.workouts.map((w) => (
                  <SharedWorkoutCard key={w.id} w={w} />
                ))}
              </Section>
            ) : null}
            {self ? null : (
              <Collapsible title="More">
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                  <Button small title="Remove follower" variant="secondary" loading={isBusy("remove")} onPress={() => void run("remove", () => act.person(handle, "remove"))} />
                  <Button small title="Block" variant="danger" loading={isBusy("block")} onPress={() => void block()} />
                  <Button small title="Report" variant="danger" onPress={() => setReporting(true)} />
                </View>
              </Collapsible>
            )}
            <ReportSheet visible={reporting} onClose={() => setReporting(false)} what="account" send={(reason) => act.person(handle, "report", reason)} />
          </>
        ) : null}
      </QueryBoundary>
    </Screen>
  );
}
