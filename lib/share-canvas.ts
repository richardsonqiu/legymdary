import { SHARE_FONTS, type ShareNode } from "@legymdary/shared";

/** Paints a laid out share image (packages/shared/src/share/layout.ts) on a canvas. Browser only. */

let fonts: Promise<void> | null = null;
/** Loads the share fonts once. A font that fails falls back to the system one. */
export function loadShareFonts(): Promise<void> {
  return (fonts ??= Promise.all(
    SHARE_FONTS.map(async (name) => {
      const f = new FontFace(name, `url("/share-fonts/${name}.ttf")`);
      document.fonts.add(await f.load());
    }),
  ).then(
    () => undefined,
    () => {
      fonts = null;
    },
  ));
}

const FALLBACK = `system-ui, "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;

export function paintShare(ctx: CanvasRenderingContext2D, layout: { w: number; h: number; nodes: ShareNode[] }, photo: CanvasImageSource | null, images: Record<string, CanvasImageSource> = {}) {
  const k = ctx.canvas.width / layout.w;
  ctx.setTransform(k, 0, 0, k, 0, 0);
  ctx.clearRect(0, 0, layout.w, layout.h);
  ctx.textBaseline = "alphabetic";
  ctx.imageSmoothingQuality = "high";
  for (const n of layout.nodes) {
    ctx.save();
    if ("turn" in n && n.turn) {
      const [deg, cx, cy] = n.turn;
      ctx.translate(cx, cy);
      ctx.rotate((deg * Math.PI) / 180);
      ctx.translate(-cx, -cy);
    }
    if ("opacity" in n && n.opacity != null) ctx.globalAlpha = n.opacity;
    switch (n.t) {
      case "rect":
        ctx.fillStyle = n.fill;
        if (n.r) {
          ctx.beginPath();
          ctx.roundRect(n.x, n.y, n.w, n.h, n.r);
          ctx.fill();
        } else ctx.fillRect(n.x, n.y, n.w, n.h);
        break;
      case "fade": {
        const g = ctx.createLinearGradient(0, n.y, 0, n.y + n.h);
        g.addColorStop(0, alpha(n.color, n.from));
        g.addColorStop(1, alpha(n.color, n.to));
        ctx.fillStyle = g;
        ctx.fillRect(n.x, n.y, n.w, n.h);
        break;
      }
      case "circle":
        ctx.beginPath();
        ctx.arc(n.cx, n.cy, n.r, 0, Math.PI * 2);
        if (n.fill) {
          ctx.fillStyle = n.fill;
          ctx.fill();
        }
        if (n.stroke) {
          ctx.strokeStyle = n.stroke;
          ctx.lineWidth = n.sw ?? 1;
          ctx.stroke();
        }
        break;
      case "path":
        ctx.translate(n.x, n.y);
        ctx.scale(n.scale, n.scale);
        if (n.fill !== "none") {
          ctx.fillStyle = n.fill;
          ctx.fill(new Path2D(n.d), "evenodd");
        }
        if (n.stroke) {
          ctx.strokeStyle = n.stroke;
          ctx.lineWidth = n.sw ?? 1;
          ctx.lineCap = n.flat ? "butt" : "round";
          ctx.lineJoin = "round";
          ctx.stroke(new Path2D(n.d));
        }
        break;
      case "text":
        ctx.fillStyle = n.fill;
        ctx.font = `${n.size}px "${n.font}", ${FALLBACK}`;
        ctx.fillText(n.text, n.x, n.y);
        break;
      case "photo": {
        const source = n.src ? images[n.src] : photo;
        if (!source) break;
        ctx.beginPath();
        ctx.roundRect(n.x, n.y, n.w, n.h, n.r);
        ctx.clip();
        ctx.drawImage(source, n.ix, n.iy, n.iw, n.ih);
        break;
      }
    }
    ctx.restore();
  }
}

const alpha = (hex: string, a: number) => {
  const v = parseInt(hex.slice(1), 16);
  return `rgba(${v >> 16},${(v >> 8) & 255},${v & 255},${a})`;
};
