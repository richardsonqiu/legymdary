import { cn } from "@/lib/utils";

/** Initial in a circle; there are no profile pictures. */
export function Avatar({ name, className }: { name: string; className?: string }) {
  return (
    <span aria-hidden className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-citron text-sm font-semibold text-carbon", className)}>
      {([...name.trim()][0] ?? "?").toUpperCase()}
    </span>
  );
}
