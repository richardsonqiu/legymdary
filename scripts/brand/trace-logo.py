"""
Traces the One Up wordmark (scripts/brand/oneup-wordmark.png, the supplied
artwork) into vector paths: scripts/brand/one-up-logo.json.
Run: pip install potracer numpy pillow
     python3 scripts/brand/trace-logo.py scripts/brand/oneup-wordmark.png scripts/brand/one-up-logo.json
Then: node scripts/gen-icons.mjs

The letters become one filled path ("ink", even-odd), the green dot an exact
circle, so the colours can be set per theme. Units: 1000 per em with the
x-height of "n" = 548 and the baseline at 0, like text.
"""
import json, sys
import numpy as np
from PIL import Image, ImageFilter
import potrace

src = sys.argv[1]
im0 = Image.open(src).convert("RGBA")
# Pad: the source is cropped tight to the letters.
im = Image.new("RGBA", (im0.width + 40, im0.height + 40), (0, 0, 0, 0))
im.paste(im0, (20, 20))
UP = int(sys.argv[3]) if len(sys.argv) > 3 else 4
im = im.resize((im.width * UP, im.height * UP), Image.LANCZOS)
a = np.asarray(im).astype(float)
r, g, b = a[..., 0], a[..., 1], a[..., 2]
# Smooth the edges a little so the trace follows curves, not pixels.
al = np.asarray(im.getchannel("A").filter(ImageFilter.GaussianBlur(3))).astype(float) / 255
green = ((r + g) / 2 - b) > 60
ink = (al > 0.5) & ~green
dotm = (al > 0.5) & green

# "one" bounds: ink columns left of the first big gap -> measure x-height from the "o"
cols = ink.any(axis=0)
xs = np.where(cols)[0]
# o = first run of columns
run_end = xs[0]
while cols[run_end + 1]: run_end += 1
o_rows = np.where(ink[:, xs[0]:run_end + 1].any(axis=1))[0]
o_top, o_bot = o_rows[0], o_rows[-1] + 1
# baseline: bottom of "n" stems ~ bottom of the o (o overshoots slightly); use the n
n_start = run_end + 1
while not cols[n_start]: n_start += 1
n_end = n_start
while cols[n_end + 1]: n_end += 1
n_rows = np.where(ink[:, n_start:n_end + 1].any(axis=1))[0]
n_top, base = n_rows[0], n_rows[-1] + 1
k = 548 / (base - n_top)  # n height = x-height 548
print("o", o_top, o_bot, "n", n_top, base, "k", k, file=sys.stderr)

X = lambda x: round((x - xs[0]) * k, 1)
Y = lambda y: round((y - base) * k, 1)

bm = potrace.Bitmap(~ink)
plist = bm.trace(turdsize=20, alphamax=1.2, opticurve=True, opttolerance=0.4)
parts = []
for c in plist:
    sp = c.start_point
    d = [f"M{X(sp.x)} {Y(sp.y)}"]
    for s in c.segments:
        if s.is_corner:
            d.append(f"L{X(s.c.x)} {Y(s.c.y)}L{X(s.end_point.x)} {Y(s.end_point.y)}")
        else:
            d.append(f"C{X(s.c1.x)} {Y(s.c1.y)} {X(s.c2.x)} {Y(s.c2.y)} {X(s.end_point.x)} {Y(s.end_point.y)}")
    parts.append("".join(d) + "Z")
path = "".join(parts)

ys_d, xs_d = np.where(dotm)
cx, cy = xs_d.mean(), ys_d.mean()
rad = (dotm.sum() / np.pi) ** 0.5
dot = {"cx": X(cx), "cy": Y(cy), "r": round(rad * k, 1)}

rows = np.where((ink | dotm).any(axis=1))[0]
allx = np.where((ink | dotm).any(axis=0))[0]
vb = [0, Y(rows[0]), X(allx[-1] + 1), round((rows[-1] + 1 - rows[0]) * k, 1)]

json.dump({"ink": path, "dot": dot, "viewBox": vb}, open(sys.argv[2], "w"))
print(len(path), dot, vb, file=sys.stderr)
