import { BackButton } from "@/components/back";
import { ArrowLeftIcon } from "@/components/icons";

/** "← Back" above a page that was opened from another one. `href` is where it goes when there is no page before it. */
export function BackLink({ href }: { href: string }) {
  return (
    <BackButton fallback={href} className="-ml-2 inline-flex h-9 items-center gap-1 rounded-lg px-2 text-sm text-zinc-400 hover:bg-zinc-800">
      <ArrowLeftIcon className="h-4 w-4" /> Back
    </BackButton>
  );
}
