import {
  DEFAULT_DESIGN,
  IMAGE_SHAPES,
  IMAGE_SIZE,
  MAX_IMAGES,
  SHARE_FORMATS,
  SHARE_PALETTES,
  SHARE_PRESETS,
  SHARE_TYPES,
  TEXT_COLORS,
  TEXT_SIZE,
  designFor,
  layoutShareCard,
  newImage,
  newText,
  shareOptions,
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
import { useEffect, useMemo, useRef, useState, type ComponentRef, type ReactNode } from "react";
import { Image, KeyboardAvoidingView, PanResponder, PixelRatio, Platform, Pressable, type NativeScrollEvent, type NativeSyntheticEvent, ScrollView, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type Svg from "react-native-svg";
import { useApi, useMutation } from "../src/api/hooks";
import { ShareSvg } from "../src/share/ShareSvg";
import { Slider } from "../src/share/Slider";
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

/** A design's own look, with the card's colours where it doesn't bring any. */
const lookOf = (i: number, card: ShareCard) => ({ ...SHARE_PRESETS[i].set, palette: SHARE_PRESETS[i].set.palette ?? designFor(card).palette });
type Look = ReturnType<typeof lookOf>;
/** Everything that stays when you swipe to another design. */
type Kept = Omit<ShareDesign, keyof Look>;

/** An invisible handle over one of your texts or images: tap to edit, drag to move. It takes the touch, so the designs don't swipe. */
function Sticker({ box, tilt, label, on, frame, onPick, onMove, onHold }: { box: { x: number; y: number; w: number; h: number }; tilt: number; label: string; on: boolean; frame: { w: number; h: number }; onPick: () => void; onMove: (x: number, y: number) => void; /** True while a finger holds it: the designs stay still. */ onHold: (on: boolean) => void }) {
  const live = useRef({ box, frame, onPick, onMove, onHold, x: 0, y: 0 });
  Object.assign(live.current, { box, frame, onPick, onMove, onHold });
  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        const c = live.current;
        Object.assign(c, { x: c.box.x + c.box.w / 2, y: c.box.y + c.box.h / 2 });
        c.onHold(true);
        c.onPick();
      },
      onPanResponderRelease: () => live.current.onHold(false),
      onPanResponderTerminate: () => live.current.onHold(false),
      onPanResponderMove: (_, g) => {
        const c = live.current;
        if (Math.hypot(g.dx, g.dy) > 3) c.onMove(clamp((c.x + g.dx) / c.frame.w, 0, 1), clamp((c.y + g.dy) / c.frame.h, 0, 1));
      },
    }),
  ).current;
  return (
    <View
      {...pan.panHandlers}
      accessible
      accessibilityRole="button"
      accessibilityLabel={`Edit ${label}`}
      onAccessibilityTap={onPick}
      hitSlop={8}
      style={{ position: "absolute", left: box.x - 5, top: box.y - 5, width: box.w + 10, height: box.h + 10, borderRadius: 8, borderWidth: 2, borderColor: on ? "#ffffff" : "transparent", transform: tilt ? [{ rotate: `${tilt}deg` }] : undefined }}
    />
  );
}

/** Drag the photo behind the words (only while the Images tab is open, so the designs can still be swiped). */
function PhotoDrag({ design, frame, onMove }: { design: ShareDesign; frame: { w: number; h: number }; onMove: (panX: number, panY: number) => void }) {
  const live = useRef({ design, frame, onMove, x: 0, y: 0 });
  Object.assign(live.current, { design, frame, onMove });
  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => Object.assign(live.current, { x: live.current.design.panX, y: live.current.design.panY }),
      onPanResponderMove: (_, g) => {
        const c = live.current;
        c.onMove(clamp(c.x - (g.dx / c.frame.w) * 2.5, -1, 1), clamp(c.y - (g.dy / c.frame.h) * 2.5, -1, 1));
      },
    }),
  ).current;
  return <View {...pan.panHandlers} accessible={false} style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0 }} />;
}

function Editor({ cards, handle, first, name }: { cards: ShareCard[]; handle: string | null; first: string | null; name: string }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const screen = useWindowDimensions();
  const { run, isBusy } = useMutation();
  const [card, setCard] = useState(() => cards.find((c) => c.id === first) ?? cards[0]);
  const [at, setAt] = useState(0);
  /** Colours and type you changed on this design; a swipe starts from the next design's own. */
  const [tweak, setTweak] = useState<Partial<Look>>({});
  const [kept, setKept] = useState<Kept>(() => ({ ...DEFAULT_DESIGN, handle }));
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
  const setImage = (id: string, d: Partial<ShareImage>) => setKept((v) => ({ ...v, images: v.images.map((x) => (x.id === id ? { ...x, ...d } : x)) }));
  const design: ShareDesign = useMemo(() => ({ ...kept, ...lookOf(at, card), ...tweak }), [kept, at, card, tweak]);
  const layout = useMemo(() => layoutShareCard(card, design), [card, design]);
  const { options, start } = shareOptions(card);
  const show = kept.show ?? start;
  const text = kept.texts.find((x) => x.id === picked) ?? null;
  const image = kept.images.find((x) => x.id === picked) ?? null;

  // One design fills the middle; the ones beside it peek in.
  const maxH = screen.height * 0.4;
  const width = Math.round(Math.min(screen.width * 0.76, (maxH * layout.w) / layout.h));
  const height = (width * layout.h) / layout.w;
  const k = width / layout.w;
  const step = width + GAP;
  const go = (i: number, animated = true) => rail.current?.scrollTo({ x: i * step, animated });
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const i = clamp(Math.round(e.nativeEvent.contentOffset.x / step), 0, SHARE_PRESETS.length - 1);
    if (i === at) return;
    setAt(i);
    setTweak({});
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
        if (!photo && at === 0) go(SHARE_PRESETS.findIndex((x) => x.key === "photo"));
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
          added.push({ uri: p.uri, image: newImage(`i${++made.current}`, { w: p.w, h: p.h }, kept.images.length + added.length) });
        }
        setFiles((v) => ({ ...v, ...Object.fromEntries(added.map((x) => [x.image.id, x.uri])) }));
        setKept((v) => ({ ...v, images: [...v.images, ...added.map((x) => x.image)] }));
        if (added.length === 1) setPicked(added[0].image.id);
      },
      "Couldn't open that image",
    );
  const addText = () => {
    const n = newText(`t${++made.current}`, kept.texts.length);
    set({ texts: [...kept.texts, n] });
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
        accessibilityLabel={`Designs. ${SHARE_PRESETS[at].label}, ${at + 1} of ${SHARE_PRESETS.length}`}
        showsHorizontalScrollIndicator={false}
        scrollEnabled={!held && !(photo && tab === "images" && !image)}
        snapToInterval={step}
        decelerationRate="fast"
        scrollEventThrottle={16}
        onScroll={onScroll}
        style={{ flexGrow: 0, height }}
        contentContainerStyle={{ gap: GAP, paddingHorizontal: (screen.width - width) / 2 }}
      >
        {SHARE_PRESETS.map((p, i) => {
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
              style={{ width, height, borderRadius: 16, overflow: "hidden", opacity: here ? 1 : 0.45, backgroundColor: SHARE_PALETTES[lookOf(i, card).palette].bg }}
            >
              {near ? <ShareSvg svgRef={here ? svg : undefined} layout={here ? layout : layoutShareCard(card, { ...kept, ...lookOf(i, card) })} uri={photo?.uri ?? null} images={files} width={width} /> : null}
              {here && photo && tab === "images" && !image ? <PhotoDrag design={design} frame={{ w: width, h: height }} onMove={(panX, panY) => set({ panX, panY })} /> : null}
              {here
                ? layout.boxes.map((b) => {
                    const pic = kept.images.findIndex((x) => x.id === b.id);
                    const its: Tab = pic >= 0 ? "images" : "text";
                    return (
                      <Sticker
                        key={b.id}
                        box={{ x: b.x * k, y: b.y * k, w: b.w * k, h: b.h * k }}
                        frame={{ w: width, h: height }}
                        tilt={b.tilt}
                        label={pic >= 0 ? `image ${pic + 1}` : `text: ${kept.texts.find((x) => x.id === b.id)?.text ?? ""}`}
                        on={picked === b.id && tab === its}
                        onPick={() => {
                          setPicked(b.id);
                          setTab(its);
                        }}
                        onMove={(x, y) => (pic >= 0 ? setImage : setText)(b.id, { x, y })}
                        onHold={setHeld}
                      />
                    );
                  })
                : null}
            </Pressable>
          );
        })}
      </ScrollView>
      <Text style={{ textAlign: "center", fontSize: 14, fontWeight: "500", paddingVertical: 8 }}>
        {SHARE_PRESETS[at].label}{" "}
        <Text style={{ fontSize: 14, color: t.muted2 }}>
          {at + 1} of {SHARE_PRESETS.length}
        </Text>
      </Text>
      <View style={{ paddingHorizontal: 16 }}>
        <SubTabs tabs={TABS} value={tab} onChange={setTab} />
      </View>
      <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 14, paddingBottom: 24, gap: 14 }}>
        {tab === "stats" ? (
          <>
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
            <View>
              {options.map((o) => {
                const on = show.includes(o.key);
                const full = !on && o.key[0] === "s" && show.filter((x) => x[0] === "s").length >= 6;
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
                    <Text numberOfLines={1} style={{ flexShrink: 0, maxWidth: "50%", fontSize: 14, fontWeight: "500" }}>
                      {o.label}
                    </Text>
                    <Text numberOfLines={1} style={{ flex: 1, textAlign: "right", fontSize: 14, color: t.muted2 }}>
                      {o.value}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            {options.length ? null : (
              <Text tone="muted" style={{ fontSize: 14 }}>
                This picture has no numbers. Add your own text instead.
              </Text>
            )}
          </>
        ) : tab === "text" ? (
          text ? (
            <>
              <TextField key={text.id} autoFocus accessibilityLabel="Your text" multiline maxLength={160} value={text.text} selectTextOnFocus={text.text === "Your text"} onChangeText={(v) => setText(text.id, { text: v })} />
              {typePicker(text.type, (type) => setText(text.id, { type }))}
              <Strip>
                {TEXT_COLORS.map((c) => (
                  <Pressable key={c} accessibilityRole="button" accessibilityLabel={`Colour ${c}`} accessibilityState={{ selected: text.color === c }} onPress={() => setText(text.id, { color: c })} style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 2, borderColor: text.color === c ? t.accent : t.controlBorder, alignItems: "center", justifyContent: "center" }}>
                    <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: c, borderWidth: 1, borderColor: t.controlBorder }} />
                  </Pressable>
                ))}
              </Strip>
              <Slider label="Size" min={TEXT_SIZE.min} max={TEXT_SIZE.max} value={text.size} onChange={(size) => setText(text.id, { size })} />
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
            <View style={{ flexDirection: "row", flexWrap: "wrap", rowGap: 10 }}>
              {keys(SHARE_PALETTES).map((x: SharePalette) => {
                const on = design.palette === x;
                return (
                  <Pressable key={x} accessibilityRole="button" accessibilityLabel={SHARE_PALETTES[x].label} accessibilityState={{ selected: on }} onPress={() => setTweak({ ...tweak, palette: x })} style={{ width: "16.66%", alignItems: "center" }}>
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
                <Chip key={x} on={image.shape === x} onPress={() => setImage(image.id, { shape: x })}>
                  {IMAGE_SHAPES[x]}
                </Chip>
              ))}
            </Strip>
            <View>
              <Slider label="Size" min={IMAGE_SIZE.min} max={IMAGE_SIZE.max} value={image.size} onChange={(size) => setImage(image.id, { size })} />
              <Slider label="Tilt" min={-45} max={45} value={image.tilt} onChange={(v) => setImage(image.id, { tilt: Math.abs(v) < 2 ? 0 : Math.round(v) })} />
            </View>
            <View style={{ flexDirection: "row", gap: 8 }}>
              {kept.images.length > 1 ? <Button small title="To front" variant="secondary" disabled={kept.images[kept.images.length - 1].id === image.id} onPress={() => set({ images: [...kept.images.filter((x) => x.id !== image.id), image] })} /> : null}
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
                Drag an image anywhere on the picture. Tap it to resize, tilt or change its shape.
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
                    Drag the background to move it.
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
