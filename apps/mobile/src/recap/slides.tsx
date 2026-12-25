import { SHARE_PALETTES, isSharePalette, kg, type RecapResponse, type ShareCard } from "@legymdary/shared";
import type { ReactNode } from "react";
import { View } from "react-native";
import { Text } from "../ui";
import { CountUp, Copy, GrowBar, In, Kicker, RhythmBars, Serif, THEMES as T, TrendBars, type Theme } from "./parts";

export type Slide = { key: string; theme: Theme; ghost: string; body: (still: boolean) => ReactNode };

const nf = (n: number) => Math.round(n).toLocaleString("en-US");
export const hm = (min: number) => {
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  return h ? (m ? `${h} h ${m} m` : `${h} h`) : `${m} min`;
};
const dayName = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString("en-US", { weekday: "short", day: "numeric", month: "short" });
const ICON: Record<string, string> = { Running: "🏃", Cycling: "🚴", "Strength Training": "🏋️", Gym: "🏋️", Walking: "🚶", Swimming: "🏊", Hiking: "🥾", Yoga: "🧘" };
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DAYS: Record<string, string> = { Mon: "Mondays", Tue: "Tuesdays", Wed: "Wednesdays", Thu: "Thursdays", Fri: "Fridays", Sat: "Saturdays", Sun: "Sundays" };

/** Lines of a slide, entering one after another. */
const lines = (still: boolean, ...children: ReactNode[]) =>
  children.filter(Boolean).map((c, k) => (
    <In key={k} order={k} still={still}>
      {c}
    </In>
  ));

function Pill({ color, children, thick }: { color: string; children: ReactNode; thick?: boolean }) {
  return (
    <View style={{ alignSelf: "flex-start", borderRadius: 999, borderWidth: thick ? 2 : 1, borderColor: color, paddingHorizontal: 12, paddingVertical: 4 }}>
      <Text maxFontSizeMultiplier={1.15} style={{ color, fontSize: thick ? 14 : 12, fontWeight: "700", textTransform: thick ? "none" : "uppercase", letterSpacing: thick ? 0 : 0.6 }}>
        {children}
      </Text>
    </View>
  );
}

/** The same slides, words and order as the web's story, skipping any without data. */
export function buildSlides(r: RecapResponse): Slide[] {
  const { training: tr, food, sleep, steps, prs, weight, range } = r;
  const noun = range.noun;
  const slides: Slide[] = [];

  slides.push({
    key: "intro",
    theme: T.ink,
    ghost: range.period === "year" ? range.label : range.label.slice(0, 3),
    body: (still) =>
      lines(
        still,
        <Kicker t={T.ink}>Rewind · {range.label}</Kicker>,
        <Serif size={52} line={1.1} color={T.ink.fg} style={{ marginTop: 20 }}>
          Your{"\n"}
          <Serif size={52} italic color={T.ink.accent}>
            {range.label}
          </Serif>
          {"\n"}
          {range.partial ? "so far." : "in review."}
        </Serif>,
        <Copy color={T.ink.muted} style={{ marginTop: 24, maxWidth: 290 }}>
          {tr.activeDays} active day{tr.activeDays === 1 ? "" : "s"}, {food.meals} meal{food.meals === 1 ? "" : "s"} logged
          {sleep.nights ? `, ${sleep.nights} nights of sleep` : ""}. Here is how it went.
        </Copy>,
      ),
  });

  if (tr.activeDays > 0 || tr.minutes > 0) {
    const diff = tr.activeDays - tr.prevActiveDays;
    slides.push({
      key: "moved",
      theme: T.orange,
      ghost: "MOVE",
      body: (still) =>
        lines(
          still,
          <Kicker t={T.orange}>This {noun} you moved</Kicker>,
          <Serif size={64} weight="black" fit color={T.orange.fg} style={{ marginTop: 16 }}>
            {hm(tr.minutes)}
          </Serif>,
          <Copy size={24} bold color={T.orange.fg} style={{ marginTop: 12 }}>
            <CountUp value={tr.activeDays} duration={700} still={still} /> active day{tr.activeDays === 1 ? "" : "s"}
            {diff !== 0 ? <Copy size={16} bold color={T.orange.fg}>{`  ${diff > 0 ? `↑ ${diff}` : `↓ ${-diff}`} vs last ${noun}`}</Copy> : null}
          </Copy>,
          <Copy color={T.orange.muted} style={{ marginTop: 16, maxWidth: 300 }}>
            {tr.sessions} session{tr.sessions === 1 ? "" : "s"}
            {tr.kcal ? `, about ${nf(tr.kcal)} kcal burned in workouts` : ""}. {diff > 0 ? "More than before. Nice." : diff < 0 ? `A quieter ${noun}. It happens.` : "Steady as ever."}
          </Copy>,
        ),
    });
  }

  if (tr.types.length > 0) {
    const top = tr.types[0];
    slides.push({
      key: "top",
      theme: T.cream,
      ghost: "No1",
      body: (still) =>
        lines(
          still,
          <Kicker t={T.cream}>Your number one</Kicker>,
          <View style={{ marginTop: 16, flexDirection: "row", alignItems: "center", gap: 12 }}>
            <Text maxFontSizeMultiplier={1} style={{ fontSize: 48, lineHeight: 60 }}>
              {ICON[top.name] ?? "⚡"}
            </Text>
            <Serif size={56} weight="black" color={T.cream.accent}>
              {top.pct}%
            </Serif>
          </View>,
          <Serif size={36} color={T.cream.fg} style={{ marginTop: 4 }}>
            {top.name}
          </Serif>,
          <Copy color={T.cream.muted} style={{ marginTop: 8 }}>
            {hm(top.minutes)} of your training time.
          </Copy>,
          <View style={{ marginTop: 24, gap: 12 }}>
            {tr.types.map((x, k) => (
              <View key={x.name}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}>
                  {[`0${k + 1} · ${x.name}`, hm(x.minutes)].map((s, i) => (
                    <Text key={i} maxFontSizeMultiplier={1.15} numberOfLines={1} style={{ flexShrink: i ? 0 : 1, fontSize: 12, fontWeight: "700", letterSpacing: 0.6, textTransform: "uppercase", color: T.cream.fg }}>
                      {s}
                    </Text>
                  ))}
                </View>
                <GrowBar pct={x.pct} track={T.cream.ghost} fill={k === 0 ? T.cream.accent : T.cream.muted} still={still} />
              </View>
            ))}
          </View>,
        ),
    });
  }

  const longest = tr.longest;
  if (longest && longest.minutes >= 15) {
    slides.push({
      key: "longest",
      theme: T.forest,
      ghost: "LONG",
      body: (still) =>
        lines(
          still,
          <Kicker t={T.forest}>Your longest session</Kicker>,
          <Serif size={44} italic color={T.forest.accent} style={{ marginTop: 20 }}>
            {longest.name}
          </Serif>,
          <Serif size={72} weight="black" fit color={T.forest.fg} style={{ marginTop: 12 }}>
            {hm(longest.minutes)}
          </Serif>,
          <View style={{ marginTop: 20 }}>
            <Pill color={T.forest.fg}>{dayName(longest.date)}</Pill>
          </View>,
        ),
    });
  }

  const best = prs.best;
  if (prs.count > 0 && best) {
    slides.push({
      key: "prs",
      theme: T.yellow,
      ghost: "PR",
      body: (still) =>
        lines(
          still,
          <Kicker t={T.yellow}>New personal records</Kicker>,
          <Serif size={96} weight="black" color={T.yellow.fg} style={{ marginTop: 16 }}>
            <CountUp value={prs.count} duration={700} still={still} />
          </Serif>,
          <Serif size={30} color={T.yellow.fg} style={{ marginTop: 8 }}>
            {best.name}
          </Serif>,
          <View style={{ marginTop: 16 }}>
            <Pill color={T.yellow.fg} thick>
              {kg(best.weight)} kg × {best.reps} · {dayName(best.date)}
            </Pill>
          </View>,
        ),
    });
  }

  const rhythmBest = tr.bestRhythm;
  if (rhythmBest) {
    const year = range.period === "year";
    const word = year ? MONTHS[tr.rhythm.findIndex((x) => x.label === rhythmBest)] : DAYS[rhythmBest];
    const active = tr.grid.filter((g) => g.v >= 2).length;
    const cell = year ? 8 : 16;
    slides.push({
      key: "rhythm",
      theme: T.indigo,
      ghost: rhythmBest.toUpperCase(),
      body: (still) =>
        lines(
          still,
          <Kicker t={T.indigo}>Your rhythm</Kicker>,
          <Serif size={44} color={T.indigo.fg} style={{ marginTop: 16 }}>
            <Serif size={44} italic color={T.indigo.accent}>
              {word}
            </Serif>
            {"\n"}
            {year ? "was your biggest month." : "were for moving."}
          </Serif>,
          <View style={{ marginTop: 24 }}>
            <RhythmBars items={tr.rhythm.map((x) => ({ label: x.label, value: x.minutes }))} t={T.indigo} highlight={rhythmBest} still={still} />
          </View>,
          <View style={{ marginTop: 24, flexDirection: "row", alignItems: "baseline", gap: 8 }}>
            <Serif size={48} weight="black" color={T.indigo.fg}>
              {active}
            </Serif>
            <Copy size={14} color={T.indigo.fg}>
              active days
            </Copy>
          </View>,
          <View accessible accessibilityLabel={`${active} of ${tr.grid.length} days active`} style={{ marginTop: 12, flexDirection: "row", flexWrap: "wrap", gap: year ? 3 : 4 }}>
            {tr.grid.map((g) => (
              <View key={g.date} style={{ width: cell, height: cell, borderRadius: 3, backgroundColor: g.v >= 2 ? T.indigo.accent : g.v === 1 ? "rgba(241,239,255,0.35)" : "rgba(241,239,255,0.1)" }} />
            ))}
          </View>,
        ),
    });
  }

  if (food.daysLogged > 0) {
    const share = food.daysLogged / Math.max(1, tr.days);
    slides.push({
      key: "food",
      theme: T.teal,
      ghost: "EAT",
      body: (still) =>
        lines(
          still,
          <Kicker t={T.teal}>You logged food on</Kicker>,
          <Serif size={80} weight="black" fit color={T.teal.fg} style={{ marginTop: 16 }}>
            <CountUp value={food.daysLogged} duration={700} still={still} />
            <Serif size={30} color={T.teal.muted}>{` of ${tr.days} days`}</Serif>
          </Serif>,
          <Copy size={18} bold color={T.teal.fg} style={{ marginTop: 16 }}>
            {food.meals} meals{food.skipped ? `, ${food.skipped} skipped on purpose` : ""}.
          </Copy>,
          food.avgKcal != null && (
            <Copy color={T.teal.muted} style={{ marginTop: 8 }}>
              About {nf(food.avgKcal)} kcal and {food.avgProtein} g protein a day.
            </Copy>
          ),
          <Copy color={T.teal.accent} style={{ marginTop: 20 }}>
            {share >= 0.85 ? "You barely missed a day." : share >= 0.5 ? "More often than not. Good habit forming." : "A start. Every logged meal helps."}
          </Copy>,
        ),
    });
  }

  const goTo = food.goTo;
  if (goTo) {
    slides.push({
      key: "goto",
      theme: T.cream,
      ghost: `${goTo.count}×`,
      body: (still) =>
        lines(
          still,
          <Kicker t={T.cream}>Your go-to meal</Kicker>,
          <Serif size={46} weight="black" italic color={T.cream.fg} style={{ marginTop: 20 }}>
            {goTo.name}
          </Serif>,
          <View style={{ marginTop: 16, flexDirection: "row", alignItems: "baseline", gap: 8 }}>
            <Serif size={80} weight="black" color={T.cream.accent}>
              {goTo.count}
            </Serif>
            <Serif size={24} italic color={T.cream.fg}>
              times
            </Serif>
          </View>,
          food.biggest && (
            <Copy color={T.cream.muted} style={{ marginTop: 20, maxWidth: 300 }}>
              Biggest meal: {food.biggest.name}, {nf(food.biggest.kcal)} kcal on {dayName(food.biggest.date)}.
            </Copy>
          ),
        ),
    });
  }

  const h = sleep.avgHours;
  if (h != null) {
    slides.push({
      key: "sleep",
      theme: T.night,
      ghost: "ZZZ",
      body: (still) =>
        lines(
          still,
          <Kicker t={T.night}>Your nights</Kicker>,
          <Serif size={80} weight="black" color={T.night.fg} style={{ marginTop: 16 }}>
            {h}
            <Serif size={30} color={T.night.fg}>
              {" "}
              h
            </Serif>
          </Serif>,
          <Copy size={18} bold color={T.night.fg} style={{ marginTop: 8 }}>
            a night, on average
          </Copy>,
          sleep.avgScore != null && (
            <Copy color={T.night.muted} style={{ marginTop: 12 }}>
              Average sleep score {sleep.avgScore}.{sleep.best ? ` Best night: ${dayName(sleep.best.date)}, score ${sleep.best.score}.` : ""}
            </Copy>
          ),
          <Copy color={T.night.accent} style={{ marginTop: 20 }}>
            {h >= 7.5 ? "Well rested." : h >= 7 ? "Solid sleep." : h >= 6.5 ? "A little short. Half an hour earlier would help." : "Short nights. Earlier bedtimes would help everything else."}
            {sleep.prevAvgHours != null && Math.abs(h - sleep.prevAvgHours) >= 0.2
              ? ` ${h > sleep.prevAvgHours ? "Up" : "Down"} ${Math.abs(Math.round((h - sleep.prevAvgHours) * 60))} min on last ${noun}.`
              : ""}
          </Copy>,
        ),
    });
  }

  if (steps.total > 0) {
    slides.push({
      key: "steps",
      theme: T.lime,
      ghost: "STEP",
      body: (still) =>
        lines(
          still,
          <Kicker t={T.lime}>You walked</Kicker>,
          <Serif size={64} weight="black" fit color={T.lime.fg} style={{ marginTop: 16 }}>
            <CountUp value={steps.total} duration={900} still={still} />
          </Serif>,
          <Copy size={20} bold color={T.lime.fg} style={{ marginTop: 8 }}>
            steps
          </Copy>,
          steps.avgPerDay != null && (
            <Copy color={T.lime.muted} style={{ marginTop: 16 }}>
              About {nf(steps.avgPerDay)} a day.{steps.best ? ` Best day: ${dayName(steps.best.date)}, ${nf(steps.best.steps)}.` : ""}
            </Copy>
          ),
        ),
    });
  }

  const c = weight.change;
  if (c != null) {
    slides.push({
      key: "weight",
      theme: T.ink,
      ghost: "KG",
      body: (still) =>
        lines(
          still,
          <Kicker t={T.ink}>Your weight</Kicker>,
          <Serif size={80} weight="black" fit color={T.ink.accent} style={{ marginTop: 16 }}>
            {c > 0 ? "+" : c < 0 ? "−" : ""}
            {Math.abs(c)}
            <Serif size={30} color={T.ink.accent}>
              {" "}
              kg
            </Serif>
          </Serif>,
          <Copy color={T.ink.muted} style={{ marginTop: 12 }}>
            From {weight.start} kg to {weight.end} kg this {noun}.
          </Copy>,
        ),
    });
  }

  return [...slides, ...(r.extras ?? []).map(trendSlide)];
}

/** A trend slide: the same card the share image is made from. */
function trendSlide(c: ShareCard): Slide {
  const p = SHARE_PALETTES[isSharePalette(c.palette) ? c.palette : "carbon"];
  const light = ["citron", "paper", "ember", "sun"].includes(c.palette);
  const t: Theme = { bg: p.bg, fg: p.fg, muted: p.muted, accent: p.accent, ghost: p.tile, light };
  return {
    key: c.id,
    theme: t,
    ghost: "",
    body: (still) =>
      lines(
        still,
        <Kicker t={t}>{c.eyebrow}</Kicker>,
        c.hero ? (
          <View style={{ marginTop: 16 }}>
            <Serif size={64} weight="black" fit color={t.fg}>
              {c.hero.value}
              {c.hero.unit ? (
                <Serif size={30} color={t.accent}>
                  {` ${c.hero.unit}`}
                </Serif>
              ) : null}
            </Serif>
            <Copy size={18} bold color={t.fg} style={{ marginTop: 4 }}>
              {c.hero.label}
            </Copy>
          </View>
        ) : (
          <Serif size={40} color={t.fg} style={{ marginTop: 16 }}>
            {c.title}
          </Serif>
        ),
        c.bars && (
          <View style={{ marginTop: 24, gap: 12 }}>
            <Copy size={12} bold color={t.muted}>
              {c.barsLabel}
            </Copy>
            <TrendBars items={c.bars} t={t} still={still} />
          </View>
        ),
        c.list && (
          <View style={{ marginTop: 20 }}>
            {c.list.map((x, k) => (
              <View key={k} style={{ flexDirection: "row", alignItems: "baseline", gap: 12, borderBottomWidth: 1, borderBottomColor: `${t.fg}22`, paddingVertical: 9 }}>
                <Text maxFontSizeMultiplier={1.15} numberOfLines={1} style={{ flex: 1, fontSize: 15, color: t.fg }}>
                  {x.label}
                </Text>
                <Text maxFontSizeMultiplier={1.15} style={{ fontSize: 15, fontWeight: "700", color: t.accent }}>
                  {x.value}
                </Text>
              </View>
            ))}
          </View>
        ),
        c.stats.length > 0 && (
          <View style={{ marginTop: 24, flexDirection: "row", flexWrap: "wrap", columnGap: 32, rowGap: 12 }}>
            {c.stats.map((x, k) => (
              <View key={k} accessible>
                <Serif size={28} weight="black" color={t.fg}>
                  {x.value}
                </Serif>
                <Copy size={13} color={t.muted}>
                  {x.label}
                </Copy>
              </View>
            ))}
          </View>
        ),
        c.line && (
          <Copy color={t.muted} style={{ marginTop: 20, maxWidth: 310 }}>
            {c.line}
          </Copy>
        ),
      ),
  };
}

/** The three numbers on the last slide. */
export function topNumbers(r: RecapResponse): { v: string; l: string }[] {
  return [
    r.training.activeDays ? { v: `${r.training.activeDays}`, l: "active days" } : null,
    r.training.minutes ? { v: hm(r.training.minutes), l: "moving" } : null,
    r.food.daysLogged ? { v: `${r.food.daysLogged}`, l: "days of food logged" } : null,
    r.sleep.avgHours != null ? { v: `${r.sleep.avgHours} h`, l: "sleep a night" } : null,
    r.steps.total ? { v: nf(r.steps.total), l: "steps" } : null,
  ]
    .filter((x): x is { v: string; l: string } => !!x)
    .slice(0, 3);
}
