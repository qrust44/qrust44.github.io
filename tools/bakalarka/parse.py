"""The thesis draft page (bakalarka-navrh.html) -> blocks.json for the Word builder (../doc/build.js)."""
import json, re
from bs4 import BeautifulSoup, NavigableString, Tag
s = BeautifulSoup(open('../../bakalarka-navrh.html', encoding='utf-8'), 'html.parser')
root = s.select_one('.content.tz')
ws = lambda t: re.sub(r'\s+', ' ', t)

def runs(el, b=0, i=0, href=None):
    out = []
    for c in el.children:
        if isinstance(c, NavigableString):
            if str(c): out.append({k: v for k, v in {'t': ws(str(c)), 'b': b, 'i': i, 'href': href}.items() if v})
        elif isinstance(c, Tag):
            if c.name == 'span' and 'lang-badge' in (c.get('class') or []): continue
            out += runs(c, b or c.name in ('strong', 'b'), i or c.name in ('em', 'i'), c.get('href') if c.name == 'a' else href)
    # trim the ends
    if out: out[0]['t'] = out[0]['t'].lstrip(); out[-1]['t'] = out[-1]['t'].rstrip()
    return [r for r in out if r['t']]

B = []
for el in root.children:
    if not isinstance(el, Tag): continue
    cls = el.get('class') or []
    if el.name == 'h1': B.append({'k': 'title', 't': ws(el.get_text()).rstrip('.').strip()})
    elif 'mk-kicker' in cls: B.append({'k': 'kicker', 't': ws(''.join(r['t'] for r in runs(el))).strip()})
    elif 'tag-row' in cls: continue
    elif 'lead' in cls: B.append({'k': 'lead', 'runs': runs(el)})
    elif 'mk-warn' in cls:
        ps = el.find_all('p')
        B.append({'k': 'warn', 't': ws(ps[0].get_text()).strip(), 'items': [runs(p) for p in ps[1:]]})
    elif el.name in ('h2', 'h3'): B.append({'k': el.name, 't': ws(el.get_text()).strip()})
    elif el.name == 'p': B.append({'k': 'p', 'runs': runs(el)})
    elif el.name == 'div' and 'tz-q' in cls:
        for p in el.find_all('p'):
            r = runs(p)
            if r and r[0]['t'].startswith('•'):
                r[0]['t'] = r[0]['t'].lstrip('• ').lstrip()
                if not r[0]['t']: r = r[1:]
                if r: r[0]['t'] = r[0]['t'].lstrip()
                B.append({'k': 'ul', 'items': [{'runs': r, 'lvl': 0}]})
            else: B.append({'k': 'q', 'runs': r})
    elif el.name in ('ul', 'ol'):
        B.append({'k': el.name, 'items': [{'runs': runs(li), 'lvl': 0} for li in el.find_all('li', recursive=False)]})
# neighbouring one-item lists become one list
M = []
for b in B:
    if b['k'] in ('ul', 'ol') and M and M[-1]['k'] == b['k']: M[-1]['items'] += b['items']
    else: M.append(b)
json.dump(M, open('blocks.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
from collections import Counter; print(len(M), Counter(b['k'] for b in M))
