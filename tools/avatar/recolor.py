"""Makes the "on black" colours of my avatar (assets/px/me-big*.png and me.png are the hot pink originals).
Each pixel is split into background, black and pink, and put back together with the new colours,
so the small, smoothed footer avatar comes out right too. Run from the site's root folder."""
import numpy as np
from PIL import Image
BG, INK, PINK = (10, 6, 8), (0, 0, 0), (255, 61, 151)
# the same colours as the "… on black" avatars in the Lab
COLOURS = {"white": ((10, 10, 10), (242, 242, 242)), "purple": ((10, 10, 15), (155, 77, 255)),
           "gold": ((12, 10, 6), (255, 200, 46)), "red": ((10, 6, 6), (224, 38, 46)), "acid": ((10, 10, 10), (182, 255, 46))}
M = np.array([BG, INK, PINK], float).T
A = np.vstack([M, np.ones(3)])
for name, (bg, fg) in COLOURS.items():
    N = np.array([bg, INK, fg], float).T
    for src in ["me-big", "me-big-blink", "me-big-half", "me-big-left", "me-big-right", "me"]:
        im = np.asarray(Image.open(f"assets/px/{src}.png").convert("RGB"), float)
        px = im.reshape(-1, 3)
        w = np.linalg.lstsq(A, np.vstack([px.T, np.ones(len(px))]), rcond=None)[0].clip(0, None)
        w /= w.sum(0)
        out = (N @ w).T.clip(0, 255).round().astype(np.uint8).reshape(im.shape)
        dst = src.replace("me-big", f"me-big-{name}") if src != "me" else f"me-{name}"
        Image.fromarray(out).save(f"assets/px/{dst}.png", optimize=True)
