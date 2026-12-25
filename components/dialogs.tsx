"use client";

import { useState, useSyncExternalStore } from "react";
import { PickerSheet } from "@/components/pickers";
import { Button, inputClass } from "@/components/ui";
import { cn } from "@/lib/utils";

/* Our own "Are you sure?" and "Type something" sheets, in place of the browser's confirm() and prompt(). */

type Action = { value: string; label: string; danger?: boolean };
type Request = { id: number; title: string; message?: string; actions: Action[]; input?: { initial: string; placeholder?: string }; done: (v: string | null) => void };

let queue: Request[] = [];
let nextId = 1;
const listeners = new Set<() => void>();
const set = (q: Request[]) => {
  queue = q;
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};
const NONE: Request[] = [];

function open(r: Omit<Request, "id" | "done">): Promise<string | null> {
  return new Promise((done) => set([...queue, { ...r, id: nextId++, done }]));
}

/** Several choices plus Cancel. Null when cancelled. */
export const choose = <T extends string>(title: string, actions: { value: T; label: string; danger?: boolean }[], message?: string) => open({ title, message, actions }) as Promise<T | null>;

/** "Are you sure?" True only when the action button is pressed. */
export const confirmAction = async (title: string, { message, action, danger = true }: { message?: string; action: string; danger?: boolean }) => (await choose(title, [{ value: "yes", label: action, danger }], message)) === "yes";

/** Asks for a short text. Null when cancelled or left empty. */
export const askText = async (title: string, { initial = "", placeholder, action }: { initial?: string; placeholder?: string; action: string }) => (await open({ title, actions: [{ value: "ok", label: action }], input: { initial, placeholder } }))?.trim() || null;

/** Shows the open question. Placed once, in the root layout. */
export function DialogHost() {
  const r = useSyncExternalStore(subscribe, () => queue, () => NONE)[0];
  return r ? <Ask key={r.id} r={r} /> : null;
}

function Ask({ r }: { r: Request }) {
  const [text, setText] = useState(r.input?.initial ?? "");
  const finish = (v: string | null) => {
    if (!queue.includes(r)) return;
    set(queue.filter((x) => x !== r));
    r.done(v);
  };
  const cancel = (
    <Button type="button" variant="secondary" size="lg" data-first={r.input ? undefined : ""} onClick={() => finish(null)}>
      Cancel
    </Button>
  );
  return (
    <PickerSheet title={r.title} role="alertdialog" raised={!!r.input} onClose={() => finish(null)}>
      <form
        className="space-y-4 px-5 pb-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (r.input && text.trim()) finish(text);
        }}
      >
        {r.message && <p className="text-sm text-zinc-400">{r.message}</p>}
        {r.input && <input data-first="" value={text} onChange={(e) => setText(e.target.value)} placeholder={r.input.placeholder} aria-label={r.title} maxLength={300} className={inputClass} />}
        <div className={cn("grid gap-2", r.actions.length === 1 && "grid-cols-2")}>
          {r.actions.length === 1 && cancel}
          {r.actions.map((a) => (
            <Button
              key={a.value}
              size="lg"
              type={r.input ? "submit" : "button"}
              disabled={!!r.input && !text.trim()}
              onClick={r.input ? undefined : () => finish(a.value)}
              className={cn(a.danger && "bg-rose-400/15 text-rose-300 hover:bg-rose-400/25 active:bg-rose-400/25")}
            >
              {a.label}
            </Button>
          ))}
          {r.actions.length > 1 && cancel}
        </div>
      </form>
    </PickerSheet>
  );
}
