import { badgeArt, type Badge } from "@legymdary/shared";
import { cn } from "@/lib/utils";

/** One badge. The same shapes go on the phone and in share images (badges.ts). Not earned yet: grey. */
export function BadgeArt({ badge, earned = true, className }: { badge: Badge; earned?: boolean; className?: string }) {
  const art = badgeArt(badge, earned);
  return (
    <svg viewBox={`0 0 ${art.w} ${art.h}`} aria-hidden className={cn("shrink-0", !earned && "opacity-45", className)}>
      {art.nodes.map((n, i) =>
        n.t === "path" ? (
          <path key={i} d={n.d} fill={n.fill} stroke={n.stroke} strokeWidth={n.sw} strokeLinecap="round" strokeLinejoin="round" transform={`translate(${n.x} ${n.y}) scale(${n.scale})`} />
        ) : n.t === "circle" ? (
          <circle key={i} cx={n.cx} cy={n.cy} r={n.r} fill={n.fill} />
        ) : n.t === "text" ? (
          <text key={i} x={n.x} y={n.y} fontSize={n.size} fontWeight={700} fill={n.fill} style={{ fontFamily: "var(--font-sans)" }}>
            {n.text}
          </text>
        ) : null,
      )}
    </svg>
  );
}
