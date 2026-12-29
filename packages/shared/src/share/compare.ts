import { COMPARE_ICONS, type CompareIcon } from "./compare-icons";

/**
 * "Lifted about the weight of an Asian elephant": numbers from a workout next to things people know.
 * Sizes are typical adults or models, rounded; every sentence says "about" and the editor shows the size used.
 * No food on purpose: exercise is not a way to earn a doughnut.
 */
export type Comparison = { icon: string; text: string; /** The size it is measured against, for the editor. */ note: string };
export type Measured = {
  /** All weight lifted, and the heaviest single one, kg. */
  volumeKg?: number | null;
  heaviestKg?: number | null;
  meters?: number | null;
  swim?: boolean;
  climbM?: number | null;
  minutes?: number | null;
  kcal?: number | null;
  avgHr?: number | null;
  topKmh?: number | null;
  watts?: number | null;
};

type Thing = { icon: CompareIcon; one: string; many: string; size: number; living?: boolean };
const WEIGHTS: Thing[] = [
  { icon: "cat", one: "a house cat", many: "house cats", size: 4.5, living: true },
  { icon: "bowling", one: "a bowling ball", many: "bowling balls", size: 7 },
  { icon: "dog", one: "a golden retriever", many: "golden retrievers", size: 30, living: true },
  { icon: "washer", one: "a washing machine", many: "washing machines", size: 70 },
  { icon: "panda", one: "a giant panda", many: "giant pandas", size: 100, living: true },
  { icon: "dolphin", one: "a dolphin", many: "dolphins", size: 200, living: true },
  { icon: "piano", one: "a concert grand piano", many: "concert grand pianos", size: 480 },
  { icon: "horse", one: "a horse", many: "horses", size: 500, living: true },
  { icon: "cow", one: "a dairy cow", many: "dairy cows", size: 700, living: true },
  { icon: "shark", one: "a great white shark", many: "great white sharks", size: 1000, living: true },
  { icon: "car", one: "a small car", many: "small cars", size: 1200 },
  { icon: "elephant", one: "an Asian elephant", many: "Asian elephants", size: 4000, living: true },
  { icon: "elephant", one: "an African elephant", many: "African elephants", size: 6000, living: true },
  { icon: "bus", one: "a double-decker bus", many: "double-decker buses", size: 12000 },
  { icon: "plane", one: "an empty Boeing 737", many: "empty Boeing 737s", size: 41000 },
];
const LENGTHS: Thing[] = [
  { icon: "track", one: "one lap of a running track", many: "laps of a running track", size: 400 },
  { icon: "pitch", one: "a football pitch", many: "football pitches end to end", size: 105 },
  { icon: "bridge", one: "the length of the Golden Gate Bridge", many: "lengths of the Golden Gate Bridge", size: 2737 },
  { icon: "medal", one: "a marathon", many: "marathons", size: 42195 },
];
const HEIGHTS: Thing[] = [
  { icon: "stairs", one: "a floor of stairs", many: "floors of stairs", size: 3 },
  { icon: "tower", one: "the Eiffel Tower", many: "Eiffel Towers", size: 330 },
  { icon: "building", one: "the Burj Khalifa", many: "Burj Khalifas", size: 828 },
];
const TIMES: Thing[] = [
  { icon: "tv", one: "a sitcom episode", many: "sitcom episodes", size: 22 },
  { icon: "soccer", one: "a half of football", many: "halves of football", size: 45 },
  { icon: "soccer", one: "a football match", many: "football matches", size: 90 },
];

const nf = (n: number) => Math.round(n).toLocaleString("en-US");
/** How many of a thing, when it comes out near a whole number. */
const count = (v: number, size: number) => {
  const k = Math.round(v / size);
  return k >= 1 && Math.abs(v / size - k) / (v / size) <= 0.1 ? k : null;
};
const say = (t: Thing, k: number) => (k === 1 ? t.one : `${nf(k)} ${t.many}`);
/** The things that fit, fewest first. */
const matches = (v: number, things: Thing[], most: number) =>
  things
    .flatMap((t) => {
      const k = count(v, t.size);
      return k && k <= most ? [{ t, k }] : [];
    })
    .sort((a, b) => a.k - b.k || b.t.size - a.t.size);

/** Everything true and worth saying about a workout, the best of each kind first. */
export function comparisons(m: Measured): Comparison[] {
  const out: Comparison[] = [];
  const add = (icon: CompareIcon, text: string, note: string) => out.push({ icon, text, note });
  if (m.volumeKg) {
    const all = matches(m.volumeKg, WEIGHTS, 40);
    // Two animals and two things, so there is something to choose.
    for (const { t, k } of [...all.filter((x) => x.t.living).slice(0, 2), ...all.filter((x) => !x.t.living).slice(0, 2)]) add(t.icon, `Lifted about the weight of ${say(t, k)}`, `${nf(t.size)} kg each`);
  }
  if (m.heaviestKg && m.heaviestKg >= 25) {
    const { t, k } = matches(m.heaviestKg, WEIGHTS, 12)[0] ?? {};
    if (t && k) add(t.icon, `Heaviest lift: about ${say(t, k)}`, `${t.size} kg each`);
  }
  if (m.meters && m.meters >= 200) {
    if (m.swim) {
      add("pool", `Swam about ${say({ icon: "pool", one: "an Olympic pool length", many: "Olympic pool lengths", size: 50 }, Math.round(m.meters / 50))}`, "50 m each");
      const pct = Math.round((m.meters / 33300) * 100);
      if (pct >= 3 && pct < 95) add("swim", `Swam ${pct}% of the way across the English Channel`, "33 km at its narrowest");
    } else {
      const fits = matches(m.meters, LENGTHS, 250).filter(({ t }) => t.icon !== "track" || m.meters! <= 12000);
      for (const { t, k } of fits.slice(0, 3)) add(t.icon, `Covered about ${say(t, k)}`, t.size >= 1000 ? `${t.size / 1000} km each` : `${t.size} m each`);
      const pct = Math.round((m.meters / 42195) * 100);
      if (pct >= 10 && pct <= 90) add("medal", `Covered ${pct}% of a marathon`, "42.195 km");
    }
  }
  if (m.climbM && m.climbM >= 15) {
    for (const { t, k } of matches(m.climbM, HEIGHTS, 400).slice(0, 2)) add(t.icon, `Climbed about ${t.size === 3 ? say(t, k) : `${k === 1 ? "" : k === 2 ? "twice " : `${nf(k)} times `}the height of ${t.one}`}`, `${t.size} m each`);
    const pct = Math.round((m.climbM / 8849) * 100);
    if (pct >= 3) add("mountain", pct >= 100 ? `Climbed ${Math.round(pct / 10) / 10} times the height of Everest` : `Climbed ${pct}% of the height of Everest`, "8,849 m");
  }
  if (m.topKmh) {
    // Top speeds of a sprint, km/h.
    const beaten = ([["horse", "a galloping horse", 71], ["cat", "a sprinting house cat", 48], ["run", "Usain Bolt at his fastest", 44.7], ["elephant", "a charging elephant", 40], ["duck", "a running chicken", 14.5]] as const).find((x) => m.topKmh! > x[2]);
    // Far past the last one it says nothing.
    if (beaten && m.topKmh < 110 && (beaten[2] > 40 || m.topKmh < beaten[2] * 2.8)) add(beaten[0], `Top speed: quicker than ${beaten[1]}`, `${beaten[2]} km/h`);
  }
  if (m.minutes && m.minutes >= 10) {
    for (const { t, k } of matches(m.minutes, TIMES, 6).filter((x, i, all) => !i || x.t.icon !== all[0].t.icon).slice(0, 2)) add(t.icon, `Kept going for about ${say(t, k)}`, `${t.size} min each`);
    const orbits = count(m.minutes, 93);
    if (orbits) add("orbit", `The Space Station circled Earth about ${orbits === 1 ? "once" : `${nf(orbits)} times`} while I trained`, "93 min each");
    if (m.minutes <= 240) {
      if (m.minutes >= 17) add("sun", `Sunlight could reach Earth ${Math.floor(m.minutes / 8.3)} times while I trained`, "8.3 min each");
      add("music", `Long enough for about ${nf(m.minutes / 3.5)} songs`, "3.5 min each");
    }
  }
  if (m.kcal && m.kcal >= 30) {
    const wh = m.kcal * 1.163;
    add("phone", `Burned enough energy to charge a phone ${nf(wh / 13)} times`, "13 Wh each");
    const hours = wh / 10;
    add("bulb", `Burned enough energy to light a bulb for ${hours >= 48 ? `${nf(hours / 24)} days` : `${nf(hours)} hours`}`, "10 W LED bulb");
  }
  if (m.watts && m.watts >= 20) add("bulb", `Enough power to light ${nf(m.watts / 10)} bulbs`, "10 W LED bulbs");
  if (m.avgHr && m.minutes && m.minutes >= 10) {
    const beats = Math.round((m.avgHr * m.minutes) / 100) * 100;
    const humming = Math.round(beats / 1200);
    add("heart", `About ${nf(beats)} heartbeats. A hummingbird does that in ${humming === 1 ? "a minute" : `${nf(humming)} minutes`}`, "1,200 beats a minute");
  }
  return out;
}

export const compareIcon = (icon: string) => (icon in COMPARE_ICONS ? COMPARE_ICONS[icon as CompareIcon] : null);
