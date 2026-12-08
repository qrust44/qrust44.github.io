# Vyrobí pixelové logo a ikony z fotky bobra: python3 make-logo.py <fotka> src
# Detailní bobr z fotky je logo pro obchod a stránku rozšíření (128, 48). Do lišty prohlížeče jde
# jednoduchá ručně kreslená hlava bobra 16×16 (toolbar16/32/48), ta je čitelná i v malém.
# Pozadí se hledá jen v plném rozlišení a jen od horního a pravého okraje (bobr vyplňuje celý levý dolní roh,
# tmavá srst uvnitř je pořád bobr). Pak zmenšení, omezení palety, tmavě modré pozadí, obrys a zaoblené rohy ikon.
import sys
from collections import deque
from PIL import Image, ImageEnhance, ImageFilter

src = Image.open(sys.argv[1]).convert('RGB').filter(ImageFilter.MedianFilter(7))  # méně chlupů, méně detailů
OUT = sys.argv[2]
BG = (9, 30, 58)
EDGE = (3, 12, 26)

def background_mask(img):
    """True = pozadí. Flood fill z horního a pravého okraje přes tmavé pixely rozmazaného obrázku."""
    g = img.convert('L').filter(ImageFilter.GaussianBlur(5))
    W, H = g.size
    px = g.load()
    TH = 30
    bg = bytearray(W * H)
    q = deque()
    for x in range(W):
        if px[x, 0] < TH: q.append((x, 0))
    for y in range(H):
        if px[W - 1, y] < TH: q.append((W - 1, y))
    for p in q: bg[p[1] * W + p[0]] = 1
    while q:
        x, y = q.popleft()
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= nx < W and 0 <= ny < H and not bg[ny * W + nx] and px[nx, ny] < TH:
                bg[ny * W + nx] = 1; q.append((nx, ny))
    m = Image.frombytes('L', (W, H), bytes(b * 255 for b in bg))
    # díry a chlupy na okraji: pozadí trochu zmenšit, ať se nevykusuje srst
    return m.filter(ImageFilter.MinFilter(9))

MASK = background_mask(src)

def pixelate(n, colors, crop):
    im = src.crop(crop)
    im = ImageEnhance.Contrast(im).enhance(1.15)
    im = ImageEnhance.Color(im).enhance(1.1)
    small = im.resize((n, n), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1, 60, 2))
    mask = MASK.crop(crop).resize((n, n), Image.BOX).load()
    q = small.quantize(colors=colors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGB')
    qp = q.load()
    for y in range(n):
        for x in range(n):
            if mask[x, y] > 140: qp[x, y] = BG
    return q

def outline(im):
    n = im.size[0]; p = im.load(); edge = []
    for y in range(n):
        for x in range(n):
            if p[(x, y)] == BG and any(0 <= x + dx < n and 0 <= y + dy < n and p[(x + dx, y + dy)] not in (BG, EDGE) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                edge.append((x, y))
    for e in edge: p[e] = EDGE
    return im

def corners(im, r):
    im = im.convert('RGBA'); n = im.size[0]; p = im.load()
    for y in range(n):
        for x in range(n):
            for cx, cy in ((r - 0.5, r - 0.5), (n - r - 0.5, r - 0.5), (r - 0.5, n - r - 0.5), (n - r - 0.5, n - r - 0.5)):
                inx = (x < r and cx < n / 2) or (x >= n - r and cx > n / 2)
                iny = (y < r and cy < n / 2) or (y >= n - r and cy > n / 2)
                if inx and iny and ((x - cx) ** 2 + (y - cy) ** 2) > r ** 2: p[(x, y)] = (0, 0, 0, 0)
    return im

crops = {'b': (110, 40, 790, 720)}
logo = outline(pixelate(56, 22, crops['b']))
logo.save(f'{OUT}/img/logo.png')
# 128: 112 px kresby + 8 px průhledný okraj, jak radí Chrome Web Store
icon = Image.new('RGBA', (128, 128), (0, 0, 0, 0))
icon.paste(corners(logo.resize((112, 112), Image.NEAREST), 14), (8, 8))
icon.save(f'{OUT}/icons/icon128.png')
corners(outline(pixelate(48, 20, crops['b'])), 6).save(f'{OUT}/icons/icon48.png')

# Ikona do lišty: písmeno H ze dvou klád a příčky na modrém čtverci. Jednoduchá a čitelná i v 16 px.
PAL = {'B': (42, 120, 214), 'S': (24, 88, 170), 'o': (36, 18, 6), 'b': (156, 92, 42), 'd': (112, 62, 26), 'l': (222, 168, 102), 'y': (246, 218, 166)}
n = 16
g = [['B'] * n for _ in range(n)]
for x, y in [(0, 0), (1, 0), (2, 0), (0, 1), (0, 2)]:  # zaoblené rohy
    for X, Y in [(x, y), (n - 1 - x, y), (x, n - 1 - y), (n - 1 - x, n - 1 - y)]: g[Y][X] = None
for x0 in (2, 10):  # svislé klády: obrys, světlá strana, tmavší strana, světlé čelo nahoře
    for y in range(2, 14): g[y][x0], g[y][x0 + 1], g[y][x0 + 2], g[y][x0 + 3] = 'o', 'l', 'b', 'o'
    for y in (2, 13): g[y][x0], g[y][x0 + 1], g[y][x0 + 2], g[y][x0 + 3] = 'B', 'o', 'o', 'B'
    g[3][x0 + 1], g[3][x0 + 2], g[9][x0 + 2] = 'y', 'l', 'd'
    g[14][x0 + 1] = g[14][x0 + 2] = 'S'
for x in range(6, 10): g[6][x], g[7][x], g[8][x], g[9][x], g[10][x] = 'o', 'l', 'b', 'o', 'S'
g[8][7] = 'd'
tb = Image.new('RGBA', (n, n), (0, 0, 0, 0))
for y in range(n):
    for x in range(n):
        if g[y][x]: tb.putpixel((x, y), PAL[g[y][x]] + (255,))
for s in (16, 32, 48): tb.resize((s, s), Image.NEAREST).save(f'{OUT}/icons/toolbar{s}.png')
