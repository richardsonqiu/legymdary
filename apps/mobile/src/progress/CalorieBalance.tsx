import { formatShort, type Balance, type BalanceOverview, type Period } from "@legymdary/shared";
import { useState } from "react";
import { Pressable, View, type GestureResponderEvent } from "react-native";
import { useTheme } from "../theme";
import { Card, Icon, SubTabs, Text, useTones, type IconName } from "../ui";
import { useChartColors } from "./chartColors";

const fmt = (n: number) => Math.round(Math.abs(n)).toLocaleString("en-US");
const signed = (n: number, d = 0) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${Math.abs(n).toFixed(d)}`;
const PERIODS: { value: Period; label: string }[] = [
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
  { value: "year", label: "Year" },
];

/** Deficit or surplus over a week, month or year; vs target; and logs vs the scale (web CalorieBalance). */
export function CalorieBalance({ data }: { data: BalanceOverview }) {
  const t = useTheme();
  const tones = useTones();
  const c = useChartColors();
  const [period, setPeriod] = useState<Period>("week");
  const [why, setWhy] = useState(false);
  const { direction, planDaily } = data;
  const b = data.byPeriod[period];
  const deficit = b.balance < 0;
  const good = direction === "gain" ? b.balance > 0 : direction === "lose" ? deficit : Math.abs(b.avgDaily ?? 0) < 150;
  const tone = good ? c.emerald : c.amber;
  const verdict = data.verdicts[period];
  const agrees = verdict?.startsWith("Your scale agrees");
  const kgMax = Math.max(0.1, Math.abs(b.estimateKg ?? 0), Math.abs(b.scale?.change ?? 0));
  const targetGood = b.vsTarget != null && (direction === "gain" ? b.vsTarget >= 0 : b.vsTarget <= 0);
  const panel = { borderWidth: 1, borderColor: c.panelBorder, backgroundColor: c.panel } as const;

  return (
    <Card style={{ gap: 16 }}>
      <SubTabs tabs={PERIODS} value={period} onChange={setPeriod} />
      {b.counted === 0 ? (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 8 }}>
          <Icon name="pencil" size={20} color={t.muted} />
          <Text style={{ flex: 1, fontSize: 14, color: t.muted }}>Log full days of food to see your balance.</Text>
        </View>
      ) : (
        <>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }} accessible accessibilityLabel={`${fmt(b.balance)} kcal ${deficit ? "deficit" : "surplus"}`}>
            <View style={{ width: 48, height: 48, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: good ? c.emeraldSoft : c.amberSoft }}>
              <Icon name={deficit ? "arrowDown" : "arrowUp"} size={24} color={tone} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 30, lineHeight: 34, fontWeight: "600", fontVariant: ["tabular-nums"], color: tone }}>
                {fmt(b.balance)}
                <Text style={{ fontSize: 16, fontWeight: "500", color: tone }}> kcal {deficit ? "deficit" : "surplus"}</Text>
              </Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 12, marginTop: 4 }}>
                {b.avgDaily != null ? <Text style={{ fontSize: 12, color: t.muted }}>{fmt(b.avgDaily)}/day</Text> : null}
                {planDaily != null && planDaily !== 0 ? (
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }} accessible accessibilityLabel={`Plan ${fmt(planDaily)} kcal a day`}>
                    <Icon name="target" size={14} color={t.muted} />
                    <Text style={{ fontSize: 12, color: t.muted }}>plan {fmt(planDaily)}/day</Text>
                  </View>
                ) : null}
              </View>
            </View>
          </View>

          <View>
            <View style={{ height: 6, borderRadius: 3, overflow: "hidden", backgroundColor: tones.track }}>
              <View style={{ height: 6, borderRadius: 3, width: `${(b.counted / b.days) * 100}%`, backgroundColor: t.muted }} />
            </View>
            <Text style={{ fontSize: 11, color: t.muted2, marginTop: 4 }}>
              {b.counted}/{b.days} days logged
            </Text>
          </View>

          <View style={{ flexDirection: "row", gap: 8 }}>
            <Chip icon="food" color={c.sky} value={fmt(b.eaten)} label="eaten" />
            <Chip icon="flame" color={c.orange} value={fmt(b.burned)} label={b.estimatedBurn ? "burned*" : "burned"} />
            <Chip
              icon="target"
              color={b.vsTarget == null ? t.muted2 : targetGood ? c.emerald : c.amber}
              value={b.vsTarget != null ? `${b.vsTarget > 0 ? "+" : b.vsTarget < 0 ? "−" : ""}${fmt(b.vsTarget)}` : "–"}
              label={b.vsTarget == null ? "vs target" : b.vsTarget <= 0 ? "under target" : "over target"}
            />
          </View>

          <Bars key={period} balance={b} gain={direction === "gain"} />

          <View style={[panel, { borderRadius: 16, padding: 12, gap: 8 }]}>
            <KgRow icon="food" label="Logs" value={b.estimateKg} max={kgMax} />
            <KgRow icon="scale" label="Scale" value={b.scale?.change ?? null} max={kgMax} />
            {verdict ? (
              <Pressable
                accessibilityRole={agrees ? "text" : "button"}
                accessibilityState={agrees ? undefined : { expanded: why }}
                disabled={agrees}
                onPress={() => setWhy((v) => !v)}
                style={{ flexDirection: "row", alignItems: "center", gap: 8, minHeight: 32 }}
              >
                <Icon name={agrees ? "check" : "info"} size={16} color={agrees ? c.emerald : c.amber} />
                <Text style={{ flex: 1, fontSize: 12, fontWeight: "500", color: agrees ? c.emerald : c.amber }}>
                  {agrees ? "Scale matches your logs" : (b.scale?.change ?? 0) > (b.estimateKg ?? 0) ? "Scale is behind your logs" : "Scale is ahead of your logs"}
                </Text>
                {!agrees ? <Text style={{ fontSize: 12, color: t.muted2 }}>{why ? "hide" : "why?"}</Text> : null}
              </Pressable>
            ) : null}
            {why && verdict && !agrees ? <Text style={{ fontSize: 12, lineHeight: 17, color: t.muted }}>{verdict}</Text> : null}
          </View>

          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <Icon name="info" size={14} color={t.muted2} />
            <Text style={{ flex: 1, fontSize: 11, color: t.muted2 }}>
              Full-log days only · 7,700 kcal is about 1 kg{b.estimatedBurn ? " · *estimated burn without a watch" : ""}
            </Text>
          </View>
        </>
      )}
    </Card>
  );
}

/** One bar a day (a month for Year): below the line = deficit, above = surplus. Touch to read one. */
function Bars({ balance: b, gain }: { balance: Balance; gain: boolean }) {
  const t = useTheme();
  const c = useChartColors();
  const tones = useTones();
  const [width, setWidth] = useState(0);
  const [pick, setPick] = useState<number | null>(null);
  const max = Math.max(1, ...b.bars.map((x) => Math.abs(x.value ?? 0)));
  const picked = pick != null ? b.bars[pick] : null;
  const when = (date: string) => (b.period === "year" ? new Date(`${date}T00:00:00`).toLocaleDateString("en-US", { month: "short", year: "numeric" }) : formatShort(date));
  const touch = (e: GestureResponderEvent) => {
    if (width) setPick(Math.max(0, Math.min(b.bars.length - 1, Math.floor((e.nativeEvent.locationX / width) * b.bars.length))));
  };
  const logged = b.bars.filter((x) => x.value != null).length;

  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`Daily balance chart, ${logged} of ${b.bars.length} ${b.period === "year" ? "months" : "days"} logged`}>
      <Text style={{ fontSize: 11, color: t.muted2, textAlign: "right", height: 15 }}>
        {picked ? `${when(picked.date)}: ${picked.value == null ? "not logged" : `${signed(picked.value)} kcal${b.period === "year" ? " a day" : ""}`}` : ""}
      </Text>
      <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ height: 80 }}>
        <View style={{ position: "absolute", left: 0, right: 0, top: 40, height: 1, backgroundColor: t.controlBorder }} />
        <View style={{ flexDirection: "row", height: 80, gap: 2 }}>
          {b.bars.map((x) => {
            const h = x.value == null ? 0 : (Math.abs(x.value) / max) * 40;
            const ok = x.value != null && (gain ? x.value > 0 : x.value < 0);
            return (
              <View key={x.date} style={{ flex: 1 }}>
                {x.value == null ? (
                  <View style={{ position: "absolute", top: 38, alignSelf: "center", width: 4, height: 4, borderRadius: 2, backgroundColor: tones.track }} />
                ) : (
                  <View style={{ position: "absolute", left: 0, right: 0, borderRadius: 2, height: h, top: x.value < 0 ? 40 : 40 - h, backgroundColor: ok ? c.emeraldBar : c.amberBar }} />
                )}
              </View>
            );
          })}
        </View>
        <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }} onStartShouldSetResponder={() => true} onResponderGrant={touch} onResponderMove={touch} onResponderRelease={() => setPick(null)} onResponderTerminate={() => setPick(null)} />
      </View>
      {b.period !== "month" ? (
        <View style={{ flexDirection: "row", gap: 2, marginTop: 4 }}>
          {b.bars.map((x, i) => (
            // Every other month on Year; each label may spill into its hidden neighbours.
            <View key={x.date} style={{ flex: 1, alignItems: "center" }}>
              <Text maxFontSizeMultiplier={1} numberOfLines={1} style={{ width: 28, textAlign: "center", fontSize: 10, color: t.muted2, opacity: b.period === "year" && i % 2 === 1 ? 0 : 1 }}>
                {x.label}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

function Chip({ icon, color, value, label }: { icon: IconName; color: string; value: string; label: string }) {
  const t = useTheme();
  const c = useChartColors();
  return (
    <View accessible style={{ flex: 1, borderRadius: 12, borderWidth: 1, borderColor: c.panelBorder, backgroundColor: c.panel, paddingHorizontal: 10, paddingVertical: 8 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        <Icon name={icon} size={16} color={color} />
        <Text numberOfLines={1} adjustsFontSizeToFit style={{ flex: 1, fontSize: 14, fontWeight: "600", fontVariant: ["tabular-nums"] }}>
          {value}
        </Text>
      </View>
      <Text style={{ fontSize: 11, color: t.muted2, marginTop: 2 }}>{label}</Text>
    </View>
  );
}

/** A signed kg bar from the centre: left = lost, right = gained. */
function KgRow({ icon, label, value, max }: { icon: IconName; label: string; value: number | null; max: number }) {
  const t = useTheme();
  const c = useChartColors();
  const tones = useTones();
  const pct = value == null ? 0 : (Math.abs(value) / max) * 50;
  return (
    <View accessible accessibilityLabel={`${label}: ${value != null ? `${signed(value, 1)} kilograms` : "no estimate"}`} style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
      <View style={{ width: 62, flexDirection: "row", alignItems: "center", gap: 6 }}>
        <Icon name={icon} size={16} color={t.muted} />
        <Text style={{ fontSize: 12, color: t.muted }}>{label}</Text>
      </View>
      <View style={{ flex: 1, height: 10, borderRadius: 5, backgroundColor: tones.track }}>
        {value != null ? (
          <View style={{ position: "absolute", top: 0, bottom: 0, borderRadius: 5, width: `${pct}%`, ...(value <= 0 ? { right: "50%" } : { left: "50%" }), backgroundColor: value <= 0 ? c.sky : c.violet }} />
        ) : null}
        <View style={{ position: "absolute", top: 0, bottom: 0, left: "50%", width: 1, backgroundColor: t.controlBorder }} />
      </View>
      <Text style={{ width: 64, textAlign: "right", fontSize: 12, fontWeight: "600", fontVariant: ["tabular-nums"] }}>{value != null ? `${signed(value, 1)} kg` : "–"}</Text>
    </View>
  );
}
