import {
  addDays,
  differenceInCalendarDays,
  format,
  parseISO,
  startOfWeek,
} from "date-fns";

/** Muscle groups and equipment used for tagging + filtering exercises. */
export const MUSCLE_GROUPS = [
  "Chest",
  "Back",
  "Shoulders",
  "Biceps",
  "Triceps",
  "Quads",
  "Hamstrings",
  "Glutes",
  "Calves",
  "Core",
] as const;

export const EQUIPMENT = [
  "Barbell",
  "Dumbbell",
  "Machine",
  "Bodyweight",
  "Cable",
] as const;

/* ------------------------------------------------------------------ */
/* Fitness math                                                        */
/* ------------------------------------------------------------------ */

/** Estimated one-rep max via the Epley formula: weight × (1 + reps / 30). */
export function estimate1RM(weight: number, reps: number): number {
  if (!weight || reps <= 0) return 0;
  if (reps === 1) return weight; // a single-rep set already is the 1RM
  return weight * (1 + reps / 30);
}

/** Volume of a single set = weight × reps. */
export function setVolume(weight: number, reps: number): number {
  return (weight || 0) * (reps || 0);
}

export function round(n: number, places = 1): number {
  const f = 10 ** places;
  return Math.round(n * f) / f;
}

/** Format a number compactly: thousands separators, at most 1 decimal. */
export function kg(n: number | null | undefined): string {
  if (n === null || n === undefined) return "–";
  return round(n, 1).toLocaleString("en-US", { maximumFractionDigits: 1 });
}

/* ------------------------------------------------------------------ */
/* Dates — workouts/body stats store calendar days as 'YYYY-MM-DD'      */
/* ------------------------------------------------------------------ */

export function todayStr(): string {
  return format(new Date(), "yyyy-MM-dd");
}

export function toDateStr(d: Date): string {
  return format(d, "yyyy-MM-dd");
}

export function addDaysStr(s: string, n: number): string {
  return format(addDays(parseISO(s), n), "yyyy-MM-dd");
}

export function daysBetween(a: string, b: string): number {
  return differenceInCalendarDays(parseISO(b), parseISO(a));
}

export function startOfWeekStr(s: string = todayStr()): string {
  return format(startOfWeek(parseISO(s), { weekStartsOn: 1 }), "yyyy-MM-dd");
}

export function formatPretty(s: string): string {
  return format(parseISO(s), "EEE, d MMM yyyy");
}

export function formatMedium(s: string): string {
  return format(parseISO(s), "d MMM yyyy");
}

/** formatMedium that shows the stored text when it is not a date, so one odd row cannot stop a whole list from drawing. */
export function formatMediumSafe(s: string): string {
  try {
    return formatMedium(s);
  } catch {
    return s || "no date";
  }
}

/** formatShort that shows the stored text when it is not a date, like formatMediumSafe. */
export function formatShortSafe(s: string): string {
  try {
    return formatShort(s);
  } catch {
    return s || "no date";
  }
}

export function formatShort(s: string): string {
  return format(parseISO(s), "d MMM");
}

/* ------------------------------------------------------------------ */
/* Streaks — consecutive calendar days with at least one workout       */
/* ------------------------------------------------------------------ */

export function calcStreaks(
  dateStrings: string[],
  today: string = todayStr(),
): {
  current: number;
  longest: number;
} {
  const days = [...new Set(dateStrings)].sort();
  if (days.length === 0) return { current: 0, longest: 0 };

  let longest = 1;
  let run = 1;
  for (let i = 1; i < days.length; i++) {
    if (daysBetween(days[i - 1], days[i]) === 1) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > longest) longest = run;
  }

  const present = new Set(days);
  // A workout today, or yesterday (grace so today's rest day doesn't reset it).
  let cursor = today;
  if (!present.has(cursor)) {
    cursor = addDaysStr(today, -1);
    if (!present.has(cursor)) return { current: 0, longest };
  }
  let current = 0;
  while (present.has(cursor)) {
    current += 1;
    cursor = addDaysStr(cursor, -1);
  }

  return { current, longest };
}

/** AI text clean-up: no em/en-dash asides, whatever the model wrote. */
export function plainText<T>(v: T): T {
  if (typeof v === "string") return v.replace(/\s+[—–]\s+/g, ", ").replace(/—/g, ", ") as T;
  if (Array.isArray(v)) return v.map(plainText) as T;
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, plainText(x)])) as T;
  return v;
}

/** Local date (YYYY-MM-DD) and minutes after midnight of an instant in a zone. */
export function localDateMinutes(at: Date, tz: string): { date: string; minutes: number } {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(at)
      .map((x) => [x.type, x.value]),
  );
  return { date: `${p.year}-${p.month}-${p.day}`, minutes: Number(p.hour) * 60 + Number(p.minute) };
}
