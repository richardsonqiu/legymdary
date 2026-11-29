import Link from "next/link";
import { Logo } from "@/components/brand/Logo";

export const LEGAL_UPDATED = "29 November 2026";

/** Where privacy and legal questions go. Set LEGAL_CONTACT_EMAIL before publishing. */
export function contactEmail(): string | null {
  const e = process.env.LEGAL_CONTACT_EMAIL?.trim();
  return e && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e) ? e : null;
}

export function ContactLink() {
  const e = contactEmail();
  return e ? (
    <a href={`mailto:${e}`} className="underline">
      {e}
    </a>
  ) : (
    <span className="rounded bg-amber-400/20 px-1 text-amber-200">[contact email: set LEGAL_CONTACT_EMAIL]</span>
  );
}

/** Shared layout for the Privacy Policy and Terms of Service. */
export function LegalPage({ title, intro, children }: { title: string; intro: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="mx-auto min-h-dvh max-w-2xl px-5 pb-16">
      <header className="flex items-center justify-between py-5">
        <Link href="/" aria-label="One Up home">
          <Logo className="text-2xl" />
        </Link>
        <nav className="flex gap-4 text-sm text-zinc-400">
          <Link href="/privacy" className="hover:text-zinc-100">
            Privacy
          </Link>
          <Link href="/terms" className="hover:text-zinc-100">
            Terms
          </Link>
        </nav>
      </header>
      <h1 className="mt-6 text-[34px] font-semibold leading-tight tracking-tight">{title}</h1>
      <p className="mt-2 text-sm text-zinc-500">Last updated {LEGAL_UPDATED}</p>
      <div className="mt-4 text-zinc-300">{intro}</div>
      <div className="legal mt-8 space-y-8">{children}</div>
    </div>
  );
}

export function Section({ id, title, children }: { id?: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-6 space-y-3">
      <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
      <div className="space-y-3 text-[15px] leading-relaxed text-zinc-300">{children}</div>
    </section>
  );
}
