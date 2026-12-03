import { formatPretty, formatShort, type PlanResponse, type TargetReviewDto } from "@legymdary/shared";
import { View } from "react-native";
import { useMutation } from "../api/hooks";
import { invalidateBody } from "../api/progress";
import { useAuth } from "../auth";
import { useTheme } from "../theme";
import { Button, Card, Collapsible, Text, useTones } from "../ui";

const fmt = (n: number) => Math.round(Math.abs(n)).toLocaleString("en-US");
const DECISION: Record<string, string> = {
  pending: "waiting",
  updated: "updated",
  auto: "adjusted",
  kept: "kept",
  no_change: "on pace",
  not_enough_data: "not enough logs",
  too_early: "too early",
};

function Chip({ children }: { children: string }) {
  const t = useTheme();
  return (
    <View style={{ borderRadius: 14, paddingHorizontal: 10, paddingVertical: 4, backgroundColor: t.dark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)" }}>
      <Text variant="caption" style={{ fontVariant: ["tabular-nums"] }}>
        {children}
      </Text>
    </View>
  );
}

function outcome(r: TargetReviewDto): string {
  switch (r.decision) {
    case "updated":
      return `Target set to ${fmt(r.applied ?? r.current)} kcal`;
    case "auto":
      return `${fmt(r.current)} → ${fmt(r.applied ?? r.current)} kcal${r.suggested != null && r.applied !== r.suggested ? " (max 100 a step)" : ""}`;
    case "kept":
      return `Kept ${fmt(r.current)} kcal`;
    case "no_change":
      return `On pace, ${fmt(r.current)} kcal stays`;
    case "not_enough_data":
      return `Log ${r.cadence === "monthly" ? "14" : "4"}+ full days for a review`;
    case "too_early":
      return "First review 2 weeks after a goal change";
    default:
      return "";
  }
}

/** This period's target review (Keep / Use when one is waiting) and the last few. Same as the web Goal page. */
export function ReviewCard({ data }: { data: PlanResponse }) {
  const { api } = useAuth();
  const t = useTheme();
  const tones = useTones();
  const { run, isBusy } = useMutation();
  const r = data.review ?? null;
  const cadence = data.reviewCadence ?? "weekly";
  // run() alerts on failure and resolves undefined.
  const act = (key: string, fn: () => Promise<unknown>) => void run(key, fn).then((ok) => ok !== undefined && invalidateBody());
  const diff = r?.suggested != null ? r.suggested - r.current : 0;
  const history = (data.reviewHistory ?? []).filter((h) => h.id !== r?.id);

  return (
    <Card>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontWeight: "600" }}>{r?.cadence === "monthly" || (!r && cadence === "monthly") ? "Monthly review" : "Weekly review"}</Text>
          <Text variant="caption" tone="muted" style={{ fontSize: 11 }}>
            {r ? formatPretty(r.periodStart) : data.nextReview ? `Next on ${formatPretty(data.nextReview)}` : "No review yet"}
          </Text>
        </View>
        {r ? (
          <Text variant="caption" style={{ fontWeight: "500", color: r.decision === "pending" ? tones.info : r.decision === "not_enough_data" || r.decision === "too_early" ? t.muted2 : tones.good }}>
            {DECISION[r.decision] ?? r.decision}
          </Text>
        ) : null}
      </View>

      {r ? (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {r.trendKgWeek != null ? <Chip>{`${r.trendKgWeek > 0 ? "+" : ""}${r.trendKgWeek} kg/wk`}</Chip> : null}
          <Chip>{`${r.loggedDays}/${r.cadence === "monthly" ? 28 : 7} days`}</Chip>
          {r.avgIntake != null ? <Chip>{`${fmt(r.avgIntake)} eaten`}</Chip> : null}
          {r.avgBurn != null ? <Chip>{`${fmt(r.avgBurn)} burned`}</Chip> : null}
        </View>
      ) : null}

      {r?.decision === "pending" && r.suggested != null ? (
        <>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, borderRadius: 16, paddingVertical: 12, backgroundColor: t.dark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.04)" }}>
            <Text tone="muted" style={{ fontSize: 20, fontWeight: "600", fontVariant: ["tabular-nums"] }}>
              {fmt(r.current)}
            </Text>
            <Text variant="caption" style={{ fontWeight: "600" }}>
              {diff < 0 ? "↓" : "↑"} {fmt(diff)}
            </Text>
            <Text style={{ fontSize: 24, fontWeight: "700", fontVariant: ["tabular-nums"] }}>{fmt(r.suggested)}</Text>
            <Text variant="caption" tone="muted">
              kcal
            </Text>
          </View>
          <View style={{ flexDirection: "row", gap: 8 }}>
            <Button title={`Keep ${fmt(r.current)}`} variant="secondary" style={{ flex: 1 }} loading={isBusy("kept")} onPress={() => act("kept", () => api.decideReview(r.id, { choice: "kept" }))} />
            <Button title={`Use ${fmt(r.suggested)}`} style={{ flex: 1 }} loading={isBusy("updated")} onPress={() => act("updated", () => api.decideReview(r.id, { choice: "updated" }))} />
          </View>
        </>
      ) : null}
      {r && r.decision !== "pending" ? <Text>{outcome(r)}</Text> : null}

      {history.length > 0 ? (
        <Collapsible title="Past reviews">
          {history.slice(0, 8).map((h) => (
            <View key={h.id} style={{ flexDirection: "row", gap: 8 }}>
              <Text variant="caption" tone="muted" style={{ width: 52 }}>
                {formatShort(h.periodStart)}
              </Text>
              <Text variant="caption" style={{ width: 90, color: h.decision === "pending" ? tones.info : tones.good }}>
                {DECISION[h.decision] ?? h.decision}
              </Text>
              <Text variant="caption" style={{ flex: 1, fontVariant: ["tabular-nums"] }}>
                {fmt(h.current)}
                {h.applied != null && h.applied !== h.current ? ` → ${fmt(h.applied)}` : ""}
              </Text>
              {h.trendKgWeek != null ? (
                <Text variant="caption" tone="muted">
                  {h.trendKgWeek > 0 ? "+" : ""}
                  {h.trendKgWeek} kg/wk
                </Text>
              ) : null}
            </View>
          ))}
        </Collapsible>
      ) : null}
    </Card>
  );
}

/** Steady mode keeps today's number locked; offer to take the plan's newer number (the web's "Use new target"). */
export function RelockCard({ data }: { data: PlanResponse }) {
  const { api } = useAuth();
  const { run, isBusy } = useMutation();
  const plan = data.plan.calorieTarget;
  const locked = data.targets?.calories ?? null;
  if (data.targetMode !== "steady" || plan == null || locked == null || Math.abs(plan - locked) < 25) return null;
  return (
    <Card>
      <Text variant="heading">Your plan moved</Text>
      <Text tone="muted">
        Today&apos;s target is {fmt(locked)} kcal; your plan now says {fmt(plan)} kcal.
      </Text>
      <Button title={`Use ${fmt(plan)} kcal from today`} variant="secondary" loading={isBusy("relock")} onPress={() => void run("relock", () => api.relockTarget()).then((ok) => ok !== undefined && invalidateBody())} />
    </Card>
  );
}

/** After a big-burn day: add part of it to today's target (the web's burn popup). */
export function BurnBonusCard({ data }: { data: PlanResponse }) {
  const { api } = useAuth();
  const { run, isBusy } = useMutation();
  const n = data.nudge;
  if (!n || n.kind !== "burn" || !n.canClaim || n.earned <= 0 || n.claimed >= n.earned) return null;
  return (
    <Card>
      <Text variant="heading">Big day: +{fmt(n.extra)} kcal burned</Text>
      <Text tone="muted">You burned more than usual today. Eat about half of it back to recover.</Text>
      <Button
        title={`Add ${fmt(n.earned)} kcal to today`}
        loading={isBusy("burn")}
        onPress={() => void run("burn", () => api.claimBurnBonus({ amount: n.earned })).then((ok) => ok !== undefined && invalidateBody())}
      />
    </Card>
  );
}
