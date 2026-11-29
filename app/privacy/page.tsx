import Link from "next/link";
import { ContactLink, LegalPage, Section } from "@/components/legal/LegalPage";

export const metadata = { title: "Privacy Policy" };

/** Public privacy policy (linked from the landing page and required by Oura's developer review). */
export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      intro={
        <p>
          One Up (&quot;we&quot;, &quot;us&quot;) is a training, food and recovery diary on the web, iPhone and Android, currently in beta. This
          policy explains what we collect, why, who processes it, how long we keep it and how you can see or delete it. Health data is
          personal, so we collect only what the app needs and we never sell it.
        </p>
      }
    >
      <Section title="1. What we collect">
        <ul>
          <li>
            <b>Account:</b> your email address, your name, and either a password (stored only as a salted scrypt hash) or your Google sign-in.
          </li>
          <li>
            <b>What you log:</b> meals (name, time, calories and nutrients, and an optional small photo thumbnail), skipped meals, workouts and
            sets, body weight, measurements, body-composition scan values, goals and preferences.
          </li>
          <li>
            <b>Connected devices</b> (only if you connect them): Garmin, Oura, Apple Health on iPhone and Health Connect on Android. See
            sections 2 and 3.
          </li>
          <li>
            <b>Technical:</b> a sign-in session, your time zone (so days start at your midnight), and on the phone a sign-in token stored in the
            device&apos;s secure storage (we keep only its hash). For AI features we log token counts and cost, not the content.
          </li>
        </ul>
        <p>We don&apos;t use advertising trackers, we don&apos;t show ads, and we don&apos;t build profiles for anyone else.</p>
      </Section>

      <Section id="oura" title="2. Oura data">
        <p>If you connect an Oura Ring, you sign in on Oura&apos;s site and approve access. We request only these Oura scopes:</p>
        <table>
          <thead>
            <tr>
              <th>Scope</th>
              <th>What we read</th>
              <th>Why we need it</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <b>daily</b>
              </td>
              <td>
                Daily sleep, readiness and activity summaries; sleep periods (duration, stages, sleep heart rate and HRV, breathing rate);
                daily stress, resilience, VO2 max and cardiovascular age.
              </td>
              <td>
                To show last night&apos;s sleep and readiness, steps and calories, and to compute your recovery trends and daily calorie
                target.
              </td>
            </tr>
            <tr>
              <td>
                <b>workout</b>
              </td>
              <td>Workouts recorded by the ring: type, time, duration, distance, calories, heart rate.</td>
              <td>To show your activities on the timeline and count them in your training load and calorie burn.</td>
            </tr>
            <tr>
              <td>
                <b>spo2</b>
              </td>
              <td>Average blood-oxygen level during sleep.</td>
              <td>To show it with your sleep and flag unusually low nights.</td>
            </tr>
          </tbody>
        </table>
        <p>
          We don&apos;t request your Oura profile (personal info), daytime heart rate, tags or sessions. We use Oura data only to provide One
          Up&apos;s features to you.
        </p>
        <ul>
          <li>
            <b>Storage and retention:</b> we store the daily summaries, sleep periods and workouts above for as long as Oura stays connected,
            and never longer than about <b>13 months</b>. Older Oura data is deleted automatically. We don&apos;t keep Oura data longer than
            needed to provide the service.
          </li>
          <li>
            <b>No Oura MCP data:</b> One Up doesn&apos;t use Oura&apos;s MCP server, and we don&apos;t cache or store any data from it.
          </li>
          <li>
            <b>Never sent to AI:</b> we don&apos;t feed Oura data into AI models or large language models (LLMs) for prompting, evaluation or
            training. If you have Oura connected, the AI coach works only from data you logged yourself, and none of your watch or ring data
            is sent to it. This won&apos;t change without Oura&apos;s prior written consent and an update to this policy.
          </li>
          <li>
            <b>Never sold or shared:</b> Oura data isn&apos;t sold, rented or shared with anyone except the infrastructure providers in section
            5, which store it on our behalf.
          </li>
        </ul>
        <p>
          <b>Disconnecting and deletion (72-hour rule):</b> you can disconnect Oura at any time in the app (Connections → Oura →
          Disconnect). We then revoke our access with Oura and delete all your Oura data at once. If you revoke One Up&apos;s access from your
          Oura account instead, we detect it at our next daily sync and delete the data the same way. You can also ask us to delete your
          data (section 8). In every case all your Oura personal data is deleted from our servers and backups <b>within 72 hours</b>.
        </p>
      </Section>

      <Section title="3. Garmin, Apple Health and Health Connect">
        <ul>
          <li>
            <b>Garmin:</b> with your Garmin login, we import your sleep, HRV, resting heart rate, Body Battery, stress, steps, calories,
            activities and weigh-ins. Disconnecting deletes the stored login; you can also choose to delete the imported data.
          </li>
          <li>
            <b>Apple Health and Health Connect:</b> the One Up phone app reads steps, calories, resting heart rate, sleep, weight and workouts
            from your phone only when you tap Sync now, and only the types you allow. You can also upload an Apple Health export on the web.
          </li>
        </ul>
      </Section>

      <Section title="4. How we use your data">
        <ul>
          <li>To run the app: show your day, compute scores, targets, trends and recaps, and keep your devices in sync.</li>
          <li>To keep it secure and working: sign-in, abuse prevention (rate limits) and fixing errors.</li>
          <li>To contact you about your account or this policy. No marketing emails without your opt-in.</li>
        </ul>
        <p>
          Most analysis uses fixed rules in our own code, not AI. We don&apos;t make decisions with legal or similarly significant effects
          about you by automated means.
        </p>
      </Section>

      <Section id="ai" title="5. AI features and who processes your data">
        <p>
          Some features are AI-assisted and are marked with an &quot;AI&quot; label in the app: estimating a meal from a photo or description,
          reading the numbers off a body-composition scan, and the daily coach&apos;s brief and its answers. For these we send only what the
          feature needs to Anthropic (Claude): the meal photo or text, the scan image, or a summary of your day&apos;s numbers without your
          name or email. As set out in section 2, <b>Oura data is never included</b>. Under Anthropic&apos;s commercial terms, these inputs
          aren&apos;t used to train its models.
        </p>
        <p>We use these processors, each only to run One Up:</p>
        <table>
          <thead>
            <tr>
              <th>Processor</th>
              <th>Purpose</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Vercel</td>
              <td>Hosting the web app and API</td>
            </tr>
            <tr>
              <td>Turso (libSQL)</td>
              <td>Database storage</td>
            </tr>
            <tr>
              <td>Anthropic</td>
              <td>The AI-assisted features above (never Oura data)</td>
            </tr>
            <tr>
              <td>Google</td>
              <td>Sign in with Google (if you use it)</td>
            </tr>
            <tr>
              <td>Garmin, Oura</td>
              <td>Sources of the data you choose to connect</td>
            </tr>
          </tbody>
        </table>
        <p>
          We don&apos;t sell your personal data or &quot;share&quot; it for cross-context behavioral advertising, as those terms are defined in
          California law.
        </p>
      </Section>

      <Section title="6. How long we keep data">
        <ul>
          <li>Your account and what you log: until you delete it or delete your account.</li>
          <li>Oura data: while Oura is connected, at most about 13 months (section 2).</li>
          <li>
            After you delete your account: removed from our database immediately and from backups within 72 hours. AI processors keep inputs
            only as their own retention policies allow.
          </li>
        </ul>
      </Section>

      <Section title="7. Security and breach notification">
        <ul>
          <li>All traffic is encrypted in transit with HTTPS (TLS).</li>
          <li>
            Data is stored with providers that encrypt it at rest. Garmin and Oura access tokens are additionally encrypted by the app with
            AES-256-GCM, passwords are hashed with scrypt, and phone sign-in tokens are stored only as hashes.
          </li>
          <li>Access to production systems is limited to the people who run One Up, and every request is checked against your account.</li>
        </ul>
        <p>
          If a breach affects your personal data, we will notify you and the relevant authorities without undue delay, and within 72 hours of
          becoming aware of it where the law requires. If Oura data is involved, we will also notify Oura as our agreement with Oura requires.
          We will tell you what happened, what data was affected and what you can do.
        </p>
      </Section>

      <Section id="rights" title="8. Your rights and choices">
        <ul>
          <li>
            <b>See and export:</b> Connections → Export your data (CSV).
          </li>
          <li>
            <b>Correct:</b> edit or delete any entry in the app.
          </li>
          <li>
            <b>Disconnect a device:</b> Connections. For Oura, this deletes all Oura data.
          </li>
          <li>
            <b>Delete everything:</b> Connections → Delete account. This deletes your account and all its data at once, including data from
            every connected device, and revokes Oura access.
          </li>
          <li>
            <b>Ask us:</b> email <ContactLink /> to access, correct, delete or move your data, object to or restrict processing, or withdraw
            consent. We answer within 30 days, and complete deletion requests within 72 hours.
          </li>
        </ul>
        <p>
          These rights apply under the GDPR and UK GDPR (EU and UK), the CCPA as amended by the CPRA (California) and Singapore&apos;s PDPA,
          and we offer them to everyone. We process your data to provide the service you asked for (contract), with your consent for health
          data and connected devices, and for our legitimate interest in keeping the app secure. You can also complain to your local data
          protection authority.
        </p>
      </Section>

      <Section title="9. Children">
        <p>One Up isn&apos;t meant for anyone under 16, and we don&apos;t knowingly collect their data.</p>
      </Section>

      <Section title="10. International transfers">
        <p>
          Our providers may process data outside your country, including in the United States. Where the law requires, we rely on safeguards
          such as the EU Standard Contractual Clauses.
        </p>
      </Section>

      <Section title="11. Changes">
        <p>
          We will post changes here and update the date above. For significant changes, we will tell you in the app or by email before they
          take effect.
        </p>
      </Section>

      <Section title="12. Contact">
        <p>
          Questions or requests about privacy: <ContactLink />. See also our <Link href="/terms" className="underline">Terms of Service</Link>.
        </p>
      </Section>
    </LegalPage>
  );
}
