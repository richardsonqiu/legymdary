import type { WorkoutDto } from "@legymdary/shared";
import { useRouter, type Href } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { useMutation } from "../api/hooks";
import { useMyProfile, useSocialActions } from "../api/social";
import { shareHref } from "../share/links";
import { sharedHref } from "../social/parts";
import { useTheme } from "../theme";
import { Button, confirm, Icon, Sheet, Text, TextField } from "../ui";

/** Under a finished workout: make an image, publish it to the library, or take it apart from its watch activity. */
export function WorkoutShare({ workout }: { workout: WorkoutDto }) {
  const t = useTheme();
  const router = useRouter();
  const act = useSocialActions();
  const me = useMyProfile();
  const { run, isBusy } = useMutation();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState(workout.name);
  const [tips, setTips] = useState("");
  const joined = !!me.data?.profile;
  const go = (href: Href) => {
    setOpen(false);
    router.push(href);
  };
  const unlink = async () => {
    if (await confirm({ title: "Separate this workout from its watch activity?", confirmText: "Separate" })) await run("unlink", () => act.unlink(workout.id));
  };
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
      <Button small title="Make a story" icon={<Icon name="share" size={16} color={t.onAccent} />} onPress={() => router.push(shareHref({ kind: "workout", id: String(workout.id) }))} />
      {workout.exercises.length ? <Button small title="Publish" variant="secondary" icon={<Icon name="people" size={16} color={t.text} />} onPress={() => setOpen(true)} /> : null}
      {workout.garminActivityId ? <Button small title="Unlink watch" variant="ghost" loading={isBusy("unlink")} onPress={() => void unlink()} /> : null}
      <Sheet visible={open} title="Publish workout" onClose={() => setOpen(false)}>
        <Text tone="muted" style={{ fontSize: 14 }}>
          Everyone on Social can find it, save it and give it a thumbs up. They see exercises, sets and reps, never your weights.
        </Text>
        {joined ? (
          <>
            <TextField label="Title" value={title} onChangeText={setTitle} maxLength={80} />
            <TextField label="Tips (optional)" value={tips} onChangeText={setTips} maxLength={500} multiline placeholder="Who it suits, rest times, what to focus on" />
            <Button title="Publish workout" disabled={!title.trim()} loading={isBusy("publish")} onPress={() => void run("publish", () => act.publish(workout.id, title.trim(), tips.trim() || null), "Couldn't publish").then((r) => r && go(sharedHref(r.id)))} />
          </>
        ) : (
          <Button title="Set up my Social profile" onPress={() => go("/social/profile" as Href)} />
        )}
      </Sheet>
    </View>
  );
}
