"""Phone wallpaper pairs: a lock screen with peace, love and anarchy, and a home screen without them.
Both of a pair are the same size and line up pixel for pixel, so unlocking only makes the symbols go away.
Run from this folder:  python3 make.py   ->  ../../assets/lab/wallpapers/"""
from PIL import Image
import numpy as np

LOGO = '../../assets/lab/logos/1-trio-transparent.png'
OUT = '../../assets/lab/wallpapers/'
W, H = 1440, 3200      # 20:9, the largest common phone screen; narrower phones just crop a little
CY = 1795              # the symbols sit in the free space under the clock, a little below the middle
K = 11                 # one logo pixel -> 11 screen pixels
# iOS draws the home screen a touch greyer than the lock screen (measured: about +12 red, -3 blue),
# so the lock screen gets the same shift and the two look alike once set
LOCK_SHIFT = (12, 0, -3)

# the three symbols from the "trio" logo (drawn there at 7 px per pixel)
logo = np.array(Image.open(LOGO).convert('RGBA'))[::7, ::7]
cols = [(60, 215, 255), (255, 77, 109), (255, 210, 63)]
masks = [np.all(logo[:, :, :3] == c, axis=2) & (logo[:, :, 3] > 0) for c in cols]
allm = masks[0] | masks[1] | masks[2]
ys, xs = np.where(allm)
masks = [m[ys.min():ys.max() + 1, xs.min():xs.max() + 1] for m in masks]

# the logo's heart is very round; this one dips deeper on top and ends in a sharper point, same size
HEART = """
...######....######...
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
h = np.array([[c == '#' for c in r] for r in HEART.strip().split('\n')])
hy, hx = np.where(masks[1])
assert h.shape == (hy.max() - hy.min() + 1, hx.max() - hx.min() + 1)
masks[1][:] = False
masks[1][hy.min():hy.max() + 1, hx.min():hx.max() + 1] = h

mh, mw = masks[0].shape
ox, oy = (W - mw * K) // 2, CY - mh * K // 2
sym = np.zeros((H, W), bool)
for m in masks:
    b = np.kron(m.astype(np.uint8), np.ones((K, K), np.uint8)).astype(bool)
    sym[oy:oy + b.shape[0], ox:ox + b.shape[1]] |= b

def blueprint():
    """the grid of the blueprint banner: thin lines every 36 px, stronger ones every 180 px, centred on the symbols"""
    bg = np.zeros((H, W, 3), np.uint8); bg[:] = (18, 58, 122)
    minor, major = (28, 74, 146), (42, 92, 168)
    for x in range(W):
        d = (x - W // 2) % 180
        if d < 4: bg[:, x] = major
        elif d % 36 < 4: bg[:, x] = minor
    for y in range(H):
        d = (y - CY) % 180
        if d < 4: bg[y, :] = major
        elif d % 36 < 4:
            row = bg[y]; row[np.all(row == (18, 58, 122), axis=1)] = minor
    return bg

def pride():
    """the six stripes of the pride avatars"""
    P = [(228, 3, 3), (255, 140, 0), (255, 237, 0), (0, 128, 38), (0, 77, 255), (117, 7, 135)]
    bg = np.zeros((H, W, 3), np.uint8)
    for i, c in enumerate(P): bg[i * H // 6:(i + 1) * H // 6] = c
    return bg

def save(a, name):
    im = Image.fromarray(a)
    im.save(f'{OUT}{name}-{W}x{H}.png', optimize=True)
    im.resize((W // 4, H // 4), Image.BOX).save(f'{OUT}{name}-preview.png', optimize=True)

for name, bg, ink in [('blueprint', blueprint(), (232, 240, 255)), ('pride', pride(), (12, 11, 16))]:
    save(bg, f'{name}-home')
    lock = bg.copy(); lock[sym] = ink
    lock = np.clip(lock.astype(int) + LOCK_SHIFT, 0, 255).astype(np.uint8)
    save(lock, f'{name}-lock')
print('ok')
