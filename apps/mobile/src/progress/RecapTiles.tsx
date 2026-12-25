import { recapYear } from "@legymdary/shared";
import { useRouter, type Href } from "expo-router";
import { Pressable, View } from "react-native";
import { deviceToday } from "../api/hooks";
import { SERIF } from "../home/RecapBanner";
import { Text } from "../ui";

/** The web's two REWIND tiles. The year's opens on 1 December. */
export function RecapTiles() {
  const router = useRouter();
  const { year, next } = recapYear(deviceToday());
  const tiles = [
    { p: "month", title: "Last month", sub: "The month in numbers", bg: "#27237a", fg: "#f1efff" },
    { p: "year", title: `Your ${year}`, sub: next ? `${next} opens 1 December` : "The whole year, open now", bg: "#1f3a2b", fg: "#eef5d8" },
  ];
  return (
    <View style={{ flexDirection: "row", gap: 8 }}>
      {tiles.map((x) => (
        <Pressable
          key={x.p}
          accessibilityRole="button"
          accessibilityLabel={`${x.title} recap`}
          onPress={() => router.push({ pathname: "/recap", params: { p: x.p } } as unknown as Href)}
          style={({ pressed }) => ({ flex: 1, minHeight: 112, borderRadius: 16, overflow: "hidden", padding: 12, backgroundColor: x.bg, opacity: pressed ? 0.8 : 1 })}
        >
          <View style={{ position: "absolute", right: -24, top: -24, width: 64, height: 64, borderRadius: 32, backgroundColor: x.fg, opacity: 0.2 }} />
          <Text maxFontSizeMultiplier={1.15} style={{ color: x.fg, fontSize: 10, fontWeight: "700", letterSpacing: 1.8 }}>
            REWIND.
          </Text>
          <Text maxFontSizeMultiplier={1.15} style={{ color: x.fg, fontSize: 18, lineHeight: 21, marginTop: 12, fontFamily: SERIF }}>
            {x.title}
          </Text>
          <Text maxFontSizeMultiplier={1.15} style={{ color: x.fg, fontSize: 11, opacity: 0.8 }}>
            {x.sub}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
