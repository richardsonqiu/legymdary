import { ACTIVITY_LEVELS, addDaysStr, daysBetween, formatMedium, formatShort, kg, paceOptions, planInputFrom, planNotes, recentWeightTrend, trendVerdict, type GoalsDto, type PlanResponse } from "@legymdary/shared";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { deviceToday, useMutation } from "../api/hooks";
import { invalidateBody, useBodyScans } from "../api/progress";
import { useAuth } from "../auth";
import { Stat, StatRow } from "../insights/Stat";
import { useTheme } from "../theme";
import { Button, Card, Section, Segmented, Sheet, Text, TextField, useToast } from "../ui";
import { WhyCard } from "./Parity";

const fmt = (n: number) => Math.round(n).toLocaleString("en-US");
const DIRECTION = { lose: "Fat loss", gain: "Lean gain", maintain: "Maintain" } as const;
const MACROS = [
  { key: "protein", label: "Protein", color: "#38bdf8" },
  { key: "carbs", label: "Carbs", color: "#a78bfa" },
  { key: "fat", label: "Fat", color: "#fb7185" },
] as const;

/** The web's "Your weight is from ..." link, shown when the latest weigh-in is over 3 weeks old. */
export function StaleWeight({ weightDate, today, onPress }: { weightDate: string | null; today: string; onPress: () => void }) {
  const t = useTheme();
  const days = weightDate ? daysBetween(weightDate, today) : null;
  if (!weightDate || days == null || days <= 21) return null;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={{ borderRadius: 16, borderWidth: 1, borderColor: t.dark ? "rgba(251,191,36,0.3)" : "rgba(180,83,9,0.3)", backgroundColor: t.dark ? "rgba(251,191,36,0.1)" : "rgba(180,83,9,0.08)", paddingHorizontal: 16, paddingVertical: 12 }}>
      <Text variant="label" tone="warn" style={{ fontWeight: "400" }}>
        Your weight is from {formatMedium(weightDate)}, {days} days ago. Weigh in or add a new scan so the plan starts from today&apos;s numbers →
      </Text>
    </Pressable>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", gap: 12 }}>
      <Text variant="label" tone="muted" style={{ flex: 1, fontWeight: "400" }}>
        {label}
      </Text>
      <Text variant="label" style={{ flexShrink: 1, textAlign: "right", fontWeight: "400", fontVariant: ["tabular-nums"] }}>
        {value}
      </Text>
    </View>
  );
}

/** "Daily targets": calories, pace, macros, how we got the number, the details and the plan notes (same as the web). */
export function DailyTargets({ data, today }: { data: PlanResponse; today: string }) {
  const t = useTheme();
  const scans = useBodyScans().data?.scans ?? [];
  const latestScan = scans[scans.length - 1] ?? null;
  const { plan, goals } = data;
  const eta = plan.weeksToGoal != null ? addDaysStr(today, Math.ceil(plan.weeksToGoal * 7)) : null;
  if (plan.calorieTarget == null) {
    return (
      <Card>
        <Text style={{ fontWeight: "500" }}>A few details needed</Text>
        <Text tone="muted">To get your daily calories, add: {plan.missing.join(", ")}.</Text>
      </Card>
    );
  }
  const rate = plan.effectiveWeeklyRate ?? plan.weeklyRate;
  const notes = planNotes(plan, goals);
  return (
    <View style={{ gap: 12 }}>
      <StatRow>
        <Stat label="Calories" value={fmt(plan.calorieTarget)} sub={plan.usingOverride ? "custom target" : plan.dailyDelta ? `${plan.dailyDelta > 0 ? "+" : ""}${plan.dailyDelta} vs maintenance` : "maintenance"} />
        <Stat label={DIRECTION[plan.direction]} value={plan.direction === "maintain" ? "–" : `${plan.direction === "lose" ? "−" : "+"}${kg(rate)} kg`} sub={plan.direction === "maintain" ? "no weight goal set" : "per week"} />
      </StatRow>
      {plan.protein != null ? (
        <View style={{ flexDirection: "row", gap: 8 }}>
          {MACROS.map((m) => (
            <View key={m.key} accessible accessibilityLabel={`${m.label} ${plan[m.key] ?? "none"} grams`} style={{ flex: 1, borderWidth: 1, borderColor: t.border, borderRadius: 16, padding: 12, gap: 4 }}>
              <Text variant="caption" tone="muted" style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: 0.6 }}>
                {m.label}
              </Text>
              <Text style={{ fontSize: 20, fontWeight: "600", fontVariant: ["tabular-nums"], color: m.color }}>
                {plan[m.key] ?? "–"}
                <Text variant="caption" tone="muted">
                  {" "}
                  g
                </Text>
              </Text>
            </View>
          ))}
        </View>
      ) : null}
      <WhyCard data={data} />
      <Card style={{ gap: 6 }}>
        {latestScan?.bmr != null ? <Row label={`BMR · measured (InBody, ${formatShort(latestScan.date)})`} value={`${fmt(latestScan.bmr)} kcal`} /> : null}
        {data.weight != null ? <Row label="Current" value={`${kg(data.weight)} kg${data.bodyFat != null ? ` · ${kg(data.bodyFat)}%` : ""}`} /> : null}
        {plan.goalWeight != null ? <Row label="Goal" value={`${kg(plan.goalWeight)} kg${goals?.targetBodyFat != null ? ` · ${kg(goals.targetBodyFat)}%` : ""}`} /> : null}
        {eta && plan.weeksToGoal != null ? <Row label="Estimated arrival" value={`${formatMedium(eta)} (${Math.ceil(plan.weeksToGoal)} wk)`} /> : null}
      </Card>
      {notes.length ? (
        <View style={{ borderWidth: 1, borderColor: t.border, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, gap: 6 }}>
          {notes.map((n) => (
            <Text key={n} variant="caption" tone="muted">
              • {n}
            </Text>
          ))}
        </View>
      ) : null}
    </View>
  );
}

/** "How it's going": average intake over the last logged days and the weight trend, with the web's verdict. */
export function HowItsGoing({ data, eatenByDate, weights, today }: { data: PlanResponse; eatenByDate: { date: string; eaten: number | null }[]; weights: { date: string; weight: number }[]; today: string }) {
  const { plan } = data;
  const logged = eatenByDate.filter((d) => d.date < today && d.eaten != null && d.eaten > 0).slice(-7);
  const avgIntake = logged.length ? Math.round(logged.reduce((a, d) => a + (d.eaten ?? 0), 0) / logged.length) : null;
  const trend = recentWeightTrend(weights, today);
  if (plan.calorieTarget == null || (avgIntake == null && trend == null)) return null;
  const rate = plan.effectiveWeeklyRate ?? plan.weeklyRate;
  return (
    <Section title="How it's going">
    <Card style={{ gap: 6 }}>
      {avgIntake != null ? <Row label={`Avg intake · last ${logged.length} logged day${logged.length > 1 ? "s" : ""}`} value={`${fmt(avgIntake)} kcal (${avgIntake - plan.calorieTarget >= 0 ? "+" : ""}${avgIntake - plan.calorieTarget})`} /> : null}
      {trend != null ? <Row label="Weight trend · 4 weeks" value={`${trend >= 0 ? "+" : ""}${kg(trend)} kg / week`} /> : null}
      {trend != null && plan.direction !== "maintain" ? (
        <Text variant="caption" tone="muted" style={{ paddingTop: 4 }}>
          {trendVerdict(trend, plan.direction, rate)}
        </Text>
      ) : null}
    </Card>
    </Section>
  );
}

/** "When do you want to get there?": three ready-made paces plus a date of your own. Same maths as the web PaceChooser. */
export function PaceCard({ data, today }: { data: PlanResponse; today: string }) {
  const { api } = useAuth();
  const t = useTheme();
  const { run, busy } = useMutation();
  const toast = useToast();
  const { plan, goals } = data;
  const [date, setDate] = useState(plan.targetDate ?? "");
  const input = planInputFrom(goals, { weight: data.weight, bodyFat: data.bodyFat }, new Date().getFullYear(), plan.tdee != null && plan.maintenanceSource && plan.maintenanceSource !== "formula" ? { kcal: plan.tdee, source: plan.maintenanceSource } : null, today);
  const options = goals ? paceOptions(input) : [];
  if (plan.direction === "maintain" || options.length === 0) return null;
  const currentRate = goals?.targetDate || plan.usingOverride ? null : plan.weeklyRate;
  const selected = plan.targetDate ? "date" : (options.find((o) => currentRate != null && Math.abs(o.weeklyRate - currentRate) < 0.015)?.key ?? null);
  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(date) && date >= today && !Number.isNaN(Date.parse(`${date}T00:00:00Z`));
  const sign = plan.direction === "lose" ? "−" : "+";
  const box = (on: boolean) => ({ borderWidth: 1, borderColor: on ? t.text : t.border, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 12, gap: 4 }) as const;

  const apply = async (key: string, body: { weeklyRate: number } | { targetDate: string }) => {
    if (await run(key, () => api.setGoalPace(body), "Couldn't change the pace")) {
      invalidateBody();
      toast.show("Pace updated");
    }
  };

  return (
    <Section title="When do you want to get there?">
    <Card>
      {toast.node}
      <Text tone="muted">Pick how fast. Each option shows your daily calories and when you would get there.</Text>
      {plan.usingOverride ? (
        <Text variant="caption" tone="warn">
          You set your own calories. Picking a pace or date below switches back to the plan&apos;s calories.
        </Text>
      ) : null}
      {options.map((o) => (
        <Pressable key={o.key} accessibilityRole="button" accessibilityState={{ selected: selected === o.key, busy: busy === o.key }} disabled={busy != null} onPress={() => void apply(o.key, { weeklyRate: o.weeklyRate })} style={box(selected === o.key)}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
            <Text style={{ fontWeight: "600", flexShrink: 1 }}>
              {o.label}
              {o.key === "balanced" ? <Text variant="caption" tone="good"> recommended</Text> : null}
            </Text>
            <Text variant="label" tone="muted" style={{ fontWeight: "400", fontVariant: ["tabular-nums"] }}>
              {sign}
              {o.effectiveRate} kg a week
            </Text>
          </View>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
            <Text variant="label" style={{ fontWeight: "400", flexShrink: 1 }}>
              {o.calories != null ? `${fmt(o.calories)} kcal a day` : "Calories once your details are in"}
            </Text>
            <Text variant="label" tone="muted" style={{ fontWeight: "400" }}>
              {o.eta ? `by ${formatMedium(o.eta)}` : ""}
            </Text>
          </View>
          <Text variant="caption" tone="muted">
            {o.note}
          </Text>
        </Pressable>
      ))}
      <View style={[box(selected === "date"), { gap: 8 }]}>
        <Text style={{ fontWeight: "600" }}>Or pick your own date</Text>
        <View style={{ flexDirection: "row", gap: 8, alignItems: "flex-end" }}>
          <View style={{ flex: 1 }}>
            <TextField value={date} onChangeText={setDate} placeholder="YYYY-MM-DD" accessibilityLabel="Goal date" autoCapitalize="none" keyboardType="numbers-and-punctuation" />
          </View>
          <Button title="Use date" variant="secondary" loading={busy === "date"} disabled={!validDate || busy != null} onPress={() => void apply("date", { targetDate: date })} />
        </View>
        {selected === "date" && plan.dateTooSoon ? (
          <Text variant="caption" tone="warn">
            That date needs a faster pace than is safe, so the plan uses the fastest safe pace and you will arrive a bit later.
          </Text>
        ) : null}
      </View>
    </Card>
    </Section>
  );
}

/** "How your daily target works": steady or adaptive, and how often the target is reviewed. */
export function TargetModeCard({ data }: { data: PlanResponse }) {
  const { api } = useAuth();
  const t = useTheme();
  const { run, busy } = useMutation();
  const { plan } = data;
  if (plan.calorieTarget == null || plan.usingOverride) return null;
  const cadence = data.reviewCadence ?? "weekly";
  const act = async (key: string, fn: () => Promise<unknown>, err: string) => {
    if ((await run(key, fn, err)) !== undefined) invalidateBody();
  };
  const options = [
    { key: "steady" as const, title: "Steady", tag: plan.direction === "maintain" ? null : "recommended", line: `${fmt(plan.calorieTarget)} kcal every day · workouts = ${plan.direction === "gain" ? "smaller surplus" : "extra deficit"}` },
    { key: "adaptive" as const, title: "Adapts to my burn", tag: null, line: "Follows your average burn and weight, at each review (max 100 kcal a step)" },
  ];
  return (
    <Card>
      {options.map((o) => {
        const on = data.targetMode === o.key;
        return (
          <Pressable key={o.key} accessibilityRole="button" accessibilityState={{ selected: on, busy: busy === o.key }} disabled={busy != null} onPress={() => !on && void act(o.key, () => api.setTargetMode({ mode: o.key }), "Couldn't change the mode")} style={{ borderWidth: 1, borderColor: on ? t.text : t.border, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 12, gap: 2, minHeight: 56 }}>
            <Text style={{ fontWeight: "600" }}>
              {o.title}
              {o.tag ? <Text variant="caption" tone="good"> {o.tag}</Text> : null}
            </Text>
            <Text variant="caption" tone="muted">
              {o.line}
            </Text>
          </Pressable>
        );
      })}
      <Text variant="caption" tone="muted">
        Review
      </Text>
      <Segmented
        value={cadence}
        onChange={(c) => c !== cadence && void act("cadence", () => api.setReviewCadence({ cadence: c }), "Couldn't change the review")}
        options={[
          { value: "weekly", label: "Weekly" },
          { value: "monthly", label: "Monthly" },
        ]}
      />
      {data.nextReview ? (
        <Text variant="caption" tone="muted">
          Next review {formatMedium(data.nextReview)}. The target only changes at a review, never day to day.
        </Text>
      ) : null}
      <Text variant="caption" tone="muted">
        Past days keep their target
      </Text>
    </Card>
  );
}

/** "Your goal and details": the form is a sheet on the phone. */
export function GoalDetails({ onEdit }: { onEdit: () => void }) {
  return (
    <View style={{ gap: 8 }}>
      <Button title="Edit goals" variant="secondary" onPress={onEdit} />
      <Text variant="caption" tone="muted" style={{ textAlign: "center" }}>
        Current weight and body fat come from your latest entries on the Progress tab. Estimates only, not medical advice.
      </Text>
    </View>
  );
}

const numOrNull = (s: string) => {
  const n = Number(s.replace(",", "."));
  return s.trim() === "" || !Number.isFinite(n) ? null : n;
};
const str = (v: number | null | undefined) => (v != null ? String(v) : "");

/** Edit the goal and the details the plan needs. Pace and goal date are set on the pace card, so they are not sent. */
export function GoalsSheet({ visible, goals, weight, onClose }: { visible: boolean; goals: GoalsDto | null; /** Latest weigh-in; none yet asks for one here. */ weight: number | null; onClose: () => void }) {
  const { api } = useAuth();
  const { run, busy } = useMutation();
  const [now, setNow] = useState("");
  const [targetWeight, setTargetWeight] = useState(str(goals?.targetWeight));
  const [targetBodyFat, setTargetBodyFat] = useState(str(goals?.targetBodyFat));
  const [heightCm, setHeightCm] = useState(str(goals?.heightCm));
  const [birthYear, setBirthYear] = useState(str(goals?.birthYear));
  const [calories, setCalories] = useState(str(goals?.calorieOverride));
  const [sex, setSex] = useState<string>(goals?.sex ?? "");
  const [activity, setActivity] = useState<string>(goals?.activityLevel ?? "");

  const save = async () => {
    const ok = await run(
      "goals",
      async () => {
        const w = numOrNull(now);
        if (w != null) await api.logBodyStat({ date: deviceToday(), weight: w });
        return api.saveGoals({
          sex: sex === "male" || sex === "female" ? sex : null,
          birthYear: numOrNull(birthYear),
          heightCm: numOrNull(heightCm),
          activityLevel: activity || null,
          targetWeight: numOrNull(targetWeight),
          targetBodyFat: numOrNull(targetBodyFat),
          calorieOverride: numOrNull(calories),
        });
      },
      "Couldn't save goals",
    );
    if (ok) {
      invalidateBody();
      onClose();
    }
  };
  const levels = Object.entries(ACTIVITY_LEVELS);

  return (
    <Sheet visible={visible} title="Goals" onClose={onClose}>
      <View style={{ gap: 12, padding: 16, paddingTop: 4 }}>
        {weight == null ? <TextField label="Your weight now, kg" value={now} onChangeText={setNow} keyboardType="decimal-pad" /> : null}
        <TextField label="Target weight kg" value={targetWeight} onChangeText={setTargetWeight} keyboardType="decimal-pad" />
        <TextField label="Target body fat % (optional)" value={targetBodyFat} onChangeText={setTargetBodyFat} keyboardType="decimal-pad" />
        <Text variant="label">Sex</Text>
        <Segmented
          options={[
            { value: "", label: "Not set" },
            { value: "male", label: "Male" },
            { value: "female", label: "Female" },
          ]}
          value={sex}
          onChange={setSex}
        />
        <TextField label="Birth year" value={birthYear} onChangeText={setBirthYear} keyboardType="number-pad" maxLength={4} />
        <TextField label="Height cm" value={heightCm} onChangeText={setHeightCm} keyboardType="decimal-pad" />
        <Text variant="label">Activity</Text>
        {levels.map(([key, l]) => (
          <Button key={key} title={`${l.label} · ${l.hint}`} variant={activity === key ? "primary" : "secondary"} small onPress={() => setActivity(activity === key ? "" : key)} />
        ))}
        <TextField label="Custom calories (leave blank to use the plan)" value={calories} onChangeText={setCalories} keyboardType="number-pad" />
        <Button title="Save goals" onPress={() => void save()} loading={busy === "goals"} />
      </View>
    </Sheet>
  );
}
