import { LegalPage } from "@/components/legal/LegalPage";
import { PRIVACY } from "@/lib/legal";

export const metadata = { title: "Privacy Policy", description: "What One Up collects, who sees it, and how to export or delete it." };

export default function PrivacyPage() {
  return <LegalPage title="Privacy Policy" sections={PRIVACY} other={{ href: "/terms", label: "Terms" }} />;
}
