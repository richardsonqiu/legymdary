import { LegalPage } from "@/components/legal/LegalPage";
import { TERMS } from "@/lib/legal";

export const metadata = { title: "Terms", description: "The rules for using One Up." };

export default function TermsPage() {
  return <LegalPage title="Terms and Conditions" sections={TERMS} other={{ href: "/privacy", label: "Privacy Policy" }} />;
}
