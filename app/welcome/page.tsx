import { CONSENT_COPY } from "@legymdary/shared";
import { redirect } from "next/navigation";
import { Logo } from "@/components/brand/Logo";
import { WelcomeForm } from "@/components/legal/WelcomeForm";
import { getConsent } from "@/lib/consent";
import { requireUserId } from "@/lib/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Welcome" };

/** Asked once before the app opens, and again when the terms change in a way that matters. */
export default async function WelcomePage() {
  const c = await getConsent(await requireUserId());
  if (!c) redirect("/api/session/end");
  if (c.terms && c.health) redirect("/dashboard");
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-5 px-5 py-10">
      <div className="text-center">
        <Logo className="text-4xl" />
        <h1 className="mt-4 text-2xl font-semibold tracking-tight">{CONSENT_COPY.title}</h1>
        <p className="mt-1 text-sm text-zinc-400">{CONSENT_COPY.intro}</p>
      </div>
      <WelcomeForm askTerms={!c.terms} ai={c.ai ?? false} />
    </main>
  );
}
