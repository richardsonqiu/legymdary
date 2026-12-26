import Link from "next/link";
import { formatPretty, LEGAL_VERSION } from "@legymdary/shared";
import { BackLink } from "@/components/BackLink";
import { OPERATOR, type LegalSection } from "@/lib/legal";

const link = "font-medium text-teal-200 underline underline-offset-2";

/** Who to write to. Until it is filled in, the page says so instead of hiding it. */
export function Contact() {
  const { name, email, country } = OPERATOR;
  if (!email) return <p>We&apos;re setting up a contact address and will add it here. You can already export your data, delete your account, and block or report people in the app.</p>;
  return (
    <p>
      One Up is run by {name ?? "One Up"}
      {country ? `, ${country}` : ""}. Write to{" "}
      <a className={link} href={`mailto:${email}`}>
        {email}
      </a>{" "}
      about your data, these pages or anything on Social.
      {country ? ` The law of ${country} applies to the Terms, along with any consumer rights you have where you live.` : ""}
    </p>
  );
}

export function LegalPage({ title, sections, other }: { title: string; sections: LegalSection[]; other: { href: string; label: string } }) {
  return (
    <main className="mx-auto max-w-2xl px-5 pb-20 pt-[max(1.5rem,env(safe-area-inset-top))]">
      <BackLink href="/" />
      <h1 className="mt-4 text-3xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-1 text-sm text-zinc-500">One Up · in effect from {formatPretty(LEGAL_VERSION)}</p>
      <div className="mt-8 space-y-9 text-[15px] leading-relaxed text-zinc-300">
        {sections.map((s) => (
          <section key={s.id} id={s.id} className="scroll-mt-6 space-y-3">
            <h2 className="text-lg font-semibold text-zinc-50">{s.title}</h2>
            {s.body.map((b, i) =>
              typeof b === "string" ? (
                <p key={i}>{b}</p>
              ) : (
                <ul key={i} className="list-disc space-y-1.5 pl-5">
                  {b.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              ),
            )}
          </section>
        ))}
        <section id="contact" className="space-y-3">
          <h2 className="text-lg font-semibold text-zinc-50">Contact</h2>
          <Contact />
        </section>
        <p className="border-t border-zinc-800 pt-5 text-sm">
          <Link className={link} href={other.href}>
            {other.label}
          </Link>
          {" · "}
          <Link className={link} href="/delete-account">
            Delete your account
          </Link>
        </p>
      </div>
    </main>
  );
}
