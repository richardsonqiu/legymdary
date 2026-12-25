import { formatPretty, type WatchLinkPrompt } from "@legymdary/shared";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { useMutation } from "../api/hooks";
import { useSocialActions, useWatchLinks } from "../api/social";
import { appHref } from "../home/links";
import { useTheme } from "../theme";
import { Button, Card, Icon, Text, useTones } from "../ui";

/** After a sync: "Was this your Push day?" for each watch activity without exercises. */
export function WatchLinkCards() {
  const q = useWatchLinks();
  return (
    <>
      {(q.data?.prompts ?? []).map((p) => (
        <Ask key={p.activity.activityId} p={p} />
      ))}
    </>
  );
}

function Ask({ p: { activity: a, candidates } }: { p: WatchLinkPrompt }) {
  const t = useTheme();
  const tones = useTones();
  const router = useRouter();
  const act = useSocialActions();
  const { run, busy, isBusy } = useMutation();
  const [chosen, setChosen] = useState<number | null>(null);
  // The list can change after another workout is linked, so a choice that left it no longer counts.
  const pick = (candidates.find((c) => c.id === chosen) ?? candidates[0])?.id ?? null;
  const one = candidates.length === 1 ? candidates[0] : null;
  const facts = [formatPretty(a.date), a.time, a.minutes ? `${a.minutes} min` : null, a.kcal ? `${a.kcal} kcal` : null].filter(Boolean).join(" · ");
  const log = () => void run("log", () => act.logActivity(a.activityId)).then((r) => r && router.navigate(appHref("/log")));
  return (
    <Card>
      <View style={{ flexDirection: "row", gap: 12 }}>
        <View style={{ width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: tones.track }}>
          <Icon name="watch" size={20} color={t.text} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={{ fontWeight: "600" }}>{one ? `Was this your ${one.name}?` : candidates.length ? "Which workout was this?" : "What did you do in this workout?"}</Text>
          <Text tone="muted" style={{ fontSize: 14 }}>
            Your watch recorded {a.name}. {facts}
          </Text>
        </View>
      </View>
      {candidates.map((c) => {
        const on = !one && c.id === pick;
        return (
          <Pressable
            key={c.id}
            disabled={!!one}
            accessibilityRole={one ? undefined : "radio"}
            accessibilityState={one ? undefined : { checked: on }}
            onPress={() => setChosen(c.id)}
            style={{ borderRadius: 12, borderWidth: on ? 2 : 1, borderColor: on ? t.accent : t.border, paddingHorizontal: 12, paddingVertical: 10 }}
          >
            <Text style={{ fontSize: 14, fontWeight: "500" }}>{c.name}</Text>
            <Text variant="caption" style={{ color: t.muted2 }}>
              {[c.time, `${c.exercises} exercise${c.exercises === 1 ? "" : "s"}`, `${c.sets} set${c.sets === 1 ? "" : "s"}`].filter(Boolean).join(" · ")}
            </Text>
          </Pressable>
        );
      })}
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {pick != null ? (
          <>
            <Button small title="Yes, link them" disabled={!!busy} loading={isBusy("link")} onPress={() => void run("link", () => act.link(a.activityId, pick))} />
            <Button small title="No, log it separately" variant="secondary" disabled={!!busy} loading={isBusy("log")} onPress={log} />
          </>
        ) : (
          <Button small title="Add exercises" disabled={!!busy} loading={isBusy("log")} onPress={log} />
        )}
        <Button small title="Not now" variant="ghost" disabled={!!busy} loading={isBusy("dismiss")} onPress={() => void run("dismiss", () => act.dismiss(a.activityId))} />
      </View>
    </Card>
  );
}
