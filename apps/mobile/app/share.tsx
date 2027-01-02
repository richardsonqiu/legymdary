import {
  DEFAULT_DESIGN,
  IMAGE_SHAPES,
  IMAGE_SIZE,
  MAX_IMAGES,
  SHARE_FORMATS,
  SHARE_PALETTES,
  SHARE_TYPES,
  TEXT_COLORS,
  TEXT_SIZE,
  arrange,
  designFor,
  formatShort,
  layoutShareCard,
  lookOf,
  presetsFor,
  sportFor,
  SPORTS,
  SPORT_KEYS,
  type SharePreset,
  newImage,
  newText,
  shareOptions,
  statsTicked,
  optionFull,
  COMPARE_GROUP,
  MAX_COMPARE,
  groupedOptions,
  MAX_STATS,
  snapTilt,
  type Place,
  type Places,
  type Shareable,
  type ImageShape,
  type ShareCard,
  type ShareDesign,
  type ShareFormat,
  type ShareImage,
  type ShareKind,
  type SharePalette,
  type ShareText,
  type ShareType,
} from "@legymdary/shared";
import { File, Paths } from "expo-file-system";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { useLocalSearchParams, useRouter } from "expo-router";
import * as Sharing from "expo-sharing";
import { memo, useEffect, useMemo, useRef, useState, type ComponentRef, type ReactNode } from "react";
import { Image, KeyboardAvoidingView, PixelRatio, Platform, Pressable, type NativeScrollEvent, type NativeSyntheticEvent, ScrollView, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type Svg from "react-native-svg";
import { useMutation } from "../src/api/hooks";
import { useShareCards } from "../src/api/social";
import { ShareSvg } from "../src/share/ShareSvg";
import { Slider } from "../src/share/Slider";
import { StickerLayer } from "../src/share/StickerLayer";
import { useTheme } from "../src/theme";
import { Button, EmptyState, Icon, IconButton, QueryBoundary, SubTabs, Text, TextField } from "../src/ui";

type Tab = "stats" | "text" | "style" | "images";
const TABS: { value: Tab; label: string }[] = [
  { value: "stats", label: "Stats" },
  { value: "text", label: "Text" },
  { value: "style", label: "Style" },
  { value: "images", label: "Images" },
];
const keys = <T extends object>(o: T) => Object.keys(o) as (keyof T)[];

/** Makes a share image from a workout, activity, badge, your week or a recap (the web's /share). */
export default function Share() {
  const router = useRouter();
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { kind, id, p, card } = useLocalSearchParams<{ kind: ShareKind; id?: string; p?: "month" | "year"; card?: string }>();
  const q = useShareCards({ kind, id, p });
  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1, backgroundColor: t.page, paddingTop: insets.top }}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingLeft: 16, paddingRight: 8 }}>
        <Text variant="title" accessibilityRole="header">
          Share
        </Text>
        <IconButton icon="x" label="Close" onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))} />
      </View>
      {q.data?.cards.length ? (
        <Editor key={q.data.id ?? id ?? kind} cards={q.data.cards} handle={q.data.handle} first={card ?? null} name={kind === "latest" ? "workout" : kind} recent={q.data.recent ?? []} id={q.data.id ?? null} onWorkout={(w) => router.setParams({ kind: w.kind, id: w.id })} />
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
/** Redrawn at a sensible size: that applies the photo's rotation tag and keeps memory down. */
async function redraw(a: ImagePicker.ImagePickerAsset, max: number): Promise<Photo> {
  const work = ImageManipulator.manipulate(a.uri);
  if (Math.max(a.width, a.height) > max) work.resize(a.width >= a.height ? { width: max } : { height: max });
  // PNGs keep their see-through parts, for cut-outs and logos.
  const png = a.mimeType === "image/png";
  const out = await (await work.renderAsync()).saveAsync(png ? { format: SaveFormat.PNG } : { format: SaveFormat.JPEG, compress: 0.9 });
  return { uri: out.uri, w: out.width, h: out.height };
}
const GAP = 12;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

type Look = ReturnType<typeof lookOf>;
/** Everything that stays when you swipe to another design. */
type Kept = Omit<ShareDesign, keyof Look>;

/** A design next to the open one: the same words and pictures, placed its own way. */
const Side = memo(function Side({ preset, card, kept, places, uri, files, width }: { preset: SharePreset; card: ShareCard; kept: Kept; places?: Places; uri: string | null; files: Record<string, string>; width: number }) {
  const layout = useMemo(() => layoutShareCard(card, arrange(card, { ...kept, ...lookOf(preset, card) }, places)), [card, kept, preset, places]);
  return <ShareSvg layout={layout} uri={uri} images={files} width={width} />;
});

function Editor({ cards, handle, first, name, recent, id: open, onWorkout }: { cards: ShareCard[]; handle: string | null; first: string | null; name: string; /** Workouts to switch to, and which one this is. */ recent: Shareable[]; id: string | null; onWorkout: (w: Shareable) => void }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const screen = useWindowDimensions();
  const { run, isBusy } = useMutation();
  const [card, setCard] = useState(() => cards.find((c) => c.id === first) ?? cards[0]);
  const [at, setAt] = useState(0);
  /** Colours and type you changed on this design; a swipe starts from the next design's own. */
  const [tweak, setTweak] = useState<Partial<Look>>({});
  const [kept, setKept] = useState<Kept>(() => ({ ...DEFAULT_DESIGN, handle }));
  /** Where your images and texts are, for each design on its own. */
  const [placed, setPlaced] = useState<Record<string, Places>>({});
  const [photo, setPhoto] = useState<Photo | null>(null);
  /** Files of your images, by id. */
  const [files, setFiles] = useState<Record<string, string>>({});
  const [tab, setTab] = useState<Tab>("stats");
  const [picked, setPicked] = useState<string | null>(null);
  const [held, setHeld] = useState(false);
  const svg = useRef<Svg>(null);
  const rail = useRef<ComponentRef<typeof ScrollView>>(null);
  const made = useRef(0);
  const set = (d: Partial<Kept>) => setKept((v) => ({ ...v, ...d }));
  const setText = (id: string, d: Partial<ShareText>) => setKept((v) => ({ ...v, texts: v.texts.map((x) => (x.id === id ? { ...x, ...d } : x)) }));
  const presets = useMemo(() => presetsFor(cards[0], kept.sport), [cards, kept.sport]);
  const sport = sportFor(card, kept.sport);
  const here = presets[at].key;
  const places = placed[here];
  const design: ShareDesign = useMemo(() => arrange(card, { ...kept, ...lookOf(presets[at], card), ...tweak }, places), [kept, presets, at, card, tweak, places]);
  const layout = useMemo(() => layoutShareCard(card, design), [card, design]);
  const { options, start } = shareOptions(card);
  const show = kept.show ?? start;
  const text = design.texts.find((x) => x.id === picked) ?? null;
  const image = design.images.find((x) => x.id === picked) ?? null;
  const active = (tab === "images" ? image?.id : tab === "text" ? text?.id : null) ?? null;
  /** Moves or changes one of them on this design only. It stops looking for its own spot from then on. */
  const place = (id: string, d: Place) => {
    const now = design.images.find((x) => x.id === id) ?? design.texts.find((x) => x.id === id);
    if (!now) return;
    const { x, y, size, tilt } = now;
    const lim = "text" in now ? TEXT_SIZE : IMAGE_SIZE;
    const to = { x, y, size, tilt, ...d };
    // The others stay where they are now, instead of making room.
    const rest = Object.fromEntries([...design.images, ...design.texts].map((i) => [i.id, { x: i.x, y: i.y, size: i.size, ...places?.[i.id] }]));
    setPlaced((v) => ({ ...v, [here]: { ...rest, ...v[here], [id]: { ...v[here]?.[id], ...to, x: clamp(to.x, 0, 1), y: clamp(to.y, 0, 1), size: clamp(to.size, lim.min, lim.max) } } }));
  };

  // One design fills the middle; the ones beside it peek in.
  const maxH = screen.height * 0.4;
  const width = Math.round(Math.min(screen.width * 0.76, (maxH * layout.w) / layout.h));
  const height = (width * layout.h) / layout.w;
  const k = width / layout.w;
  const step = width + GAP;
  const go = (i: number, animated = true) => rail.current?.scrollTo({ x: i * step, animated });
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const i = clamp(Math.round(e.nativeEvent.contentOffset.x / step), 0, presets.length - 1);
    if (i === at) return;
    setAt(i);
    setTweak({});
    setPicked(null);
  };
  // Another size changes how wide a design is: stay on the same one.
  useEffect(() => {
    rail.current?.scrollTo({ x: at * step, animated: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const pick = () =>
    run(
      "photo",
      async () => {
        const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 1 });
        const a = res.canceled ? null : res.assets[0];
        if (!a) return;
        const p = await redraw(a, 2000);
        setPhoto(p);
        set({ photo: { w: p.w, h: p.h }, zoom: 1, panX: 0, panY: 0 });
        if (!photo && here === "bands") go(presets.findIndex((x) => x.key === "photo"));
      },
      "Couldn't open that photo",
    );
  /** Images on top of the design, as many as were chosen. */
  const addImages = () =>
    run(
      "images",
      async () => {
        const room = MAX_IMAGES - kept.images.length;
        const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 1, allowsMultipleSelection: room > 1, selectionLimit: room });
        if (res.canceled) return;
        const added: { uri: string; image: ShareImage }[] = [];
        // One after the other: several big photos at once can run an older phone out of memory.
        for (const a of res.assets.slice(0, room)) {
          const p = await redraw(a, 1200);
          added.push({ uri: p.uri, image: newImage(`i${++made.current}`, { w: p.w, h: p.h }) });
        }
        setFiles((v) => ({ ...v, ...Object.fromEntries(added.map((x) => [x.image.id, x.uri])) }));
        setKept((v) => ({ ...v, images: [...v.images, ...added.map((x) => x.image)] }));
        if (added.length === 1) setPicked(added[0].image.id);
      },
      "Couldn't open that image",
    );
  const addText = () => {
    const n = newText(`t${++made.current}`, kept.texts.length);
    const { x, y } = arrange(card, { ...design, texts: [...design.texts, n] }, { ...places }).texts.at(-1)!;
    set({ texts: [...kept.texts, n] });
    // Stays put while you type.
    setPlaced((v) => ({ ...v, [here]: { ...v[here], [n.id]: { x, y } } }));
    setPicked(n.id);
  };

  const share = () =>
    run(
      "share",
      async () => {
        // iOS renders at the screen's scale, Android in plain pixels: either way the file is 1080 wide.
        const scale = Platform.OS === "ios" ? PixelRatio.get() : 1;
        const base64 = await new Promise<string>((resolve, reject) => {
          if (!svg.current) return reject(new Error("The picture isn't ready yet."));
          const late = setTimeout(() => reject(new Error("Making the picture took too long. Try again.")), 15_000);
          svg.current.toDataURL((d) => (clearTimeout(late), resolve(d)), { width: layout.w / scale, height: layout.h / scale });
        });
        const file = new File(Paths.cache, `one-up-${name}-${design.format}.png`);
        file.create({ overwrite: true });
        file.write(base64.replace(/\s/g, ""), { encoding: "base64" });
        if (!(await Sharing.isAvailableAsync())) throw new Error("Sharing isn't available on this device.");
        await Sharing.shareAsync(file.uri, { mimeType: "image/png", UTI: "public.png", dialogTitle: "Share your picture" });
      },
      "Couldn't share",
    );

  const typePicker = (value: ShareType, onPick: (v: ShareType) => void) => (
    <Strip>
      {keys(SHARE_TYPES).map((x: ShareType) => {
        const on = value === x;
        return (
          <Pressable key={x} accessibilityRole="button" accessibilityLabel={`${SHARE_TYPES[x].label} type`} accessibilityState={{ selected: on }} onPress={() => onPick(x)} style={{ width: 92, alignItems: "center", borderRadius: 14, borderWidth: on ? 2 : 1, borderColor: on ? t.accent : t.border, backgroundColor: t.card, paddingVertical: 8 }}>
            <Text maxFontSizeMultiplier={1} style={{ fontFamily: SHARE_TYPES[x].display, fontSize: 24, lineHeight: 36 }}>
              Ag
            </Text>
            <Text variant="caption" tone="muted" numberOfLines={1}>
              {SHARE_TYPES[x].label}
            </Text>
          </Pressable>
        );
      })}
    </Strip>
  );

  return (
    <>
      <ScrollView
        ref={rail}
        horizontal
        accessibilityLabel={`Designs. ${presets[at].label}, ${at + 1} of ${presets.length}`}
        showsHorizontalScrollIndicator={false}
        scrollEnabled={!held && !active && !(photo && tab === "images")}
        snapToInterval={step}
        decelerationRate="fast"
        scrollEventThrottle={16}
        onScroll={onScroll}
        style={{ flexGrow: 0, height }}
        contentContainerStyle={{ gap: GAP, paddingHorizontal: (screen.width - width) / 2 }}
      >
        {presets.map((p, i) => {
          const here = i === at;
          const near = Math.abs(i - at) <= 1;
          return (
            <Pressable
              key={p.key}
              accessible={!here}
              accessibilityRole="button"
              accessibilityLabel={`${p.label} design`}
              disabled={here}
              onPress={() => go(i)}
              style={{ width, height, borderRadius: 16, overflow: "hidden", opacity: here ? 1 : 0.45, backgroundColor: SHARE_PALETTES[lookOf(p, card).palette].bg }}
            >
              {here ? <ShareSvg svgRef={svg} layout={layout} uri={photo?.uri ?? null} images={files} width={width} /> : near ? <Side preset={p} card={card} kept={kept} places={placed[p.key]} uri={photo?.uri ?? null} files={files} width={width} /> : null}
              {here ? (
                <StickerLayer
                  layout={layout}
                  design={design}
                  k={k}
                  picked={active}
                  background={!!photo && tab === "images" && !active}
                  onPick={(id) => {
                    setPicked(id);
                    if (id) setTab(kept.images.some((x) => x.id === id) ? "images" : "text");
                  }}
                  onPlace={place}
                  onBackground={set}
                  onSwipe={(by) => go(clamp(at + by, 0, presets.length - 1))}
                  onHold={setHeld}
                />
              ) : null}
            </Pressable>
          );
        })}
      </ScrollView>
      <Text style={{ textAlign: "center", fontSize: 14, fontWeight: "500", paddingVertical: 8 }}>
        {presets[at].label}{" "}
        <Text style={{ fontSize: 14, color: t.muted2 }}>
          {at + 1} of {presets.length}
        </Text>
      </Text>
      <View style={{ paddingHorizontal: 16 }}>
        <SubTabs tabs={TABS} value={tab} onChange={setTab} />
      </View>
      <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 14, paddingBottom: 24, gap: 14 }}>
        {tab === "stats" ? (
          <>
            {recent.length > 1 ? (
              <Strip>
                {recent.map((w) => (
                  <Chip key={`${w.kind}${w.id}`} on={w.id === open} onPress={() => (w.id === open ? undefined : onWorkout(w))}>
                    {`${w.title.slice(0, 24)}, ${formatShort(w.date)}`}
                  </Chip>
                ))}
              </Strip>
            ) : null}
            {cards.length > 1 ? (
              <Strip>
                {cards.map((c) => (
                  <Chip
                    key={c.id}
                    on={c.id === card.id}
                    onPress={() => {
                      setCard(c);
                      set({ title: null, caption: null, show: null });
                    }}
                  >
                    {c.eyebrow}
                  </Chip>
                ))}
              </Strip>
            ) : null}
            {options.length > MAX_STATS ? (
              <Text tone="muted" accessibilityLiveRegion="polite" style={{ fontSize: 14 }}>
                {`${statsTicked(show)} of ${MAX_STATS} ${statsTicked(show) >= MAX_STATS ? "numbers. Untick one to add another." : "numbers picked, next to the big one."}`}
              </Text>
            ) : null}
            {groupedOptions(options).map((g) => (
              <View key={g.title ?? ""}>
                {g.title ? (
                  <Text variant="caption" accessibilityRole="header" style={{ fontWeight: "600", textTransform: "uppercase", letterSpacing: 0.5, color: t.muted2 }}>
                    {g.title}
                  </Text>
                ) : null}
                {g.title === COMPARE_GROUP ? (
                  <Text variant="caption" style={{ color: t.muted2 }}>
                    Worked out from your numbers. Pick up to {MAX_COMPARE}.
                  </Text>
                ) : null}
                {g.options.map((o) => {
                  const on = show.includes(o.key);
                  const full = optionFull(show, o.key);
                  return (
                    <Pressable
                      key={o.key}
                      accessibilityRole="checkbox"
                      accessibilityLabel={`${o.label}, ${o.value}`}
                      accessibilityState={{ checked: on, disabled: full }}
                      disabled={full}
                      onPress={() => set({ show: on ? show.filter((x) => x !== o.key) : [...show, o.key] })}
                      style={{ minHeight: 48, flexDirection: "row", alignItems: "center", gap: 12, borderBottomWidth: 1, borderBottomColor: t.border, opacity: full ? 0.4 : 1 }}
                    >
                      <View style={{ width: 24, height: 24, borderRadius: 7, borderWidth: on ? 0 : 2, borderColor: t.controlBorder, backgroundColor: on ? t.accent : "transparent", alignItems: "center", justifyContent: "center" }}>{on ? <Icon name="check" size={16} color={t.onAccent} /> : null}</View>
                      {o.sentence ? (
                        <View style={{ flex: 1, paddingVertical: 8 }}>
                          <Text style={{ fontSize: 14, fontWeight: "500" }}>{o.label}</Text>
                          <Text variant="caption" style={{ color: t.muted2 }}>
                            {o.value}
                          </Text>
                        </View>
                      ) : (
                        <>
                          <Text numberOfLines={1} style={{ flexShrink: 0, maxWidth: "50%", fontSize: 14, fontWeight: "500" }}>
                            {o.label}
                          </Text>
                          <Text numberOfLines={1} style={{ flex: 1, textAlign: "right", fontSize: 14, color: t.muted2 }}>
                            {o.value}
                          </Text>
                        </>
                      )}
                    </Pressable>
                  );
                })}
              </View>
            ))}
            {options.length ? null : (
              <Text tone="muted" style={{ fontSize: 14 }}>
                This picture has no numbers. Add your own text instead.
              </Text>
            )}
          </>
        ) : tab === "text" ? (
          text ? (
            <>
              <TextField key={text.id} autoFocus={text.text === "Your text"} accessibilityLabel="Your text" multiline maxLength={160} value={text.text} selectTextOnFocus={text.text === "Your text"} onChangeText={(v) => setText(text.id, { text: v })} />
              {typePicker(text.type, (type) => setText(text.id, { type }))}
              <Strip>
                {TEXT_COLORS.map((c) => (
                  <Pressable key={c} accessibilityRole="button" accessibilityLabel={`Colour ${c}`} accessibilityState={{ selected: text.color === c }} onPress={() => setText(text.id, { color: c })} style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 2, borderColor: text.color === c ? t.accent : t.controlBorder, alignItems: "center", justifyContent: "center" }}>
                    <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: c, borderWidth: 1, borderColor: t.controlBorder }} />
                  </Pressable>
                ))}
              </Strip>
              <Slider label="Size" min={TEXT_SIZE.min} max={TEXT_SIZE.max} value={text.size} onChange={(size) => place(text.id, { size })} />
              <Text variant="caption" tone="muted">
                Pull a corner or pinch to resize. Turn two fingers to tilt.
              </Text>
              <View style={{ flexDirection: "row", gap: 8 }}>
                <Chip on={text.block} onPress={() => setText(text.id, { block: !text.block })}>
                  Background
                </Chip>
                <Button
                  small
                  title="Delete"
                  variant="secondary"
                  onPress={() => {
                    set({ texts: kept.texts.filter((x) => x.id !== text.id) });
                    setPicked(null);
                  }}
                />
                <Button small title="Done" variant="secondary" onPress={() => setPicked(null)} />
              </View>
            </>
          ) : (
            <>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                <Button small title="Add text" disabled={kept.texts.length >= 8} icon={<Icon name="plus" size={18} color={t.onAccent} />} onPress={addText} />
                {kept.texts.map((x) => (
                  <Chip key={x.id} on={false} onPress={() => setPicked(x.id)}>
                    {x.text.slice(0, 24) || "Empty"}
                  </Chip>
                ))}
              </View>
              <Text variant="caption" tone="muted">
                Drag your text anywhere on the picture. Tap it to change it.
              </Text>
              <TextField label="Headline" maxLength={80} value={kept.title ?? ""} placeholder={card.hero?.label ?? card.title} onChangeText={(v) => set({ title: v || null })} />
              <TextField label="Handle" maxLength={30} value={kept.handle ?? ""} placeholder="Your Instagram handle" autoCapitalize="none" autoCorrect={false} onChangeText={(v) => set({ handle: v.replace(/^@/, "").trim() || null })} />
            </>
          )
        ) : tab === "style" ? (
          <>
            {design.template === "sport" ? (
              <Strip>
                <Chip on={design.sportColors} onPress={() => setTweak({ ...tweak, sportColors: true })}>
                  Sport colours
                </Chip>
                {/* The one in use first, so it is in view. */}
                {[sport, ...SPORT_KEYS.filter((x) => x !== sport)].map((x) => (
                  <Chip key={x} on={x === sport} onPress={() => set({ sport: x })}>
                    {SPORTS[x].label}
                  </Chip>
                ))}
              </Strip>
            ) : null}
            <View style={{ flexDirection: "row", flexWrap: "wrap", rowGap: 10 }}>
              {keys(SHARE_PALETTES).map((x: SharePalette) => {
                const on = !design.sportColors && design.palette === x;
                return (
                  <Pressable key={x} accessibilityRole="button" accessibilityLabel={SHARE_PALETTES[x].label} accessibilityState={{ selected: on }} onPress={() => setTweak({ ...tweak, palette: x, sportColors: false })} style={{ width: "16.66%", alignItems: "center" }}>
                    <View style={{ width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center", borderWidth: on ? 3 : 1, borderColor: on ? t.accent : t.controlBorder, backgroundColor: SHARE_PALETTES[x].bg }}>
                      <View style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: SHARE_PALETTES[x].accent }} />
                    </View>
                  </Pressable>
                );
              })}
            </View>
            {typePicker(design.type, (type) => setTweak({ ...tweak, type }))}
            <View style={{ flexDirection: "row", gap: 8 }}>
              <Chip on={design.align === "left"} onPress={() => setTweak({ ...tweak, align: "left" })}>
                Left
              </Chip>
              <Chip on={design.align === "center"} onPress={() => setTweak({ ...tweak, align: "center" })}>
                Centred
              </Chip>
            </View>
            <Strip>
              {keys(SHARE_FORMATS).map((x: ShareFormat) => (
                <Chip key={x} on={design.format === x} onPress={() => set({ format: x })}>
                  {SHARE_FORMATS[x].label}
                </Chip>
              ))}
            </Strip>
          </>
        ) : image ? (
          <>
            <Strip>
              {keys(IMAGE_SHAPES).map((x: ImageShape) => (
                <Chip key={x} on={image.shape === x} onPress={() => place(image.id, { shape: x })}>
                  {IMAGE_SHAPES[x]}
                </Chip>
              ))}
            </Strip>
            <View>
              <Slider label="Size" min={IMAGE_SIZE.min} max={IMAGE_SIZE.max} value={image.size} onChange={(size) => place(image.id, { size })} />
              <Slider label="Tilt" min={-180} max={180} value={image.tilt} onChange={(v) => place(image.id, { tilt: snapTilt(v) })} />
              <Text variant="caption" tone="muted">
                Pull a corner or pinch to resize. Turn two fingers to tilt. This changes this design only.
              </Text>
            </View>
            <View style={{ flexDirection: "row", gap: 8 }}>
              {kept.images.length > 1 ? <Button small title="To front" variant="secondary" disabled={design.images.at(-1)?.id === image.id} onPress={() => place(image.id, { z: 1 + Math.max(0, ...Object.values(places ?? {}).map((x) => x.z ?? 0)) })} /> : null}
              <Button
                small
                title="Delete"
                variant="secondary"
                onPress={() => {
                  set({ images: kept.images.filter((x) => x.id !== image.id) });
                  setPicked(null);
                }}
              />
              <Button small title="Done" variant="secondary" onPress={() => setPicked(null)} />
            </View>
          </>
        ) : (
          <>
            <View style={{ gap: 8 }}>
              <Text style={{ fontSize: 14, fontWeight: "600" }}>On the design</Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
                <Button small title="Add images" loading={isBusy("images")} disabled={kept.images.length >= MAX_IMAGES} icon={<Icon name="plus" size={18} color={t.onAccent} />} onPress={() => void addImages()} />
                {kept.images.map((x, i) => (
                  <Pressable key={x.id} accessibilityRole="button" accessibilityLabel={`Edit image ${i + 1}`} onPress={() => setPicked(x.id)}>
                    <Image source={{ uri: files[x.id] }} style={{ width: 44, height: 44, borderRadius: 12, borderWidth: 1, borderColor: t.controlBorder }} />
                  </Pressable>
                ))}
              </View>
              <Text variant="caption" tone="muted">
                Every design finds its own spot for your images. Move, pinch or turn one and only that design changes.
              </Text>
            </View>
            <View style={{ gap: 8 }}>
              <Text style={{ fontSize: 14, fontWeight: "600" }}>Behind the design</Text>
              <View style={{ flexDirection: "row", gap: 8 }}>
                <Button small title={photo ? "Change background" : "Background photo"} variant="secondary" loading={isBusy("photo")} icon={<Icon name="image" size={18} color={t.text} />} onPress={() => void pick()} />
                {photo ? <Button small title="Remove" variant="ghost" onPress={() => (setPhoto(null), set({ photo: null }))} /> : null}
              </View>
              {photo ? (
                <View>
                  <Text variant="caption" tone="muted">
                    Drag the background to move it, pinch to zoom. Open another tab to swipe designs.
                  </Text>
                  <Slider label="Zoom" min={1} max={3} value={design.zoom} onChange={(zoom) => set({ zoom })} />
                  <Slider label="Left, right" min={-1} max={1} value={design.panX} onChange={(panX) => set({ panX })} />
                  <Slider label="Up, down" min={-1} max={1} value={design.panY} onChange={(panY) => set({ panY })} />
                  {design.template !== "frame" ? <Slider label="Darken" min={0} max={0.9} value={design.dim} onChange={(dim) => set({ dim })} /> : null}
                </View>
              ) : null}
            </View>
            <Text variant="caption" tone="muted">
              Your images stay on this phone until you share.
            </Text>
          </>
        )}
      </ScrollView>
      <View style={{ paddingHorizontal: 16, paddingTop: 10, paddingBottom: insets.bottom + 10, borderTopWidth: 1, borderTopColor: t.border }}>
        <Button title="Share image" loading={isBusy("share")} icon={<Icon name="share" size={20} color={t.onAccent} />} onPress={() => void share()} />
      </View>
    </>
  );
}
