import { formatPretty, type PlanResponse, type TargetReviewDto } from "@legymdary/shared";
import { View } from "react-native";
import { useMutation } from "../api/hooks";
import { invalidateBody } from "../api/progress";
import { useAuth } from "../auth";
import { Button, Card, Segmented, Text } from "../ui";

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

function reviewLine(r: TargetReviewDto): string {
  const target = r.applied ?? r.current;
  return `${formatPretty(r.periodStart)} · ${fmt(target)} kcal · ${DECISION[r.decision] ?? r.decision}`;
}

/** This period's target review (Keep / Update when one is waiting), its cadence, and the last few. Same as the web Goal page. */
export function ReviewCard({ data }: { data: PlanResponse }) {
  const { api } = useAuth();
  const { run, isBusy } = useMutation();
  const r = data.review ?? null;
  const cadence = data.reviewCadence ?? "weekly";
  // run() alerts on failure and resolves undefined.
  const act = (key: string, fn: () => Promise<unknown>) => void run(key, fn).then((ok) => ok !== undefined && invalidateBody());
  if (!data.goals) return null;
  const diff = r?.suggested != null ? r.suggested - r.current : 0;

  return (
    <Card>
      <Text variant="heading">{cadence === "monthly" ? "Monthly review" : "Weekly review"}</Text>
      {r ? (
        <>
          <Text tone="muted">
            {r.loggedDays} days logged
            {r.avgIntake != null ? ` · ate ${fmt(r.avgIntake)} kcal a day` : ""}
            {r.trendKgWeek != null ? ` · ${r.trendKgWeek > 0 ? "+" : "−"}${Math.abs(r.trendKgWeek).toFixed(2)} kg a week` : ""}
          </Text>
          {r.decision === "pending" && r.suggested != null ? (
            <>
              <Text>
                Suggested: {fmt(r.suggested)} kcal a day ({diff > 0 ? "+" : "−"}
                {fmt(diff)} from {fmt(r.current)}).
              </Text>
              <View style={{ flexDirection: "row", gap: 8 }}>
                <Button title="Update target" style={{ flex: 1 }} loading={isBusy("updated")} onPress={() => act("updated", () => api.decideReview(r.id, { choice: "updated" }))} />
                <Button title="Keep" variant="secondary" style={{ flex: 1 }} loading={isBusy("kept")} onPress={() => act("kept", () => api.decideReview(r.id, { choice: "kept" }))} />
              </View>
            </>
          ) : (
            <Text tone="muted">{reviewLine(r)}</Text>
          )}
        </>
      ) : (
        <Text tone="muted">{data.nextReview ? `Next review on ${formatPretty(data.nextReview)}.` : "No review yet."}</Text>
      )}
      <Segmented
        value={cadence}
        onChange={(v) => act("cadence", () => api.setReviewCadence({ cadence: v }))}
        options={[
          { value: "weekly", label: "Weekly" },
          { value: "monthly", label: "Monthly" },
        ]}
      />
      {(data.reviewHistory ?? []).slice(0, 4).map((h) => (
        <Text key={h.id} variant="caption" tone="muted">
          {reviewLine(h)}
        </Text>
      ))}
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
