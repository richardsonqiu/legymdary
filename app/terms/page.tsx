import Link from "next/link";
import { ContactLink, LegalPage, Section } from "@/components/legal/LegalPage";

export const metadata = { title: "Terms of Service" };

/** Public terms of service (linked from the landing page and required by Oura's developer review). */
export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of Service"
      intro={
        <p>
          These terms apply when you use One Up on the web, iPhone or Android. By creating an account or using the app, you agree to them.
          Please also read our{" "}
          <Link href="/privacy" className="underline">
            Privacy Policy
          </Link>
          .
        </p>
      }
    >
      <Section title="1. Beta">
        <p>
          One Up is in beta. Features will change, some may break, and we may reset or remove features while we improve it. We&apos;ll keep
          your data safe throughout, and give notice before any change that affects it.
        </p>
      </Section>

      <Section id="medical" title="2. Not medical advice">
        <p>
          <b>
            One Up is for general fitness and wellness only. It is not a medical device, and it does not diagnose, treat, cure, monitor or
            prevent any disease or medical condition.
          </b>
        </p>
        <ul>
          <li>
            Scores such as readiness, sleep and strain, and calorie and macro targets, meal quality and training suggestions, are estimates to
            help you build better habits. They aren&apos;t clinical measurements.
          </li>
          <li>
            Don&apos;t use One Up to make medical decisions, and don&apos;t delay or ignore professional advice because of something in the app.
            Talk to a doctor before starting a diet or training plan, especially if you are pregnant, have a medical condition, an eating
            disorder or take medication.
          </li>
          <li>If you think you have a medical emergency, call your local emergency number.</li>
        </ul>
      </Section>

      <Section id="ai" title="3. AI-assisted features">
        <p>
          Some features use AI and are labelled &quot;AI&quot; in the app: meal estimates from photos or descriptions, reading body-scan values,
          and the coach&apos;s brief and answers. AI can be inaccurate or incomplete. Check estimates before relying on them, and edit anything
          that looks wrong. AI output isn&apos;t medical, nutritional or professional advice. We don&apos;t use Oura data with AI systems (see
          the Privacy Policy).
        </p>
      </Section>

      <Section title="4. Your account">
        <ul>
          <li>You must be at least 16 and give accurate sign-up details.</li>
          <li>Keep your login safe. You are responsible for activity on your account.</li>
          <li>You can delete your account at any time in Connections → Delete account.</li>
        </ul>
      </Section>

      <Section title="5. Your data stays yours">
        <p>
          You keep full ownership of your personal and health data, including what you log and what you import from devices. You give us
          permission to store and process it only to provide One Up to you, as described in the Privacy Policy. You can export it at any time,
          and when you delete it, it&apos;s gone.
        </p>
      </Section>

      <Section id="oura" title="6. Third-party services: Oura, Garmin, Apple Health, Health Connect">
        <ul>
          <li>
            Connecting a device is optional. Each one is provided by its own company under its own terms, and isn&apos;t affiliated with One
            Up.
          </li>
          <li>
            <b>Oura:</b> the Oura features need an active Oura account, and Oura Ring Gen3 and newer also need an active Oura Membership.
            They depend on Oura&apos;s API, so they may be unavailable or change when Oura&apos;s service is down or changed. Oura isn&apos;t
            responsible for One Up.
          </li>
          <li>Garmin, Apple Health and Health Connect features likewise depend on those services and the permissions you grant.</li>
          <li>We aren&apos;t responsible for third-party services, their data or their downtime, but we&apos;ll handle their data as our Privacy Policy says.</li>
        </ul>
      </Section>

      <Section title="7. Acceptable use">
        <p>Don&apos;t:</p>
        <ul>
          <li>access other people&apos;s accounts or data, or try to break or overload the service;</li>
          <li>scrape, reverse engineer or resell One Up, its API or data from it;</li>
          <li>upload unlawful, harmful or infringing content, or photos of other people without their permission;</li>
          <li>use One Up to provide medical services to others.</li>
        </ul>
        <p>We may suspend accounts that break these rules.</p>
      </Section>

      <Section title="8. Fees">
        <p>
          One Up is free during the beta. If we introduce paid plans, we&apos;ll tell you in advance, and nothing you already use will be
          charged without your agreement. We won&apos;t charge specifically for Oura-connected features, and won&apos;t use Oura data with AI
          systems, without Oura&apos;s prior written consent.
        </p>
      </Section>

      <Section title="9. Changes and ending">
        <p>
          We may update these terms. We&apos;ll post changes here, and for significant ones tell you in the app or by email before they take
          effect. You can stop using One Up and delete your account at any time. We may end the service with reasonable notice, and you&apos;ll
          be able to export your data first.
        </p>
      </Section>

      <Section title="10. Disclaimers and liability">
        <p>
          One Up is provided &quot;as is&quot; and &quot;as available&quot;, without warranties of any kind, including accuracy, fitness for a
          particular purpose or uninterrupted availability. To the extent the law allows, we aren&apos;t liable for indirect or consequential
          losses, or for decisions you make based on the app. Nothing in these terms limits liability that can&apos;t be limited by law, or
          your rights as a consumer.
        </p>
      </Section>

      <Section title="11. Law">
        <p>
          These terms are governed by the laws of Singapore, without affecting the mandatory consumer protections of the country where you
          live.
        </p>
      </Section>

      <Section title="12. Contact">
        <p>
          Questions about these terms: <ContactLink />.
        </p>
      </Section>
    </LegalPage>
  );
}
