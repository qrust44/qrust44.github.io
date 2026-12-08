# Vyrobí pixelové logo a ikony z fotky bobra: python3 make-logo.py <fotka> src
# (oříznutí, zmenšení, omezení palety, tmavě modré pozadí, obrys a zaoblené rohy ikon)
import sys
from PIL import Image, ImageEnhance, ImageFilter
from collections import deque
src = Image.open(sys.argv[1]).convert('RGB')
BG = (9, 30, 58)
def pixelate(n, colors, crop):
    im = src.crop(crop)
    im = ImageEnhance.Contrast(im).enhance(1.15)
    im = ImageEnhance.Color(im).enhance(1.1)
    small = im.resize((n, n), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1, 60, 2))
    px = small.load()
    lum = lambda c: 0.3*c[0]+0.59*c[1]+0.11*c[2]
    seen = set(); q = deque()
    for i in range(n):
        for p in [(i,0),(i,n-1),(0,i),(n-1,i)]:
            if lum(px[p]) < 34: q.append(p); seen.add(p)
    while q:
        x,y = q.popleft()
        for dx,dy in ((1,0),(-1,0),(0,1),(0,-1)):
            nx,ny = x+dx,y+dy
            if 0<=nx<n and 0<=ny<n and (nx,ny) not in seen and lum(px[(nx,ny)]) < 34:
                seen.add((nx,ny)); q.append((nx,ny))
    q = small.quantize(colors=colors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGB')
    qp = q.load()
    for p in seen: qp[p] = BG
    # osamocené pixely pozadí uvnitř / osamocené pixely srsti venku vyčistit
    for _ in range(2):
        for y in range(n):
            for x in range(n):
                nb = [qp[(x+dx,y+dy)] for dx,dy in ((1,0),(-1,0),(0,1),(0,-1)) if 0<=x+dx<n and 0<=y+dy<n]
                bgc = sum(1 for c in nb if c == BG)
                if qp[(x,y)] != BG and bgc >= 3: qp[(x,y)] = BG
    return q
crops = {'a': (40, 30, 800, 790), 'b': (110, 40, 790, 720), 'c': (160, 60, 760, 660)}

OUT = sys.argv[2]
def outline(im):
    n = im.size[0]; p = im.load(); edge = []
    for y in range(n):
        for x in range(n):
            if p[(x,y)] == BG and any(0<=x+dx<n and 0<=y+dy<n and p[(x+dx,y+dy)] not in (BG,) for dx,dy in ((1,0),(-1,0),(0,1),(0,-1))):
                edge.append((x,y))
    for e in edge: p[e] = (3, 12, 26)
    return im
def corners(im, r):
    im = im.convert('RGBA'); n = im.size[0]; p = im.load()
    for y in range(n):
        for x in range(n):
            for cx, cy in ((r-0.5, r-0.5), (n-r-0.5, r-0.5), (r-0.5, n-r-0.5), (n-r-0.5, n-r-0.5)):
                inx = (x < r and cx < n/2) or (x >= n-r and cx > n/2)
                iny = (y < r and cy < n/2) or (y >= n-r and cy > n/2)
                if inx and iny and ((x-cx)**2 + (y-cy)**2) > (r)**2: p[(x,y)] = (0,0,0,0)
    return im
logo = outline(pixelate(64, 28, crops['b']))
logo.save(f'{OUT}/img/logo.png')
corners(logo.resize((128,128), Image.NEAREST), 16).save(f'{OUT}/icons/icon128.png')
corners(outline(pixelate(48, 24, crops['b'])), 6).save(f'{OUT}/icons/icon48.png')
corners(outline(pixelate(32, 20, crops['c'])), 4).save(f'{OUT}/icons/icon32.png')
corners(pixelate(16, 14, crops['c']), 2).save(f'{OUT}/icons/icon16.png')
