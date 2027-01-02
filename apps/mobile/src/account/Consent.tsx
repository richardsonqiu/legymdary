import { AI_ASK, AI_OFF, ApiClientError, CONSENT_COPY, LEGAL_VERSION, MIN_AGE, SHARE_COPY, type ConsentDto } from "@legymdary/shared";
import { useState, type ReactNode } from "react";
import { Linking, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useMutation } from "../api/hooks";
import { API_URL, useAuth } from "../auth";
import { useTheme } from "../theme";
import { Button, Card, confirm, Icon, Logo, Text } from "../ui";
import { deleteMyAccount } from "./deleteAccount";

export const openLegal = (page: "terms" | "privacy" | "privacy#sharing") => void Linking.openURL(`${API_URL}/${page}`);

/** A tick box with room for a sentence. */
export function Tick({ on, onChange, title, label, children }: { on: boolean; onChange: (on: boolean) => void; title?: string; label: string; children: ReactNode }) {
  const t = useTheme();
  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={label} onPress={() => onChange(!on)} style={{ flexDirection: "row", gap: 12 }}>
      <View style={{ width: 24, height: 24, marginTop: 1, borderRadius: 8, borderWidth: on ? 0 : 1, borderColor: t.controlBorder, backgroundColor: on ? t.accent : "transparent", alignItems: "center", justifyContent: "center" }}>
        {on ? <Icon name="check" size={15} color={t.onAccent} /> : null}
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        {title ? <Text style={{ fontSize: 14, fontWeight: "500" }}>{title}</Text> : null}
        <Text tone="muted" style={{ fontSize: 14 }}>
          {children}
        </Text>
      </View>
    </Pressable>
  );
}

/** The one sentence everyone has to agree to, with both pages a tap away. */
export function TermsTick({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) {
  const t = useTheme();
  return (
    <View style={{ gap: 2 }}>
      <Tick on={on} onChange={onChange} label={CONSENT_COPY.terms}>
        I'm {MIN_AGE} or older and I agree to the Terms and the Privacy Policy.
      </Tick>
      <View style={{ flexDirection: "row", gap: 20, paddingLeft: 36 }}>
        {(["terms", "privacy"] as const).map((p) => (
          <Pressable key={p} accessibilityRole="link" onPress={() => openLegal(p)} style={{ minHeight: 36, justifyContent: "center" }}>
            <Text style={{ fontSize: 14, fontWeight: "500", color: t.text, textDecorationLine: "underline" }}>{p === "terms" ? "Read the Terms" : "Read the Privacy Policy"}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

/** Shown in place of the app until they agree: the web's /welcome. */
export function ConsentScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { api, consent, setConsent, signOut } = useAuth();
  const { run, isBusy } = useMutation();
  const askTerms = !consent?.terms;
  const [terms, setTerms] = useState(false);
  const [health, setHealth] = useState(false);
  const [ai, setAi] = useState(consent?.ai ?? false);
  // Agreed to the rest: the last question, on a screen of its own.
  const [agreed, setAgreed] = useState<ConsentDto | null>(null);
  const save = async () => {
    const c = await run("save", () => api.saveConsent({ ...(askTerms ? { terms: consent?.version ?? LEGAL_VERSION } : {}), health: true, ai }), "Couldn't save");
    if (c) setAgreed(c);
  };
  const remove = async () => {
    if (await run("delete", () => deleteMyAccount(api), "Couldn't delete it")) await signOut();
  };
  if (agreed) return <ShareChoice onDone={(c) => setConsent(c)} />;
  return (
    <ScrollView style={{ flex: 1, backgroundColor: t.page }} contentContainerStyle={{ flexGrow: 1, justifyContent: "center", gap: 20, padding: 20, paddingTop: insets.top + 20, paddingBottom: insets.bottom + 20 }}>
      <View style={{ alignItems: "center", gap: 6 }}>
        <Logo size={36} />
        <Text accessibilityRole="header" style={{ marginTop: 10, fontSize: 24, fontWeight: "600" }}>
          {CONSENT_COPY.title}
        </Text>
        <Text tone="muted" style={{ fontSize: 14, textAlign: "center" }}>
          {CONSENT_COPY.intro}
        </Text>
      </View>
      <Card style={{ gap: 20 }}>
        {askTerms ? <TermsTick on={terms} onChange={setTerms} /> : null}
        <Tick on={health} onChange={setHealth} title={CONSENT_COPY.healthTitle} label={CONSENT_COPY.healthTitle}>
          {CONSENT_COPY.health}
        </Tick>
        <Tick on={ai} onChange={setAi} title={CONSENT_COPY.aiTitle} label={CONSENT_COPY.aiTitle}>
          {CONSENT_COPY.ai}
        </Tick>
      </Card>
      <Button title="Continue" loading={isBusy("save")} disabled={(askTerms && !terms) || !health} onPress={() => void save()} />
      <View style={{ flexDirection: "row", justifyContent: "center", gap: 8 }}>
        <Button small variant="ghost" title="Sign out" onPress={() => void signOut()} />
        <Button small variant="ghost" title="Delete my account" loading={isBusy("delete")} onPress={() => void remove()} />
      </View>
    </ScrollView>
  );
}

/** Yes or no to anonymous statistics, with both answers the same size (the web's ShareChoice). */
function ShareChoice({ onDone }: { onDone: (c: ConsentDto) => void }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { api } = useAuth();
  const { run, isBusy } = useMutation();
  const choose = async (share: boolean) => {
    const c = await run(share ? "yes" : "no", () => api.saveConsent({ share }), "Couldn't save");
    if (c) onDone(c);
  };
  return (
    <ScrollView style={{ flex: 1, backgroundColor: t.page }} contentContainerStyle={{ flexGrow: 1, justifyContent: "center", gap: 20, padding: 20, paddingTop: insets.top + 20, paddingBottom: insets.bottom + 20 }}>
      <View style={{ alignItems: "center", gap: 6 }}>
        <Text accessibilityRole="header" style={{ fontSize: 24, fontWeight: "600", textAlign: "center" }}>
          {SHARE_COPY.ask}
        </Text>
        <Text tone="muted" style={{ fontSize: 14, textAlign: "center" }}>
          Your choice. It's off unless you say yes.
        </Text>
      </View>
      <Card style={{ gap: 14 }}>
        <Text style={{ fontSize: 14 }}>{SHARE_COPY.body}</Text>
        {SHARE_COPY.points.map((p) => (
          <View key={p} style={{ flexDirection: "row", gap: 10 }}>
            <Icon name="check" size={16} color={t.text} />
            <Text tone="muted" style={{ flex: 1, fontSize: 14 }}>
              {p}
            </Text>
          </View>
        ))}
      </Card>
      <View style={{ flexDirection: "row", gap: 12 }}>
        <Button title={SHARE_COPY.no} variant="secondary" style={{ flex: 1 }} loading={isBusy("no")} onPress={() => void choose(false)} />
        <Button title={SHARE_COPY.yes} variant="secondary" style={{ flex: 1 }} loading={isBusy("yes")} onPress={() => void choose(true)} />
      </View>
      <Button title={SHARE_COPY.more} variant="ghost" onPress={() => openLegal("privacy#sharing")} />
      <Text variant="caption" tone="muted" style={{ textAlign: "center" }}>
        {SHARE_COPY.foot}
      </Text>
    </ScrollView>
  );
}

/** Wraps an AI request: if AI is off, asks once to turn it on and runs it again. */
export function useAi() {
  const { api, setConsent } = useAuth();
  return async <T,>(run: () => Promise<T>): Promise<T> => {
    try {
      return await run();
    } catch (e) {
      if (!(e instanceof ApiClientError) || e.message !== AI_OFF) throw e;
      if (!(await confirm({ title: AI_ASK.title, message: AI_ASK.message, confirmText: AI_ASK.action }))) throw e;
      setConsent(await api.saveConsent({ ai: true }));
      return run();
    }
  };
}
