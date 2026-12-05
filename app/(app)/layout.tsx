import { BottomNav } from "@/components/BottomNav";
import { FreshOnReturn } from "@/components/FreshOnReturn";
import { LaunchSplash } from "@/components/brand/LaunchSplash";
import { SubTabs } from "@/components/SubTabs";
import { TimezoneSync } from "@/components/TimezoneSync";

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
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
