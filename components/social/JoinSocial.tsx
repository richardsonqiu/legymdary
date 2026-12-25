import Link from "next/link";
import { PageTransition } from "@/components/PageTransition";
import { buttonClass, Card, PageHeader } from "@/components/ui";

/** Every Social page until you have a profile. */
export function JoinSocial() {
  return (
    <PageTransition className="space-y-5">
      <PageHeader title="Social" eyebrow="Train together" subtitle="Follow friends, trade workouts" image="track" />
      <Card className="space-y-4">
        <ul className="space-y-3 text-sm text-zinc-300">
          <li>
            <b className="text-zinc-50">See what friends are doing.</b> Their workouts, runs and rides in one feed.
          </li>
          <li>
            <b className="text-zinc-50">Climb the weekly board.</b> One challenge a week, against friends, your country or everyone. Rest days cost nothing.
          </li>
          <li>
            <b className="text-zinc-50">Find workouts that work.</b> Browse the ones with the most thumbs up and start them in a tap.
          </li>
          <li>
            <b className="text-zinc-50">Show only what you choose.</b> Every stat is off until you turn it on.
          </li>
        </ul>
        <Link href="/social/profile" transitionTypes={["nav-forward"]} className={buttonClass("primary", "lg", "w-full")}>
          Set up my profile
        </Link>
      </Card>
    </PageTransition>
  );
}
