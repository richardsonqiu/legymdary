"use client";

import { SHARE_STATS, suggestHandle, type MyProfileResponse, type ShareStat } from "@legymdary/shared";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Card, Field, inputClass, SectionTitle } from "@/components/ui";
import { forgetInvite, invitedBy } from "@/lib/invite";
import { leaveSocialAction, saveProfileAction } from "@/lib/social-actions";
import { cn } from "@/lib/utils";
import { useAct } from "./useAct";

function Toggle({ on, onChange, label, hint }: { on: boolean; onChange: (v: boolean) => void; label: string; hint: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} className="flex w-full items-center justify-between gap-4 py-3 text-left">
      <span className="min-w-0">
        <span className="block text-sm font-medium">{label}</span>
        <span className="block text-xs text-zinc-500">{hint}</span>
      </span>
      <span className={cn("relative h-7 w-12 shrink-0 rounded-full transition-colors", on ? "bg-citron" : "bg-zinc-700")}>
        <span className={cn("absolute top-1 h-5 w-5 rounded-full transition-[left]", on ? "left-6 bg-carbon" : "left-1 bg-zinc-300")} />
      </span>
    </button>
  );
}

/** Sets up or edits your Social profile: who you are, who may see you and which stats. Every stat starts off. */
export function ProfileForm({ me }: { me: MyProfileResponse }) {
  const router = useRouter();
  const p = me.profile;
  const [handle, setHandle] = useState(p?.handle ?? suggestHandle(me.suggestedName));
  const [name, setName] = useState(p?.displayName ?? me.suggestedName);
  const [bio, setBio] = useState(p?.bio ?? "");
  const [isPrivate, setPrivate] = useState(p?.isPrivate ?? false);
  const [shared, setShared] = useState<ShareStat[]>(p?.shared ?? []);
  const [showBadges, setShowBadges] = useState(p?.showBadges ?? false);
  const [saved, setSaved] = useState(false);
  const { act, pending, error } = useAct();
  const change = <T,>(set: (v: T) => void) => (v: T) => {
    setSaved(false);
    set(v);
  };
  const all = shared.length === SHARE_STATS.length && showBadges;
  return (
    <form
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        act(
          () => saveProfileAction({ handle, displayName: name, bio: bio.trim() || null, isPrivate, shared, showBadges }),
          () => {
            if (p) return setSaved(true);
            const friend = invitedBy();
            forgetInvite();
            router.push(friend && friend !== handle ? `/social/u/${friend}` : "/social");
          },
        );
      }}
    >
      <Card className="space-y-4">
        <Field label="Name">
          <input className={inputClass} value={name} maxLength={40} required onChange={(e) => change(setName)(e.target.value)} />
        </Field>
        <Field label="Handle" hint="3 to 20 letters, numbers or underscores. People find you by it.">
          <input className={inputClass} value={handle} maxLength={20} required autoCapitalize="none" spellCheck={false} onChange={(e) => change(setHandle)(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""))} />
        </Field>
        <Field label="Bio (optional)">
          <input className={inputClass} value={bio} maxLength={160} placeholder="Lifting before work, cooking after" onChange={(e) => change(setBio)(e.target.value)} />
        </Field>
      </Card>

      <section>
        <SectionTitle
          action={
            <button type="button" className="text-xs text-zinc-400" onClick={() => {
                change(setShared)(all ? [] : SHARE_STATS.map((s) => s.key));
                setShowBadges(!all);
              }}>
              {all ? "Turn all off" : "Turn all on"}
            </button>
          }
        >
          What others can see
        </SectionTitle>
        <Card className="divide-y divide-zinc-800/70 py-1">
          <Toggle label="Badges" hint="The ones you have earned" on={showBadges} onChange={change(setShowBadges)} />
          {SHARE_STATS.map((s) => (
            <Toggle key={s.key} label={s.label} hint={s.hint} on={shared.includes(s.key)} onChange={(on) => change(setShared)(on ? [...shared, s.key] : shared.filter((k) => k !== s.key))} />
          ))}
        </Card>
        <p className="mt-2 text-xs text-zinc-500">Everything is off until you turn it on. Meals, photos, weight and heart rate are never shown.</p>
      </section>

      <section>
        <SectionTitle>Who can see you</SectionTitle>
        <Card className="py-1">
          <Toggle label="Private account" hint="You accept each follower. Others only see your name, bio and workouts you publish" on={isPrivate} onChange={change(setPrivate)} />
        </Card>
      </section>

      {error && <p className="text-sm text-amber-300">{error}</p>}
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending ? "Saving…" : saved ? "Saved" : p ? "Save" : "Join Social"}
      </Button>
      {p && (
        <button
          type="button"
          className="block w-full text-center text-xs text-zinc-500 underline"
          disabled={pending}
          onClick={() =>
            confirm("Leave Social? Your profile, followers, thumbs up and published workouts are removed. Your training and food data stay.") &&
            act(leaveSocialAction, () => router.push("/dashboard"))
          }
        >
          Leave Social
        </button>
      )}
    </form>
  );
}
