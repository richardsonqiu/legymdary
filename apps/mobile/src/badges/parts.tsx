import { BADGE_FAMILIES, BADGES, badgeArt, badgeById, formatPretty, type Badge, type BadgesResponse } from "@legymdary/shared";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, View } from "react-native";
import { ShareSvg } from "../share/ShareSvg";
import { shareHref } from "../share/links";
import { useTheme } from "../theme";
import { Button, Card, Icon, Sheet, Text, useTones } from "../ui";

const nf = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: n < 100 ? 1 : 0 });
const isBadge = (b: Badge | null): b is Badge => !!b;

/** One badge, the same shapes as the web's. Not earned yet: grey. */
export function BadgeArt({ badge, earned = true, size }: { badge: Badge; earned?: boolean; size: number }) {
  const layout = useMemo(() => badgeArt(badge, earned), [badge, earned]);
  return (
    <View style={{ width: size, height: size, opacity: earned ? 1 : 0.45 }} pointerEvents="none">
      <ShareSvg layout={layout} uri={null} width={size} />
    </View>
  );
}

export function Bar({ have, of }: { have: number; of: number }) {
  const t = useTheme();
  const tones = useTones();
  return (
    <View style={{ height: 6, borderRadius: 3, overflow: "hidden", backgroundColor: tones.track }}>
      <View style={{ height: 6, borderRadius: 3, width: `${Math.min(100, (have / of) * 100)}%`, backgroundColor: t.accent }} />
    </View>
  );
}

/** Five in a row, as wide as the card. */
function Grid({ list, earned, onOpen }: { list: Badge[]; earned: (b: Badge) => boolean; onOpen: (b: Badge) => void }) {
  const [w, setW] = useState(0);
  const size = Math.floor((w - 4 * 8) / 5);
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, minHeight: 48 }}>
      {w
        ? list.map((b) => (
            <Pressable key={b.id} accessibilityRole="button" accessibilityLabel={`${b.title}, ${earned(b) ? "earned" : "not earned yet"}`} onPress={() => onOpen(b)}>
              <BadgeArt badge={b} earned={earned(b)} size={size} />
            </Pressable>
          ))
        : null}
    </View>
  );
}

/** `on` is the day it was earned; null is not yet; left out is earned, day unknown. */
function BadgeSheet({ badge: b, on, have, share, onClose }: { badge: Badge | null; on?: string | null; have?: number; share: boolean; onClose: () => void }) {
  const t = useTheme();
  const router = useRouter();
  return (
    <Sheet visible={!!b} title="Badge" onClose={onClose}>
      {b ? (
        <View style={{ alignItems: "center", gap: 6 }}>
          <BadgeArt badge={b} earned={on !== null} size={160} />
          <Text variant="title" style={{ marginTop: 8, textAlign: "center" }}>
            {b.title}
          </Text>
          <Text tone="muted" style={{ fontSize: 14, textAlign: "center" }}>
            {b.how}
          </Text>
          {on ? (
            <Text variant="caption" style={{ color: t.muted2 }}>
              Earned {formatPretty(on)}
            </Text>
          ) : on === null && have != null ? (
            <View style={{ width: 200, gap: 6, marginTop: 8 }}>
              <Bar have={have} of={b.value} />
              <Text variant="caption" style={{ textAlign: "center", color: t.muted2 }}>
                {nf(have)} of {nf(b.value)}
              </Text>
            </View>
          ) : null}
          {on !== null && share ? (
            <View style={{ alignSelf: "stretch", marginTop: 12 }}>
              <Button
                title="Share badge"
                icon={<Icon name="share" size={20} color={t.onAccent} />}
                onPress={() => {
                  onClose();
                  router.push(shareHref({ kind: "badge", id: b.id }));
                }}
              />
            </View>
          ) : null}
        </View>
      ) : null}
    </Sheet>
  );
}

/** Earned badges on a profile. Tap one to see what it is for. */
export function BadgeRow({ ids, max = 10, share = false }: { ids: string[]; max?: number; share?: boolean }) {
  const [open, setOpen] = useState<Badge | null>(null);
  return (
    <>
      <Grid list={ids.map(badgeById).filter(isBadge).slice(0, max)} earned={() => true} onOpen={setOpen} />
      <BadgeSheet badge={open} share={share} onClose={() => setOpen(null)} />
    </>
  );
}

/** Every badge by family, with how far the next one is. */
export function BadgeWall({ data }: { data: BadgesResponse }) {
  const t = useTheme();
  const on = new Map(data.earned.map((e) => [e.id, e.on]));
  const [open, setOpen] = useState<Badge | null>(null);
  return (
    <>
      {BADGE_FAMILIES.map((f) => {
        const tiers = BADGES.filter((b) => b.family === f.key);
        const next = tiers.find((b) => !on.has(b.id));
        const have = data.have[f.key] ?? 0;
        return (
          <Card key={f.key} style={{ gap: 12 }}>
            <View style={{ flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: 12 }}>
              <Text style={{ fontWeight: "600" }}>{f.label}</Text>
              <Text variant="caption" style={{ color: t.muted2, fontVariant: ["tabular-nums"] }}>
                {next ? `${nf(have)} of ${nf(next.value)} ${f.unit}` : tiers.length > 1 ? "All earned" : "Earned"}
              </Text>
            </View>
            {next ? <Bar have={have} of={next.value} /> : null}
            <Grid list={tiers} earned={(b) => on.has(b.id)} onOpen={setOpen} />
          </Card>
        );
      })}
      <BadgeSheet badge={open} on={open ? (on.get(open.id) ?? null) : null} have={open ? (data.have[open.family] ?? 0) : 0} share onClose={() => setOpen(null)} />
    </>
  );
}

/** On Home once for badges earned since last time. */
export function NewBadges({ ids, onSeen }: { ids: string[]; onSeen: (ids: string[]) => Promise<unknown> }) {
  const router = useRouter();
  const [gone, setGone] = useState("");
  const list = ids.map(badgeById).filter(isBadge);
  if (!list.length || gone === ids.join()) return null;
  const one = list.length === 1 ? list[0] : null;
  const seen = () => {
    setGone(ids.join());
    void onSeen(ids).catch(() => {});
  };
  return (
    <Card style={{ alignItems: "center", gap: 4, paddingVertical: 20 }}>
      <View style={{ flexDirection: "row", justifyContent: "center", gap: 6 }}>
        {list.slice(0, 5).map((b) => (
          <BadgeArt key={b.id} badge={b} size={one ? 128 : 56} />
        ))}
      </View>
      <Text variant="heading" style={{ marginTop: 8 }}>
        {one ? one.title : `${list.length} new badges`}
      </Text>
      <Text tone="muted" style={{ fontSize: 14, textAlign: "center" }}>
        {one ? one.how : `${list[0].title}, ${list[1].title}${list.length > 2 ? ` and ${list.length - 2} more` : ""}`}
      </Text>
      <View style={{ flexDirection: "row", gap: 8, marginTop: 10 }}>
        <Button
          small
          title={one ? "Share it" : "See them"}
          onPress={() => {
            seen();
            router.push(one ? shareHref({ kind: "badge", id: one.id }) : ("/badges" as never));
          }}
        />
        <Button small title="Done" variant="secondary" onPress={seen} />
      </View>
    </Card>
  );
}
