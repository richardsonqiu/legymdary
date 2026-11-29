import Link from "next/link";
import { SparkIcon } from "@/components/icons";
import { cn } from "@/lib/utils";

/** Marks content written or read by AI. */
export function AiBadge({ label = "AI-assisted", className }: { label?: string; className?: string }) {
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1 rounded-full bg-citron px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-carbon", className)}>
      <SparkIcon className="h-3 w-3" />
      {label}
    </span>
  );
}

/** The standard note under AI content: it can be wrong, and it isn't medical advice. */
export function AiNote({ children, className }: { children?: React.ReactNode; className?: string }) {
  return (
    <p className={cn("text-[11px] leading-snug text-zinc-500", className)}>
      {children ?? "AI-assisted analysis can be inaccurate."} For general fitness and wellness only, not medical advice. Talk to a doctor about
      anything health-related.{" "}
      <Link href="/terms#medical" className="underline">
        Learn more
      </Link>
    </p>
  );
}
