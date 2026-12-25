import { redirect } from "next/navigation";
import { BottomNav } from "@/components/BottomNav";
import { FreshOnReturn } from "@/components/FreshOnReturn";
import { LaunchSplash } from "@/components/brand/LaunchSplash";
import { SubTabs } from "@/components/SubTabs";
import { TimezoneSync } from "@/components/TimezoneSync";
import { getConsent } from "@/lib/consent";
import { requireUserId } from "@/lib/session";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Nobody uses the app before agreeing to the terms and to us keeping health data.
  const consent = await getConsent(await requireUserId());
  if (!consent) redirect("/api/session/end");
  if (!consent.terms || !consent.health) redirect("/welcome");
  return (
    <div className="mx-auto flex min-h-dvh max-w-2xl flex-col">
      <main className="flex-1 px-4 pb-28 pt-[max(1.5rem,env(safe-area-inset-top))]">
        <SubTabs />
        {children}
      </main>
      <BottomNav />
      <TimezoneSync />
      <FreshOnReturn />
      <LaunchSplash />
    </div>
  );
}
