"use client";

import { COUNTRIES, flag } from "@legymdary/shared";
import { useState } from "react";
import { Button, Card, Field } from "@/components/ui";
import { Select } from "@/components/pickers";
import { joinChallengeAction } from "@/lib/social-actions";
import { useAct } from "./useAct";

/** Joining the leaderboard, or changing country and leaving once on it. */
export function JoinBoard({ joined, country, suggested }: { joined: boolean; country: string | null; suggested: string | null }) {
  const [c, setC] = useState(country ?? (joined ? "" : (suggested ?? "")));
  const { act, pending, error } = useAct();
  const save = (on: boolean, code = c) => act(() => joinChallengeAction({ on, country: code || null }));
  const pick = (
    <Field label="Country (optional)">
      <Select
        label="Country"
        value={c}
        disabled={pending}
        onChange={(code) => {
          setC(code);
          if (joined) save(true, code);
        }}
        options={[{ value: "", label: "Not on a country board" }, ...COUNTRIES.map((x) => ({ value: x.code as string, label: `${flag(x.code)} ${x.name}` }))]}
      />
    </Field>
  );
  if (joined)
    return (
      <div className="space-y-3">
        {pick}
        {error && <p className="text-sm text-amber-300">{error}</p>}
        <button type="button" disabled={pending} onClick={() => save(false)} className="block text-xs text-zinc-500 underline">
          Leave the leaderboard
        </button>
      </div>
    );
  return (
    <Card className="space-y-4">
      <div>
        <p className="font-semibold">Take your place</p>
        <p className="mt-0.5 text-sm text-zinc-400">Others will see your name, country, points and which goals you hit. Never your meals, calories or weight.</p>
      </div>
      {pick}
      {error && <p className="text-sm text-amber-300">{error}</p>}
      <Button size="lg" className="w-full" disabled={pending} onClick={() => save(true)}>
        {pending ? "Joining…" : "Join the leaderboard"}
      </Button>
    </Card>
  );
}
