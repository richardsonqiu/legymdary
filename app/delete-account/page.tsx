import Link from "next/link";
import { DELETE_ASK } from "@legymdary/shared";
import { BackLink } from "@/components/BackLink";
import { Contact } from "@/components/legal/LegalPage";
import { DeleteAccount } from "@/components/legal/DeleteAccount";
import { buttonClass } from "@/components/ui";
import { getConsent } from "@/lib/consent";
import { getSessionUser } from "@/lib/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Delete your account" };

/** Open to everyone: the app stores want a link that works without the app. */
export default async function DeleteAccountPage() {
  const user = await getSessionUser();
  const signedIn = !!user?.id && !!(await getConsent(user.id));
  return (
    <main className="mx-auto max-w-md space-y-5 px-5 pb-20 pt-[max(1.5rem,env(safe-area-inset-top))]">
      <BackLink href="/" />
      <h1 className="text-3xl font-semibold tracking-tight">Delete your One Up account</h1>
      <p className="text-zinc-300">{DELETE_ASK}</p>
      {signedIn ? (
        <DeleteAccount />
      ) : (
        <>
          <ol className="list-decimal space-y-1.5 pl-5 text-zinc-300">
            <li>Sign in, here or in the phone app.</li>
            <li>Open Profile, then Privacy and data.</li>
            <li>Choose Delete my account.</li>
          </ol>
          <Link href="/login" className={buttonClass("primary", "lg", "w-full")}>
            Sign in
          </Link>
        </>
      )}
      <div className="text-sm text-zinc-400">
        <Contact />
      </div>
    </main>
  );
}
