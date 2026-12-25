import { HANDLE_RE } from "@legymdary/shared";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { InviteStart } from "@/components/social/InviteStart";
import { getSessionUser } from "@/lib/session";

type Props = { params: Promise<{ handle: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const handle = (await params).handle.toLowerCase();
  if (!HANDLE_RE.test(handle)) return {};
  const title = `Train with @${handle} on One Up`;
  const description = "Follow each other's workouts, runs and streaks, and trade workouts that work.";
  return { title, description, openGraph: { title, description }, robots: { index: false } };
}

/**
 * An invite link, open to everyone. It only repeats the handle in the link: whether that person
 * exists, and their name, show after signing in.
 */
export default async function InvitePage({ params }: Props) {
  const handle = (await params).handle.toLowerCase();
  if (!HANDLE_RE.test(handle)) notFound();
  if (await getSessionUser()) redirect(`/social/u/${handle}`);
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-6 px-6 py-10">
      <h1 className="text-balance text-4xl font-semibold leading-tight tracking-tight">Train with @{handle} on One Up</h1>
      <p className="text-zinc-400">See each other&apos;s workouts, runs and streaks, give a thumbs up, and trade workouts that work. You choose what others see.</p>
      <InviteStart handle={handle} />
    </main>
  );
}
