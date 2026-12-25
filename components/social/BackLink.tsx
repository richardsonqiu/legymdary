import Link from "next/link";
import { ArrowLeftIcon } from "@/components/icons";

export function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} transitionTypes={["nav-back"]} className="-ml-2 inline-flex h-9 items-center gap-1 rounded-lg px-2 text-sm text-zinc-400 hover:bg-zinc-800">
      <ArrowLeftIcon className="h-4 w-4" /> {label}
    </Link>
  );
}
