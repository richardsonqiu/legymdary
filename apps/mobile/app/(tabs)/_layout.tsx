import { NAV } from "@legymdary/shared";
import { Tabs } from "expo-router";
import { useAutoSync } from "../../src/health/useAutoSync";
import { useTheme } from "../../src/theme";
import { TabBar } from "../../src/ui/TabBar";

/** One tab per web NAV group (shared nav). The route file name equals the group key, except Home -> index. */
const route = (key: string) => (key === "home" ? "index" : key);

export default function TabsLayout() {
  const t = useTheme();
  useAutoSync();
  return (
    <Tabs
      // Android back goes to the tab you were on, not always Home.
      backBehavior="history"
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: t.page } }}
    >
      {NAV.map((g) => (
        <Tabs.Screen key={g.key} name={route(g.key)} options={{ title: g.label }} />
      ))}
    </Tabs>
  );
}
