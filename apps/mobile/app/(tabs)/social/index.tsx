import type { FeedDay, FeedScope, Person, PersonAction, WorkoutSort } from "@legymdary/shared";
import { useLocalSearchParams, useRouter, type Href } from "expo-router";
import { useEffect, useState } from "react";
import { Linking, Pressable, View } from "react-native";
import { useMutation } from "../../../src/api/hooks";
import { useFacebookFriends, useFeed, useMyProfile, usePeopleList, usePeopleSearch, useSharedWorkouts, useSocialActions } from "../../../src/api/social";
import { API_URL, useAuth } from "../../../src/auth";
import { InviteCard } from "../../../src/social/InviteCard";
import { Avatar, DayCard, PersonRow, SharedWorkoutCard, useSettled } from "../../../src/social/parts";
import { useTheme } from "../../../src/theme";
import { Challenge } from "../../../src/week/Challenge";
import { Button, Card, EmptyState, Icon, PhotoBanner, QueryBoundary, Screen, Section, Segmented, SkeletonRows, SubTabs, Text, TextField } from "../../../src/ui";

type Tab = "feed" | "challenge" | "workouts" | "people";
const TABS: { value: Tab; label: string }[] = [
  { value: "feed", label: "Feed" },
  { value: "challenge", label: "Challenge" },
  { value: "workouts", label: "Workouts" },
  { value: "people", label: "People" },
];
const PROFILE = "/social/profile" as Href;
const dayKey = (i: FeedDay) => `${i.owner.handle}/${i.key}`;

/** Social, with the web's four sub-tabs. */
export default function Social() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("feed");
  const params = useLocalSearchParams<{ tab?: string }>();
  useEffect(() => {
    if (TABS.some((x) => x.value === params.tab)) {
      setTab(params.tab as Tab);
      router.setParams({ tab: undefined });
    }
  }, [params.tab, router]);
  const me = useMyProfile();
  const joined = !!me.data?.profile;
  return (
    <Screen
      onRefresh={() => void me.refresh()}
      refreshing={me.refreshing}
      header={
        <View style={{ gap: 20 }}>
          <SubTabs tabs={TABS} value={tab} onChange={setTab} />
          {joined || !me.data ? null : <PhotoBanner photo="shadows" eyebrow="Train together" title="Social" subtitle="Follow friends, trade workouts" />}
        </View>
      }
    >
      <QueryBoundary loading={me.loading} error={me.error} hasData={me.hasData} onRetry={() => void me.refresh()}>
        {!joined ? (
          <Card>
            {[
              ["See what friends are doing.", "Their workouts, runs and rides in one feed."],
              ["Climb the weekly board.", "One challenge a week, against friends, your country or everyone. Rest days cost nothing."],
              ["Find workouts that work.", "Browse the ones with the most thumbs up and start them in a tap."],
              ["Show only what you choose.", "Every stat is off until you turn it on."],
            ].map(([a, b]) => (
              <Text key={a} tone="muted" style={{ fontSize: 14, lineHeight: 20 }}>
                <Text style={{ fontSize: 14, fontWeight: "600" }}>{a}</Text> {b}
              </Text>
            ))}
            <Button title="Set up my profile" onPress={() => router.push(PROFILE)} />
          </Card>
        ) : tab === "feed" ? (
          <Feed onPeople={() => setTab("people")} onWorkouts={() => setTab("workouts")} />
        ) : tab === "challenge" ? (
          <Challenge onPeople={() => setTab("people")} />
        ) : tab === "workouts" ? (
          <Library />
        ) : (
          <People />
        )}
      </QueryBoundary>
    </Screen>
  );
}

/** For someone who follows nobody yet: people to follow, an invite and workouts to try. */
function Discover({ handle, onPeople, onWorkouts }: { handle: string; onPeople: () => void; onWorkouts: () => void }) {
  const people = (usePeopleSearch("").data?.people ?? []).filter((p) => p.relation === "none").slice(0, 3);
  const workouts = (useSharedWorkouts("", "popular").data?.workouts ?? []).slice(0, 3);
  return (
    <>
      {people.length ? (
        <Section title="People to follow" action="See all" onAction={onPeople}>
          <Card style={{ gap: 0, paddingVertical: 6 }}>
            {people.map((p) => (
              <PersonRow key={p.handle} person={p} />
            ))}
          </Card>
        </Section>
      ) : null}
      <InviteCard handle={handle} />
      {workouts.length ? (
        <Section title="Workouts to try" action="See all" onAction={onWorkouts}>
          {workouts.map((w) => (
            <SharedWorkoutCard key={w.id} w={w} />
          ))}
        </Section>
      ) : null}
    </>
  );
}

function Feed({ onPeople, onWorkouts }: { onPeople: () => void; onWorkouts: () => void }) {
  const router = useRouter();
  const t = useTheme();
  const me = useMyProfile().data;
  const [picked, setScope] = useState<FeedScope | null>(null);
  // Nobody followed yet: start with everyone, so there is something to see.
  const scope = picked ?? (me?.following ? "following" : "everyone");
  const handle = me?.profile?.handle;
  return (
    <>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <View style={{ flex: 1 }}>
          <Text variant="display" accessibilityRole="header">
            Social
          </Text>
          <Text tone="muted" style={{ fontSize: 14 }}>
            {me?.followers} follower{me?.followers === 1 ? "" : "s"} · {me?.following} following
          </Text>
        </View>
        {me?.profile ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Your profile and settings" onPress={() => router.push("/account" as Href)}>
            <Avatar name={me.profile.displayName} size={44} />
          </Pressable>
        ) : null}
      </View>
      <Pressable accessibilityRole="search" accessibilityLabel="Search people" onPress={onPeople} style={{ minHeight: 48, flexDirection: "row", alignItems: "center", gap: 10, borderRadius: 14, borderWidth: 1, borderColor: t.controlBorder, paddingHorizontal: 14 }}>
        <Icon name="search" size={20} color={t.muted2} />
        <Text style={{ color: t.muted2 }}>Search people</Text>
      </Pressable>
      {me && me.following === 0 && handle ? <Discover handle={handle} onPeople={onPeople} onWorkouts={onWorkouts} /> : null}
      <Segmented
        options={[
          { value: "following", label: "Following" },
          { value: "everyone", label: "Everyone" },
        ]}
        value={scope}
        onChange={setScope}
      />
      {me?.requests ? (
        <Card onPress={onPeople} style={{ backgroundColor: t.accent, borderColor: t.accent }}>
          <Text style={{ color: t.onAccent, fontWeight: "600" }}>
            {me.requests} follow request{me.requests === 1 ? "" : "s"} →
          </Text>
        </Card>
      ) : null}
      {me && !me.profile?.shared.includes("activities") ? (
        <Pressable accessibilityRole="link" onPress={() => router.push(PROFILE)}>
          <Text tone="muted" style={{ fontSize: 14 }}>
            Your own workouts stay off the feed. <Text style={{ fontSize: 14, textDecorationLine: "underline" }}>Choose what you share</Text>
          </Text>
        </Pressable>
      ) : null}
      <FeedList key={scope} scope={scope} />
    </>
  );
}

function FeedList({ scope }: { scope: FeedScope }) {
  const router = useRouter();
  const { api } = useAuth();
  const q = useFeed(scope);
  const { run, isBusy } = useMutation();
  const [older, setOlder] = useState<{ days: FeedDay[]; next: string | null } | null>(null);
  const first = q.data?.days ?? [];
  const seen = new Set(first.map(dayKey));
  const next = older ? older.next : (q.data?.next ?? null);
  return (
    <QueryBoundary loading={q.loading} error={q.error} hasData={q.hasData} onRetry={() => void q.refresh()}>
      {first.length === 0 ? (
        <EmptyState
          icon="people"
          title={scope === "following" ? "No activities yet" : "Nobody has shared an activity this month"}
          description={scope === "following" ? "Follow people and their workouts, runs and rides from the last 30 days show here." : "Turn on activities in your profile and be the first."}
          action={scope === "everyone" ? <Button small title="Edit profile" onPress={() => router.push(PROFILE)} /> : undefined}
        />
      ) : null}
      {[...first, ...(older?.days ?? []).filter((d) => !seen.has(dayKey(d)))].map((d) => (
        <DayCard key={dayKey(d)} day={d} />
      ))}
      {next ? (
        <Button
          title="Show older"
          variant="secondary"
          loading={isBusy("older")}
          onPress={() => void run("older", () => api.feedDays(scope, next)).then((r) => r && setOlder({ days: [...(older?.days ?? []), ...r.days], next: r.next }))}
        />
      ) : null}
    </QueryBoundary>
  );
}

function Library() {
  const [text, setText] = useState("");
  const [sort, setSort] = useState<WorkoutSort>("popular");
  const search = useSettled(text.trim());
  const q = useSharedWorkouts(search, sort);
  const list = q.data?.workouts ?? [];
  return (
    <>
      <TextField accessibilityLabel="Search workouts" value={text} onChangeText={setText} placeholder="Search workouts, exercises or muscles" autoCorrect={false} returnKeyType="search" clearButtonMode="while-editing" maxLength={60} />
      <Segmented
        options={[
          { value: "popular", label: "Most thumbs up" },
          { value: "new", label: "Newest" },
        ]}
        value={sort}
        onChange={setSort}
      />
      <QueryBoundary loading={q.loading} error={q.error} hasData={q.hasData} onRetry={() => void q.refresh()}>
        {list.length === 0 ? (
          <EmptyState icon="train" title={search ? `Nothing matches "${search}"` : "No workouts published yet"} description={search ? "Try an exercise or a muscle." : "Open one of your finished workouts and tap Publish."} />
        ) : (
          list.map((w, i) => <SharedWorkoutCard key={w.id} w={w} rank={sort === "popular" && !search ? i + 1 : undefined} />)
        )}
      </QueryBoundary>
    </>
  );
}

function List({ title, people, actions }: { title: string; people?: Person[]; actions?: { label: string; action: PersonAction }[] }) {
  if (!people?.length) return null;
  return (
    <Section title={title}>
      <Card style={{ gap: 0, paddingVertical: 6 }}>
        {people.map((p) => (
          <PersonRow key={p.handle} person={p} actions={actions} />
        ))}
      </Card>
    </Section>
  );
}

/** Friends from Facebook who also connected here. Connecting happens on the website. */
function Facebook() {
  const t = useTheme();
  const q = useFacebookFriends();
  const act = useSocialActions();
  const { run, isBusy } = useMutation();
  const d = q.data;
  if (!d?.available) return null;
  return (
    <Card>
      <View style={{ gap: 2 }}>
        <Text style={{ fontWeight: "600" }}>Friends from Facebook</Text>
        <Text tone="muted" style={{ fontSize: 14 }}>
          {!d.connected ? "See which Facebook friends are here. Only people who connect Facebook too show up, and we never post anything." : d.people.length ? "They connected Facebook too." : "Nobody yet. Friends show up here once they connect Facebook as well."}
        </Text>
      </View>
      {d.people.map((p) => (
        <PersonRow key={p.handle} person={p} />
      ))}
      {d.connected ? (
        <Pressable accessibilityRole="button" disabled={isBusy("fb")} onPress={() => void run("fb", act.disconnectFacebook)} style={{ minHeight: 44, justifyContent: "center" }}>
          <Text variant="caption" style={{ color: t.muted2, textDecorationLine: "underline" }}>
            Disconnect Facebook
          </Text>
        </Pressable>
      ) : (
        <Button small title="Connect on the website" variant="secondary" onPress={() => void Linking.openURL(`${API_URL}/social/people`)} />
      )}
    </Card>
  );
}

function People() {
  const [text, setText] = useState("");
  const search = useSettled(text.trim());
  const found = usePeopleSearch(search);
  const requests = usePeopleList("requests").data?.people;
  const following = usePeopleList("following").data?.people;
  const followers = usePeopleList("followers").data?.people;
  const blocked = usePeopleList("blocked").data?.people;
  const handle = useMyProfile().data?.profile?.handle;
  const people = (found.data?.people ?? []).filter((p) => search || p.relation === "none");
  return (
    <>
      <TextField accessibilityLabel="Search people" value={text} onChangeText={setText} placeholder="Search by name or handle" autoCapitalize="none" autoCorrect={false} returnKeyType="search" clearButtonMode="while-editing" maxLength={40} />
      {search || !handle ? null : <InviteCard handle={handle} />}
      {search ? null : <Facebook />}
      {search ? null : (
        <List
          title="Follow requests"
          people={requests}
          actions={[
            { label: "Accept", action: "accept" },
            { label: "Decline", action: "decline" },
          ]}
        />
      )}
      {found.loading ? (
        <SkeletonRows />
      ) : found.error && !found.hasData ? (
        <QueryBoundary loading={false} error={found.error} hasData={false} onRetry={() => void found.refresh()}>
          {null}
        </QueryBoundary>
      ) : people.length ? (
        <List title={search ? "Results" : "People to follow"} people={people} />
      ) : search ? (
        <Text tone="muted" style={{ fontSize: 14 }}>
          Nobody matches "{search}". People show here once they join Social.
        </Text>
      ) : null}
      {search ? null : (
        <>
          <List title="Following" people={following} />
          <List title="Followers" people={followers} />
          <List title="Blocked" people={blocked} actions={[{ label: "Unblock", action: "unblock" }]} />
        </>
      )}
    </>
  );
}
