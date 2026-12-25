"use client";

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
  type SharePalette,
  type ShareTemplate,
  type ShareType,
} from "@legymdary/shared";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { CameraIcon, ShareIcon, XIcon } from "@/components/icons";
import { Button, Field, inputClass } from "@/components/ui";
import { loadShareFonts, paintShare } from "@/lib/share-canvas";
import { cn } from "@/lib/utils";

const TABS = ["Template", "Text", "Colour", "Photo"] as const;
type Tab = (typeof TABS)[number];
type Photo = { source: ImageBitmap | HTMLImageElement; w: number; h: number };

async function readPhoto(file: File): Promise<Photo> {
  // The element follows the photo's rotation tag in every browser.
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const k = Math.min(1, 2400 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas");
    c.width = Math.round(img.naturalWidth * k);
    c.height = Math.round(img.naturalHeight * k);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    return { source: await createImageBitmap(c), w: c.width, h: c.height };
  } finally {
    URL.revokeObjectURL(url);
  }
}

function Preview({ card, design, photo, ready, width, className }: { card: ShareCard; design: ShareDesign; photo: Photo | null; ready: boolean; width: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const layout = useMemo(() => layoutShareCard(card, design), [card, design]);
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (ctx && ready) paintShare(ctx, layout, photo?.source ?? null);
  }, [layout, photo, ready, width]);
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
    <label className="grid grid-cols-[6.5rem_1fr] items-center gap-3 text-sm text-zinc-300">
      {label}
      <input type="range" min={min} max={max} step={0.01} value={value} onChange={(e) => onChange(Number(e.target.value))} className="h-10 w-full accent-[var(--color-citron)]" />
    </label>
  );
}

/** Makes a share image: pick what to show, a look, your photo and words, then share or save it. */
export function ShareEditor({ cards, handle, first, name }: { cards: ShareCard[]; handle: string | null; first: string | null; name: string }) {
  const router = useRouter();
  const start = cards.find((c) => c.id === first) ?? cards[0];
  const [card, setCard] = useState(start);
  const [design, setDesign] = useState<ShareDesign>(() => designFor(start, { ...DEFAULT_DESIGN, handle }));
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState<Tab>("Template");
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const drag = useRef<{ x: number; y: number; px: number; py: number } | null>(null);
  const set = (d: Partial<ShareDesign>) => setDesign((v) => ({ ...v, ...d }));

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
      paintShare(c.getContext("2d")!, layout, photo?.source ?? null);
      const type = photo ? "image/jpeg" : "image/png";
      c.toBlob((b) => live && b && setOut(new File([b], `one-up-${name}-${design.format}.${photo ? "jpg" : "png"}`, { type })), type, 0.93);
    }, 250);
    return () => {
      live = false;
      clearTimeout(t);
      setOut(null);
    };
  }, [card, design, photo, ready, name]);

  async function pick(f: File | undefined) {
    if (!f) return;
    setNote(null);
    setBusy(true);
    try {
      const p = await readPhoto(f);
      setPhoto(p);
      setDesign((v) => ({ ...v, photo: { w: p.w, h: p.h }, zoom: 1, panX: 0, panY: 0, template: photo ? v.template : v.template === "bold" || v.template === "poster" ? "photo" : v.template }));
    } catch {
      setNote("That picture couldn't be opened. Try a JPG or PNG.");
    } finally {
      setBusy(false);
    }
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

  const palette = SHARE_PALETTES[design.palette];
  const f = SHARE_FORMATS[design.format];
  return (
    <main className="mx-auto flex min-h-dvh max-w-5xl flex-col px-4 pb-8 pt-[max(0.75rem,env(safe-area-inset-top))] md:grid md:grid-cols-[1fr_26rem] md:gap-x-10">
      <header className="flex items-center justify-between py-2 md:col-span-2">
        <h1 className="text-xl font-semibold tracking-tight">Share</h1>
        <button type="button" aria-label="Close" onClick={() => (history.length > 1 ? router.back() : router.push("/dashboard"))} className="press flex h-10 w-10 items-center justify-center rounded-full bg-zinc-800/60">
          <XIcon className="h-5 w-5" />
        </button>
      </header>

      <section aria-label="Preview" className="flex flex-col items-center justify-center py-2 md:sticky md:top-4 md:self-start">
        <div
          className={cn("overflow-hidden rounded-2xl shadow-[0_12px_40px_rgba(0,0,0,0.28)]", photo && "cursor-grab touch-none active:cursor-grabbing")}
          onPointerDown={(e) => {
            if (!photo) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = { x: e.clientX, y: e.clientY, px: design.panX, py: design.panY };
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d) return;
            const r = e.currentTarget.getBoundingClientRect();
            const cl = (v: number) => Math.max(-1, Math.min(1, v));
            set({ panX: cl(d.px - ((e.clientX - d.x) / r.width) * 2.5), panY: cl(d.py - ((e.clientY - d.y) / r.height) * 2.5) });
          }}
          onPointerUp={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
        >
          <Preview card={card} design={design} photo={photo} ready={ready} width={720} className="block h-auto max-h-[52dvh] w-auto max-w-full md:max-h-[76dvh]" />
        </div>
        {photo && <p className="mt-2 text-xs text-zinc-500">Drag the picture to move your photo</p>}
      </section>

      <section className="mt-3 space-y-4 md:mt-0">
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4" role="group" aria-label="Size">
          {(Object.keys(SHARE_FORMATS) as ShareFormat[]).map((k) => (
            <Chip key={k} on={design.format === k} onClick={() => set({ format: k })}>
              {SHARE_FORMATS[k].label}
            </Chip>
          ))}
        </div>

        {cards.length > 1 && (
          <label className="block">
            <span className="mb-1.5 block text-xs text-zinc-500">What to show</span>
            <select
              className={inputClass}
              value={card.id}
              onChange={(e) => {
                const c = cards.find((x) => x.id === e.target.value)!;
                setCard(c);
                set({ title: null, caption: null, palette: designFor(c, design).palette });
              }}
            >
              {cards.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.eyebrow}: {c.title}
                </option>
              ))}
            </select>
          </label>
        )}

        <div role="tablist" className="flex border-b border-zinc-800">
          {TABS.map((t) => (
            <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={cn("-mb-px flex-1 border-b-2 pb-2.5 text-sm font-medium", tab === t ? "border-teal-300 text-zinc-50" : "border-transparent text-zinc-500")}>
              {t}
            </button>
          ))}
        </div>

        <div className="min-h-[13.5rem]">
          {tab === "Template" && (
            <div className="space-y-4">
              <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-1">
                {SHARE_PRESETS.map((p) => {
                  const d: ShareDesign = { ...design, ...p.set, palette: p.set.palette ?? designFor(card).palette, format: "feed" };
                  const on = design.template === p.set.template && design.type === p.set.type && design.align === p.set.align;
                  return (
                    <button key={p.key} type="button" aria-pressed={on} onClick={() => set({ ...p.set, palette: d.palette })} className="press shrink-0 text-center">
                      <span className={cn("block overflow-hidden rounded-xl border-2", on ? "border-teal-300" : "border-transparent")}>
                        <Preview card={card} design={d} photo={photo} ready={ready} width={184} className="block h-auto w-[92px]" />
                      </span>
                      <span className={cn("mt-1 block text-xs", on ? "text-zinc-100" : "text-zinc-500")}>{p.label}</span>
                    </button>
                  );
                })}
              </div>
              <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4" role="group" aria-label="Layout">
                {(Object.keys(SHARE_TEMPLATES) as ShareTemplate[]).map((k) => (
                  <Chip key={k} on={design.template === k} onClick={() => set({ template: k })}>
                    {SHARE_TEMPLATES[k].label}
                  </Chip>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                <Chip on={design.showStats} onClick={() => set({ showStats: !design.showStats })}>
                  Numbers
                </Chip>
                {(card.bars || card.grid) && (
                  <Chip on={design.showChart} onClick={() => set({ showChart: !design.showChart })}>
                    Chart
                  </Chip>
                )}
              </div>
            </div>
          )}
          {tab === "Text" && (
            <div className="space-y-4">
              <div className="grid grid-cols-4 gap-2">
                {(Object.keys(SHARE_TYPES) as ShareType[]).map((k) => (
                  <button key={k} type="button" aria-pressed={design.type === k} onClick={() => set({ type: k })} className={cn("press rounded-xl border py-2.5 text-center", design.type === k ? "border-teal-300 bg-teal-300/10" : "border-zinc-800")}>
                    <span className="block text-2xl leading-8" style={{ fontFamily: ready ? `"${SHARE_TYPES[k].display}"` : undefined }}>
                      Ag
                    </span>
                    <span className="block text-xs text-zinc-400">{SHARE_TYPES[k].label}</span>
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <Chip on={design.align === "left"} onClick={() => set({ align: "left" })}>
                  Left
                </Chip>
                <Chip on={design.align === "center"} onClick={() => set({ align: "center" })}>
                  Centred
                </Chip>
              </div>
              <Field label="Headline">
                <input className={inputClass} maxLength={80} value={design.title ?? ""} placeholder={card.hero?.label ?? card.title} onChange={(e) => set({ title: e.target.value || null })} />
              </Field>
              <Field label="Caption">
                <input className={inputClass} maxLength={140} value={design.caption ?? ""} placeholder={card.line ?? "Add a line of your own"} onChange={(e) => set({ caption: e.target.value || null })} />
              </Field>
              <Field label="Handle">
                <input className={inputClass} maxLength={30} value={design.handle ?? ""} placeholder="Your Instagram handle" autoCapitalize="none" onChange={(e) => set({ handle: e.target.value.replace(/^@/, "").trim() || null })} />
              </Field>
            </div>
          )}
          {tab === "Colour" && (
            <div className="grid grid-cols-5 gap-3">
              {(Object.keys(SHARE_PALETTES) as SharePalette[]).map((k) => (
                <button key={k} type="button" aria-pressed={design.palette === k} onClick={() => set({ palette: k })} className="press text-center">
                  <span className={cn("mx-auto flex h-12 w-12 items-center justify-center rounded-full border-2", design.palette === k ? "border-teal-300" : "border-zinc-700")} style={{ background: SHARE_PALETTES[k].bg }}>
                    <span className="h-4 w-4 rounded-full" style={{ background: SHARE_PALETTES[k].accent }} />
                  </span>
                  <span className="mt-1 block text-xs text-zinc-400">{SHARE_PALETTES[k].label}</span>
                </button>
              ))}
            </div>
          )}
          {tab === "Photo" && (
            <div className="space-y-3">
              <input ref={file} type="file" accept="image/*" className="hidden" aria-label="Photo" onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = ""; }} />
              <div className="flex gap-2">
                <Button variant={photo ? "secondary" : "primary"} disabled={busy} onClick={() => file.current?.click()}>
                  <CameraIcon className="h-5 w-5" /> {busy ? "Opening…" : photo ? "Change photo" : "Add a photo"}
                </Button>
                {photo && (
                  <Button variant="ghost" onClick={() => { setPhoto(null); set({ photo: null }); }}>
                    Remove
                  </Button>
                )}
              </div>
              {photo ? (
                <>
                  <Slider label="Zoom" min={1} max={3} value={design.zoom} onChange={(zoom) => set({ zoom })} />
                  <Slider label="Left, right" min={-1} max={1} value={design.panX} onChange={(panX) => set({ panX })} />
                  <Slider label="Up, down" min={-1} max={1} value={design.panY} onChange={(panY) => set({ panY })} />
                  {design.template !== "frame" && <Slider label="Darken" min={0} max={0.9} value={design.dim} onChange={(dim) => set({ dim })} />}
                </>
              ) : (
                <p className="text-sm text-zinc-500">It stays on this device. Every template can use one.</p>
              )}
            </div>
          )}
        </div>

        <div className="sticky bottom-0 -mx-4 space-y-2 bg-zinc-950/90 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur">
          {note && <p className="text-center text-sm text-zinc-400" role="status">{note}</p>}
          <div className="grid grid-cols-[1fr_auto] gap-2">
            <Button size="lg" disabled={!out} onClick={() => void share()}>
              <ShareIcon className="h-5 w-5" /> Share image
            </Button>
            <Button size="lg" variant="secondary" disabled={!out} onClick={save}>
              Save
            </Button>
          </div>
          <p className="text-center text-xs text-zinc-500">
            {f.w} × {f.h} picture · {palette.label}
          </p>
        </div>
      </section>
    </main>
  );
}
