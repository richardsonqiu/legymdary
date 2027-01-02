import { BANDS, fmtClock, formatShort, type Band, type RegularityDto, type TimedMealDto } from "@legymdary/shared";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, View } from "react-native";
import Svg, { Circle, Path, Text as SvgText } from "react-native-svg";
import { useMealRhythm } from "../api/progress";
import { useTheme } from "../theme";
import { Card, Fold, Icon, Segmented, StaleBanner, Text, useTones } from "../ui";
import { useBandDot } from "./QualityParts";

const hm = (min: number) => {
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  return m ? `${h} h ${m} min` : `${h} h`;
};

/** Meal timing (24 h dial + regularity) and meal quality through the day or week, from /api/v1/meals/rhythm. */
export function MealRhythm({ date }: { date: string }) {
  const q = useMealRhythm(date);
  const [view, setView] = useState<"day" | "week">("day");
  const [showReg, setShowReg] = useState(false);
  const t = useTheme();
  const d = q.data;
  // An older server answers 404: show the diary without this card, like the web does when there is no data.
  if (!d) return null;
  // Nothing timed in the last two weeks: nothing to show yet.
  if (!d.day.length && !d.week.length && !d.regularity.days) return null;
  const reg = d.regularity;
  const day = d.day.filter((m) => m.calories >= 15).sort((a, b) => a.minutes - b.minutes);
  const rated = d.week.filter((m) => m.band);
  const good = rated.filter((m) => m.band !== "fair" && m.band !== "limited").length;
  return (
    <View style={{ gap: 8 }}>
      <Fold title="Meal timing" summary={[day.length ? `${day.length} ${day.length === 1 ? "meal" : "meals"}, ${day.length > 1 ? `${fmtClock(day[0].minutes)} to ${fmtClock(day[day.length - 1].minutes)}` : `at ${fmtClock(day[0].minutes)}`}` : "No meals timed yet", reg.calibrating ? null : reg.label].filter(Boolean).join(" · ")}>
        <StaleBanner error={q.hasData ? q.error : null} onRetry={() => void q.refresh()} />
        <Card style={{ gap: 14 }}>
          <MealClock meals={day} usual={reg.calibrating || reg.firstAvg == null || reg.lastAvg == null ? null : [reg.firstAvg, reg.lastAvg]} />
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: showReg }}
            accessibilityLabel="Meal regularity"
            onPress={() => setShowReg((v) => !v)}
            style={{ flexDirection: "row", alignItems: "center", gap: 12, minHeight: 44 }}
          >
            <View style={{ width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: t.accent }}>
              <Icon name="food" size={20} color={t.onAccent} />
            </View>
            <View style={{ flex: 1 }}>
              <Text variant="label">Meal regularity</Text>
              <Text variant="caption" tone="muted">
                {reg.calibrating ? `Learning your rhythm · ${reg.days} of ${reg.needed} days` : `${reg.label} · ${reg.score}/100`}
              </Text>
            </View>
            <Icon name={showReg ? "chevronUp" : "chevronDown"} size={18} color={t.muted2} />
          </Pressable>
          {!reg.calibrating && !showReg && reg.actions[0] ? (
            <Text variant="body" tone="muted">
              {reg.actions[0]}
            </Text>
          ) : null}
          {showReg ? <Regularity reg={reg} /> : null}
        </Card>
      </Fold>

      <Fold title="Meal quality" summary={rated.length ? `${good} of ${rated.length} rated well, last 7 days` : "Rated as you log"}>
        <Segmented value={view} onChange={setView} options={[{ value: "day", label: "Day" }, { value: "week", label: "Week" }]} />
        <Card style={{ paddingVertical: 8 }}>
          <QualityLanes view={view} date={date} day={day} week={d.week} />
        </Card>
      </Fold>
    </View>
  );
}

function Regularity({ reg }: { reg: RegularityDto }) {
  const t = useTheme();
  const tones = useTones();
  const box = { gap: 12, borderRadius: 16, padding: 12, backgroundColor: t.dark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.04)" } as const;
  if (reg.calibrating) {
    return (
      <View style={box}>
        <View style={{ flexDirection: "row", gap: 6 }} accessible accessibilityLabel={`${reg.days} of ${reg.needed} days`}>
          {Array.from({ length: reg.needed }, (_, i) => (
            <View key={i} style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: i < reg.days ? tones.good : tones.track }} />
          ))}
        </View>
        <Text variant="body">
          Log at least 2 meals a day, at the time you eat them. {reg.needed - reg.days === 1 ? "1 more day" : `${reg.needed - reg.days} more days`} and you&apos;ll see how steady your meal times are, with tips.
        </Text>
        {reg.excluded > 0 ? (
          <Text variant="caption" tone="muted">
            {reg.excluded} older {reg.excluded === 1 ? "meal has" : "meals have"} no eating time, so {reg.excluded === 1 ? "it doesn't" : "they don't"} count. Set the time on a meal&apos;s page.
          </Text>
        ) : null}
      </View>
    );
  }
  const v = reg.verdicts;
  if (!v || reg.firstAvg == null || reg.lastAvg == null || !reg.firstRange || !reg.lastRange || reg.windowAvg == null) return null;
  return (
    <View style={box}>
      <VerdictRow label="First meal" value={`around ${fmtClock(reg.firstAvg)}`} sub={`Most days ${fmtClock(reg.firstRange[0])} to ${fmtClock(reg.firstRange[1])}`} verdict={v.first} />
      <VerdictRow label="Last meal" value={`around ${fmtClock(reg.lastAvg)}`} sub={`Most days ${fmtClock(reg.lastRange[0])} to ${fmtClock(reg.lastRange[1])}`} verdict={v.last} />
      <VerdictRow label="Eating window" value={hm(reg.windowAvg)} sub="First to last meal, a typical day" verdict={v.window} />
      <VerdictRow label="Late meals" value={`${reg.lateDays} of ${reg.days} days`} sub="Last meal at 21:00 or later" verdict={v.late} />
      {reg.sleep ? (
        <VerdictRow
          label="Sleep after late meals"
          value={`${reg.sleep.lateAvg} vs ${reg.sleep.otherAvg}`}
          sub={`Sleep score, ${reg.sleep.lateNights} late vs ${reg.sleep.otherNights} other nights`}
          verdict={reg.sleep.otherAvg - reg.sleep.lateAvg >= 4 ? { tone: "watch", word: "Worse" } : { tone: "good", word: "No clear effect" }}
        />
      ) : null}
      <View style={{ gap: 6, borderTopWidth: 1, borderTopColor: t.border, paddingTop: 12 }}>
        <Text variant="caption" style={{ fontWeight: "600", textTransform: "uppercase", letterSpacing: 0.6, color: t.muted2 }}>
          Try this
        </Text>
        {reg.actions.map((a) => (
          <Text key={a} variant="body">
            {a}
          </Text>
        ))}
      </View>
      <Text variant="caption" tone="muted">
        Last {reg.days} finished days with 2+ meals. Regular meal times keep your body clock steady: more even energy and easier sleep.
        {reg.excluded > 0 ? ` ${reg.excluded} meals without an eating time aren't counted.` : ""}
      </Text>
    </View>
  );
}

function VerdictRow({ label, value, sub, verdict }: { label: string; value: string; sub: string; verdict: { tone: "good" | "ok" | "watch"; word: string } }) {
  const t = useTheme();
  const tones = useTones();
  const color = verdict.tone === "good" ? tones.good : verdict.tone === "watch" ? tones.warn : t.muted;
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 12 }} accessible accessibilityLabel={`${label}, ${value}, ${verdict.word}. ${sub}`}>
      <View style={{ flex: 1 }}>
        <Text variant="body">{label}</Text>
        <Text variant="caption" tone="muted">
          {sub}
        </Text>
      </View>
      <View style={{ alignItems: "flex-end", flexShrink: 0 }}>
        <Text variant="number">{value}</Text>
        <Text variant="caption" style={{ color, fontWeight: "700" }}>
          {verdict.word}
        </Text>
      </View>
    </View>
  );
}

/** 24 h dial: midnight at the top, meals as dots, the eating window as an arc. */
function MealClock({ meals, usual }: { meals: TimedMealDto[]; usual: [number, number] | null }) {
  const t = useTheme();
  const tones = useTones();
  const S = 260;
  const c = S / 2;
  const R = 96;
  const pt = (min: number, r: number) => {
    const a = (min / 1440) * 2 * Math.PI - Math.PI / 2;
    return [c + r * Math.cos(a), c + r * Math.sin(a)] as const;
  };
  const arc = (from: number, to: number, r: number) => {
    const [x1, y1] = pt(from, r);
    const [x2, y2] = pt(to, r);
    const large = (to - from + 1440) % 1440 > 720 ? 1 : 0;
    return `M ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2}`;
  };
  const first = meals[0]?.minutes;
  const last = meals[meals.length - 1]?.minutes;
  const window = meals.length >= 2 ? last - first : null;
  const fill = (b: Band | null) => (b === "limited" ? tones.warn : b === "fair" ? t.muted : tones.good);
  const label =
    meals.length === 0
      ? "No meals with a time on this day"
      : `${meals.length} ${meals.length === 1 ? "meal" : "meals"}: ${meals.map((m) => `${m.name} at ${fmtClock(m.minutes)}`).join(", ")}`;

  return (
    <View style={{ alignSelf: "center", width: S, maxWidth: "100%", aspectRatio: 1 }} accessible accessibilityRole="image" accessibilityLabel={label}>
      <Svg width="100%" height="100%" viewBox={`0 0 ${S} ${S}`}>
        {Array.from({ length: 24 }, (_, h) => {
          const lab = h % 3 === 0;
          const [x, y] = pt(h * 60, lab ? 120 : 118);
          return lab ? (
            <SvgText key={h} x={x} y={y + 4} fontSize={11} fill={t.muted} textAnchor="middle">
              {String(h).padStart(2, "0")}
            </SvgText>
          ) : (
            <Circle key={h} cx={x} cy={y} r={1.6} fill={t.muted2} />
          );
        })}
        <Circle cx={c} cy={c} r={R} fill="none" stroke={tones.track} strokeWidth={14} opacity={0.6} />
        {/* night 22:00 to 06:00 */}
        <Path d={arc(22 * 60, 6 * 60, R)} fill="none" stroke={tones.track} strokeWidth={14} strokeLinecap="round" />
        {usual ? <Path d={arc(usual[0], usual[1], R - 16)} fill="none" stroke={t.muted} strokeWidth={3} strokeDasharray="2 5" strokeLinecap="round" /> : null}
        {window != null && window > 0 ? <Path d={arc(first, last, R)} fill="none" stroke={tones.good} opacity={0.45} strokeWidth={14} strokeLinecap="round" /> : null}
        {meals.map((m) => {
          const [x, y] = pt(m.minutes, R);
          return <Circle key={m.id} cx={x} cy={y} r={Math.max(5, Math.min(9, 4 + m.calories / 150))} fill={fill(m.band)} stroke={t.card} strokeWidth={2.5} />;
        })}
      </Svg>
      <View pointerEvents="none" style={{ position: "absolute", top: 0, bottom: 0, left: 0, right: 0, alignItems: "center", justifyContent: "center" }}>
        {meals.length ? (
          <>
            <Text variant="display">{meals.length}</Text>
            <Text variant="caption" tone="muted">
              {meals.length === 1 ? "meal" : "meals"}
            </Text>
            {meals.length === 1 ? (
              <Text variant="caption" tone="muted">
                at {fmtClock(meals[0].minutes)}
              </Text>
            ) : window != null && window >= 60 ? (
              <Text variant="caption" tone="muted">
                {hm(window)} window
              </Text>
            ) : window != null ? (
              <Text variant="caption" tone="muted">
                around {fmtClock(meals[0].minutes)}
              </Text>
            ) : null}
          </>
        ) : (
          <Text variant="caption" tone="muted" style={{ maxWidth: 140, textAlign: "center" }}>
            Log a meal to see your timing
          </Text>
        )}
      </View>
    </View>
  );
}

const LANES = [...BANDS].reverse();

function QualityLanes({ view, date, day, week }: { view: "day" | "week"; date: string; day: TimedMealDto[]; week: TimedMealDto[] }) {
  const router = useRouter();
  const t = useTheme();
  const dot = useBandDot();
  const cols =
    view === "week"
      ? Array.from({ length: 7 }, (_, i) => {
          const d = new Date(`${date}T12:00:00Z`);
          d.setUTCDate(d.getUTCDate() - (6 - i));
          return d.toISOString().slice(0, 10);
        })
      : [];
  const list = view === "day" ? day : week;
  const rated = list.filter((m) => m.band);
  return (
    <View style={{ paddingHorizontal: 4 }}>
      {LANES.map((b) => (
        <View key={b.key} style={{ flexDirection: "row", alignItems: "center", height: 44, borderBottomWidth: 1, borderBottomColor: t.border }}>
          <View style={{ flex: 1, height: 44, marginRight: 12 }}>
            {view === "day"
              ? day
                  .filter((m) => m.band === b.key)
                  .map((m) => (
                    <Pressable
                      key={m.id}
                      accessibilityRole="button"
                      accessibilityLabel={`${m.name}, ${fmtClock(m.minutes)}`}
                      hitSlop={14}
                      onPress={() => router.push({ pathname: "/food/meal/[id]", params: { id: String(m.id) } })}
                      style={{ position: "absolute", top: 15, left: `${(m.minutes / 1440) * 100}%`, marginLeft: -7, width: 14, height: 14, borderRadius: 7, backgroundColor: dot(b.key) }}
                    />
                  ))
              : cols.map((cd, i) => {
                  const n = week.filter((m) => m.date === cd && m.band === b.key);
                  return n.length ? (
                    <View
                      key={cd}
                      accessible
                      accessibilityLabel={n.map((m) => m.name).join(", ")}
                      style={{ position: "absolute", top: 12, left: `${((i + 0.5) / 7) * 100}%`, marginLeft: -10, minWidth: 20, height: 20, borderRadius: 10, alignItems: "center", justifyContent: "center", paddingHorizontal: 4, backgroundColor: dot(b.key) }}
                    >
                      {n.length > 1 ? (
                        <Text variant="caption" style={{ color: t.onAccent, fontWeight: "700", fontSize: 10 }}>
                          {n.length}
                        </Text>
                      ) : null}
                    </View>
                  ) : null;
                })}
          </View>
          <Text variant="caption" tone="muted" numberOfLines={1} style={{ width: 88, textAlign: "right" }}>
            {b.label}
          </Text>
        </View>
      ))}
      <View style={{ height: 18, marginTop: 6, marginRight: 100 }}>
        {view === "day"
          ? [0, 6, 12, 18].map((h) => (
              <Text key={h} variant="caption" tone="muted" style={{ position: "absolute", left: `${(h / 24) * 100}%`, fontSize: 10 }}>
                {String(h).padStart(2, "0")}
              </Text>
            ))
          : cols.map((cd, i) => (
              <Text key={cd} variant="caption" tone="muted" style={{ position: "absolute", left: `${(i / 7) * 100}%`, width: `${100 / 7}%`, textAlign: "center", fontSize: 10, fontWeight: cd === date ? "700" : "400" }}>
                {new Date(`${cd}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" }).slice(0, 2)}
              </Text>
            ))}
      </View>
      {rated.length === 0 ? (
        <Text variant="caption" tone="muted" style={{ textAlign: "center", paddingVertical: 6 }}>
          {view === "day" ? "No rated meals on this day yet." : `No rated meals since ${formatShort(cols[0] ?? date)}.`}
        </Text>
      ) : null}
    </View>
  );
}
