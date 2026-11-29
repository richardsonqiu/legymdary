import { LOGO } from "@legymdary/shared";
import { cn } from "@/lib/utils";

/**
 * The One Up logo (traced from the brand artwork): a round "one" and a slanted
 * "up" that is also a percent sign, with the accent dot as its bottom ring.
 * Sized by font size like text: "one" matches the x-height of the
 * surrounding text and sits on its baseline.
 */
export function Logo({ className }: { className?: string }) {
  const [x, y, w, h] = LOGO.viewBox;
  return (
    <svg
      role="img"
      aria-label="one up"
      viewBox={`${x} ${y} ${w} ${h}`}
      className={cn("logo inline-block shrink-0", className)}
      style={{ height: `${h / 1000}em`, width: `${w / 1000}em`, verticalAlign: `${-(h + y) / 1000}em` }}
    >
      <path d={LOGO.ink} fill="currentColor" fillRule="evenodd" />
      <circle className="logo-dot" cx={LOGO.dot.cx} cy={LOGO.dot.cy} r={LOGO.dot.r} />
    </svg>
  );
}
