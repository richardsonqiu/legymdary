import { feedLines, formatPretty, kg, type FeedDay, type FeedItem, type Person, type PersonAction, type Relation, type SharedWorkout } from "@legymdary/shared";
import { useRouter, type Href } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import { useMutation } from "../api/hooks";
import { useSocialActions } from "../api/social";
import { shareHref } from "../share/links";
import { useTheme } from "../theme";
import { Button, Card, confirm, Icon, Sheet, Text, TextField } from "../ui";

const hm = (min: number) => (min >= 60 ? `${Math.floor(min / 60)} h ${min % 60} m` : `${min} min`);
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
export const userHref = (handle: string) => ({ pathname: "/social/user/[handle]", params: { handle } }) as unknown as Href;
export const sharedHref = (id: number) => ({ pathname: "/social/workout/[id]", params: { id: String(id) } }) as unknown as Href;

/** The value after typing stops for a moment, so a search isn't sent per letter. */
export function useSettled(value: string, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setV(value), ms);
    return () => clearTimeout(id);
  }, [value, ms]);
  return v;
}

export function Avatar({ name, size = 40 }: { name: string; size?: number }) {
  const t = useTheme();
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, alignItems: "center", justifyContent: "center", backgroundColor: t.accent }}>
      <Text maxFontSizeMultiplier={1} style={{ fontSize: size * 0.4, fontWeight: "600", color: t.onAccent }}>
        {([...name.trim()][0] ?? "?").toUpperCase()}
      </Text>
    </View>
  );
}

/** Thumbs up. Shows the change at once and takes it back if it fails. */
export function Like({ on, count, send }: { on: boolean; count: number; send: (on: boolean) => Promise<unknown> }) {
  const t = useTheme();
  const { run, busy } = useMutation();
  const [mine, setMine] = useState<boolean | null>(null);
  // The server's answer replaces the guess.
  useEffect(() => setMine(null), [on, count]);
  const now = mine ?? on;
  const n = count + (now === on ? 0 : now ? 1 : -1);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Thumbs up, ${n}`}
      accessibilityState={{ selected: now }}
      disabled={!!busy}
      onPress={() => {
        setMine(!now);
        void run("like", () => send(!now)).then((r) => r === undefined && setMine(null));
      }}
      style={{ minHeight: 44, flexDirection: "row", alignItems: "center", gap: 6, borderRadius: 22, borderWidth: 1, paddingHorizontal: 14, borderColor: now ? t.accent : t.controlBorder, backgroundColor: now ? t.accent : "transparent" }}
    >
      <Icon name="thumb" size={18} color={now ? t.onAccent : t.muted} fill={now} />
      <Text variant="label" style={{ color: now ? t.onAccent : t.muted, fontVariant: ["tabular-nums"] }}>
        {n}
      </Text>
    </Pressable>
  );
}

/** Keep one session of your own off the feed, or put it back. */
function HideRow({ item }: { item: FeedItem }) {
  const t = useTheme();
  const act = useSocialActions();
  const { run, isBusy } = useMutation();
  // Older pages of the feed are not refetched, so the row remembers what you just chose.
  const [hidden, setHidden] = useState(item.hidden);
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
      <Text numberOfLines={1} style={{ flex: 1, fontSize: 14, color: hidden ? t.muted2 : t.text, textDecorationLine: hidden ? "line-through" : "none" }}>
        {item.title}
        {item.time ? ` · ${item.time}` : ""}
      </Text>
      <Pressable accessibilityRole="button" disabled={isBusy("hide")} onPress={() => void run("hide", () => act.hideActivity(item.key, !hidden)).then((r) => r !== undefined && setHidden(!hidden))} style={{ minHeight: 44, justifyContent: "center" }}>
        <Text variant="caption" tone="muted" style={{ textDecorationLine: "underline" }}>
          {hidden ? "Show to others" : "Hide from others"}
        </Text>
      </Pressable>
    </View>
  );
}

/** Everything someone did in a day, as one post. */
export function DayCard({ day, linkOwner = true }: { day: FeedDay; linkOwner?: boolean }) {
  const t = useTheme();
  const router = useRouter();
  const act = useSocialActions();
  const [edit, setEdit] = useState(false);
  const seen = day.sessions.filter((s) => !s.hidden);
  const lines = feedLines(seen.length ? seen : day.sessions);
  const lead = lines[0];
  const one = lead.items[0];
  const kcal = lead.items.reduce((n, i) => n + (i.kcal ?? 0), 0);
  // The numbers belong to the headline; the rest of the day has its own lines.
  const nums = [
    lead.distanceKm ? { v: `${lead.distanceKm} km`, l: "distance" } : null,
    lead.minutes ? { v: hm(lead.minutes), l: "time" } : null,
    one.sets ? { v: `${one.sets}`, l: "sets" } : null,
    one.volumeKg ? { v: `${kg(one.volumeKg)} kg`, l: "volume" } : null,
    kcal ? { v: `${kcal}`, l: "kcal" } : null,
  ]
    .filter((x): x is { v: string; l: string } => !!x)
    .slice(0, 4);
  const pair = (key: string, a: string, b: string) => (
    <View key={key} style={{ flexDirection: "row", justifyContent: "space-between", gap: 12 }}>
      <Text numberOfLines={1} style={{ flex: 1, fontSize: 14 }} tone="muted">
        {a}
      </Text>
      <Text style={{ fontSize: 14, color: t.muted2, fontVariant: ["tabular-nums"] }}>{b}</Text>
    </View>
  );
  const more = (n: number) => (
    <Text variant="caption" style={{ color: t.muted2 }}>
      + {n} more
    </Text>
  );
  const times = (title: string, n: number) => (n > 1 ? `${title}, ${n} times` : title);
  return (
    <Card>
      <Pressable accessibilityRole={linkOwner ? "button" : undefined} disabled={!linkOwner} onPress={() => router.push(userHref(day.owner.handle))} style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <Avatar name={day.owner.name} />
        <View style={{ flex: 1 }}>
          <Text variant="label" numberOfLines={1} style={{ fontSize: 14 }}>
            {day.mine ? "You" : day.owner.name}
          </Text>
          <Text variant="caption" numberOfLines={1} style={{ color: t.muted2 }}>
            {[formatPretty(day.date), ...(day.sessions.length > 1 ? [`${day.sessions.length} sessions${day.minutes ? `, ${hm(day.minutes)}` : ""}`] : [one.time, one.type])].filter(Boolean).join(" · ")}
          </Text>
        </View>
      </Pressable>
      <Text variant="heading">{times(lead.title, lead.count)}</Text>
      {nums.length ? (
        <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 24, rowGap: 8 }}>
          {nums.map((n) => (
            <View key={n.l} accessible accessibilityLabel={`${n.l} ${n.v}`}>
              <Text variant="heading" style={{ fontVariant: ["tabular-nums"] }}>
                {n.v}
              </Text>
              <Text style={{ fontSize: 11, color: t.muted2 }}>{n.l}</Text>
            </View>
          ))}
        </View>
      ) : null}
      {one.exercises.length ? (
        <View style={{ gap: 4 }}>
          {one.exercises.slice(0, 4).map((e, i) => pair(`${i}`, `${e.sets} × ${e.name}`, e.best ?? ""))}
          {one.exercises.length > 4 ? more(one.exercises.length - 4) : null}
        </View>
      ) : null}
      {lines.length > 1 ? (
        <View style={{ gap: 4, borderTopWidth: 1, borderTopColor: t.border, paddingTop: 10 }}>
          {lines.slice(1, 5).map((l) => pair(l.key, times(l.title, l.count), [l.distanceKm ? `${l.distanceKm} km` : null, l.minutes ? hm(l.minutes) : null].filter(Boolean).join(" · ")))}
          {lines.length > 5 ? more(lines.length - 5) : null}
        </View>
      ) : null}
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Like on={day.liked} count={day.likes} send={(on) => act.likeActivity(day.owner.handle, day.key, on)} />
        {day.mine ? (
          <>
            <Button small title="Share" variant="secondary" icon={<Icon name="share" size={16} color={t.text} />} onPress={() => router.push(shareHref({ kind: one.key.startsWith("w:") ? "workout" : "activity", id: one.key.slice(2) }))} />
            <Pressable accessibilityRole="button" accessibilityState={{ expanded: edit }} onPress={() => setEdit(!edit)} style={{ flex: 1, minHeight: 44, justifyContent: "center" }}>
              <Text variant="caption" style={{ textAlign: "right", color: t.muted2 }}>
                {seen.length ? "Who sees this" : "Hidden. Change"}
              </Text>
            </Pressable>
          </>
        ) : null}
      </View>
      {edit ? day.sessions.map((s) => <HideRow key={s.key} item={s} />) : null}
    </Card>
  );
}

export function FollowButton({ handle, relation, isPrivate }: { handle: string; relation: Relation; isPrivate: boolean }) {
  const act = useSocialActions();
  const { run, isBusy } = useMutation();
  if (relation === "self") return null;
  const on = relation !== "none";
  const toggle = async () => {
    if (relation === "following" && isPrivate && !(await confirm({ title: "Unfollow?", message: "They will have to accept you again.", confirmText: "Unfollow", destructive: true }))) return;
    await run("follow", () => act.person(handle, on ? "unfollow" : "follow"));
  };
  return <Button small title={relation === "following" ? "Following" : relation === "requested" ? "Requested" : "Follow"} variant={on ? "secondary" : "primary"} loading={isBusy("follow")} onPress={() => void toggle()} />;
}

export function PersonRow({ person: p, actions }: { person: Person; actions?: { label: string; action: PersonAction }[] }) {
  const t = useTheme();
  const router = useRouter();
  const act = useSocialActions();
  const { run, isBusy } = useMutation();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8 }}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${p.name}, ${p.handle}${p.isPrivate ? ", private" : ""}`} onPress={() => router.push(userHref(p.handle))} style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 12 }}>
        <Avatar name={p.name} />
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
            <Text numberOfLines={1} style={{ flexShrink: 1, fontSize: 14, fontWeight: "600" }}>
              {p.name}
            </Text>
            {p.isPrivate ? <Icon name="lock" size={14} color={t.muted2} /> : null}
          </View>
          <Text variant="caption" numberOfLines={1} style={{ color: t.muted2 }}>
            @{p.handle}
            {p.bio ? ` · ${p.bio}` : ""}
          </Text>
        </View>
      </Pressable>
      {actions ? (
        actions.map((a, i) => <Button key={a.action} small title={a.label} variant={i ? "secondary" : "primary"} loading={isBusy(a.action)} onPress={() => void run(a.action, () => act.person(p.handle, a.action))} />)
      ) : (
        <FollowButton handle={p.handle} relation={p.relation} isPrivate={p.isPrivate} />
      )}
    </View>
  );
}

export function SharedWorkoutCard({ w, rank }: { w: SharedWorkout; rank?: number }) {
  const t = useTheme();
  const router = useRouter();
  const act = useSocialActions();
  const muscles = [...new Set(w.exercises.map((e) => e.muscleGroup))].slice(0, 3).join(", ");
  return (
    <Card style={{ flexDirection: "row", alignItems: "flex-start" }}>
      {rank != null ? (
        <Text variant="title" style={{ minWidth: 24, color: t.muted2, fontVariant: ["tabular-nums"] }}>
          {rank}
        </Text>
      ) : null}
      <Pressable accessibilityRole="button" accessibilityLabel={`${w.title} by ${w.author.name}`} onPress={() => router.push(sharedHref(w.id))} style={({ pressed }) => ({ flex: 1, gap: 4, opacity: pressed ? 0.7 : 1 })}>
        <Text style={{ fontWeight: "600" }}>{w.title}</Text>
        <Text variant="caption" style={{ color: t.muted2 }}>
          by {w.mine ? "you" : w.author.name} · {plural(w.exercises.length, "exercise")} · {muscles}
        </Text>
        <Text tone="muted" style={{ fontSize: 14 }}>
          {w.exercises.slice(0, 3).map((e) => e.name).join(", ")}
          {w.exercises.length > 3 ? ` + ${w.exercises.length - 3}` : ""}
        </Text>
      </Pressable>
      <Like on={w.liked} count={w.likes} send={(on) => act.likeWorkout(w.id, on)} />
    </Card>
  );
}

/** Asks what is wrong and sends it to the app's owner. */
export function ReportSheet({ visible, onClose, what, send }: { visible: boolean; onClose: () => void; what: string; send: (reason: string) => Promise<unknown> }) {
  const { run, isBusy } = useMutation();
  const [reason, setReason] = useState("");
  const [sent, setSent] = useState(false);
  const close = () => {
    setReason("");
    setSent(false);
    onClose();
  };
  return (
    <Sheet visible={visible} title={sent ? "Reported" : `Report this ${what}`} onClose={close}>
      {sent ? (
        <>
          <Text tone="muted">Thank you. It will be looked at.</Text>
          <Button title="Done" onPress={close} />
        </>
      ) : (
        <>
          <TextField label="What is wrong?" value={reason} onChangeText={setReason} maxLength={300} multiline />
          <Button title="Send report" disabled={!reason.trim()} loading={isBusy("report")} onPress={() => void run("report", () => send(reason.trim())).then((r) => r !== undefined && setSent(true))} />
        </>
      )}
    </Sheet>
  );
}
