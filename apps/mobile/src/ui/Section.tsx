import { useState, type ReactNode } from "react";
import { Pressable, View } from "react-native";
import { useTheme } from "../theme";
import { Icon } from "./Icons";
import { Text } from "./Text";

/** A heading row with an optional text action on the right ("History ›"). */
export function SectionTitle({ children, action, onAction }: { children: string; action?: string; onAction?: () => void }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 8 }}>
      <Text variant="caption" accessibilityRole="header" style={{ flex: 1, fontWeight: "600", textTransform: "uppercase", letterSpacing: 0.6, color: t.muted2 }}>
        {children}
      </Text>
      {action && onAction ? (
        <Pressable accessibilityRole="button" onPress={onAction} style={{ minHeight: 44, justifyContent: "center" }}>
          <Text variant="label" tone="muted">
            {action}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function Section({ title, action, onAction, children }: { title: string; action?: string; onAction?: () => void; children: ReactNode }) {
  return (
    <View style={{ gap: 10 }}>
      <SectionTitle action={action} onAction={onAction}>
        {title}
      </SectionTitle>
      {children}
    </View>
  );
}

/** The big picture first: one row with a title and the number that matters, which opens to the rest (the web's Fold). */
export function Fold({ title, summary, defaultOpen = false, plain = false, children }: { title: string; summary?: string | null; defaultOpen?: boolean; /** No box of its own, for use inside a card. */ plain?: boolean; children: ReactNode }) {
  const t = useTheme();
  const [picked, setPicked] = useState<boolean | null>(null);
  const open = picked ?? defaultOpen;
  return (
    <View style={{ gap: plain ? 6 : 8 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={summary ? `${title}, ${summary}` : title}
        onPress={() => setPicked(!open)}
        style={({ pressed }) => [
          { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 48, opacity: pressed ? 0.7 : 1 },
          plain ? null : { borderWidth: 1, borderColor: t.border, backgroundColor: t.card, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 12 },
        ]}
      >
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={{ fontSize: 14, fontWeight: "500" }}>{title}</Text>
          {summary ? (
            <Text variant="caption" numberOfLines={1} style={{ color: t.muted2, fontVariant: ["tabular-nums"] }}>
              {summary}
            </Text>
          ) : null}
        </View>
        <Icon name={open ? "chevronUp" : "chevronDown"} size={16} color={t.muted2} />
      </Pressable>
      {/* Stays mounted once opened, so nothing typed is lost by closing it. */}
      {open || picked !== null ? <View style={{ gap: 8, display: open ? "flex" : "none" }}>{children}</View> : null}
    </View>
  );
}
