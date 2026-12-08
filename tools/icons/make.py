"""The home-screen icons and the static favicon: the Hrot star in gold on black, drawn from its real pixels.
Reads the gold avatar from the Lab (it is drawn on a 7 px grid), writes assets/ui/icon-*.png and favicon.svg.
Run from the site's root folder."""
import numpy as np
from PIL import Image
GOLD, BG = (255, 200, 46), (11, 11, 11)
a = np.asarray(Image.open("assets/lab/avatars/cross/08-black-gold.png").convert("RGB"))
g = a[3::7, 3::7]                                  # one sample per 7 px cell
on = g[:, :, 0] > 128                               # gold cells (the eye's black cells stay off)
ys, xs = np.where(on); on = on[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
h, w = on.shape

def icon(size, scale):
    im = Image.new("RGB", (size, size), BG)
    px = Image.fromarray(np.where(on[:, :, None], GOLD, BG).astype(np.uint8)).resize((w * scale, h * scale), Image.NEAREST)
    im.paste(px, ((size - w * scale) // 2, (size - h * scale) // 2))
    return im

icon(512, 3).save("assets/ui/star-512.png", optimize=True)
icon(192, 1).resize((192, 192)).save("assets/ui/star-192.png", optimize=True)
icon(180, 1).save("assets/ui/star-180.png", optimize=True)

# favicon.svg: the same cells as rectangles, one per run in each row
pad = 6; side = max(w, h) + 2 * pad; ox, oy = (side - w) // 2, (side - h) // 2
rects = []
for y in range(h):
    x = 0
    while x < w:
        if on[y, x]:
            s = x
            while x < w and on[y, x]: x += 1
            rects.append(f"M{s + ox} {y + oy}h{x - s}v1h-{x - s}z")
        else: x += 1
svg = (f"<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 {side} {side}' shape-rendering='crispEdges'>"
       f"<rect width='{side}' height='{side}' fill='#0b0b0b'/><path fill='#ffc82e' d='{''.join(rects)}'/></svg>")
open("favicon.svg", "w").write(svg)
print(w, h, len(svg))
