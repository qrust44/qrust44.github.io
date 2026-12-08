"""Pixel icons for the chapters of Fialova vláda, drawn with the manual's grid (../manual/icons.py), for black and white paper."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'manual'))
from icons import draw, DEEP
# speech, taxes, the market, personal choices, scandals, the sources; violet first, it's the purple government
NAMES = ['speech', 'coins', 'chart', 'no', 'scales', 'check']
COL = ['B49CF0', 'E67AA9', 'F0C848', '7FE0A8', 'EC685A', 'F0C848']
for d in ('icons', 'icons-white'): os.makedirs(d, exist_ok=True)
for i, (n, c) in enumerate(zip(NAMES, COL)):
    draw(n, c, f'icons/{i + 1:02d}.png')
    draw(n, DEEP[c], f'icons-white/{i + 1:02d}.png')
print('ok', len(NAMES))
