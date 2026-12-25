import type { ShareNode } from "@legymdary/shared";
import { memo, useId, useMemo, type Ref } from "react";
import Svg, { Circle, ClipPath, Defs, G, Image, LinearGradient, Path, Rect, Stop, Text } from "react-native-svg";

type Layout = { w: number; h: number; nodes: ShareNode[] };
type RectNode = Extract<ShareNode, { t: "rect" }>;
/** Small squares in a row (the day grid) drawn as one path per colour: a year is 365 of them. */
type Cells = { t: "cells"; d: string; fill: string; opacity?: number };

const roundRect = ({ x, y, w, h, r = 0 }: RectNode) => {
  const a = Math.min(r, w / 2, h / 2);
  const c = (dx: number, dy: number) => `a${a} ${a} 0 0 1 ${dx} ${dy}`;
  return `M${x + a} ${y}h${w - 2 * a}${c(a, a)}v${h - 2 * a}${c(-a, a)}h${2 * a - w}${c(-a, -a)}v${2 * a - h}${c(a, -a)}z`;
};

function group(nodes: ShareNode[]): (ShareNode | Cells)[] {
  const out: (ShareNode | Cells)[] = [];
  let run: RectNode[] = [];
  const flush = () => {
    if (run.length < 8) out.push(...run);
    else {
      const by = new Map<string, Cells>();
      for (const n of run) {
        const key = `${n.fill}/${n.opacity ?? 1}`;
        const cell = by.get(key) ?? { t: "cells" as const, d: "", fill: n.fill, opacity: n.opacity };
        cell.d += roundRect(n);
        by.set(key, cell);
      }
      out.push(...by.values());
    }
    run = [];
  };
  for (const n of nodes) {
    if (n.t === "rect" && n.w === n.h && (!run.length || run[0].w === n.w)) run.push(n);
    else {
      flush();
      out.push(n);
    }
  }
  flush();
  return out;
}

const turned = (n: { turn?: [number, number, number] }) => (n.turn ? `rotate(${n.turn.join(" ")})` : undefined);

const Node = memo(function Node({ id, uri, ...n }: (ShareNode | Cells) & { id: string; uri: string | null }) {
  switch (n.t) {
    case "rect":
      return <Rect x={n.x} y={n.y} width={n.w} height={n.h} rx={n.r ?? 0} ry={n.r ?? 0} fill={n.fill} opacity={n.opacity} transform={turned(n)} />;
    case "cells":
      return <Path d={n.d} fill={n.fill} opacity={n.opacity} />;
    case "fade":
      return (
        <>
          <Defs>
            <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={n.color} stopOpacity={n.from} />
              <Stop offset="1" stopColor={n.color} stopOpacity={n.to} />
            </LinearGradient>
          </Defs>
          <Rect x={n.x} y={n.y} width={n.w} height={n.h} fill={`url(#${id})`} />
        </>
      );
    case "circle":
      return <Circle cx={n.cx} cy={n.cy} r={n.r} fill={n.fill ?? "none"} stroke={n.stroke} strokeWidth={n.stroke ? (n.sw ?? 1) : 0} opacity={n.opacity} />;
    case "path":
      return <Path d={n.d} fill={n.fill} fillRule="evenodd" stroke={n.stroke} strokeWidth={n.stroke ? (n.sw ?? 1) : 0} strokeLinecap={n.flat ? "butt" : "round"} strokeLinejoin="round" opacity={n.opacity} transform={`translate(${n.x} ${n.y}) scale(${n.scale})`} />;
    case "text":
      return (
        <Text x={n.x} y={n.y} fontSize={n.size} fontFamily={n.font} fill={n.fill} opacity={n.opacity} transform={turned(n)}>
          {n.text}
        </Text>
      );
    case "photo":
      return uri ? (
        <G transform={turned(n)}>
          <Defs>
            <ClipPath id={id}>
              <Rect x={n.x} y={n.y} width={n.w} height={n.h} rx={n.r} ry={n.r} />
            </ClipPath>
          </Defs>
          <G clipPath={`url(#${id})`}>
            <Image href={{ uri }} x={n.ix} y={n.iy} width={n.iw} height={n.ih} preserveAspectRatio="none" />
          </G>
        </G>
      ) : null;
  }
});

/** Draws a laid out share image (packages/shared/src/share/layout.ts); the web paints the same shapes on a canvas. */
export function ShareSvg({ layout, uri, images, width, svgRef }: { layout: Layout; uri: string | null; /** Your own images, by id. */ images?: Record<string, string>; width: number; svgRef?: Ref<Svg> }) {
  const id = useId().replace(/\W/g, "");
  const nodes = useMemo(() => group(layout.nodes), [layout]);
  return (
    <Svg ref={svgRef} width={width} height={(width * layout.h) / layout.w} viewBox={`0 0 ${layout.w} ${layout.h}`}>
      {nodes.map((n, i) => (
        <Node key={`${i}${n.t}`} {...n} id={`s${id}n${i}`} uri={n.t !== "photo" ? null : n.src ? (images?.[n.src] ?? null) : uri} />
      ))}
    </Svg>
  );
}
