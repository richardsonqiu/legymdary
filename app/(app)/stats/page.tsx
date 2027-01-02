import { BodyScans } from "@/components/body/BodyScans";
import { BodyStatForm } from "@/components/charts/BodyStatForm";
import { PageTransition } from "@/components/PageTransition";
import { BodyStatsChart } from "@/components/charts/BodyStatsChart";
import { ExerciseProgressChart } from "@/components/charts/ExerciseProgressChart";
import { WeeklyVolumeChart } from "@/components/charts/WeeklyVolumeChart";
import { Card, PageHeader, SectionTitle } from "@/components/ui";
import {
  getAllExerciseProgress,
  getBodyScans,
  getBodyStats,
  getGoals,
  getLatestBodyStat,
  getRecentMeals,
  getTrainingOverview,
  getWeeklyCheckin,
  getWeeklyVolume,
} from "@/lib/queries";
import { Fold } from "@/components/Fold";
import { Explain } from "@/components/Explain";
import { addDaysStr, formatShort, kg } from "@legymdary/shared";
import { WeeklyCheckin } from "@/components/WeeklyCheckin";
import { getEnergyContext } from "@/lib/energy-data";
import { TrainingWeeksChart } from "@/components/charts/TrainingWeeksChart";
import { RecapTiles } from "@/components/recap/RecapTiles";
import { CalorieBalance } from "@/components/progress/CalorieBalance";
import { balanceOverview } from "@/lib/services/balance";
import { userToday } from "@/lib/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Progress" };

export default async function StatsPage() {
  const [bodyStats, latest, weekly, progress, scans, goals, training, checkin, energy, meals] = await Promise.all([
    getBodyStats(),
    getLatestBodyStat(),
    getWeeklyVolume(12),
    getAllExerciseProgress(),
    getBodyScans(),
    getGoals(),
    getTrainingOverview(12),
    getWeeklyCheckin(),
    getEnergyContext(),
    getRecentMeals(1),
  ]);
  const today = await userToday();
  const balance = await balanceOverview(today, bodyStats, energy);
  const hasGym = weekly.some((w) => w.sets > 0) || progress.exercises.length > 0;

  // Each chart waits until it has something to draw.
  const hasTraining = training.weeks.some((w) => w.gymSessions + w.garminSessions > 0);
  const hasFood = meals.length > 0;
  const any = hasTraining || hasFood || bodyStats.length > 0 || scans.length > 0;

  const scan = scans[scans.length - 1];
  // The same four weeks as the chart inside.
  const sessions = training.weeks.slice(-4).reduce((n, w) => n + w.gymSessions + w.garminSessions, 0);

  return (
    <PageTransition className="space-y-7">
      <PageHeader title="Progress" eyebrow="Trends" subtitle="Body and training over time" image="runner" imagePosition="center 35%" />

      {!any && (
        <section>
          <SectionTitle>Log body stats</SectionTitle>
          <BodyStatForm latest={latest} />
        </section>
      )}

      {(hasFood || hasTraining) && (
        <section>
          <SectionTitle>Recaps</SectionTitle>
          <RecapTiles today={today} />
        </section>
      )}

      {hasFood && (
        <section id="balance" className="scroll-mt-6">
          <SectionTitle>Calorie balance</SectionTitle>
          <CalorieBalance data={balance.byPeriod} direction={balance.direction} planDaily={balance.planDaily} verdicts={balance.verdicts} />
        </section>
      )}

      {bodyStats.length > 0 && (
        <section>
          <SectionTitle>Body measurements</SectionTitle>
          <Card>
            <BodyStatsChart data={bodyStats} />
          </Card>
        </section>
      )}

      {!any && <p className="text-center text-sm text-zinc-500">Charts for your weight, food and training appear here as you log.</p>}

      <section>
        {any && <SectionTitle>More</SectionTitle>}
        <div className="space-y-2">
          {any && (
            <Fold title="Log body stats" summary={latest ? `Last one ${formatShort(latest.date)}` : "Weight, waist and body fat"} defaultOpen={!latest || latest.date < addDaysStr(today, -7)}>
              <BodyStatForm latest={latest} />
            </Fold>
          )}
          <Fold id="inbody" title="Body composition" summary={scan ? [`InBody, ${formatShort(scan.date)}`, scan.bodyFatPct != null ? `${kg(scan.bodyFatPct)}% body fat` : null].filter(Boolean).join(" · ") : "Add an InBody scan"} extra={<Explain k="bodyComp" />}>
            <BodyScans scans={scans} targetBodyFat={goals?.targetBodyFat ?? null} />
          </Fold>
          {(hasFood || hasTraining) && (
            <Fold title="This week vs last week" summary={`${checkin.thisWeek.workouts} workouts this week, ${checkin.lastWeek.workouts} last week`}>
              <WeeklyCheckin data={checkin} targets={energy.targets} targetsByDate={energy.targetsByDate} />
            </Fold>
          )}
          {hasTraining && (
            <Fold title="Weekly training" summary={`${Math.round((sessions / 4) * 10) / 10} sessions a week, last 4 weeks`}>
              <Card>
                <TrainingWeeksChart weeks={training.weeks} types={training.types} />
              </Card>
            </Fold>
          )}
          {hasGym && (
            <>
              <Fold title="Gym volume" summary={`${weekly.at(-2)?.sets ?? 0} sets last week`}>
                <Card>
                  <p className="mb-2 text-xs text-zinc-500">Sets per week, from your logged workouts</p>
                  <WeeklyVolumeChart weeks={weekly} />
                </Card>
              </Fold>
              <Fold title="Exercise progress" summary={`${progress.exercises.length} ${progress.exercises.length === 1 ? "exercise" : "exercises"}`}>
                <Card>
                  <ExerciseProgressChart exercises={progress.exercises} byExercise={progress.byExercise} />
                </Card>
              </Fold>
            </>
          )}
        </div>
      </section>
    </PageTransition>
  );
}
