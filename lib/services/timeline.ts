import { and, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { bodyStats, garminActivities, sets, workoutExercises, workouts } from "@/db/schema";
import { groupActivities, localDateMinutes, mealQuality, SLOT_MINUTES, type TimelineEvent, type TimelineResponse } from "@legymdary/shared";
import { buildAnalysis } from "@/lib/analysis/service";
import { getMeals, getSkippedMeals, mealMinutes } from "@/lib/queries";
import { userTimeZone } from "@/lib/session";

const clockToMin = (s: string | null | undefined) => {
  const m = s ? /^(\d{1,2}):(\d{2})/.exec(s) : null;
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
};
const dur = (min: number) => (min >= 60 ? `${Math.floor(min / 60)} h ${Math.round(min % 60)} min` : `${Math.max(1, Math.round(min))} min`);
const kgFmt = (n: number) => (Math.round(n * 10) / 10).toLocaleString("en-US");
const LABEL: Record<string, string> = { breakfast: "Breakfast", lunch: "Lunch", dinner: "Dinner", snack: "Snack" };

function ev(e: Partial<TimelineEvent> & Pick<TimelineEvent, "id" | "kind" | "start" | "title">): TimelineEvent {
  return { end: null, subtitle: null, stats: [], band: null, photo: null, href: null, estimated: false, ...e };
}

/**
 * One day in order: sleep, meals, gym sessions, watch/ring activities and
 * weigh-ins. A watch activity linked to a gym session shows as one event.
 */
export async function getTimeline(
  userId: string,
  date: string,
  today: string,
  /** Home already built last night's card; pass it to skip a second analysis. */
  known?: { card: Awaited<ReturnType<typeof buildAnalysis>>["card"] | null },
): Promise<TimelineResponse> {
  const tz = await userTimeZone();
  const [meals, skipped, ws, acts, weighs, analysis] = await Promise.all([
    getMeals(date, date),
    getSkippedMeals(date, date),
    db
      .select({ id: workouts.id, name: workouts.name, createdAt: workouts.createdAt, finishedAt: workouts.finishedAt, garminActivityId: workouts.garminActivityId })
      .from(workouts)
      .where(and(eq(workouts.userId, userId), eq(workouts.date, date))),
    db
      .select()
      .from(garminActivities)
      .where(and(eq(garminActivities.userId, userId), eq(garminActivities.date, date), eq(garminActivities.excluded, false))),
    db.select().from(bodyStats).where(and(eq(bodyStats.userId, userId), eq(bodyStats.date, date))),
    known?.card && known.card.date === date ? { card: known.card } : buildAnalysis(userId, date).catch(() => null),
  ]);

  const events: TimelineEvent[] = [];

  // Sleep: the night that ended this morning.
  const night = analysis?.card.lastNight;
  const wake = clockToMin(night?.wake);
  if (night && wake != null && (night.sleepHours ?? 0) > 0) {
    let bed = clockToMin(night.bedtime);
    if (bed != null && bed > wake) bed -= 1440; // the evening before
    const r = analysis?.card.readiness;
    if (bed != null) events.push(ev({ id: `sleep-${date}`, kind: "sleep", start: bed, title: "Fell asleep" }));
    events.push(
      ev({
        id: `wake-${date}`,
        kind: "wake",
        start: wake,
        title: "Woke up",
        stats: [
          { kind: "sleep", value: dur((night.sleepHours ?? 0) * 60) },
          ...(night.sleepScore != null ? [{ kind: "sleep" as const, value: `Sleep ${night.sleepScore}` }] : []),
          ...(r ? [{ kind: "readiness" as const, value: `Readiness ${r.score}` }] : []),
        ],
        href: "/insights",
      }),
    );
  }

  // Meals
  for (const m of meals) {
    const t = mealMinutes(m, tz);
    const q = mealQuality(m);
    events.push(
      ev({
        id: `meal-${m.id}`,
        kind: "meal",
        start: t.minutes,
        estimated: t.estimated,
        title: m.name,
        subtitle: LABEL[m.mealType] ?? m.mealType,
        stats: [
          { kind: "kcal", value: `${Math.round(m.calories).toLocaleString("en-US")} kcal` },
          { kind: "protein", value: `${Math.round(m.protein)} g protein` },
        ],
        band: q.band,
        photo: m.photo,
        href: `/food/meal/${m.id}`,
      }),
    );
  }
  for (const s of skipped) {
    events.push(ev({ id: `skip-${s.mealType}`, kind: "skip", start: SLOT_MINUTES[s.mealType] ?? 720, title: `Skipped ${s.mealType}`, estimated: true }));
  }

  // Gym sessions, with their sets and the watch activity they were recorded with.
  const setRows = ws.length
    ? await db
        .select({
          workoutId: workoutExercises.workoutId,
          n: sql<number>`count(*)`,
          volume: sql<number>`coalesce(sum(${sets.weight} * ${sets.reps}), 0)`,
          exercises: sql<number>`count(distinct ${workoutExercises.id})`,
        })
        .from(sets)
        .innerJoin(workoutExercises, eq(sets.workoutExerciseId, workoutExercises.id))
        .where(and(inArray(workoutExercises.workoutId, ws.map((w) => w.id)), eq(sets.isWarmup, false)))
        .groupBy(workoutExercises.workoutId)
    : [];
  const linked = new Set(ws.map((w) => w.garminActivityId).filter(Boolean));
  const actById = new Map(acts.map((a) => [a.activityId, a]));
  const actStart = (a: (typeof acts)[number]) => clockToMin(a.startTimeLocal?.slice(11, 16));
  for (const w of ws) {
    const a = w.garminActivityId ? actById.get(w.garminActivityId) : undefined;
    const st = setRows.find((r) => r.workoutId === w.id);
    const fromCreated = tz && w.createdAt ? localDateMinutes(new Date(w.createdAt), tz) : null;
    const start = (a && actStart(a)) ?? (fromCreated?.date === date ? fromCreated.minutes : 18 * 60);
    const finished = tz && w.finishedAt ? localDateMinutes(new Date(w.finishedAt), tz) : null;
    const end = a?.durationSec ? start + a.durationSec / 60 : finished?.date === date && finished.minutes > start ? finished.minutes : null;
    events.push(
      ev({
        id: `workout-${w.id}`,
        kind: "workout",
        start,
        end,
        title: w.name,
        subtitle: w.finishedAt ? "Gym session" : "In progress",
        stats: [
          ...(end != null ? [{ kind: "duration" as const, value: dur(end - start) }] : []),
          ...(st ? [{ kind: "sets" as const, value: `${st.exercises} ${st.exercises === 1 ? "exercise" : "exercises"} · ${st.n} ${st.n === 1 ? "set" : "sets"}` }] : []),
          ...(st && st.volume > 0 ? [{ kind: "volume" as const, value: `${Math.round(st.volume).toLocaleString("en-US")} kg` }] : []),
          ...(a?.calories ? [{ kind: "kcal" as const, value: `${Math.round(a.calories)} kcal` }] : []),
          ...(a?.avgHr ? [{ kind: "hr" as const, value: `${Math.round(a.avgHr)} bpm` }] : []),
        ],
        href: w.finishedAt ? "/history" : "/log",
      }),
    );
  }

  // Watch / ring / phone activities not already shown as a gym session.
  for (const g of groupActivities(acts.filter((x) => !linked.has(x.activityId)))) {
    const a = g.items[0];
    if (g.items.length > 1) {
      // Many short walks are one line, where the first one was.
      const starts = g.items.map(actStart).filter((x) => x != null);
      const many = (g.durationSec ?? 0) / 60;
      events.push(
        ev({
          id: `activities-${g.key}`,
          kind: "activity",
          start: starts.length ? Math.min(...starts) : 12 * 60,
          title: `${g.title}${g.distanceM && g.distanceM >= 100 ? ` · ${(g.distanceM / 1000).toFixed(1)} km` : ""}`,
          subtitle: "Added up over the day",
          stats: [...(many ? [{ kind: "duration" as const, value: dur(many) }] : []), ...(g.calories ? [{ kind: "kcal" as const, value: `${Math.round(g.calories)} kcal` }] : [])],
          href: "/history",
        }),
      );
      continue;
    }
    const start = actStart(a) ?? 12 * 60;
    const mins = (a.durationSec ?? 0) / 60;
    const km = a.distanceM ? a.distanceM / 1000 : null;
    const type = (a.type ?? a.name ?? "Activity").replace(/_/g, " ").toLowerCase();
    events.push(
      ev({
        id: `activity-${a.activityId}`,
        kind: "activity",
        start,
        end: mins ? start + mins : null,
        title: `${type.charAt(0).toUpperCase()}${type.slice(1)}${km != null && km >= 0.1 ? ` · ${km.toFixed(1)} km` : ""}`,
        subtitle: a.name && a.name.toLowerCase() !== type ? a.name : null,
        stats: [
          ...(mins ? [{ kind: "duration" as const, value: dur(mins) }] : []),
          ...(a.calories ? [{ kind: "kcal" as const, value: `${Math.round(a.calories)} kcal` }] : []),
          ...(a.avgHr ? [{ kind: "hr" as const, value: `${Math.round(a.avgHr)} bpm` }] : []),
        ],
        href: `/activities/${encodeURIComponent(a.activityId)}`,
      }),
    );
  }

  // Weigh-ins (time is when it was logged).
  for (const b of weighs) {
    if (b.weight == null && b.bodyFat == null) continue;
    const t = tz && b.createdAt ? localDateMinutes(new Date(b.createdAt), tz) : null;
    events.push(
      ev({
        id: `weigh-${b.id}`,
        kind: "weigh",
        start: t?.date === date ? t.minutes : 7 * 60,
        estimated: t?.date !== date,
        title: "Weighed in",
        stats: [
          ...(b.weight != null ? [{ kind: "weight" as const, value: `${kgFmt(b.weight)} kg` }] : []),
          ...(b.bodyFat != null ? [{ kind: "bodyFat" as const, value: `${kgFmt(b.bodyFat)}% body fat` }] : []),
        ],
        href: "/stats",
      }),
    );
  }

  events.sort((a, b) => a.start - b.start);
  const now = date === today && tz ? localDateMinutes(new Date(), tz).minutes : null;
  return { date, events, now };
}

