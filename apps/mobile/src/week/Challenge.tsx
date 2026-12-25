import { COUNTRIES, countryName, flag, GOALS, MAX_POINTS, POINTS, type BoardResponse, type BoardScope } from "@legymdary/shared";
import { useRouter, type Href } from "expo-router";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { useMutation } from "../api/hooks";
import { useBoard, useWeek, useWeekActions } from "../api/week";
import { Avatar, userHref } from "../social/parts";
import { useTheme } from "../theme";
import { Button, Card, Collapsible, Icon, QueryBoundary, Segmented, Sheet, SkeletonRows, Text, TextField } from "../ui";

/** This week's challenge and the leaderboard (the web's /social/challenge). */
export function Challenge({ onPeople }: { onPeople: () => void }) {
  const t = useTheme();
  const router = useRouter();
  const week = useWeek();
  const [scope, setScope] = useState<BoardScope>("friends");
  const [last, setLast] = useState(false);
  const board = useBoard(scope, last);
  const w = week.data;
  const b = board.data;
  const left = w ? 6 - Math.round((Date.parse(w.today) - Date.parse(w.from)) / 86_400_000) : 0;
  return (
    <>
      <View>
        <Text variant="display" accessibilityRole="header">
          Weekly challenge
        </Text>
        <Text tone="muted" style={{ fontSize: 14 }}>
          {left ? `${left} day${left === 1 ? "" : "s"} left. A new one starts on Monday` : "Last day. A new one starts tomorrow"}
        </Text>
      </View>
      <QueryBoundary loading={week.loading} error={week.error} hasData={week.hasData} onRetry={() => void week.refresh()}>
        {w ? (
          <View style={{ borderRadius: 24, padding: 20, gap: 14, backgroundColor: t.accent }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 16 }}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text variant="title" style={{ color: t.onAccent }}>
                  {w.challenge.title}
                </Text>
                <Text style={{ fontSize: 14, color: t.onAccent }}>{w.challenge.text}.</Text>
              </View>
              <View style={{ alignItems: "flex-end" }}>
                <Text style={{ fontSize: 30, lineHeight: 34, fontWeight: "600", color: t.onAccent, fontVariant: ["tabular-nums"] }}>{w.points}</Text>
                <Text variant="caption" style={{ color: t.onAccent }}>
                  points this week
                </Text>
              </View>
            </View>
            <View accessible accessibilityLabel={`${w.challenge.done} of ${w.challenge.target} ${w.challenge.unit}`} style={{ flexDirection: "row", gap: 6 }}>
              {Array.from({ length: w.challenge.target }, (_, i) => (
                <View key={i} style={{ flex: 1, height: 10, borderRadius: 5, backgroundColor: t.onAccent, opacity: i < w.challenge.done ? 1 : 0.15 }} />
              ))}
            </View>
            <Text style={{ fontSize: 14, fontWeight: "500", color: t.onAccent }}>{w.challenge.hit ? `Done: ${POINTS.challenge} points` : `${w.challenge.done} of ${w.challenge.target} ${w.challenge.unit}`}</Text>
          </View>
        ) : null}
      </QueryBoundary>
      {b && !b.joined ? <JoinBoard key="join" board={b} /> : null}
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <View style={{ flex: 1 }}>
          <Segmented
            options={[
              { value: "friends" as BoardScope, label: "Friends" },
              { value: "country" as BoardScope, label: "Country" },
              { value: "global" as BoardScope, label: "Global" },
            ]}
            value={scope}
            onChange={setScope}
          />
        </View>
        <Pressable accessibilityRole="button" onPress={() => setLast(!last)} style={{ minHeight: 44, justifyContent: "center" }}>
          <Text variant="caption" tone="muted">
            {last ? "This week" : "Last week"}
          </Text>
        </Pressable>
      </View>
      {board.loading ? (
        <SkeletonRows count={3} height={56} />
      ) : (
        <QueryBoundary loading={false} error={board.error} hasData={board.hasData} onRetry={() => void board.refresh()}>
          {b?.rows.length ? (
            <Card style={{ gap: 0, paddingHorizontal: 8, paddingVertical: 6 }}>
              {b.rows.map((r) => {
                const hit = GOALS.filter((g) => r.hit[g.key]).map((g) => g.label.toLowerCase());
                return (
                  <Pressable
                    key={r.handle}
                    accessibilityRole="button"
                    accessibilityLabel={`${r.place}. ${r.me ? "You" : r.name}, ${r.points} points`}
                    onPress={() => router.push(r.me ? ("/account" as Href) : userHref(r.handle))}
                    style={{ flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 16, paddingHorizontal: 8, paddingVertical: 10, backgroundColor: r.me ? (t.dark ? "rgba(224,220,120,0.12)" : "rgba(224,220,120,0.35)") : "transparent" }}
                  >
                    <Text style={{ width: 28, textAlign: "center", fontSize: 14, fontWeight: "600", color: r.place > 3 ? t.muted2 : t.text }}>{r.place}</Text>
                    <Avatar name={r.name} size={36} />
                    <View style={{ flex: 1 }}>
                      <Text numberOfLines={1} style={{ fontSize: 14, fontWeight: "600" }}>
                        {r.me ? "You" : r.name} {r.country ? flag(r.country) : ""}
                      </Text>
                      <Text variant="caption" numberOfLines={1} style={{ color: t.muted2 }}>
                        {hit.length ? `Hit: ${hit.join(", ")}` : "No goal hit yet"}
                      </Text>
                    </View>
                    <View style={{ alignItems: "flex-end" }}>
                      <Text variant="heading" style={{ fontVariant: ["tabular-nums"] }}>
                        {r.points}
                      </Text>
                      <Text style={{ fontSize: 11, color: t.muted2 }}>points</Text>
                    </View>
                  </Pressable>
                );
              })}
            </Card>
          ) : null}
          {b && scope === "country" && !b.country ? (
            <Text tone="muted" style={{ fontSize: 14 }}>
              Choose your country {b.joined ? "below" : "above"} to see its board.
            </Text>
          ) : b && scope === "friends" && !b.rows.some((r) => !r.me) ? (
            <Card style={{ flexDirection: "row", alignItems: "center" }}>
              <Text tone="muted" style={{ flex: 1, fontSize: 14 }}>
                Nobody you follow has joined yet.
              </Text>
              <Button small title="Invite friends" variant="secondary" onPress={onPeople} />
            </Card>
          ) : b && !b.rows.length ? (
            <Text tone="muted" style={{ fontSize: 14 }}>
              Nobody here yet. Join and you lead the board.
            </Text>
          ) : null}
        </QueryBoundary>
      )}
      <Collapsible title="How points work">
        <View style={{ gap: 6 }}>
          {GOALS.map((g) => (
            <Text key={g.key} tone="muted" style={{ fontSize: 14 }}>
              <Text style={{ fontSize: 14, fontWeight: "600" }}>{g.label}:</Text> {POINTS.day} a day, for up to {g.cap} days, plus {POINTS.goal} when you hit your own goal.
            </Text>
          ))}
          <Text tone="muted" style={{ fontSize: 14 }}>
            <Text style={{ fontSize: 14, fontWeight: "600" }}>Challenge:</Text> {POINTS.challenge} when you finish it.
          </Text>
          <Text tone="muted" style={{ fontSize: 14 }}>
            {MAX_POINTS} is the most anyone can get. Training every day earns no more than training five, so take your rest days.
          </Text>
        </View>
      </Collapsible>
      {b?.joined ? <JoinBoard key="joined" board={b} /> : null}
    </>
  );
}

function JoinBoard({ board: b }: { board: BoardResponse }) {
  const t = useTheme();
  const act = useWeekActions();
  const { run, isBusy } = useMutation();
  const [picked, setPicked] = useState<string | null>(b.country ?? (b.joined ? null : b.suggestedCountry));
  const [choosing, setChoosing] = useState(false);
  const [find, setFind] = useState("");
  const code = b.joined ? b.country : picked;
  const save = (on: boolean, country: string | null) => run("join", () => act.join({ on, country }), "Couldn't save");
  const choose = (c: string | null) => {
    setPicked(c);
    setChoosing(false);
    if (b.joined) void save(true, c);
  };
  const row = (key: string, label: string, onPress: () => void) => (
    <Pressable key={key} accessibilityRole="button" onPress={onPress} style={{ minHeight: 44, justifyContent: "center" }}>
      <Text>{label}</Text>
    </Pressable>
  );
  const picker = (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel={`Country, ${countryName(code) ?? "none"}`} onPress={() => setChoosing(true)} style={{ minHeight: 48, flexDirection: "row", alignItems: "center", borderRadius: 14, borderWidth: 1, borderColor: t.controlBorder, paddingHorizontal: 14 }}>
        <Text style={{ flex: 1 }}>{code ? `${flag(code)} ${countryName(code)}` : "Not on a country board"}</Text>
        <Icon name="chevronRight" size={16} color={t.muted2} />
      </Pressable>
      <Sheet visible={choosing} title="Country (optional)" onClose={() => setChoosing(false)}>
        <TextField accessibilityLabel="Search countries" value={find} onChangeText={setFind} placeholder="Search" autoCorrect={false} />
        {row("none", "Not on a country board", () => choose(null))}
        {COUNTRIES.filter((c) => c.name.toLowerCase().includes(find.trim().toLowerCase())).map((c) => row(c.code, `${flag(c.code)} ${c.name}`, () => choose(c.code)))}
      </Sheet>
    </>
  );
  if (b.joined)
    return (
      <View style={{ gap: 6 }}>
        {picker}
        <Pressable accessibilityRole="button" disabled={isBusy("join")} onPress={() => void save(false, b.country)} style={{ minHeight: 44, justifyContent: "center" }}>
          <Text variant="caption" style={{ color: t.muted2, textDecorationLine: "underline" }}>
            Leave the leaderboard
          </Text>
        </Pressable>
      </View>
    );
  return (
    <Card>
      <View style={{ gap: 2 }}>
        <Text style={{ fontWeight: "600" }}>Take your place</Text>
        <Text tone="muted" style={{ fontSize: 14 }}>
          Others will see your name, country, points and which goals you hit. Never your meals, calories or weight.
        </Text>
      </View>
      {picker}
      <Button title="Join the leaderboard" loading={isBusy("join")} onPress={() => void save(true, picked)} />
    </Card>
  );
}
