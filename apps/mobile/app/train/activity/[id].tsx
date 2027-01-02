import { formatPretty, type ActivityDetail } from "@legymdary/shared";
import { useLocalSearchParams, useRouter } from "expo-router";
import { View } from "react-native";
import { useActivity, useLastWorkouts, useMutation, useRefreshAll } from "../../../src/api/hooks";
import { useSocialActions } from "../../../src/api/social";
import { appHref } from "../../../src/home/links";
import { shareHref } from "../../../src/share/links";
import { useTheme } from "../../../src/theme";
import {
  Bar,
  Button,
  Card,
  EmptyState,
  QueryBoundary,
  Screen,
  Fold,
  Section,
  Text,
  useTones,
} from "../../../src/ui";

/** The same five zones and words as the web activity page (lib/garmin/activity.ts ZONES). */
const ZONES = [
  { n: 1, name: "Warm-up", hint: "very easy, recovery" },
  { n: 2, name: "Easy", hint: "conversational, builds endurance" },
  { n: 3, name: "Aerobic", hint: "steady, improves fitness" },
  { n: 4, name: "Threshold", hint: "hard, raises your limit" },
  { n: 5, name: "Maximum", hint: "all-out, short bursts" },
];
const SOURCE: Record<string, string> = {
  apple: "Apple Health",
  health_connect: "Health Connect",
  garmin: "Garmin Connect",
  oura: "Oura",
};

const r = (v: number | null, p = 0) =>
  v == null ? null : Math.round(v * 10 ** p) / 10 ** p;
function dur(sec: number | null) {
  if (sec == null) return "–";
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.round(sec % 60);
  return h
    ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
    : `${m}:${String(s).padStart(2, "0")}`;
}
function pace(minPerKm: number | null) {
  if (minPerKm == null || !Number.isFinite(minPerKm)) return "–";
  const m = Math.floor(minPerKm);
  const s = Math.round((minPerKm - m) * 60);
  return `${m}:${String(s === 60 ? 0 : s).padStart(2, "0")} /km`;
}

function Big({
  label,
  value,
  sub,
}: {
  label: string;
  value: string;
  sub?: string | null;
}) {
  const t = useTheme();
  return (
    <View
      style={{
        flexBasis: "47%",
        flexGrow: 1,
        borderWidth: 1,
        borderColor: t.border,
        borderRadius: 18,
        padding: 12,
        gap: 2,
      }}
    >
      <Text
        variant="caption"
        tone="muted"
        style={{ textTransform: "uppercase", letterSpacing: 0.6 }}
      >
        {label}
      </Text>
      <Text variant="title">{value}</Text>
      {sub ? (
        <Text variant="caption" tone="muted">
          {sub}
        </Text>
      ) : null}
    </View>
  );
}

function Row({
  label,
  value,
  hint,
}: {
  label: string;
  value: string | null;
  hint?: string;
}) {
  if (value == null) return null;
  return (
    <View
      style={{
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "baseline",
        gap: 12,
        paddingVertical: 4,
      }}
    >
      <View style={{ flex: 1 }}>
        <Text variant="body" tone="muted">
          {label}
        </Text>
        {hint ? (
          <Text variant="caption" tone="muted">
            {hint}
          </Text>
        ) : null}
      </View>
      <Text variant="number">{value}</Text>
    </View>
  );
}

/** The workout logged for this activity, or a way to log what was done. */
function Exercises({ id }: { id: string }) {
  const router = useRouter();
  const act = useSocialActions();
  const { run, isBusy } = useMutation();
  const workouts = useLastWorkouts(60);
  const linked = workouts.data?.workouts.find((w) => w.garminActivityId === id);
  const open = () => router.push({ pathname: "/train/workout/[id]", params: { id: String(linked?.id) } });
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
      <Button small title="Make a story" onPress={() => router.push(shareHref({ kind: "activity", id }))} />
      {linked?.finished ? (
        <Button small title={`Exercises: ${linked.name}`} variant="secondary" onPress={open} />
      ) : (
        <Button small title={linked ? "Continue logging" : "Add exercises"} variant="secondary" loading={isBusy("log")} onPress={() => void run("log", () => act.logActivity(id)).then((r) => r && router.dismissTo(appHref("/log")))} />
      )}
    </View>
  );
}

function Detail({ a }: { a: ActivityDetail }) {
  const tones = useTones();
  const zoneColors = [
    tones.info,
    tones.good,
    tones.good,
    tones.warn,
    tones.rose,
  ];
  const zoneTotal = a.zonesSec.reduce<number>((n, z) => n + (z ?? 0), 0);
  const top = ZONES.reduce((best, z, i) => ((a.zonesSec[i] ?? 0) > (a.zonesSec[ZONES.indexOf(best)] ?? 0) ? z : best));
  const foot = a.paceMinPerKm != null;
  const when = [
    a.date ? formatPretty(a.date) : null,
    a.startLocal && a.startLocal.length >= 16
      ? a.startLocal.slice(11, 16)
      : null,
    a.location,
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <>
      <View style={{ gap: 4 }}>
        <Text
          variant="caption"
          tone="muted"
          style={{ textTransform: "uppercase", letterSpacing: 0.6 }}
        >
          {a.typeLabel}
        </Text>
        <Text variant="display">{a.name}</Text>
        {when ? (
          <Text variant="body" tone="muted">
            {when}
          </Text>
        ) : null}
      </View>

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
        <Big
          label="Time"
          value={dur(a.durationSec)}
          sub={
            a.movingSec && a.durationSec && a.movingSec < a.durationSec - 30
              ? `${dur(a.movingSec)} moving`
              : null
          }
        />
        {a.distanceKm != null ? (
          <Big label="Distance" value={`${r(a.distanceKm, 2)} km`} />
        ) : null}
        {a.distanceKm != null ? (
          <Big
            label={foot ? "Pace" : "Speed"}
            value={
              foot ? pace(a.paceMinPerKm) : `${r(a.speedKmh, 1) ?? "–"} km/h`
            }
          />
        ) : null}
        {a.calories != null ? (
          <Big label="Calories" value={`${Math.round(a.calories)} kcal`} />
        ) : null}
        {a.avgHr != null ? (
          <Big
            label="Heart rate"
            value={`${Math.round(a.avgHr)} bpm`}
            sub={a.maxHr ? `max ${Math.round(a.maxHr)}` : null}
          />
        ) : null}
        {a.load != null ? (
          <Big label="Training load" value={String(Math.round(a.load))} />
        ) : null}
      </View>

      <Exercises id={a.id} />

      {a.aerobicWords || a.anaerobicWords ? (
        <Fold title="What this did for you" summary={[a.aerobicTE != null ? `Endurance ${r(a.aerobicTE, 1)} of 5` : null, a.anaerobicTE != null ? `Speed ${r(a.anaerobicTE, 1)} of 5` : null].filter(Boolean).join(" · ")}>
          <Card>
            {a.aerobicWords ? (
              <Text variant="body">
                <Text variant="label">Aerobic {r(a.aerobicTE, 1)}: </Text>
                {a.aerobicWords}
              </Text>
            ) : null}
            {a.anaerobicWords ? (
              <Text variant="body">
                <Text variant="label">Anaerobic {r(a.anaerobicTE, 1)}: </Text>
                {a.anaerobicWords}
              </Text>
            ) : null}
            {a.teLabel ? (
              <Text variant="caption" tone="muted">
                Main benefit: {a.teLabel}
              </Text>
            ) : null}
          </Card>
        </Fold>
      ) : null}

      {zoneTotal > 0 ? (
        <Fold title="Heart-rate zones" summary={`Mostly zone ${top.n}, ${top.name.toLowerCase()}`}>
          <Card>
            {ZONES.map((z, i) => {
              const sec = a.zonesSec[i] ?? 0;
              const pct = sec / zoneTotal;
              return (
                <View key={z.n} style={{ gap: 4 }}>
                  <View
                    style={{
                      flexDirection: "row",
                      justifyContent: "space-between",
                    }}
                  >
                    <Text variant="label">
                      Zone {z.n} · {z.name}
                    </Text>
                    <Text variant="caption" tone="muted">
                      {dur(sec)} · {Math.round(pct * 100)}%
                    </Text>
                  </View>
                  <Bar value={pct} color={zoneColors[i]} />
                  <Text variant="caption" tone="muted">
                    {z.hint}
                  </Text>
                </View>
              );
            })}
          </Card>
        </Fold>
      ) : null}

      {a.splits.length > 0 ? (
        <Fold title="Splits" summary={`${a.splits.length} ${a.splits.length === 1 ? "split" : "splits"}`}>
          <Card style={{ gap: 0 }}>
            {a.splits.map((s) => (
              <Row
                key={s.n}
                label={`${s.n}${s.distanceKm != null ? ` · ${r(s.distanceKm, 2)} km` : ""}`}
                value={[
                  s.paceMinPerKm != null
                    ? pace(s.paceMinPerKm)
                    : dur(s.durationSec),
                  s.avgHr != null ? `${Math.round(s.avgHr)} bpm` : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              />
            ))}
          </Card>
        </Fold>
      ) : null}

      {a.sets.length > 0 ? (
        <Section title="Strength">
          <Card style={{ gap: 0 }}>
            {a.sets.map((s, i) => (
              <Row
                key={`${s.name}-${i}`}
                label={s.name}
                value={
                  [
                    s.sets != null ? `${s.sets} sets` : null,
                    s.reps != null ? `${s.reps} reps` : null,
                    s.maxWeightKg != null ? `${r(s.maxWeightKg, 1)} kg` : null,
                  ]
                    .filter(Boolean)
                    .join(" · ") || "–"
                }
              />
            ))}
          </Card>
        </Section>
      ) : null}

      {[
        a.minHr,
        a.elevationGain,
        a.elevationLoss,
        a.maxSpeedKmh,
        a.intensityModerate,
        a.intensityVigorous,
        a.bodyBatteryImpact,
        a.cadenceAvg,
        a.powerAvg,
        a.strideCm,
        a.groundContactMs,
        a.verticalOscCm,
        a.vo2max,
        a.tempMin,
        a.tempMax,
        a.sweatMl,
      ].some((v) => v != null) ? (
        <Fold title="More details" summary="Everything else your device recorded">
          <Card style={{ gap: 0 }}>
            <Row
              label="Min heart rate"
              value={a.minHr != null ? `${Math.round(a.minHr)} bpm` : null}
            />
            <Row
              label="Elevation gain"
              value={
                a.elevationGain != null
                  ? `${Math.round(a.elevationGain)} m`
                  : null
              }
            />
            <Row
              label="Elevation loss"
              value={
                a.elevationLoss != null
                  ? `${Math.round(a.elevationLoss)} m`
                  : null
              }
            />
            <Row
              label="Max speed"
              value={
                a.maxSpeedKmh != null ? `${r(a.maxSpeedKmh, 1)} km/h` : null
              }
            />
            <Row
              label="Intensity minutes"
              value={
                a.intensityModerate != null || a.intensityVigorous != null
                  ? `${a.intensityModerate ?? 0} moderate · ${a.intensityVigorous ?? 0} vigorous`
                  : null
              }
              hint="Vigorous count double toward the weekly 150"
            />
            <Row
              label="Body Battery"
              value={
                a.bodyBatteryImpact != null
                  ? `${a.bodyBatteryImpact > 0 ? "+" : ""}${a.bodyBatteryImpact}`
                  : null
              }
            />
            <Row
              label="Cadence"
              value={
                a.cadenceAvg != null
                  ? `${Math.round(a.cadenceAvg)}${a.cadenceMax ? ` (max ${Math.round(a.cadenceMax)})` : ""} ${a.cadenceUnit ?? ""}`.trim()
                  : null
              }
            />
            <Row
              label="Power"
              value={
                a.powerAvg != null
                  ? `${Math.round(a.powerAvg)} W${a.powerNorm ? ` · NP ${Math.round(a.powerNorm)} W` : ""}`
                  : null
              }
            />
            <Row
              label="Stride length"
              value={a.strideCm != null ? `${r(a.strideCm)} cm` : null}
            />
            <Row
              label="Ground contact"
              value={
                a.groundContactMs != null ? `${r(a.groundContactMs)} ms` : null
              }
            />
            <Row
              label="Vertical bounce"
              value={
                a.verticalOscCm != null ? `${r(a.verticalOscCm, 1)} cm` : null
              }
            />
            <Row
              label="VO2 max"
              value={a.vo2max != null ? `${r(a.vo2max)}` : null}
              hint="Aerobic fitness. Higher is fitter"
            />
            <Row
              label="Temperature"
              value={
                a.tempMin != null || a.tempMax != null
                  ? `${r(a.tempMin) ?? "–"}–${r(a.tempMax) ?? "–"} °C`
                  : null
              }
            />
            <Row
              label="Sweat loss (estimate)"
              value={a.sweatMl != null ? `${r(a.sweatMl)} ml` : null}
              hint="Roughly how much to drink back"
            />
          </Card>
        </Fold>
      ) : null}

      <Text variant="caption" tone="muted" style={{ textAlign: "center" }}>
        Data from {SOURCE[a.source] ?? a.source}
      </Text>
    </>
  );
}

/** A synced watch, ring or phone workout in detail, like the web's /activities/[id]. */
export default function ActivityScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useActivity(String(id));
  const all = useRefreshAll([q]);
  return (
    <Screen
      right={
        <Button
          title="Back"
          variant="ghost"
          small
          onPress={() => router.back()}
        />
      }
      onRefresh={all.refresh}
      refreshing={all.refreshing}
    >
      <QueryBoundary
        loading={q.loading}
        error={q.error}
        hasData={q.hasData}
        onRetry={() => void q.refresh()}
      >
        {q.data?.activity ? (
          <Detail a={q.data.activity} />
        ) : (
          <EmptyState title="Activity not found" />
        )}
      </QueryBoundary>
    </Screen>
  );
}
