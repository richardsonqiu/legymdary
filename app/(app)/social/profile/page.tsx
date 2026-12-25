import { PageTransition } from "@/components/PageTransition";
import { BackLink } from "@/components/social/BackLink";
import { ProfileForm } from "@/components/social/ProfileForm";
import { PageHeader } from "@/components/ui";
import { getMyProfile } from "@/lib/services/social";
import { requireUserId } from "@/lib/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Social profile" };

export default async function SocialProfilePage() {
  const me = await getMyProfile(await requireUserId());
  return (
    <PageTransition className="space-y-4">
      <BackLink href="/profile" label="Profile" />
      <PageHeader title={me.profile ? "Edit profile" : "Your Social profile"} subtitle="Choose what other people see" />
      <ProfileForm me={me} />
    </PageTransition>
  );
}
