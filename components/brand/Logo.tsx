import { LOGO, LOGO_MARK } from "@legymdary/shared";
import { cn } from "@/lib/utils";

/**
 * The One Up logo: a round "one" and a slanted "up" that is also a percent
 * sign (the u is the top ring, the p stem the slash, the accent dot the bottom
 * ring): one percent better every day. Sized by font size like text:
 * "one" matches the x-height of the surrounding text and sits on its baseline.
 * `mark` draws just the percent sign.
 */
export function Logo({ className, mark = false }: { className?: string; mark?: boolean }) {
  const g = mark ? LOGO_MARK : LOGO;
  const [x, y, w, h] = g.viewBox;
  return (
    <svg
      role="img"
      aria-label="one up"
      viewBox={`${x} ${y} ${w} ${h}`}
      className={cn("logo inline-block shrink-0", className)}
      style={{ height: `${h / 1000}em`, width: `${w / 1000}em`, verticalAlign: `${-(h + y) / 1000}em` }}
    >
      {"one" in g && <path d={g.one} fill="none" stroke="currentColor" strokeWidth={g.stroke} />}
      <path transform={`matrix(1 0 ${-g.lean} 1 0 0)`} d={g.up} fill="none" stroke="currentColor" strokeWidth={g.stroke} />
      <circle className="logo-dot" cx={g.dot.cx} cy={g.dot.cy} r={g.dot.r} />
    </svg>
  );
}
