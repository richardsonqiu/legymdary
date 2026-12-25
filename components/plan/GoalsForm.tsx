"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button, Card, Field, inputClass } from "@/components/ui";
import { Select } from "@/components/pickers";
import type { Goals } from "@/db/schema";
import { logBodyStat, saveGoals } from "@/lib/actions";
import { ACTIVITY_LEVELS, kg, todayStr, type ActivityLevel } from "@legymdary/shared";
import { cn } from "@/lib/utils";

const str = (v: number | null | undefined) => (v != null ? String(v) : "");

export function GoalsForm({
  goals,
  currentWeight,
}: {
  goals: Goals | null;
  currentWeight: number | null;
}) {
  const router = useRouter();
  const [sex, setSex] = useState(goals?.sex ?? "");
  const [birthYear, setBirthYear] = useState(str(goals?.birthYear));
  const [heightCm, setHeightCm] = useState(str(goals?.heightCm));
  const [activity, setActivity] = useState<string>(goals?.activityLevel ?? "");
  const [weight, setWeight] = useState("");
  const [targetWeight, setTargetWeight] = useState(str(goals?.targetWeight));
  const [targetBodyFat, setTargetBodyFat] = useState(str(goals?.targetBodyFat));
  const [calorieOverride, setCalorieOverride] = useState(str(goals?.calorieOverride));
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  function submit() {
    setMsg(null);
    start(async () => {
      if (weight.trim()) {
        const w = await logBodyStat({ date: todayStr(), weight });
        if (w.error) return setMsg({ ok: false, text: w.error });
        setWeight("");
      }
      const res = await saveGoals({
        sex: sex || null,
        birthYear: birthYear || null,
        heightCm: heightCm || null,
        activityLevel: activity || null,
        targetWeight: targetWeight || null,
        targetBodyFat: targetBodyFat || null,
        calorieOverride: calorieOverride || null,
      });
      if ("error" in res) setMsg({ ok: false, text: res.error });
      else {
        setMsg({ ok: true, text: "Plan updated ✓" });
        router.refresh();
      }
    });
  }

  return (
    <Card className="space-y-5">
      <div>
        <p className="mb-2 text-xs font-medium uppercase tracking-wide text-zinc-500">About you</p>
        <div className="grid grid-cols-3 gap-3">
          <Field label="Sex">
            <Select
              label="Sex"
              value={sex}
              onChange={setSex}
              className="px-2.5"
              options={[
                { value: "male", label: "Male" },
                { value: "female", label: "Female" },
                { value: "", label: "Not set" },
              ]}
            />
          </Field>
          <Field label="Born">
            <input
              value={birthYear}
              inputMode="numeric"
              placeholder="1995"
              onChange={(e) => setBirthYear(e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="Height cm">
            <input
              value={heightCm}
              inputMode="decimal"
              placeholder="175"
              onChange={(e) => setHeightCm(e.target.value)}
              className={inputClass}
            />
          </Field>
        </div>
      </div>

      <div>
        <p className="mb-2 text-xs font-medium uppercase tracking-wide text-zinc-500">
          Activity level
        </p>
        <div className="grid grid-cols-1 gap-1.5">
          {(Object.keys(ACTIVITY_LEVELS) as ActivityLevel[]).map((k) => (
            <button
              key={k}
              onClick={() => setActivity(k)}
              className={cn(
                "flex items-center justify-between rounded-xl border px-3 py-2.5 text-left text-sm transition-colors",
                activity === k
                  ? "border-zinc-300 bg-zinc-100/10"
                  : "border-zinc-800 bg-zinc-950/40 text-zinc-300",
              )}
            >
              <span className="font-medium">{ACTIVITY_LEVELS[k].label}</span>
              <span className="text-xs text-zinc-500">{ACTIVITY_LEVELS[k].hint}</span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="mb-1 text-xs font-medium uppercase tracking-wide text-zinc-500">Goal</p>
        <p className="mb-2 text-xs text-zinc-500">
          Fill in a target weight, a body fat, or both.{currentWeight != null ? ` You are ${kg(currentWeight)} kg now.` : ""}
        </p>
        <div className="grid grid-cols-2 gap-3">
          {currentWeight == null && (
            <div className="col-span-2">
              <Field label="Your weight now, kg">
                <input value={weight} inputMode="decimal" placeholder="e.g. 65" onChange={(e) => setWeight(e.target.value)} className={inputClass} />
              </Field>
            </div>
          )}
          <Field label="Target weight kg">
            <input
              value={targetWeight}
              inputMode="decimal"
              placeholder="e.g. 60"
              onChange={(e) => setTargetWeight(e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="Target body fat %">
            <input
              value={targetBodyFat}
              inputMode="decimal"
              placeholder="e.g. 22"
              onChange={(e) => setTargetBodyFat(e.target.value)}
              className={inputClass}
            />
          </Field>
        </div>
      </div>

      <details className="rounded-xl border border-white/[0.07] px-3 py-2">
        <summary className="cursor-pointer text-sm text-zinc-400">Advanced: set your own calories</summary>
        <div className="mt-3">
          <Field label="Calories per day" hint="Replaces the calculated target. Leave blank to use the plan.">
            <input
              value={calorieOverride}
              inputMode="numeric"
              placeholder="auto"
              onChange={(e) => setCalorieOverride(e.target.value)}
              className={inputClass}
            />
          </Field>
        </div>
      </details>

      <Button size="lg" className="w-full" onClick={submit} disabled={pending}>
        {pending ? "Saving…" : "Save"}
      </Button>
      {msg && (
        <p className={cn("text-center text-sm", msg.ok ? "text-emerald-300" : "text-amber-300")}>
          {msg.text}
        </p>
      )}
    </Card>
  );
}
