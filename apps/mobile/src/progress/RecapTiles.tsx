import { useRouter, type Href } from "expo-router";
import { Pressable, View } from "react-native";
import { SERIF } from "../home/RecapBanner";
import { Text } from "../ui";

const TILES = [
  { p: "week", title: "Last week", sub: "Your week in review", bg: "#f2683c", fg: "#1b1410" },
  { p: "month", title: "Last month", sub: "The month in numbers", bg: "#27237a", fg: "#f1efff" },
  { p: "year", title: "This year", sub: "Your year so far", bg: "#1f3a2b", fg: "#eef5d8" },
] as const;

/** The web's three REWIND tiles. */
export function RecapTiles() {
  const router = useRouter();
  return (
    <View style={{ flexDirection: "row", gap: 8 }}>
      {TILES.map((x) => (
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
