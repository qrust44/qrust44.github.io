"""The site's fonts as .ttf for build.js, which puts them inside the Word file. Run once before build.js."""
from fontTools.ttLib import TTFont
import os
os.makedirs('fonts', exist_ok=True)
for f in ['redaction-10-latin-400-normal', 'redaction-50-latin-400-normal', 'departure-mono-400']:
    t = TTFont(f'../../fonts/{f}.woff2'); t.flavor = None; t.save(f'fonts/{f}.ttf')
print('ok')
