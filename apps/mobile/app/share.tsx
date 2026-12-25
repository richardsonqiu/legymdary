import {
  DEFAULT_DESIGN,
  SHARE_FORMATS,
  SHARE_PALETTES,
  SHARE_PRESETS,
  SHARE_TEMPLATES,
  SHARE_TYPES,
  designFor,
  layoutShareCard,
  type ShareCard,
  type ShareDesign,
  type ShareFormat,
  type ShareKind,
  type SharePalette,
  type ShareTemplate,
  type ShareType,
} from "@legymdary/shared";
import { File, Paths } from "expo-file-system";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { useLocalSearchParams, useRouter } from "expo-router";
import * as Sharing from "expo-sharing";
import { useMemo, useRef, useState, type ReactNode } from "react";
import { KeyboardAvoidingView, PanResponder, PixelRatio, Platform, Pressable, ScrollView, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type Svg from "react-native-svg";
import { useApi, useMutation } from "../src/api/hooks";
import { ShareSvg } from "../src/share/ShareSvg";
import { Slider } from "../src/share/Slider";
import { useTheme } from "../src/theme";
import { Button, EmptyState, Icon, IconButton, QueryBoundary, SubTabs, Text, TextField } from "../src/ui";

type Tab = "template" | "text" | "colour" | "photo";
const TABS: { value: Tab; label: string }[] = [
  { value: "template", label: "Template" },
  { value: "text", label: "Text" },
  { value: "colour", label: "Colour" },
  { value: "photo", label: "Photo" },
];
const keys = <T extends object>(o: T) => Object.keys(o) as (keyof T)[];

/** Makes a share image from a workout, activity, your streaks or a recap (the web's /share). */
export default function Share() {
  const router = useRouter();
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { kind, id, p, card } = useLocalSearchParams<{ kind: ShareKind; id?: string; p?: "month" | "year"; card?: string }>();
  const q = useApi(`share:${kind}:${id ?? ""}:${p ?? ""}`, (api) => api.shareCards({ kind, id, p }));
  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1, backgroundColor: t.page, paddingTop: insets.top }}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingLeft: 16, paddingRight: 8 }}>
        <Text variant="title" accessibilityRole="header">
          Share
        </Text>
        <IconButton icon="x" label="Close" onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))} />
      </View>
      {q.data?.cards.length ? (
        <Editor cards={q.data.cards} handle={q.data.handle} first={card ?? null} name={kind} />
      ) : (
        <View style={{ padding: 16 }}>
          <QueryBoundary loading={q.loading} error={q.error} hasData={q.hasData} onRetry={() => void q.refresh()}>
            <EmptyState icon="share" title="Nothing to share yet" description="Log a workout or a few meals first." />
          </QueryBoundary>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

function Chip({ on, onPress, children }: { on: boolean; onPress: () => void; children: string }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      onPress={onPress}
      style={{ minHeight: 44, justifyContent: "center", borderRadius: 22, borderWidth: 1, paddingHorizontal: 16, borderColor: on ? t.accent : t.controlBorder, backgroundColor: on ? t.accent : "transparent" }}
    >
      <Text variant="label" style={{ color: on ? t.onAccent : t.text }}>
        {children}
      </Text>
    </Pressable>
  );
}

function Strip({ children }: { children: ReactNode }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{ marginHorizontal: -16 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>
      {children}
    </ScrollView>
  );
}

type Photo = { uri: string; w: number; h: number };

function Editor({ cards, handle, first, name }: { cards: ShareCard[]; handle: string | null; first: string | null; name: string }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const screen = useWindowDimensions();
  const { run, isBusy } = useMutation();
  const [card, setCard] = useState(() => cards.find((c) => c.id === first) ?? cards[0]);
  const [design, setDesign] = useState<ShareDesign>(() => designFor(card, { ...DEFAULT_DESIGN, handle }));
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [tab, setTab] = useState<Tab>("template");
  const svg = useRef<Svg>(null);
  const set = (d: Partial<ShareDesign>) => setDesign((v) => ({ ...v, ...d }));
  const layout = useMemo(() => layoutShareCard(card, design), [card, design]);

  // The picture takes the top of the screen and keeps its shape.
  const maxH = screen.height * 0.42;
  const width = Math.min(screen.width - 32, (maxH * layout.w) / layout.h);
  const height = (width * layout.h) / layout.w;

  // Drag the picture to move the photo behind the words.
  const live = useRef({ design, photo, width, height, x: 0, y: 0 });
  Object.assign(live.current, { design, photo, width, height });
  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => !!live.current.photo,
      onMoveShouldSetPanResponder: () => !!live.current.photo,
      onPanResponderGrant: () => Object.assign(live.current, { x: live.current.design.panX, y: live.current.design.panY }),
      onPanResponderMove: (_, g) => {
        const c = live.current;
        const cl = (v: number) => Math.max(-1, Math.min(1, v));
        set({ panX: cl(c.x - (g.dx / c.width) * 2.5), panY: cl(c.y - (g.dy / c.height) * 2.5) });
      },
    }),
  ).current;

  const pick = () =>
    run(
      "photo",
      async () => {
        const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 1 });
        const a = res.canceled ? null : res.assets[0];
        if (!a) return;
        // A redraw applies the photo's rotation tag and keeps memory down.
        const long = Math.max(a.width, a.height);
        const work = ImageManipulator.manipulate(a.uri);
        if (long > 2000) work.resize(a.width >= a.height ? { width: 2000 } : { height: 2000 });
        const out = await (await work.renderAsync()).saveAsync({ format: SaveFormat.JPEG, compress: 0.9 });
        setPhoto({ uri: out.uri, w: out.width, h: out.height });
        setDesign((v) => ({ ...v, photo: { w: out.width, h: out.height }, zoom: 1, panX: 0, panY: 0, template: !photo && (v.template === "bold" || v.template === "poster") ? "photo" : v.template }));
      },
      "Couldn't open that photo",
    );

  const share = () =>
    run(
      "share",
      async () => {
        // iOS renders at the screen's scale, Android in plain pixels: either way the file is 1080 wide.
        const k = Platform.OS === "ios" ? PixelRatio.get() : 1;
        const base64 = await new Promise<string>((resolve, reject) => {
          if (!svg.current) return reject(new Error("The picture isn't ready yet."));
          const late = setTimeout(() => reject(new Error("Making the picture took too long. Try again.")), 15_000);
          svg.current.toDataURL((d) => (clearTimeout(late), resolve(d)), { width: layout.w / k, height: layout.h / k });
        });
        const file = new File(Paths.cache, `one-up-${name}-${design.format}.png`);
        file.create({ overwrite: true });
        file.write(base64.replace(/\s/g, ""), { encoding: "base64" });
        if (!(await Sharing.isAvailableAsync())) throw new Error("Sharing isn't available on this device.");
        await Sharing.shareAsync(file.uri, { mimeType: "image/png", UTI: "public.png", dialogTitle: "Share your picture" });
      },
      "Couldn't share",
    );

  return (
    <>
      <View {...pan.panHandlers} accessible accessibilityRole="image" accessibilityLabel={`${card.eyebrow}: ${design.title ?? card.title}`} style={{ alignSelf: "center", width, height, borderRadius: 16, overflow: "hidden", marginBottom: 12 }}>
        <ShareSvg svgRef={svg} layout={layout} uri={photo?.uri ?? null} width={width} />
      </View>
      <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24, gap: 14 }}>
        <Strip>
          {keys(SHARE_FORMATS).map((k: ShareFormat) => (
            <Chip key={k} on={design.format === k} onPress={() => set({ format: k })}>
              {SHARE_FORMATS[k].label}
            </Chip>
          ))}
        </Strip>
        {cards.length > 1 ? (
          <View style={{ gap: 6 }}>
            <Text variant="caption" tone="muted">
              What to show
            </Text>
            <Strip>
              {cards.map((c) => (
                <Chip
                  key={c.id}
                  on={c.id === card.id}
                  onPress={() => {
                    setCard(c);
                    set({ title: null, caption: null, palette: designFor(c, design).palette });
                  }}
                >
                  {c.eyebrow}
                </Chip>
              ))}
            </Strip>
          </View>
        ) : null}
        <SubTabs tabs={TABS} value={tab} onChange={setTab} />

        {tab === "template" ? (
          <>
            <Strip>
              {SHARE_PRESETS.map((p) => {
                const palette = p.set.palette ?? designFor(card).palette;
                const on = design.template === p.set.template && design.type === p.set.type && design.align === p.set.align;
                return (
                  <Pressable key={p.key} accessibilityRole="button" accessibilityLabel={`${p.label} template`} accessibilityState={{ selected: on }} onPress={() => set({ ...p.set, palette })} style={{ alignItems: "center", gap: 4 }}>
                    <View style={{ borderRadius: 12, borderWidth: 2, borderColor: on ? t.accent : "transparent", overflow: "hidden" }}>
                      <ShareSvg layout={layoutShareCard(card, { ...design, ...p.set, palette, format: "feed" })} uri={photo?.uri ?? null} width={92} />
                    </View>
                    <Text variant="caption" tone={on ? "default" : "muted"}>
                      {p.label}
                    </Text>
                  </Pressable>
                );
              })}
            </Strip>
            <Strip>
              {keys(SHARE_TEMPLATES).map((k: ShareTemplate) => (
                <Chip key={k} on={design.template === k} onPress={() => set({ template: k })}>
                  {SHARE_TEMPLATES[k].label}
                </Chip>
              ))}
            </Strip>
            <View style={{ flexDirection: "row", gap: 8 }}>
              <Chip on={design.showStats} onPress={() => set({ showStats: !design.showStats })}>
                Numbers
              </Chip>
              {card.bars || card.grid ? (
                <Chip on={design.showChart} onPress={() => set({ showChart: !design.showChart })}>
                  Chart
                </Chip>
              ) : null}
            </View>
          </>
        ) : tab === "text" ? (
          <>
            <View style={{ flexDirection: "row", gap: 8 }}>
              {keys(SHARE_TYPES).map((k: ShareType) => {
                const on = design.type === k;
                return (
                  <Pressable key={k} accessibilityRole="button" accessibilityLabel={`${SHARE_TYPES[k].label} type`} accessibilityState={{ selected: on }} onPress={() => set({ type: k })} style={{ flex: 1, alignItems: "center", borderRadius: 14, borderWidth: on ? 2 : 1, borderColor: on ? t.accent : t.border, backgroundColor: t.card, paddingVertical: 10 }}>
                    <Text maxFontSizeMultiplier={1} style={{ fontFamily: SHARE_TYPES[k].display, fontSize: 24, lineHeight: 36 }}>
                      Ag
                    </Text>
                    <Text variant="caption" tone="muted" numberOfLines={1}>
                      {SHARE_TYPES[k].label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <View style={{ flexDirection: "row", gap: 8 }}>
              <Chip on={design.align === "left"} onPress={() => set({ align: "left" })}>
                Left
              </Chip>
              <Chip on={design.align === "center"} onPress={() => set({ align: "center" })}>
                Centred
              </Chip>
            </View>
            <TextField label="Headline" maxLength={80} value={design.title ?? ""} placeholder={card.hero?.label ?? card.title} onChangeText={(v) => set({ title: v || null })} />
            <TextField label="Caption" maxLength={140} value={design.caption ?? ""} placeholder={card.line ?? "Add a line of your own"} onChangeText={(v) => set({ caption: v || null })} />
            <TextField label="Handle" maxLength={30} value={design.handle ?? ""} placeholder="Your Instagram handle" autoCapitalize="none" autoCorrect={false} onChangeText={(v) => set({ handle: v.replace(/^@/, "").trim() || null })} />
          </>
        ) : tab === "colour" ? (
          <View style={{ flexDirection: "row", flexWrap: "wrap", rowGap: 14 }}>
            {keys(SHARE_PALETTES).map((k: SharePalette) => {
              const on = design.palette === k;
              return (
                <Pressable key={k} accessibilityRole="button" accessibilityLabel={SHARE_PALETTES[k].label} accessibilityState={{ selected: on }} onPress={() => set({ palette: k })} style={{ width: "20%", alignItems: "center", gap: 4 }}>
                  <View style={{ width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center", borderWidth: on ? 3 : 1, borderColor: on ? t.accent : t.controlBorder, backgroundColor: SHARE_PALETTES[k].bg }}>
                    <View style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: SHARE_PALETTES[k].accent }} />
                  </View>
                  <Text variant="caption" tone="muted">
                    {SHARE_PALETTES[k].label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : (
          <>
            <View style={{ flexDirection: "row", gap: 8 }}>
              <Button small title={photo ? "Change photo" : "Add a photo"} variant={photo ? "secondary" : "primary"} loading={isBusy("photo")} icon={<Icon name="image" size={18} color={photo ? t.text : t.onAccent} />} onPress={() => void pick()} />
              {photo ? <Button small title="Remove" variant="ghost" onPress={() => (setPhoto(null), set({ photo: null }))} /> : null}
            </View>
            {photo ? (
              <View>
                <Slider label="Zoom" min={1} max={3} value={design.zoom} onChange={(zoom) => set({ zoom })} />
                <Slider label="Left, right" min={-1} max={1} value={design.panX} onChange={(panX) => set({ panX })} />
                <Slider label="Up, down" min={-1} max={1} value={design.panY} onChange={(panY) => set({ panY })} />
                {design.template !== "frame" ? <Slider label="Darken" min={0} max={0.9} value={design.dim} onChange={(dim) => set({ dim })} /> : null}
                <Text variant="caption" tone="muted">
                  You can also drag the picture.
                </Text>
              </View>
            ) : (
              <Text variant="body" tone="muted" style={{ fontSize: 14 }}>
                It stays on this phone. Every template can use one.
              </Text>
            )}
          </>
        )}
      </ScrollView>
      <View style={{ paddingHorizontal: 16, paddingTop: 10, paddingBottom: insets.bottom + 10, borderTopWidth: 1, borderTopColor: t.border }}>
        <Button title="Share image" loading={isBusy("share")} icon={<Icon name="share" size={20} color={t.onAccent} />} onPress={() => void share()} />
      </View>
    </>
  );
}
