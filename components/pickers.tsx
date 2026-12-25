"use client";

import { addDaysStr, formatMedium, todayStr } from "@legymdary/shared";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { CheckIcon, ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon, SearchIcon, XIcon } from "@/components/icons";
import { Portal } from "@/components/Portal";
import { Button, inputClass } from "@/components/ui";
import { cn } from "@/lib/utils";

/* Our own dropdown, calendar and time wheel, so no browser or phone shows its own. */

/** Bottom sheet on phones, centred on larger screens. A real <dialog>, so focus stays inside and the back button closes it. */
export function PickerSheet({ title, onClose, children, role, raised }: { title: string; onClose: () => void; children: ReactNode; role?: "alertdialog"; /** Mid-screen, clear of the phone keyboard. */ raised?: boolean }) {
  return (
    <Portal>
      <SheetDialog title={title} onClose={onClose} role={role} raised={raised}>
        {children}
      </SheetDialog>
    </Portal>
  );
}

function SheetDialog({ title, onClose, children, role, raised }: { title: string; onClose: () => void; children: ReactNode; role?: "alertdialog"; /** Mid-screen, clear of the phone keyboard. */ raised?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const heading = useId();
  useLayoutEffect(() => {
    const el = ref.current!;
    const before = document.activeElement as HTMLElement | null;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    if (!el.open) el.showModal();
    el.querySelector<HTMLElement>("[data-first]")?.focus({ preventScroll: true });
    return () => {
      document.body.style.overflow = overflow;
      before?.focus({ preventScroll: true });
    };
  }, []);
  return (
    <dialog
      ref={ref}
      role={role}
      aria-labelledby={heading}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClose={onClose}
      // React passes events on to whatever opened the sheet: keep them here.
      onKeyDown={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      onSubmit={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation();
        if (e.target === e.currentTarget) onClose();
      }}
      className={cn("animate-backdrop fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none justify-center bg-black/70 p-0 text-zinc-50 backdrop-blur-sm backdrop:bg-transparent open:flex sm:items-center", raised ? "items-start px-3 pt-[18dvh] sm:pt-0" : "items-end")}
    >
      <div className={cn("animate-sheet flex max-h-[85dvh] w-full max-w-lg flex-col overflow-hidden border border-zinc-800 bg-zinc-950 text-left sm:max-w-md sm:rounded-3xl", raised ? "rounded-3xl" : "pb-safe rounded-t-3xl")}>
        <div className="flex items-start justify-between gap-3 px-5 pb-2 pt-4">
          <h2 id={heading} className="min-w-0 pt-1.5 text-base font-semibold leading-snug">
            {title}
          </h2>
          <button type="button" onClick={onClose} aria-label="Close" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-zinc-400 hover:bg-zinc-800">
            <XIcon className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

/** The button that shows the current choice and opens a sheet. */
function Trigger({ label, text, value, muted, disabled, bare, className, onOpen }: { label: string; text: string; value: ReactNode; muted?: boolean; disabled?: boolean; bare?: boolean; className?: string; onOpen: () => void }) {
  return (
    <button type="button" aria-label={`${label}: ${text}`} aria-haspopup="dialog" disabled={disabled} onClick={onOpen} className={cn(bare ? "rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-teal-300/25" : inputClass, "flex items-center gap-2 text-left disabled:opacity-50", className)}>
      <span className={cn("min-w-0 flex-1 truncate", muted && "text-zinc-600")}>{value}</span>
      <ChevronDownIcon className="h-4 w-4 shrink-0 text-zinc-500" />
    </button>
  );
}

export type SelectOption<T extends string | number> = { value: T; label: string; /** A second, quieter line. */ hint?: string };

/** A dropdown. Long lists get a search box. */
export function Select<T extends string | number>({ label, value, options, onChange, placeholder = "Choose", disabled, bare, className }: { label: string; value: T; options: readonly SelectOption<T>[]; onChange: (v: T) => void; placeholder?: string; disabled?: boolean; /** Only the text and arrow, no box. */ bare?: boolean; className?: string }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const now = options.find((o) => o.value === value);
  const text = now ? [now.label, now.hint].filter(Boolean).join(", ") : placeholder;
  return (
    <>
      <Trigger
        label={label}
        text={text}
        muted={!now}
        disabled={disabled}
        bare={bare}
        className={className}
        onOpen={() => setOpen(true)}
        value={
          now?.hint ? (
            <>
              {now.label} <span className="text-zinc-500">{now.hint}</span>
            </>
          ) : (
            text
          )
        }
      />
      {open && (
        <PickerSheet title={label} onClose={close}>
          <Options
            label={label}
            value={value}
            options={options}
            onPick={(v) => {
              close();
              if (v !== value) onChange(v);
            }}
          />
        </PickerSheet>
      )}
    </>
  );
}

function Options<T extends string | number>({ label, value, options, onPick }: { label: string; value: T; options: readonly SelectOption<T>[]; onPick: (v: T) => void }) {
  const [q, setQ] = useState("");
  const list = useRef<HTMLDivElement>(null);
  const query = q.trim().toLowerCase();
  const shown = query ? options.filter((o) => `${o.label} ${o.hint ?? ""}`.toLowerCase().includes(query)) : options;
  const first = shown.some((o) => o.value === value) ? value : shown[0]?.value;
  useEffect(() => {
    list.current?.querySelector("[aria-checked=true]")?.scrollIntoView({ block: "center" });
  }, []);
  function move(e: React.KeyboardEvent) {
    const rows = [...(list.current?.querySelectorAll<HTMLElement>("[role=radio]") ?? [])];
    const at = rows.indexOf(document.activeElement as HTMLElement);
    const to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: rows.length - 1 }[e.key];
    if (to == null) return;
    e.preventDefault();
    rows[Math.max(0, Math.min(rows.length - 1, to))]?.focus();
  }
  return (
    <>
      {options.length > 12 && (
        <label className="relative mx-5 mb-2 block">
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" aria-label={`Search ${label}`} className={cn(inputClass, "h-11 pl-9")} />
        </label>
      )}
      <div ref={list} role="radiogroup" aria-label={label} onKeyDown={move} // A list you can search keeps its height, so it stays put and above the keyboard while it gets shorter.
        className={cn("min-h-0 space-y-1 overflow-y-auto overscroll-contain px-3 pb-4 pt-1", options.length > 12 && "h-[70dvh]")}>
        {shown.map((o) => {
          const on = o.value === value;
          return (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={on}
              tabIndex={o.value === first ? 0 : -1}
              data-first={o.value === first ? "" : undefined}
              onClick={() => onPick(o.value)}
              className={cn("flex min-h-12 w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-teal-300/50", on ? "bg-teal-300/15" : "hover:bg-zinc-900 active:bg-zinc-800")}
            >
              <span className="min-w-0 flex-1">
                <span className={cn("block text-base", on ? "font-semibold text-zinc-50" : "text-zinc-200")}>{o.label}</span>
                {o.hint && <span className="block text-sm tabular-nums text-zinc-500">{o.hint}</span>}
              </span>
              {on && (
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-citron text-carbon">
                  <CheckIcon className="h-3.5 w-3.5" />
                </span>
              )}
            </button>
          );
        })}
        {shown.length === 0 && <p className="py-8 text-center text-sm text-zinc-500">Nothing matches “{q}”.</p>}
      </div>
    </>
  );
}

const noop = () => () => {};
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const isDateStr = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));
const two = (n: number) => String(n).padStart(2, "0");

/** A day, picked from a calendar. Values are "yyyy-MM-dd"; "" is none yet. */
export function DateField({ label, value, onChange, min, disabled, bare, className }: { label: string; value: string; onChange: (v: string) => void; min?: string; disabled?: boolean; /** Only the text and arrow, no box. */ bare?: boolean; className?: string }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const valid = isDateStr(value);
  // "Today" can be another day on the server, so the date is only written in the browser.
  const here = useSyncExternalStore(noop, () => true, () => false);
  const text = !here ? "\u00a0" : valid ? formatMedium(value) : "Choose a date";
  return (
    <>
      <Trigger label={label} text={text} value={text} muted={!valid} disabled={disabled} bare={bare} className={className} onOpen={() => setOpen(true)} />
      {open && (
        <PickerSheet title={label} onClose={close}>
          <Calendar
            value={valid ? value : ""}
            min={min}
            onPick={(d) => {
              close();
              if (d !== value) onChange(d);
            }}
          />
        </PickerSheet>
      )}
    </>
  );
}

function Calendar({ value, min, onPick }: { value: string; min?: string; onPick: (v: string) => void }) {
  const today = todayStr();
  const start = value || (min && min > today ? min : today);
  const [[year, month], setMonth] = useState<[number, number]>([Number(start.slice(0, 4)), Number(start.slice(5, 7)) - 1]);
  const [byYear, setByYear] = useState(false);
  const first = `${year}-${two(month + 1)}-01`;
  const count = new Date(year, month + 1, 0).getDate();
  const blanks = (new Date(year, month, 1).getDay() + 6) % 7;
  const step = (n: number) => {
    if (byYear) return setMonth([year + n, month]);
    const m = new Date(year, month + n, 1);
    setMonth([m.getFullYear(), m.getMonth()]);
  };
  const arrow = "press flex h-10 w-10 items-center justify-center rounded-full text-zinc-300 hover:bg-zinc-800";
  return (
    <div className="overflow-y-auto px-5 pb-5">
      <div className="mb-2 flex items-center justify-between">
        <button type="button" className={arrow} onClick={() => step(-1)} aria-label={byYear ? "Previous year" : "Previous month"}>
          <ChevronLeftIcon className="h-5 w-5" />
        </button>
        <button type="button" onClick={() => setByYear(!byYear)} aria-expanded={byYear} className="press flex h-10 items-center gap-1.5 rounded-full px-4 text-base font-semibold hover:bg-zinc-800">
          <span aria-live="polite">{byYear ? year : `${MONTHS[month]} ${year}`}</span>
          <ChevronDownIcon className={cn("h-4 w-4 text-zinc-500 transition-transform", byYear && "rotate-180")} />
        </button>
        <button type="button" className={arrow} onClick={() => step(1)} aria-label={byYear ? "Next year" : "Next month"}>
          <ChevronRightIcon className="h-5 w-5" />
        </button>
      </div>
      {byYear ? (
        <div className="grid grid-cols-3 gap-2">
          {MONTHS.map((m, i) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setMonth([year, i]);
                setByYear(false);
              }}
              className={cn("press h-14 rounded-2xl text-sm font-medium", i === month ? "bg-teal-300/15 text-zinc-50" : "bg-zinc-900 text-zinc-300 hover:bg-zinc-800")}
            >
              {m.slice(0, 3)}
            </button>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-7 place-items-center gap-y-1 text-center">
          {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
            <span key={i} aria-hidden className="pb-1 text-xs font-medium text-zinc-500">
              {d}
            </span>
          ))}
          {Array.from({ length: count }, (_, i) => {
            const d = addDaysStr(first, i);
            const on = d === value;
            return (
              <button
                key={d}
                type="button"
                data-first={d === start ? "" : undefined}
                style={i === 0 ? { gridColumnStart: blanks + 1 } : undefined}
                disabled={!!min && d < min}
                onClick={() => onPick(d)}
                aria-label={formatMedium(d)}
                aria-current={d === today ? "date" : undefined}
                aria-pressed={on}
                className={cn(
                  "press h-11 w-11 rounded-full text-base tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-teal-300/50 disabled:pointer-events-none disabled:text-zinc-700",
                  on ? "bg-citron font-semibold text-carbon" : d === today ? "font-semibold text-teal-300 ring-1 ring-inset ring-teal-300/50" : "text-zinc-200 hover:bg-zinc-800",
                )}
              >
                {i + 1}
              </button>
            );
          })}
        </div>
      )}
      {!(min && today < min) && (
        <Button variant="secondary" className="mt-4 w-full" onClick={() => onPick(today)}>
          Today
        </Button>
      )}
    </div>
  );
}

/** A time of day, picked on two wheels. Values are "HH:mm". */
export function TimeField({ label, value, onChange, disabled, bare, className }: { label: string; value: string; onChange: (v: string) => void; disabled?: boolean; /** Only the text and arrow, no box. */ bare?: boolean; className?: string }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <Trigger label={label} text={value} value={value} disabled={disabled} bare={bare} className={cn("tabular-nums", className)} onOpen={() => setOpen(true)} />
      {open && (
        <PickerSheet title={label} onClose={close}>
          <Clock
            value={value}
            onPick={(t) => {
              close();
              if (t !== value) onChange(t);
            }}
          />
        </PickerSheet>
      )}
    </>
  );
}

function Clock({ value, onPick }: { value: string; onPick: (v: string) => void }) {
  const [h0, m0] = value.split(":").map(Number);
  const [h, setH] = useState(h0 || 0);
  const [m, setM] = useState(m0 || 0);
  return (
    <div className="px-5 pb-5">
      <div className="relative mx-auto flex w-56 items-center justify-center gap-3">
        <div aria-hidden className="absolute inset-x-0 top-1/2 h-12 -translate-y-1/2 rounded-2xl bg-teal-300/15" />
        <Wheel label="Hour" count={24} value={h} onChange={setH} />
        <span aria-hidden className="relative text-2xl font-semibold">
          :
        </span>
        <Wheel label="Minute" count={60} value={m} onChange={setM} />
      </div>
      <Button size="lg" className="mt-4 w-full" onClick={() => onPick(`${two(h)}:${two(m)}`)}>
        Set {two(h)}:{two(m)}
      </Button>
    </div>
  );
}

const ROW = 48;
function Wheel({ label, count, value, onChange }: { label: string; count: number; value: number; onChange: (v: number) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const start = useRef(value);
  useEffect(() => {
    box.current!.scrollTop = start.current * ROW;
  }, []);
  const go = (n: number) => box.current?.scrollTo({ top: Math.max(0, Math.min(count - 1, n)) * ROW });
  return (
    <div
      ref={box}
      role="spinbutton"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={count - 1}
      aria-valuenow={value}
      aria-valuetext={two(value)}
      onScroll={(e) => {
        const n = Math.max(0, Math.min(count - 1, Math.round(e.currentTarget.scrollTop / ROW)));
        if (n !== value) onChange(n);
      }}
      onKeyDown={(e) => {
        const by = { ArrowDown: 1, ArrowUp: -1, PageDown: 5, PageUp: -5 }[e.key];
        if (by == null) return;
        e.preventDefault();
        go(value + by);
      }}
      className="relative h-60 w-20 snap-y snap-mandatory overflow-y-auto overscroll-contain rounded-2xl outline-none [scrollbar-width:none] focus-visible:ring-2 focus-visible:ring-teal-300/50 [&::-webkit-scrollbar]:hidden"
    >
      <div style={{ paddingBlock: ROW * 2 }}>
        {Array.from({ length: count }, (_, n) => (
          <div key={n} aria-hidden onClick={() => go(n)} className={cn("flex h-12 cursor-pointer snap-center items-center justify-center text-2xl tabular-nums transition-colors", n === value ? "font-semibold text-zinc-50" : "text-zinc-600")}>
            {two(n)}
          </div>
        ))}
      </div>
    </div>
  );
}
