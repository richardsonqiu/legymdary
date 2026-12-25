import type { Metadata } from "next";
import Link from "next/link";
import { ShareEditor } from "@/components/share/ShareEditor";
import { buttonClass } from "@/components/ui";
import { shareCards } from "@/lib/services/share-cards";
import { UserError } from "@/lib/services/util";
import { requireUserId, userToday } from "@/lib/session";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Share" };

export default async function SharePage({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  const [userId, today, sp] = await Promise.all([requireUserId(), userToday(), searchParams]);
  const one = (k: string) => (typeof sp[k] === "string" ? sp[k] : null);
  const res = await shareCards(userId, { kind: one("kind") ?? "streaks", id: one("id"), period: one("p") === "year" ? "year" : "month" }, today).catch((e) => {
    if (e instanceof UserError) return null;
    throw e;
  });
  if (!res)
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
        <p className="text-lg font-semibold">Nothing to share here yet</p>
        <p className="text-sm text-zinc-400">Finish a workout or log a few days, then come back.</p>
        <Link href="/dashboard" className={buttonClass("primary")}>
          Home
        </Link>
      </main>
    );
  return <ShareEditor key={`${one("kind")}${res.id ?? one("id")}`} recent={res.recent} id={res.id} cards={res.cards} handle={res.handle} first={one("card")} name={one("kind") === "latest" ? "workout" : (one("kind") ?? "streaks")} />;
}
