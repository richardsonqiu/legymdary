import { useSyncExternalStore } from "react";
import { Modal, Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { FullWindowOverlay } from "react-native-screens";
import { useTheme } from "../theme";
import { Button } from "./Button";
import { Text } from "./Text";
import { useTones } from "./tones";

/* Our own questions and notices, in place of the phone's Alert. */

type Action = { value: string; label: string; destructive?: boolean };
type Request = { id: number; title: string; message?: string; actions: Action[]; /** No cancel button: there is nothing to choose. */ cancelText: string | null; done: (v: string | null) => void };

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
const open = (r: Omit<Request, "id" | "done">) => new Promise<string | null>((done) => set([...queue, { ...r, id: nextId++, done }]));

/** Several choices plus Cancel. Null when cancelled. */
export const choose = <T extends string>(r: { title: string; message?: string; actions: { value: T; label: string; destructive?: boolean }[] }) => open({ cancelText: "Cancel", ...r }) as Promise<T | null>;

/** Yes/no question. Resolves true only when the confirm button is pressed. */
export async function confirm({ title, message, confirmText = "OK", cancelText = "Cancel", destructive = false }: { title: string; message?: string; confirmText?: string; cancelText?: string; destructive?: boolean }): Promise<boolean> {
  return (await open({ title, message, cancelText, actions: [{ value: "yes", label: confirmText, destructive }] })) === "yes";
}

/** Something to read, with only an OK button. */
export const notify = (title: string, message?: string) => void open({ title, message, cancelText: null, actions: [{ value: "ok", label: "OK" }] });

/** Shows the open question. Placed once, in the root layout. */
export function DialogHost() {
  const r = useSyncExternalStore(subscribe, () => queue)[0];
  if (!r) return null;
  const finish = (v: string | null) => {
    if (!queue.includes(r)) return;
    set(queue.filter((x) => x !== r));
    r.done(v);
  };
  const ask = <Ask key={r.id} r={r} finish={finish} />;
  // iOS cannot open a second Modal from the root while a sheet is up, so there it lies over the whole window instead.
  if (Platform.OS === "ios") return <FullWindowOverlay>{ask}</FullWindowOverlay>;
  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={() => finish(null)}>
      {ask}
    </Modal>
  );
}

function Ask({ r, finish }: { r: Request; finish: (v: string | null) => void }) {
  const t = useTheme();
  const tones = useTones();
  const insets = useSafeAreaInsets();
  const cancel = r.cancelText ? <Button title={r.cancelText} variant="secondary" onPress={() => finish(null)} style={r.actions.length === 1 ? { flex: 1 } : undefined} /> : null;
  const row = r.actions.length === 1;
  return (
    <View style={{ flex: 1, justifyContent: "flex-end" }} accessibilityViewIsModal onAccessibilityEscape={() => finish(null)}>
      <Pressable accessible={false} onPress={() => finish(null)} style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0, backgroundColor: tones.scrim }} />
      <View style={{ backgroundColor: t.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, borderColor: t.border, borderWidth: 1, maxHeight: "80%", padding: 20, paddingBottom: insets.bottom + 20, gap: 16 }}>
        <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 6 }}>
          <Text variant="heading" accessibilityRole="header">
            {r.title}
          </Text>
          {r.message ? <Text style={{ color: t.muted }}>{r.message}</Text> : null}
        </ScrollView>
        <View style={{ flexDirection: row ? "row" : "column", gap: 8 }}>
          {row ? cancel : null}
          {r.actions.map((a) =>
            a.destructive ? (
              <Pressable
                key={a.value}
                accessibilityRole="button"
                onPress={() => finish(a.value)}
                style={({ pressed }) => ({ flex: row ? 1 : undefined, minHeight: 48, borderRadius: 999, paddingHorizontal: 20, alignItems: "center", justifyContent: "center", backgroundColor: `${tones.rose}26`, opacity: pressed ? 0.75 : 1 })}
              >
                <Text variant="label" style={{ color: tones.rose, fontSize: 16, fontWeight: "700", textAlign: "center" }}>
                  {a.label}
                </Text>
              </Pressable>
            ) : (
              <Button key={a.value} title={a.label} onPress={() => finish(a.value)} style={row ? { flex: 1 } : undefined} />
            ),
          )}
          {row ? null : cancel}
        </View>
      </View>
    </View>
  );
}
