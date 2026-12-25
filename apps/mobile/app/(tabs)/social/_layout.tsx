import { Stack } from "expo-router";
import { useTheme } from "../../../src/theme";

/** Social tab: feed, workouts and people, with profiles and shared workouts pushed on top. */
export default function SocialLayout() {
  const t = useTheme();
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: t.page } }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="profile" />
      <Stack.Screen name="user/[handle]" />
      <Stack.Screen name="workout/[id]" />
    </Stack>
  );
}
