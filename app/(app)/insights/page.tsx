import Link from "next/link";
import { PageTransition } from "@/components/PageTransition";
import { GarminAttribution } from "@/components/garmin/GarminAttribution";
import { AiBrief } from "@/components/insights/AiBrief";
import { SleepSummaryCard } from "@/components/insights/SleepSummaryCard";
import {
  BodyBatteryCard,
  BodyCompositionCard,
  PatternsAndFlags,
  ReadinessHero,
  SleepRecoveryCard,
  YesterdayCard,
} from "@/components/insights/InsightsCards";
import { TrendChart } from "@/components/insights/TrendChart";
import { ChevronLeftIcon, ChevronRightIcon, WatchIcon, PlugIcon } from "@/components/icons";
import { Card, PageHeader, SectionTitle } from "@/components/ui";
import { getStoredReport } from "@/lib/analysis/report";
import { buildAnalysis } from "@/lib/analysis/service";
import { getEnergyContext } from "@/lib/energy-data";
import { recoveryDay, recoverySources } from "@/lib/services/home-recovery";
import { NoNightCard } from "@/components/insights/NoNightCard";
import { Fold } from "@/components/Fold";
import { Explain } from "@/components/Explain";
import { AutoRefresh } from "@/components/AutoRefresh";
import { scheduleGarminSync } from "@/lib/garmin/background";
import { scheduleOuraSync } from "@/lib/oura/background";
import { getAppleHealthStatus, getGarminStatus, getOuraExtras, getOuraStatus } from "@/lib/queries";
import { OuraExtrasCard } from "@/components/oura/OuraExtrasCard";
import { requireUserId, userToday } from "@/lib/session";
import { addDaysStr, DIRECT_SYNC, formatPretty } from "@legymdary/shared";

export const dynamic = "force-dynamic";
export const metadata = { title: "Recovery" };

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export default async function InsightsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const userId = await requireUserId();
  const sp = await searchParams;
  const today = await userToday();
  const [garmin, apple, oura, energy] = await Promise.all([getGarminStatus(), getAppleHealthStatus(), getOuraStatus(), getEnergyContext()]);
  // Open on the same night as Home: today's, or last night while today's sync is pending. Never an older day as if it were current.
  const day = await recoveryDay(userId, energy, today);
  const latest = day.date;
  const date = typeof sp.date === "string" && DATE_RE.test(sp.date) && sp.date <= latest ? sp.date : latest;

  const [{ card, series }, stored, ouraDays] = await Promise.all([
    buildAnalysis(userId, date),
    getStoredReport(userId, date),
    oura || !DIRECT_SYNC.oura ? getOuraExtras(addDaysStr(date, -14), date) : Promise.resolve([]),
  ]);
  const ouraDay = ouraDays.find((d) => d.date === date) ?? null;
  const ouraReadiness = ouraDays.filter((d) => d.date < date && d.readinessScore != null).map((d) => d.readinessScore!);
  const ouraUsual = ouraReadiness.length >= 4 ? Math.round(ouraReadiness.reduce((a, b) => a + b, 0) / ouraReadiness.length) : null;
  const isLatest = date >= latest;
  const sources = recoverySources(energy);
  // No night of sleep for this day: say why instead of showing a stale or empty score.
  const noNight = !card.readiness && !card.sleep && !((card.lastNight.sleepHours ?? 0) > 0);
  const garminSyncing = [scheduleGarminSync(userId, garmin), scheduleOuraSync(userId, oura)].some(Boolean);

  // Nothing measures sleep yet: only the way to connect something.
  if (noNight && !sources.length && card.coverage.sleepDays === 0) {
    return (
      <PageTransition className="space-y-6">
        <PageHeader title="Recovery" eyebrow="Insights" subtitle="Sleep and training vs your usual" image="sleep" />
        <NoNightCard date={date} today={today} lastNight={day.lastNight} todaySynced={day.todaySynced} sources={sources} />
      </PageTransition>
    );
  }

  return (
    <PageTransition className="space-y-6">
      {garminSyncing && <AutoRefresh />}
      <PageHeader
        title="Recovery"
        eyebrow="Insights"
        subtitle="Sleep and training vs your usual"
        image="sleep"
        action={
          <Link
            href="/connect"
            transitionTypes={["nav-forward"]}
            aria-label="Connections"
            className="press flex h-10 items-center gap-1.5 rounded-full border border-zinc-700 bg-zinc-900 px-3 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
          >
            <PlugIcon className="h-4 w-4" /> Sources
          </Link>
        }
      />

      <div className="flex items-center justify-between gap-2">
        <Link
          replace
          href={`/insights?date=${addDaysStr(date, -1)}`}
          className="flex h-10 w-10 items-center justify-center rounded-xl text-zinc-400 hover:bg-zinc-800"
          aria-label="Previous day"
        >
          <ChevronLeftIcon className="h-5 w-5" />
        </Link>
        <div className="text-center">
          <div className="text-sm font-medium">{formatPretty(date)}</div>
          {!isLatest && (
            <Link replace href="/insights" className="text-xs text-zinc-500">
              {latest === today ? "Back to today" : "Back to latest"}
            </Link>
          )}
        </div>
        {isLatest ? (
          <span className="h-10 w-10" />
        ) : (
          <Link
            replace
          href={`/insights?date=${addDaysStr(date, 1)}`}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-zinc-400 hover:bg-zinc-800"
            aria-label="Next day"
          >
            <ChevronRightIcon className="h-5 w-5" />
          </Link>
        )}
      </div>

      {!garmin && !oura && apple && !noNight && isLatest && apple.lastDate && apple.lastDate < addDaysStr(today, -1) && (
        <Link
          href="/apple-health"
          className="flex items-center gap-3 rounded-2xl border border-dashed border-zinc-700 px-4 py-3 text-sm text-zinc-300"
        >
          <WatchIcon className="h-5 w-5 shrink-0 text-zinc-500" />
          <span>
            Apple Health data runs to {formatPretty(apple.lastDate)}. Upload a new export to bring it up to date.
          </span>
        </Link>
      )}

      {noNight ? (
        <NoNightCard date={date} today={today} lastNight={day.lastNight} todaySynced={day.todaySynced} sources={sources} />
      ) : (
        <section>
          <SectionTitle help="readiness">Readiness</SectionTitle>
          <ReadinessHero r={card.readiness} />
        </section>
      )}

      {!!process.env.ANTHROPIC_API_KEY && (
        <section>
          <SectionTitle>Coach&apos;s brief</SectionTitle>
          <AiBrief
            key={date}
            date={date}
            aiReady
            initial={stored ? { ...stored, createdAt: stored.createdAt.toISOString() } : null}
          />
        </section>
      )}

      {!noNight && (
        <section>
          <SectionTitle help="sleep">Last night</SectionTitle>
          {card.sleep ? <SleepSummaryCard s={card.sleep} /> : <SleepRecoveryCard card={card} />}
        </section>
      )}
      <PatternsAndFlags card={card} />

      <section>
        <SectionTitle>More</SectionTitle>
        <div className="space-y-2">
          <Fold title={isLatest ? "Yesterday" : "The day before"} summary={[`Strain ${card.yesterday.strain} of 21`, card.yesterday.steps != null ? `${card.yesterday.steps.toLocaleString("en-US")} steps` : null].filter(Boolean).join(" · ")} extra={<Explain k="strain" />}>
            <YesterdayCard card={card} />
          </Fold>
          {ouraDay && (
            <Fold title="From your Oura Ring" summary={ouraDay.readinessScore != null ? `Readiness ${ouraDay.readinessScore}` : undefined}>
              <OuraExtrasCard day={ouraDay} usual={{ readiness: ouraUsual }} />
            </Fold>
          )}
          {card.bodyBattery && (
            <Fold title="Body Battery" summary={card.bodyBattery.wake != null ? `${card.bodyBattery.wake} at wake` : undefined} extra={<Explain k="bodyBattery" />}>
              <BodyBatteryCard card={card} />
            </Fold>
          )}
          {card.bodyComposition && (
            <Fold title="Body composition" summary={`Scan from ${formatPretty(card.bodyComposition.date)}`} extra={<Explain k="bodyComp" />}>
              <BodyCompositionCard card={card} />
              <Link href="/stats#inbody" className="mt-2 block text-center text-xs text-zinc-400">
                All scans →
              </Link>
            </Fold>
          )}
          <Fold title="30-day trends" summary="Readiness, sleep and heart rate" extra={<Explain k="hrv" />}>
            <Card>
              <TrendChart series={series} />
            </Card>
          </Fold>
        </div>
      </section>

      <p className="text-center text-[11px] text-zinc-600">
        Based on {card.coverage.sleepDays} nights of sleep, {card.coverage.hrvDays} of HRV and{" "}
        {card.coverage.loggedDays} fully-logged food days in the last 4 months.{" "}
        <Link href={garmin ? "/garmin/data" : "/apple-health"} className="underline">
          Data coverage
        </Link>
      </p>
      {garmin && <GarminAttribution className="text-center" />}
    </PageTransition>
  );
}
