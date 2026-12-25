import { redirect } from "next/navigation";
import { auth, signOut } from "@/auth";
import { getConsent } from "@/lib/consent";

/** Where a browser still signed in to a deleted account ends up. Anyone with a live account is sent home. */
export async function GET() {
  const id = (await auth())?.user?.id;
  if (id && (await getConsent(id))) redirect("/dashboard");
  await signOut({ redirect: false });
  redirect("/login");
}
