import { formatPretty } from "@legymdary/shared";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { BackRow } from "../../../../src/account/ui";
import { useMutation } from "../../../../src/api/hooks";
import { useSharedWorkout, useSocialActions } from "../../../../src/api/social";
import { appHref } from "../../../../src/home/links";
import { Like, ReportSheet, userHref } from "../../../../src/social/parts";
import { useTheme } from "../../../../src/theme";
import { Button, Card, confirm, QueryBoundary, Screen, Text } from "../../../../src/ui";

/** A workout from the library: what is in it, and start, save or thumb it up. */
export default function SharedWorkoutScreen() {
  const router = useRouter();
  const t = useTheme();
  const { id: raw } = useLocalSearchParams<{ id: string }>();
  const id = Number(raw);
  const q = useSharedWorkout(id);
  const act = useSocialActions();
  const { run, isBusy } = useMutation();
  const [saved, setSaved] = useState(false);
  const [reporting, setReporting] = useState(false);
  const w = q.data?.workout;
  const remove = async () => {
    if (!(await confirm({ title: "Remove from the library?", message: "Its thumbs up go too. Your own workout stays.", confirmText: "Remove", destructive: true }))) return;
    if ((await run("remove", () => act.unpublish(id))) !== undefined) router.back();
  };
  return (
    <Screen header={<BackRow />} onRefresh={() => void q.refresh()} refreshing={q.refreshing}>
      <QueryBoundary loading={q.loading} error={q.error} hasData={q.hasData} onRetry={() => void q.refresh()}>
        {w ? (
          <>
            <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 12 }}>
              <Text variant="display" accessibilityRole="header" style={{ flex: 1 }}>
                {w.title}
              </Text>
              <Like on={w.liked} count={w.likes} send={(on) => act.likeWorkout(id, on)} />
            </View>
            <Pressable accessibilityRole="link" onPress={() => router.push(userHref(w.author.handle))}>
              <Text tone="muted" style={{ fontSize: 14 }}>
                by <Text style={{ fontSize: 14, fontWeight: "600" }}>{w.mine ? "you" : w.author.name}</Text> · {formatPretty(w.createdAt.slice(0, 10))}
              </Text>
            </Pressable>
            {w.description ? <Text tone="muted">{w.description}</Text> : null}
            <Card style={{ gap: 0, paddingVertical: 6 }}>
              {w.exercises.map((e, i) => (
                <View key={i} style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 14, fontWeight: "500" }}>{e.name}</Text>
                    <Text variant="caption" style={{ color: t.muted2 }}>
                      {[e.muscleGroup, e.equipment].filter(Boolean).join(" · ")}
                    </Text>
                  </View>
                  <Text variant="number">
                    {e.sets} × {e.reps}
                  </Text>
                </View>
              ))}
            </Card>
            <Button title="Start workout" loading={isBusy("start")} onPress={() => void run("start", () => act.startWorkout(id)).then((r) => r && router.navigate(appHref("/log")))} />
            <Button title={saved ? "Saved to your templates" : "Save template"} variant="secondary" disabled={saved} loading={isBusy("save")} onPress={() => void run("save", () => act.saveWorkout(id)).then((r) => r !== undefined && setSaved(true))} />
            <Pressable accessibilityRole="button" onPress={() => (w.mine ? void remove() : setReporting(true))} style={{ minHeight: 44, justifyContent: "center" }}>
              <Text variant="caption" style={{ textAlign: "center", color: t.muted2, textDecorationLine: "underline" }}>
                {w.mine ? "Remove from library" : "Report"}
              </Text>
            </Pressable>
            <ReportSheet visible={reporting} onClose={() => setReporting(false)} what="workout" send={(reason) => act.reportWorkout(id, reason)} />
          </>
        ) : null}
      </QueryBoundary>
    </Screen>
  );
}
