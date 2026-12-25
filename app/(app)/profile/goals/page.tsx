import type { WeekGoals } from "@legymdary/shared";
import { PageTransition } from "@/components/PageTransition";
import { BackLink } from "@/components/social/BackLink";
import { PageHeader } from "@/components/ui";
import { GoalsForm } from "@/components/week/GoalsForm";
import { hasWeekGoals, getWeek } from "@/lib/services/week";
import { requireUserId, userToday } from "@/lib/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Weekly goals" };

export default async function GoalsPage() {
  const [userId, today] = await Promise.all([requireUserId(), userToday()]);
  const [week, chosen] = await Promise.all([getWeek(userId, today), hasWeekGoals(userId)]);
  const now = Object.fromEntries(week.goals.map((g) => [g.key, g.target])) as WeekGoals;
  return (
    <PageTransition className="space-y-4">
      <BackLink href="/profile" label="Profile" />
      <PageHeader title="Weekly goals" subtitle="Hit one and the week counts towards a badge" />
      <GoalsForm start={week.nextGoals ?? now} first={!chosen} />
    </PageTransition>
  );
}
