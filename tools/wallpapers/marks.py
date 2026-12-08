"""assets/ui/marks.png: the big marks for lock screens, one pixel per cell, white on transparent:
peace, heart, anarchy (from the trio logo, the heart a little more heart-shaped) and the star with the eye (from the cross avatars).
Prints the x offset, width and height of each, for wallpaper.js."""
from PIL import Image
import numpy as np, json
logo = np.array(Image.open('../../assets/lab/logos/1-trio-transparent.png').convert('RGBA'))[::7, ::7]
cols = [(60, 215, 255), (255, 77, 109), (255, 210, 63)]
ms = [np.all(logo[:, :, :3] == c, axis=2) & (logo[:, :, 3] > 0) for c in cols]
allm = ms[0] | ms[1] | ms[2]; ys, xs = np.where(allm)
ms = [m[ys.min():ys.max() + 1, xs.min():xs.max() + 1] for m in ms]
HEART = """...######....######...
..########..########..
.#########..#########.
.####################.
######################
######################
######################
######################
######################
.####################.
.####################.
..##################..
...################...
....##############....
.....############.....
......##########......
.......########.......
........######........
.........####.........
..........##.........."""
h = np.array([[c == '#' for c in r] for r in HEART.split('\n')])
hy, hx = np.where(ms[1]); ms[1][:] = False; ms[1][hy.min():hy.max() + 1, hx.min():hx.max() + 1] = h
# where each symbol sits inside the trio (cells), so the lock screen keeps the logo's spacing
trio_h = ms[0].shape[0]
parts = []
for m in ms:
    yy, xx = np.where(m); parts.append((m[:, xx.min():xx.max() + 1], int(xx.min())))
a = np.array(Image.open('../../assets/lab/avatars/cross/18-pride.png').convert('RGB')).astype(int)
star = (a.sum(axis=2) < 80)[3::7, 3::7]; ys, xs = np.where(star); star = star[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
items = [('peace', *parts[0]), ('heart', *parts[1]), ('anarchy', *parts[2]), ('star', star, 0)]
H = max(m.shape[0] for _, m, _ in items); W = sum(m.shape[1] + 1 for _, m, _ in items)
out = np.zeros((H, W, 4), np.uint8); x = 0; meta = {}
for name, m, at in items:
    out[:m.shape[0], x:x + m.shape[1]][m] = (255, 255, 255, 255)
    meta[name] = [x, m.shape[1], m.shape[0], at]; x += m.shape[1] + 1
Image.fromarray(out).save('../../assets/ui/marks.png', optimize=True)
print(json.dumps(meta), 'trio width', ms[0].shape[1], 'height', trio_h)
