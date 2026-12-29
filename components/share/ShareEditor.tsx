"use client";

import { useGoBack } from "@/components/back";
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
  type SharePalette,
  type ShareText,
  type ShareType,
} from "@legymdary/shared";
import { useRouter } from "next/navigation";
import { memo, useEffect, useMemo, useRef, useState } from "react";
import { CameraIcon, CheckIcon, ChevronLeftIcon, ChevronRightIcon, PlusIcon, ShareIcon, TrashIcon, XIcon } from "@/components/icons";
import { Button, Field, inputClass } from "@/components/ui";
import { Select } from "@/components/pickers";
import { loadShareFonts, paintShare } from "@/lib/share-canvas";
import { cn } from "@/lib/utils";
import { StickerLayer } from "./StickerLayer";

const TABS = ["Stats", "Text", "Style", "Images"] as const;
type Tab = (typeof TABS)[number];
type Photo = { source: ImageBitmap | HTMLImageElement; w: number; h: number; /** Small copy for the list of images. */ thumb: string };
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
type Pictures = Record<string, Photo>;
const sources = (p: Pictures) => Object.fromEntries(Object.entries(p).map(([id, x]) => [id, x.source]));

async function readPhoto(file: File, max = 2400): Promise<Photo> {
  // The element follows the photo's rotation tag in every browser.
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas");
    c.width = Math.round(img.naturalWidth * k);
    c.height = Math.round(img.naturalHeight * k);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    const s = document.createElement("canvas");
    s.width = s.height = 96;
    const z = 96 / Math.min(c.width, c.height);
    s.getContext("2d")!.drawImage(c, (96 - c.width * z) / 2, (96 - c.height * z) / 2, c.width * z, c.height * z);
    return { source: await createImageBitmap(c), w: c.width, h: c.height, thumb: s.toDataURL() };
  } finally {
    URL.revokeObjectURL(url);
  }
}

function Preview({ card, design, photo, pictures, ready, width, className }: { card: ShareCard; design: ShareDesign; photo: Photo | null; pictures: Pictures; ready: boolean; width: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const layout = useMemo(() => layoutShareCard(card, design), [card, design]);
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (ctx && ready) paintShare(ctx, layout, photo?.source ?? null, sources(pictures));
  }, [layout, photo, pictures, ready, width]);
  return <canvas ref={ref} width={width} height={Math.round((width * layout.h) / layout.w)} className={className} aria-label={`${card.eyebrow}: ${design.title ?? card.title}`} role="img" />;
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className={cn("press h-10 shrink-0 rounded-full border px-4 text-sm font-medium", on ? "border-transparent bg-citron text-carbon" : "border-zinc-700 text-zinc-300")}>
      {children}
    </button>
  );
}

function Slider({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  return (
    <label className="grid grid-cols-[4rem_1fr] items-center gap-3 text-sm text-zinc-300">
      {label}
      <input type="range" min={min} max={max} step={0.01} value={value} onChange={(e) => onChange(Number(e.target.value))} className="amount-range w-full" style={{ ["--fill" as string]: `${((value - min) / (max - min)) * 100}%` }} />
    </label>
  );
}

type Look = ReturnType<typeof lookOf>;
/** Everything that stays when you swipe to another design. */
type Kept = Omit<ShareDesign, keyof Look>;

/** A design next to the open one: the same words and pictures, placed its own way. */
const Side = memo(function Side({ preset, kept, places, ...p }: { preset: SharePreset; kept: Kept; places?: Places; card: ShareCard; photo: Photo | null; pictures: Pictures; ready: boolean }) {
  const design = useMemo(() => arrange(p.card, { ...kept, ...lookOf(preset, p.card) }, places), [p.card, kept, preset, places]);
  return <Preview {...p} design={design} width={360} className="block h-full w-full" />;
});

/** Swipe through designs, tick what to show, add your photo and your own text, then share or save. */
export function ShareEditor({ cards, handle, first, name, recent = [], id = null }: { cards: ShareCard[]; handle: string | null; first: string | null; name: string; /** Workouts to switch to, and which one this is. */ recent?: Shareable[]; id?: string | null }) {
  const router = useRouter();
  const [card, setCard] = useState(() => cards.find((c) => c.id === first) ?? cards[0]);
  const [at, setAt] = useState(0);
  /** Colours and type you changed on this design; a swipe starts from the next design's own. */
  const [tweak, setTweak] = useState<Partial<Look>>({});
  const [kept, setKept] = useState<Kept>(() => ({ ...DEFAULT_DESIGN, handle }));
  /** Where your images and texts are, for each design on its own. */
  const [placed, setPlaced] = useState<Record<string, Places>>({});
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [pictures, setPictures] = useState<Pictures>({});
  const [ready, setReady] = useState(false);
  const goBack = useGoBack();
  const [tab, setTab] = useState<Tab>("Stats");
  const [picked, setPicked] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const more = useRef<HTMLInputElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const made = useRef(0);
  const set = (d: Partial<Kept>) => setKept((v) => ({ ...v, ...d }));
  const presets = useMemo(() => presetsFor(cards[0], kept.sport), [cards, kept.sport]);
  const here = presets[at].key;
  const places = placed[here];
  const design: ShareDesign = useMemo(() => arrange(card, { ...kept, ...lookOf(presets[at], card), ...tweak }, places), [kept, presets, at, card, tweak, places]);
  const layout = useMemo(() => layoutShareCard(card, design), [card, design]);
  const f = SHARE_FORMATS[design.format];
  const { options, start } = shareOptions(card);
  const show = kept.show ?? start;
  const text = design.texts.find((t) => t.id === picked) ?? null;
  const image = design.images.find((x) => x.id === picked) ?? null;
  const active = (tab === "Images" ? image?.id : tab === "Text" ? text?.id : null) ?? null;
  /** Moves or changes one of them on this design only. It stops looking for its own spot from then on. */
  function place(id: string, d: Place) {
    const now = design.images.find((x) => x.id === id) ?? design.texts.find((x) => x.id === id);
    if (!now) return;
    const { x, y, size, tilt } = now;
    const lim = "text" in now ? TEXT_SIZE : IMAGE_SIZE;
    const to = { x, y, size, tilt, ...d };
    // The others stay where they are now, instead of making room.
    const rest = Object.fromEntries([...design.images, ...design.texts].map((i) => [i.id, { x: i.x, y: i.y, size: i.size, ...places?.[i.id] }]));
    setPlaced((v) => ({ ...v, [here]: { ...rest, ...v[here], [id]: { ...v[here]?.[id], ...to, x: clamp(to.x, 0, 1), y: clamp(to.y, 0, 1), size: clamp(to.size, lim.min, lim.max) } } }));
  }
  const setText = (id: string, d: Partial<ShareText>) => setKept((v) => ({ ...v, texts: v.texts.map((t) => (t.id === id ? { ...t, ...d } : t)) }));

  useEffect(() => {
    void loadShareFonts().then(() => setReady(true));
  }, []);
  // The finished file, made as soon as the design settles: sharing has to start inside the tap.
  const [out, setOut] = useState<File | null>(null);
  useEffect(() => {
    if (!ready) return;
    let live = true;
    const t = setTimeout(() => {
      const layout = layoutShareCard(card, design);
      const c = document.createElement("canvas");
      c.width = layout.w;
      c.height = layout.h;
      paintShare(c.getContext("2d")!, layout, photo?.source ?? null, sources(pictures));
      const jpg = !!photo || design.images.length > 0;
      const type = jpg ? "image/jpeg" : "image/png";
      c.toBlob((b) => live && b && setOut(new File([b], `one-up-${name}-${design.format}.${jpg ? "jpg" : "png"}`, { type })), type, 0.93);
    }, 250);
    return () => {
      live = false;
      clearTimeout(t);
      setOut(null);
    };
  }, [card, design, photo, pictures, ready, name]);

  /** The design in the middle of the rail after a swipe. */
  function settle() {
    const el = rail.current;
    if (!el) return;
    const mid = el.scrollLeft + el.clientWidth / 2;
    const slides = [...el.children] as HTMLElement[];
    const i = slides.reduce((best, c, k) => (Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid) < Math.abs(slides[best].offsetLeft + slides[best].offsetWidth / 2 - mid) ? k : best), 0);
    if (i === at) return;
    setAt(i);
    setTweak({});
    setPicked(null);
  }
  function go(i: number) {
    const el = rail.current;
    const c = el?.children[i] as HTMLElement | undefined;
    if (el && c) el.scrollTo({ left: c.offsetLeft - (el.clientWidth - c.offsetWidth) / 2, behavior: "smooth" });
  }
  // Another size changes how wide a slide is: stay on the same design.
  useEffect(() => {
    const el = rail.current;
    const c = el?.children[at] as HTMLElement | undefined;
    if (el && c) el.scrollLeft = c.offsetLeft - (el.clientWidth - c.offsetWidth) / 2;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [design.format]);

  async function pick(file: File | undefined) {
    if (!file) return;
    setNote(null);
    setBusy(true);
    try {
      const p = await readPhoto(file);
      setPhoto(p);
      set({ photo: { w: p.w, h: p.h }, zoom: 1, panX: 0, panY: 0 });
      if (!photo && here === "bands") go(presets.findIndex((x) => x.key === "photo"));
    } catch {
      setNote("That picture couldn't be opened. Try a JPG or PNG.");
    } finally {
      setBusy(false);
    }
  }
  /** Images on top of the design, as many as were chosen. */
  async function addImages(files: File[]) {
    if (!files.length) return;
    setNote(null);
    setBusy(true);
    const room = MAX_IMAGES - kept.images.length;
    const read = await Promise.all(files.slice(0, room).map((f) => readPhoto(f, 1400).catch(() => null)));
    const added = read.flatMap((p) => (p ? [{ p, image: newImage(`i${++made.current}`, { w: p.w, h: p.h }) }] : []));
    setPictures((v) => ({ ...v, ...Object.fromEntries(added.map((a) => [a.image.id, a.p])) }));
    setKept((v) => ({ ...v, images: [...v.images, ...added.map((a) => a.image)] }));
    if (added.length === 1) setPicked(added[0].image.id);
    if (read.some((p) => !p)) setNote("A picture couldn't be opened. Try a JPG or PNG.");
    else if (files.length > room) setNote(`Up to ${MAX_IMAGES} images fit on a design.`);
    setBusy(false);
  }
  function addText() {
    const t = newText(`t${++made.current}`, kept.texts.length);
    const { x, y } = arrange(card, { ...design, texts: [...design.texts, t] }, { ...places }).texts.at(-1)!;
    set({ texts: [...kept.texts, t] });
    // Stays put while you type.
    setPlaced((v) => ({ ...v, [here]: { ...v[here], [t.id]: { x, y } } }));
    setPicked(t.id);
    setTab("Text");
  }

  function save() {
    if (!out) return;
    const url = URL.createObjectURL(out);
    const a = document.createElement("a");
    a.href = url;
    a.download = out.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    setNote("Saved. Post it from your photos or downloads.");
  }
  async function share() {
    if (!out) return;
    if (!navigator.canShare?.({ files: [out] })) return save();
    try {
      await navigator.share({ files: [out] });
    } catch (e) {
      if ((e as Error).name !== "AbortError") save();
    }
  }

  const swatch = (on: boolean) => cn("press flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2", on ? "border-teal-300" : "border-zinc-700");
  const typePicker = (value: ShareType, onPick: (k: ShareType) => void) => (
    <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4" role="group" aria-label="Typeface">
      {(Object.keys(SHARE_TYPES) as ShareType[]).map((k) => (
        <button key={k} type="button" aria-pressed={value === k} onClick={() => onPick(k)} className={cn("press w-[5.5rem] shrink-0 rounded-xl border py-2 text-center", value === k ? "border-teal-300 bg-teal-300/10" : "border-zinc-800")}>
          <span className="block text-2xl leading-8" style={{ fontFamily: ready ? `"${SHARE_TYPES[k].display}"` : undefined }}>
            Ag
          </span>
          <span className="block text-xs text-zinc-400">{SHARE_TYPES[k].label}</span>
        </button>
      ))}
    </div>
  );

  return (
    <main className="mx-auto flex h-dvh max-w-5xl flex-col px-4 pt-[max(0.5rem,env(safe-area-inset-top))] md:grid md:h-auto md:min-h-dvh md:pb-8 md:grid-cols-[minmax(0,1fr)_26rem] md:grid-rows-[auto_1fr] md:gap-x-10">
      <header className="flex items-center justify-between gap-2 py-1 md:col-span-2">
        <h1 className="text-xl font-semibold tracking-tight">Share</h1>
        <div className="flex gap-1 rounded-full bg-zinc-800/60 p-1" role="group" aria-label="Size">
          {(Object.keys(SHARE_FORMATS) as ShareFormat[]).map((k) => (
            <button key={k} type="button" aria-pressed={design.format === k} onClick={() => set({ format: k })} className={cn("press h-8 whitespace-nowrap rounded-full px-2.5 text-xs font-medium sm:px-3", design.format === k ? "bg-citron text-carbon" : "text-zinc-400")}>
              {SHARE_FORMATS[k].label}
            </button>
          ))}
        </div>
        <button type="button" aria-label="Close" onClick={() => goBack("/dashboard")} className="press flex h-10 w-10 items-center justify-center rounded-full bg-zinc-800/60">
          <XIcon className="h-5 w-5" />
        </button>
      </header>

      <section aria-label="Design" className="min-w-0 shrink-0 py-1 md:sticky md:top-4 md:self-start">
        <div
          ref={rail}
          tabIndex={0}
          role="listbox"
          aria-label="Designs. Swipe or use the arrow keys"
          aria-activedescendant={`design-${at}`}
          onScroll={settle}
          onKeyDown={(e) => {
            if (e.target !== e.currentTarget || (e.key !== "ArrowRight" && e.key !== "ArrowLeft")) return;
            e.preventDefault();
            go(clamp(at + (e.key === "ArrowRight" ? 1 : -1), 0, presets.length - 1));
          }}
          className="no-scrollbar relative -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto py-1 outline-none [--ph:42dvh] [--pw:76vw] md:mx-0 md:[--ph:68dvh] md:[--pw:22rem]"
          style={{ ["--w" as string]: `min(calc(var(--ph) * ${f.w / f.h}), var(--pw))`, paddingInline: "calc((100% - var(--w)) / 2)" }}
        >
          {presets.map((p, i) => {
            const here = i === at;
            return (
              <div
                key={p.key}
                id={`design-${i}`}
                data-slide
                role="option"
                aria-selected={here}
                aria-label={p.label}
                onClick={() => !here && go(i)}
                className={cn("relative shrink-0 snap-center overflow-hidden rounded-2xl transition-[opacity,box-shadow]", here ? "shadow-[0_10px_28px_rgba(0,0,0,0.28)]" : "cursor-pointer opacity-45")}
                style={{ width: "var(--w)", aspectRatio: `${f.w} / ${f.h}`, background: SHARE_PALETTES[lookOf(p, card).palette].bg }}
              >
                {here ? (
                  <Preview card={card} design={design} photo={photo} pictures={pictures} ready={ready} width={720} className="block h-full w-full" />
                ) : (
                  Math.abs(i - at) <= 2 && <Side preset={p} kept={kept} places={placed[p.key]} card={card} photo={photo} pictures={pictures} ready={ready} />
                )}
                {here && (
                  <StickerLayer
                    layout={layout}
                    design={design}
                    picked={active}
                    background={!!photo && tab === "Images" && !active}
                    onPick={(id) => {
                      setPicked(id);
                      if (id) setTab(kept.images.some((x) => x.id === id) ? "Images" : "Text");
                    }}
                    onPlace={place}
                    onBackground={set}
                    onSwipe={(by) => go(clamp(at + by, 0, presets.length - 1))}
                  />
                )}
              </div>
            );
          })}
        </div>
        <div className="mt-1 flex items-center justify-center gap-2">
          <button type="button" aria-label="Previous design" disabled={at === 0} onClick={() => go(at - 1)} className="press flex h-10 w-10 items-center justify-center rounded-full text-zinc-400 disabled:opacity-25">
            <ChevronLeftIcon className="h-5 w-5" />
          </button>
          <p className="w-40 text-center text-sm font-medium" aria-live="polite">
            {presets[at].label} <span className="font-normal tabular-nums text-zinc-500">{at + 1} of {presets.length}</span>
          </p>
          <button type="button" aria-label="Next design" disabled={at === presets.length - 1} onClick={() => go(at + 1)} className="press flex h-10 w-10 items-center justify-center rounded-full text-zinc-400 disabled:opacity-25">
            <ChevronRightIcon className="h-5 w-5" />
          </button>
        </div>
      </section>

      <section className="flex min-h-0 flex-1 flex-col md:block">
        <div role="tablist" className="flex border-b border-zinc-800">
          {TABS.map((t) => (
            <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={cn("-mb-px flex-1 border-b-2 pb-2.5 pt-1 text-sm font-medium", tab === t ? "border-teal-300 text-zinc-50" : "border-transparent text-zinc-500")}>
              {t}
            </button>
          ))}
        </div>

        <div className="-mx-4 min-h-0 flex-1 overflow-y-auto px-4 py-4 md:mx-0 md:min-h-[24rem] md:px-0">
          {tab === "Stats" && (
            <div className="space-y-3">
              {recent.length > 1 && (
                <Select
                  label="Workout"
                  value={id ?? ""}
                  onChange={(to) => {
                    const w = recent.find((x) => x.id === to);
                    if (w) router.replace(`/share?kind=${w.kind}&id=${encodeURIComponent(w.id)}`);
                  }}
                  options={[...(recent.some((w) => w.id === id) ? [] : [{ value: id ?? "", label: "This workout" }]), ...recent.map((w) => ({ value: w.id, label: w.title, hint: `${formatShort(w.date)} · ${w.sub}` }))]}
                />
              )}
              {cards.length > 1 && (
                <Select
                  label="Picture of"
                  value={card.id}
                  onChange={(to) => {
                    setCard(cards.find((x) => x.id === to)!);
                    set({ title: null, caption: null, show: null });
                  }}
                  options={cards.map((c) => ({ value: c.id, label: c.title, hint: c.eyebrow }))}
                />
              )}
              {options.length > MAX_STATS && (
                <p className="sticky -top-4 z-10 -mx-4 bg-zinc-950 px-4 py-2 text-sm text-zinc-400 md:mx-0 md:px-0" aria-live="polite">
                  <span className="font-semibold tabular-nums text-zinc-100">
                    {statsTicked(show)} of {MAX_STATS}
                  </span>{" "}
                  {statsTicked(show) >= MAX_STATS ? "numbers. Untick one to add another." : "numbers picked, next to the big one."}
                </p>
              )}
              {groupedOptions(options).map((g) => (
                <section key={g.title ?? ""}>
                  {g.title && <h2 className="mt-4 text-xs font-semibold uppercase tracking-wider text-zinc-500">{g.title}</h2>}
                  {g.title === COMPARE_GROUP && <p className="mt-1 text-xs text-zinc-500">Worked out from your numbers. Pick up to {MAX_COMPARE}.</p>}
                  <ul className="divide-y divide-zinc-800/70">
                    {g.options.map((o) => {
                      const on = show.includes(o.key);
                      const full = optionFull(show, o.key);
                      return (
                        <li key={o.key}>
                          <label className={cn("relative flex min-h-12 cursor-pointer items-center gap-3 py-1.5", full && "opacity-40")}>
                            <input type="checkbox" className="peer sr-only" checked={on} disabled={full} onChange={() => set({ show: on ? show.filter((k) => k !== o.key) : [...show, o.key] })} />
                            <span className={cn("flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 peer-focus-visible:ring-2 peer-focus-visible:ring-teal-300", on ? "border-transparent bg-citron text-carbon" : "border-zinc-600")}>{on && <CheckIcon className="h-4 w-4" strokeWidth={3} />}</span>
                            {o.sentence ? (
                              <span className="min-w-0 flex-1 text-sm font-medium">
                                {o.label}
                                <span className="block text-xs font-normal tabular-nums text-zinc-500">{o.value}</span>
                              </span>
                            ) : (
                              <>
                                <span className="min-w-0 flex-1 truncate text-sm font-medium">{o.label}</span>
                                <span className="max-w-[55%] shrink-0 truncate text-right text-sm tabular-nums text-zinc-500">{o.value}</span>
                              </>
                            )}
                          </label>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
              {!options.length && <p className="text-sm text-zinc-500">This picture has no numbers. Add your own text instead.</p>}
            </div>
          )}
          {tab === "Text" &&
            (text ? (
              <div className="space-y-4">
                <textarea autoFocus={text.text === "Your text"} rows={2} aria-label="Your text" className={cn(inputClass, "h-auto resize-none py-3")} maxLength={160} value={text.text} onFocus={(e) => e.target.value === "Your text" && e.target.select()} onChange={(e) => setText(text.id, { text: e.target.value })} />
                {typePicker(text.type, (type) => setText(text.id, { type }))}
                <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4" role="group" aria-label="Text colour">
                  {TEXT_COLORS.map((c) => (
                    <button key={c} type="button" aria-label={`Colour ${c}`} aria-pressed={text.color === c} onClick={() => setText(text.id, { color: c })} className={swatch(text.color === c)}>
                      <span className="h-8 w-8 rounded-full border border-zinc-700" style={{ background: c }} />
                    </button>
                  ))}
                </div>
                <Slider label="Size" min={TEXT_SIZE.min} max={TEXT_SIZE.max} value={text.size} onChange={(size) => place(text.id, { size })} />
                <p className="text-xs text-zinc-500">Pull a corner or pinch to resize. Turn two fingers to tilt.</p>
                <div className="flex flex-wrap gap-2">
                  <Chip on={text.block} onClick={() => setText(text.id, { block: !text.block })}>
                    Background
                  </Chip>
                  <Button variant="secondary" onClick={() => { set({ texts: kept.texts.filter((t) => t.id !== text.id) }); setPicked(null); }}>
                    <TrashIcon className="h-4 w-4" /> Delete
                  </Button>
                  <Button variant="secondary" className="ml-auto" onClick={() => setPicked(null)}>
                    Done
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Button onClick={addText} disabled={kept.texts.length >= 8}>
                    <PlusIcon className="h-5 w-5" /> Add text
                  </Button>
                  {kept.texts.map((t) => (
                    <button key={t.id} type="button" onClick={() => setPicked(t.id)} className="press h-10 max-w-40 truncate rounded-full border border-zinc-700 px-4 text-sm">
                      {t.text || "Empty"}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-zinc-500">Drag your text anywhere on the picture. Tap it to change it.</p>
                <Field label="Headline">
                  <input className={inputClass} maxLength={80} value={kept.title ?? ""} placeholder={card.hero?.label ?? card.title} onChange={(e) => set({ title: e.target.value || null })} />
                </Field>
                <Field label="Handle">
                  <input className={inputClass} maxLength={30} value={kept.handle ?? ""} placeholder="Your Instagram handle" autoCapitalize="none" onChange={(e) => set({ handle: e.target.value.replace(/^@/, "").trim() || null })} />
                </Field>
              </div>
            ))}
          {tab === "Style" && (
            <div className="space-y-4">
              {design.template === "sport" && (
                <div className="flex gap-2">
                  <Select label="Sport" value={sportFor(card, kept.sport)} onChange={(sport) => set({ sport })} options={SPORT_KEYS.map((k) => ({ value: k, label: SPORTS[k].label }))} />
                  <Chip on={design.sportColors} onClick={() => setTweak({ ...tweak, sportColors: true })}>
                    Sport colours
                  </Chip>
                </div>
              )}
              <div className="grid grid-cols-6 gap-2" role="group" aria-label="Colours">
                {(Object.keys(SHARE_PALETTES) as SharePalette[]).map((k) => (
                  <button key={k} type="button" aria-label={SHARE_PALETTES[k].label} aria-pressed={!design.sportColors && design.palette === k} onClick={() => setTweak({ ...tweak, palette: k, sportColors: false })} className={cn(swatch(!design.sportColors && design.palette === k), "mx-auto h-12 w-12")} style={{ background: SHARE_PALETTES[k].bg }}>
                    <span className="h-4 w-4 rounded-full" style={{ background: SHARE_PALETTES[k].accent }} />
                  </button>
                ))}
              </div>
              {typePicker(design.type, (type) => setTweak({ ...tweak, type }))}
              <div className="flex gap-2">
                <Chip on={design.align === "left"} onClick={() => setTweak({ ...tweak, align: "left" })}>
                  Left
                </Chip>
                <Chip on={design.align === "center"} onClick={() => setTweak({ ...tweak, align: "center" })}>
                  Centred
                </Chip>
              </div>
            </div>
          )}
          {tab === "Images" &&
            (image ? (
              <div className="space-y-4">
                <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4" role="group" aria-label="Shape">
                  {(Object.keys(IMAGE_SHAPES) as ImageShape[]).map((k) => (
                    <Chip key={k} on={image.shape === k} onClick={() => place(image.id, { shape: k })}>
                      {IMAGE_SHAPES[k]}
                    </Chip>
                  ))}
                </div>
                <div>
                  <Slider label="Size" min={IMAGE_SIZE.min} max={IMAGE_SIZE.max} value={image.size} onChange={(size) => place(image.id, { size })} />
                  <Slider label="Tilt" min={-180} max={180} value={image.tilt} onChange={(v) => place(image.id, { tilt: snapTilt(v) })} />
                </div>
                <p className="text-xs text-zinc-500">Pull a corner or pinch to resize. Turn two fingers to tilt. This changes this design only.</p>
                <div className="flex flex-wrap gap-2">
                  {design.images.length > 1 && (
                    <Button variant="secondary" disabled={design.images.at(-1)?.id === image.id} onClick={() => place(image.id, { z: 1 + Math.max(0, ...Object.values(places ?? {}).map((x) => x.z ?? 0)) })}>
                      To front
                    </Button>
                  )}
                  <Button variant="secondary" onClick={() => { set({ images: kept.images.filter((x) => x.id !== image.id) }); setPicked(null); }}>
                    <TrashIcon className="h-4 w-4" /> Delete
                  </Button>
                  <Button variant="secondary" className="ml-auto" onClick={() => setPicked(null)}>
                    Done
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                <input ref={file} type="file" accept="image/*" className="hidden" aria-label="Background photo" onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = ""; }} />
                <input ref={more} type="file" accept="image/*" multiple className="hidden" aria-label="Images" onChange={(e) => { void addImages([...(e.target.files ?? [])]); e.target.value = ""; }} />
                <div className="space-y-2">
                  <h2 className="text-sm font-semibold">On the design</h2>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button disabled={busy || kept.images.length >= MAX_IMAGES} onClick={() => more.current?.click()}>
                      <PlusIcon className="h-5 w-5" /> {busy ? "Opening…" : "Add images"}
                    </Button>
                    {kept.images.map((x, i) => (
                      <button key={x.id} type="button" aria-label={`Edit image ${i + 1}`} onClick={() => setPicked(x.id)} className="press h-11 w-11 rounded-xl border border-zinc-700 bg-cover bg-center" style={{ backgroundImage: `url(${pictures[x.id]?.thumb})` }} />
                    ))}
                  </div>
                  <p className="text-xs text-zinc-500">Every design finds its own spot for your images. Move, pinch or turn one and only that design changes.</p>
                </div>
                <div className="space-y-2">
                  <h2 className="text-sm font-semibold">Behind the design</h2>
                  <div className="flex gap-2">
                    <Button variant="secondary" disabled={busy} onClick={() => file.current?.click()}>
                      <CameraIcon className="h-5 w-5" /> {photo ? "Change background" : "Background photo"}
                    </Button>
                    {photo && (
                      <Button variant="ghost" onClick={() => { setPhoto(null); set({ photo: null }); }}>
                        Remove
                      </Button>
                    )}
                  </div>
                  {photo && (
                    <>
                      <p className="text-xs text-zinc-500">Drag the background to move it, pinch to zoom.</p>
                      <Slider label="Zoom" min={1} max={3} value={kept.zoom} onChange={(zoom) => set({ zoom })} />
                      {design.template !== "frame" && <Slider label="Darken" min={0} max={0.9} value={kept.dim} onChange={(dim) => set({ dim })} />}
                    </>
                  )}
                </div>
                <p className="text-xs text-zinc-500">Your images stay on this device until you share.</p>
              </div>
            ))}
        </div>

        <div className="space-y-2 border-t border-zinc-800/70 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">
          {note && <p className="text-center text-sm text-zinc-400" role="status">{note}</p>}
          <div className="grid grid-cols-[1fr_auto] gap-2">
            <Button size="lg" disabled={!out} onClick={() => void share()}>
              <ShareIcon className="h-5 w-5" /> Share image
            </Button>
            <Button size="lg" variant="secondary" disabled={!out} onClick={save}>
              Save
            </Button>
          </div>
        </div>
      </section>
    </main>
  );
}
