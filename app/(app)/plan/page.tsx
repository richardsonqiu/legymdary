import { userToday } from "@/lib/session";
import Link from "next/link";
import { Fold } from "@/components/Fold";
import { Explain } from "@/components/Explain";
import { PageTransition } from "@/components/PageTransition";
import { GoalsForm } from "@/components/plan/GoalsForm";
import { ProjectionChart } from "@/components/plan/ProjectionChart";
import { Card, PageHeader, SectionTitle, Stat } from "@/components/ui";
import { getEnergyContext } from "@/lib/energy-data";
import { EnergyBalanceCard } from "@/components/garmin/EnergyBalanceCard";
import { TargetModeCard } from "@/components/plan/TargetModeCard";
import { ReviewCard } from "@/components/plan/ReviewCard";
import { WhyCard } from "@/components/plan/WhyCard";
import { explainPlan, paceOptions, planNotes, recentWeightTrend, trendVerdict, type Plan, addDaysStr, daysBetween, formatMedium, formatShort, kg } from "@legymdary/shared";
import { cadenceOf, nextReviewDate, recentReviews } from "@/lib/review";
import { requireUserId } from "@/lib/session";
import { TargetChangeNote } from "@/components/food/TargetChangeNote";
import { PaceChooser } from "@/components/plan/PaceChooser";
import { getBodyScans, getBodyStats, getDailyTotals } from "@/lib/queries";

export const dynamic = "force-dynamic";
export const metadata = { title: "Goal" };

export default async function PlanPage() {
  const today = (await userToday());
  const userId = await requireUserId();
  const [energy, stats, totals, scans, reviews] = await Promise.all([
    getEnergyContext(),
    getBodyStats(),
    getDailyTotals(addDaysStr(today, -14), today),
    getBodyScans(),
    recentReviews(userId, 9),
  ]);
  const why = explainPlan(energy.livePlan, energy.planInput, {
    measured: energy.measured,
    watch: energy.garminMaint,
    locked: energy.targets,
  });
  const cadence = cadenceOf(energy.goals);
  const nextReview = nextReviewDate(today, cadence);
  const latestScan = scans[scans.length - 1] ?? null;
  const garminByDate = new Map(energy.garminDays.map((d) => [d.date, d]));
  const energyRows = energy.intake.map((d) => ({
    date: d.date,
    eaten: d.calories,
    meals: d.count,
    skipped: d.skipped,
    burned: garminByDate.get(d.date)?.totalKcal ?? null,
  }));
  for (const g of energy.garminDays) {
    if (!energy.intake.some((d) => d.date === g.date)) energyRows.push({ date: g.date, eaten: 0, meals: 0, skipped: 0, burned: g.totalKcal });
  }
  const { goals, body, plan } = energy;

  const weights = stats
    .filter((s) => s.weight != null && s.date >= addDaysStr(today, -90))
    .map((s) => ({ date: s.date, weight: s.weight as number }));
  const trend = recentWeightTrend(weights, today);

  // Average intake over the last 7 days that have at least one meal (excl. today).
  const logged = totals.filter((t) => t.date < today).slice(-7);
  const avgIntake = logged.length
    ? Math.round(logged.reduce((a, t) => a + t.calories, 0) / logged.length)
    : null;

  const eta =
    plan.weeksToGoal != null
      ? addDaysStr(today, Math.ceil(plan.weeksToGoal * 7))
      : null;

  const paces = paceOptions(energy.planInput);
  const staleDays = body.weightDate ? daysBetween(body.weightDate, today) : null;

  const directionLabel =
    plan.direction === "lose" ? "Fat loss" : plan.direction === "gain" ? "Lean gain" : "Maintain";

  const form = (
    <section>
      <SectionTitle>Your goal and details</SectionTitle>
      <GoalsForm goals={goals} currentWeight={body.weight} />
      <p className="mt-2 text-center text-xs text-zinc-600">Estimates only, not medical advice.</p>
    </section>
  );
  // Nothing to plan with yet: just the form that starts it.
  if (plan.calorieTarget == null) {
    return (
      <PageTransition className="space-y-7">
        <PageHeader title="Goal" eyebrow="Plan" subtitle="Fill this in to get your daily calories" image="ridge" />
        {(goals != null || body.weight != null) && <p className="text-sm text-zinc-400">Still needed: {plan.missing.join(", ")}.</p>}
        {form}
      </PageTransition>
    );
  }

  return (
    <PageTransition className="space-y-7">
      <PageHeader
        title="Goal"
        eyebrow="Plan"
        subtitle="Where you are heading, and what to eat"
        image="ridge"
      />

      {staleDays != null && staleDays > 21 && (
        <Link
          href="/stats"
          className="-mt-3 block rounded-2xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-sm text-amber-100"
        >
          Your weight is from {formatMedium(body.weightDate!)}, {staleDays} days ago. Weigh in or add a new scan so the plan
          starts from today&apos;s numbers →
        </Link>
      )}

      {/* Targets */}
      <section>
        <SectionTitle help="maintenance">Daily targets</SectionTitle>
        <div className="space-y-3">
          {energy.targetChange && <TargetChangeNote change={energy.targetChange} today={today} />}
          <div className="grid grid-cols-2 gap-3">
            <Stat
              label="Calories"
              value={`${plan.calorieTarget.toLocaleString("en-US")}`}
              sub={
                plan.usingOverride
                  ? "custom target"
                  : plan.dailyDelta
                    ? `${plan.dailyDelta > 0 ? "+" : ""}${plan.dailyDelta} vs maintenance`
                    : "maintenance"
              }
            />
            <Stat
              label={directionLabel}
              value={
                plan.direction === "maintain"
                  ? "–"
                  : `${plan.direction === "lose" ? "−" : "+"}${kg(plan.effectiveWeeklyRate)} kg`
              }
              sub={plan.direction === "maintain" ? "no weight goal set" : "per week"}
            />
          </div>
          {plan.protein != null && (
            <div className="grid grid-cols-3 gap-3">
              <MacroTile label="Protein" value={plan.protein} color="text-sky-300" />
              <MacroTile label="Carbs" value={plan.carbs} color="text-violet-300" />
              <MacroTile label="Fat" value={plan.fat} color="text-rose-300" />
            </div>
          )}
          <Card className="space-y-1.5 text-sm">
            {latestScan?.bmr != null && (
              <Row label={`BMR · measured (InBody, ${formatShort(latestScan.date)})`} value={`${Math.round(latestScan.bmr).toLocaleString("en-US")} kcal`} />
            )}
            {body.weight != null && (
              <Row
                label="Current"
                value={`${kg(body.weight)} kg${body.bodyFat != null ? ` · ${kg(body.bodyFat)}%` : ""}`}
              />
            )}
            {plan.goalWeight != null && (
              <Row
                label="Goal"
                value={`${kg(plan.goalWeight)} kg${
                  goals?.targetBodyFat != null ? ` · ${kg(goals.targetBodyFat)}%` : ""
                }`}
              />
            )}
            {eta && plan.weeksToGoal != null && (
              <Row
                label="Estimated arrival"
                value={`${formatMedium(eta)} (${Math.ceil(plan.weeksToGoal)} wk)`}
              />
            )}
          </Card>
          <WhyCard
            steps={why.steps}
            macros={why.macros}
            target={plan.calorieTarget}
            direction={plan.direction}
          />
          <Notes plan={plan} goals={goals} />
        </div>
      </section>

      {/* Progress check */}
      {(avgIntake != null || trend != null) && plan.calorieTarget != null && (
        <section>
          <SectionTitle>How it&apos;s going</SectionTitle>
          <Card className="space-y-1.5 text-sm">
            {avgIntake != null && (
              <Row
                label={`Avg intake · last ${logged.length} logged day${logged.length > 1 ? "s" : ""}`}
                value={`${avgIntake.toLocaleString("en-US")} kcal (${avgIntake - plan.calorieTarget >= 0 ? "+" : ""}${avgIntake - plan.calorieTarget})`}
              />
            )}
            {trend != null && (
              <Row
                label="Weight trend · 4 weeks"
                value={`${trend >= 0 ? "+" : ""}${kg(trend)} kg / week`}
              />
            )}
            {trend != null && plan.direction !== "maintain" && (
              <p className="pt-1 text-xs text-zinc-500">
                {trendVerdict(trend, plan.direction, plan.effectiveWeeklyRate)}
              </p>
            )}
          </Card>
        </section>
      )}

      <section>
        <SectionTitle>More</SectionTitle>
        <div className="space-y-2">
          {plan.direction !== "maintain" && paces.length > 0 && (
            <Fold title="When do you want to get there?" summary={eta ? `At this pace, around ${formatMedium(eta)}` : "Pick a pace or a date"}>
          <PaceChooser
            options={paces}
            direction={plan.direction}
            currentRate={goals?.targetDate || plan.usingOverride ? null : plan.weeklyRate}
            currentDate={plan.targetDate}
            dateTooSoon={plan.dateTooSoon}
            today={today}
            overrideActive={plan.usingOverride}
          />
        
            </Fold>
          )}
          <Fold title="Projection" summary={plan.goalWeight != null && body.weight != null ? `${kg(body.weight)} kg now, ${kg(plan.goalWeight)} kg goal` : "Where your weight is heading"}>
        <Card>
          <ProjectionChart
            weights={weights}
            goalWeight={plan.goalWeight}
            weeklyRate={
              plan.weeksToGoal && plan.goalWeight != null && body.weight != null
                ? Math.abs(plan.goalWeight - body.weight) / plan.weeksToGoal
                : 0
            }
            direction={plan.direction}
            today={today}
            current={body.weight}
          />
        </Card>
      
          </Fold>
          {energy.wearable && (
            <Fold title="Eaten vs burned" summary="Day by day" extra={<Explain k="energy" />}>
          <EnergyBalanceCard rows={energyRows} />
        
            </Fold>
          )}
          {!plan.usingOverride && (
            <>
              <Fold id="review" title="Target review" summary={energy.review?.decision === "pending" ? "Ready for you to decide" : `Next one ${formatMedium(nextReview)}`} defaultOpen={energy.review?.decision === "pending"}>
                <ReviewCard review={energy.review} history={reviews} nextReview={nextReview} />
              </Fold>
              <Fold title="How your daily target works" summary={energy.targetMode === "adaptive" ? "Adapts to your burn" : "Steady, the same every day"}>
                <TargetModeCard
                  mode={energy.targetMode}
                  current={plan.calorieTarget}
                  direction={plan.direction}
                  cadence={cadence}
                  nextReview={nextReview}
                />
              </Fold>
            </>
          )}
          <Fold title="Your goal and details" summary={plan.goalWeight != null ? `Goal ${kg(plan.goalWeight)} kg` : "Height, age and activity"}>
            <GoalsForm goals={goals} currentWeight={body.weight} />
            <p className="mt-2 text-center text-xs text-zinc-600">Estimates only, not medical advice.</p>
          </Fold>
        </div>
      </section>
    </PageTransition>
  );
}

function Notes({
  plan,
  goals,
}: {
  plan: Plan;
  goals: { targetWeight: number | null; targetBodyFat: number | null } | null;
}) {
  const notes = planNotes(plan, goals);
  if (!notes.length) return null;
  return (
    <ul className="space-y-1.5 rounded-xl border border-zinc-800 bg-zinc-900/30 px-3 py-2.5 text-xs text-zinc-400">
      {notes.map((n) => (
        <li key={n}>• {n}</li>
      ))}
    </ul>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <span className="text-zinc-500">{label}</span>
      <span className="text-right tabular-nums text-zinc-200">{value}</span>
    </div>
  );
}

function MacroTile({
  label,
  value,
  color,
}: {
  label: string;
  value: number | null;
  color: string;
}) {
  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-3">
      <div className="text-[11px] uppercase tracking-wide text-zinc-500">{label}</div>
      <div className={`mt-1 text-xl font-semibold tabular-nums ${color}`}>
        {value ?? "–"}
        <span className="ml-0.5 text-xs font-normal text-zinc-500">g</span>
      </div>
    </div>
  );
}

