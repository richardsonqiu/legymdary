import { BADGES } from "@legymdary/shared";
import { BadgeWall } from "@/components/badges/BadgeWall";
import { PageTransition } from "@/components/PageTransition";
import { BackLink } from "@/components/social/BackLink";
import { PageHeader } from "@/components/ui";
import { getBadges } from "@/lib/services/week";
import { requireUserId, userToday } from "@/lib/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Badges" };

export default async function BadgesPage() {
  const [userId, today] = await Promise.all([requireUserId(), userToday()]);
  const data = await getBadges(userId, today);
  return (
    <PageTransition className="space-y-4">
      <BackLink href="/profile" label="Profile" />
      <PageHeader title="Badges" subtitle={`${data.earned.length} of ${BADGES.length} earned. They add up over time and are never taken back`} />
      <BadgeWall data={data} />
    </PageTransition>
  );
}
