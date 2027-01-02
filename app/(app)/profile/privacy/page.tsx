import Link from "next/link";
import { BackLink } from "@/components/BackLink";
import { ChevronRightIcon } from "@/components/icons";
import { ConsentToggle } from "@/components/legal/ConsentToggle";
import { DeleteAccount } from "@/components/legal/DeleteAccount";
import { PageTransition } from "@/components/PageTransition";
import { Card, PageHeader, SectionTitle } from "@/components/ui";
import { getConsent } from "@/lib/consent";
import { requireUserId } from "@/lib/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Privacy and data" };

const ROWS = [
  { href: "/social/profile", title: "What others see" },
  { href: "/connect#export", title: "Export my data" },
  { href: "/privacy#sharing", title: "How anonymous stats work" },
  { href: "/privacy", title: "Privacy Policy" },
  { href: "/terms", title: "Terms" },
];

export default async function PrivacySettingsPage() {
  const c = await getConsent(await requireUserId());
  return (
    <PageTransition className="space-y-6">
      <BackLink href="/profile" />
      <PageHeader title="Privacy and data" />
      <Card className="divide-y divide-zinc-800/70 py-1">
        <ConsentToggle what="ai" initial={c?.ai ?? true} />
        <ConsentToggle what="share" initial={c?.share ?? false} />
      </Card>
      <Card className="divide-y divide-zinc-800/70 py-1">
        {ROWS.map((r) => (
          <Link key={r.href} href={r.href} transitionTypes={["nav-forward"]} className="press flex items-center justify-between gap-3 py-3.5 text-sm font-medium">
            {r.title} <ChevronRightIcon className="h-4 w-4 text-zinc-600" />
          </Link>
        ))}
      </Card>
      <section>
        <SectionTitle>Leave One Up</SectionTitle>
        <DeleteAccount />
        <p className="mt-2 text-center text-xs text-zinc-500">Removes your account and all your data. It can&apos;t be undone.</p>
      </section>
    </PageTransition>
  );
}
