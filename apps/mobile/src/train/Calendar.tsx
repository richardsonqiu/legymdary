import { addDaysStr, formatPretty, isActiveDay, isLoggedDay, startOfWeekStr, type ConsistencyDay } from "@legymdary/shared";
import { useRef, useState, type ComponentRef } from "react";
import { ScrollView, View } from "react-native";
import { useTheme } from "../theme";
import { Card, IconButton, SubTabs, Text } from "../ui";

/** The web's consistency calendar (components/consistency): top half exercise, bottom half food. */
type Span = "week" | "month" | "year";
type Layer = "both" | "exercise" | "food";

const EX = ["", "#065f46", "#059669", "#10b981", "#6ee7b7"];
const FOOD = ["", "#075985", "#0ea5e9"];
const LETTERS = ["M", "T", "W", "T", "F", "S", "S"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const exLevel = (d?: ConsistencyDay) => {
  if (!isActiveDay(d)) return 0;
  const score = d!.sets + d!.garminMin / 6;
  return score >= 25 ? 4 : score >= 15 ? 3 : score >= 8 ? 2 : 1;
};
const foodLevel = (d?: ConsistencyDay) => (!isLoggedDay(d) ? 0 : d!.meals >= 3 ? 2 : 1);

function Cell({ d, layer, future, today, size, radius, children }: { d?: ConsistencyDay; layer: Layer; future: boolean; today?: boolean; size: number | "fill"; radius: number; children?: React.ReactNode }) {
  const t = useTheme();
  const empty = t.dark ? "rgba(45,45,43,0.7)" : "rgba(228,228,222,0.8)";
  const ex = EX[exLevel(d)] || empty;
  const food = FOOD[foodLevel(d)] || empty;
  const box = size === "fill" ? { width: "100%" as const, aspectRatio: 1 } : { width: size, height: size };
  return (
    <View style={{ ...box, borderRadius: radius, overflow: "hidden", borderWidth: today ? 2 : 0, borderColor: t.text }}>
      {future ? (
        <View style={{ flex: 1, backgroundColor: t.dark ? "rgba(34,34,33,0.5)" : "rgba(255,255,255,0.5)" }} />
      ) : layer === "both" ? (
        <>
          <View style={{ flex: 1, backgroundColor: ex }} />
          <View style={{ flex: 1, backgroundColor: food, borderTopWidth: 1, borderTopColor: "rgba(25,25,25,0.3)" }} />
        </>
      ) : (
        <View style={{ flex: 1, backgroundColor: layer === "exercise" ? ex : food }} />
      )}
      {children ? <View style={{ position: "absolute", top: 2, left: 5 }}>{children}</View> : null}
    </View>
  );
}

const label = (date: string, d?: ConsistencyDay) =>
  `${formatPretty(date)}: ${d ? [d.sets ? `${d.sets} sets` : "", d.garmin ? `${d.garmin} activities` : "", d.meals ? `${d.meals} meals` : ""].filter(Boolean).join(", ") || "nothing logged" : "nothing logged"}`;

export function Calendar({ days, today }: { days: ConsistencyDay[]; today: string }) {
  const t = useTheme();
  const [span, setSpan] = useState<Span>("month");
  const [layer, setLayer] = useState<Layer>("both");
  const [month, setMonth] = useState(`${today.slice(0, 7)}-01`);
  const yearScroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const byDate = new Map(days.map((d) => [d.date, d]));

  const shiftMonth = (by: number) => {
    const y = Number(month.slice(0, 4));
    const m = Number(month.slice(5, 7)) - 1 + by;
    const d = new Date(Date.UTC(y, m, 1));
    setMonth(d.toISOString().slice(0, 10));
  };

  const week = () => {
    const start = startOfWeekStr(today);
    return (
      <View style={{ flexDirection: "row", gap: 6 }}>
        {LETTERS.map((l, i) => {
          const date = addDaysStr(start, i);
          return (
            <View key={date} accessible accessibilityLabel={label(date, byDate.get(date))} style={{ flex: 1, alignItems: "center", gap: 4 }}>
              <Text style={{ fontSize: 10, color: date === today ? t.text : t.muted2, fontWeight: date === today ? "600" : "400" }}>{l}</Text>
              <Cell d={byDate.get(date)} layer={layer} future={date > today} size="fill" radius={8} />
              <Text style={{ fontSize: 10, color: t.muted2 }}>{Number(date.slice(8))}</Text>
            </View>
          );
        })}
      </View>
    );
  };

  const monthView = () => {
    const nextMonth = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 1)).toISOString().slice(0, 10);
    const end = addDaysStr(nextMonth, -1);
    const cells: string[] = [];
    for (let d = startOfWeekStr(month); d <= end || cells.length % 7 !== 0; d = addDaysStr(d, 1)) cells.push(d);
    const weeks = Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));
    const own = cells.filter((c) => c.slice(0, 7) === month.slice(0, 7) && c <= today);
    const active = own.filter((c) => isActiveDay(byDate.get(c))).length;
    const logged = own.filter((c) => isLoggedDay(byDate.get(c))).length;
    return (
      <View style={{ gap: 8 }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <IconButton icon="chevronLeft" label="Previous month" onPress={() => shiftMonth(-1)} />
          <View style={{ alignItems: "center", flexShrink: 1 }}>
            <Text style={{ fontSize: 14, fontWeight: "500" }}>
              {MONTHS[Number(month.slice(5, 7)) - 1]} {month.slice(0, 4)}
            </Text>
            <Text style={{ fontSize: 11, color: t.muted2, textAlign: "center" }}>
              {active} active day{active === 1 ? "" : "s"} · {logged} day{logged === 1 ? "" : "s"} with food logged
            </Text>
          </View>
          <IconButton icon="chevronRight" label="Next month" disabled={nextMonth > today} onPress={() => shiftMonth(1)} />
        </View>
        <View style={{ flexDirection: "row", gap: 4 }}>
          {LETTERS.map((l, i) => (
            <Text key={i} style={{ flex: 1, textAlign: "center", fontSize: 10, color: t.muted2 }}>
              {l}
            </Text>
          ))}
        </View>
        {weeks.map((wk) => (
          <View key={wk[0]} style={{ flexDirection: "row", gap: 4 }}>
            {wk.map((c) => (
              <View key={c} accessible accessibilityLabel={label(c, byDate.get(c))} style={{ flex: 1, opacity: c.slice(0, 7) === month.slice(0, 7) ? 1 : 0.25 }}>
                <Cell d={byDate.get(c)} layer={layer} future={c > today} today={c === today} size="fill" radius={8}>
                  <Text style={{ fontSize: 10, color: c === today ? t.text : t.muted, fontWeight: c === today ? "700" : "400" }}>{Number(c.slice(8))}</Text>
                </Cell>
              </View>
            ))}
          </View>
        ))}
      </View>
    );
  };

  const year = () => {
    const weeks: string[][] = [];
    const last = addDaysStr(startOfWeekStr(today), 6);
    for (let w = startOfWeekStr(addDaysStr(today, -7 * 52)); w <= last; w = addDaysStr(w, 7)) weeks.push(Array.from({ length: 7 }, (_, i) => addDaysStr(w, i)));
    const past = weeks.flat().filter((d) => d <= today);
    return (
      <View style={{ gap: 8 }}>
        <Text style={{ fontSize: 11, color: t.muted2 }}>
          Last 12 months: {past.filter((d) => isActiveDay(byDate.get(d))).length} active days · {past.filter((d) => isLoggedDay(byDate.get(d))).length} days with food logged
        </Text>
        <ScrollView ref={yearScroll} horizontal showsHorizontalScrollIndicator={false} onContentSizeChange={() => yearScroll.current?.scrollToEnd({ animated: false })}>
          <View style={{ flexDirection: "row", gap: 3 }}>
            {weeks.map((wk) => (
              <View key={wk[0]} style={{ gap: 3, width: 12 }}>
                <View style={{ height: 14, width: 40 }}>
                  <Text maxFontSizeMultiplier={1} style={{ fontSize: 10, color: t.muted2 }}>
                    {wk[0].slice(8) <= "07" ? MONTHS[Number(wk[0].slice(5, 7)) - 1].slice(0, 3) : ""}
                  </Text>
                </View>
                {wk.map((d) => (
                  <Cell key={d} d={byDate.get(d)} layer={layer} future={d > today} size={12} radius={3} />
                ))}
              </View>
            ))}
          </View>
        </ScrollView>
      </View>
    );
  };

  return (
    <Card style={{ gap: 14 }}>
      <SubTabs
        tabs={[
          { value: "week", label: "Week" },
          { value: "month", label: "Month" },
          { value: "year", label: "Year" },
        ]}
        value={span}
        onChange={setSpan}
      />
      <SubTabs
        tabs={[
          { value: "both", label: "Both" },
          { value: "exercise", label: "Exercise" },
          { value: "food", label: "Food" },
        ]}
        value={layer}
        onChange={setLayer}
      />
      {span === "week" ? week() : span === "month" ? monthView() : year()}
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <View style={{ width: 16, height: 16, borderRadius: 4, overflow: "hidden" }}>
          {layer !== "food" ? <View style={{ flex: 1, backgroundColor: EX[3] }} /> : null}
          {layer !== "exercise" ? <View style={{ flex: 1, backgroundColor: FOOD[2] }} /> : null}
        </View>
        <Text variant="caption" tone="muted" style={{ flex: 1 }}>
          {layer === "both" ? "Top half = exercise · bottom half = food logged" : `${layer === "exercise" ? "Trained" : "Food logged"} · brighter = more`}
        </Text>
      </View>
    </Card>
  );
}
