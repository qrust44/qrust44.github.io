"""The police-stop manual page -> a list of blocks (JSON) for the Word builder."""
import json, re, sys
from bs4 import BeautifulSoup, NavigableString, Tag
s = BeautifulSoup(open('../../silnicni-kontrola.html', encoding='utf-8'), 'html.parser')
root = s.select_one('.content.manual')
WS = re.compile(r'\s+')

def runs(el, st=None):
    st = st or {}
    out = []
    for n in el.children:
        if isinstance(n, NavigableString):
            t = WS.sub(' ', str(n))
            if t: out.append(dict(st, t=t))
        elif isinstance(n, Tag):
            c = n.get('class') or []
            if n.name in ('input',) or 'xbar-host' in c or 'mk-x' in c: continue
            if 'q-tag' in c: out.append({'t': 'OVĚŘ', 'q': 1}); continue
            if 'lang-badge' in c or 'mk-k' in c: continue
            ns = dict(st)
            if n.name in ('strong', 'b'): ns['b'] = 1
            if n.name in ('em', 'i'): ns['i'] = 1
            if n.name == 'code': ns['code'] = 1
            if n.name == 'a' and n.get('href', '').startswith('http'): ns['href'] = n['href']
            if n.name in ('ul', 'ol'): continue
            out += runs(n, ns)
    # merge neighbours with the same style
    m = []
    for r in out:
        if m and {k: v for k, v in m[-1].items() if k != 't'} == {k: v for k, v in r.items() if k != 't'}: m[-1]['t'] += r['t']
        else: m.append(r)
    if m: m[0]['t'] = m[0]['t'].lstrip(); m[-1]['t'] = m[-1]['t'].rstrip()
    return [r for r in m if r['t']]

def lst(el, lvl=0):
    items = []
    for li in el.find_all('li', recursive=False):
        box = li.find('input', {'type': 'checkbox'}) is not None
        items.append({'runs': runs(li if not li.find('p', recursive=False) else li.find('p', recursive=False)), 'lvl': lvl, 'box': box})
        for sub in li.find_all(['ul', 'ol'], recursive=False):
            items += lst(sub, lvl + 1)
        # paragraphs after the first inside one item
        ps = li.find_all('p', recursive=False)
        for p in ps[1:]: items.append({'runs': runs(p), 'lvl': lvl, 'cont': 1})
    return items

blocks = []
def walk(el):
    for n in el.children:
        if not isinstance(n, Tag): continue
        c = n.get('class') or []
        if n.name == 'h1': blocks.append({'k': 'title', 't': n.get_text().strip().rstrip('.')})
        elif 'mk-kicker' in c: blocks.append({'k': 'kicker', 't': WS.sub(' ', n.get_text()).replace('CZ', '').strip()})
        elif 'tag-row' in c or 'mk-x' in c or 'xbar-host' in c: continue
        elif 'lead' in c: blocks.append({'k': 'lead', 'runs': runs(n)})
        elif 'mk-warn' in c: blocks.append({'k': 'warn', 't': n.select_one('.mk-warn-k').get_text().strip(), 'items': [runs(li) for li in n.select('li')]})
        elif n.name == 'h2': blocks.append({'k': 'h2', 't': WS.sub(' ', n.get_text()).strip(), 'id': n.get('id')})
        elif n.name == 'h3': blocks.append({'k': 'h3', 't': WS.sub(' ', n.get_text()).strip()})
        elif 'mk-legend' in c: blocks.append({'k': 'legend', 'runs': runs(n)})
        elif 'mk-cards' in c:
            cards = []
            for card in n.select('.mk-card'):
                t = card.select_one('.mk-t').get_text().strip()
                body = []
                for p in card.find_all('p', recursive=False)[1:]:
                    k = p.select_one('.mk-k')
                    if k: body.append({'label': k.get_text().strip(), 'runs': runs(p)})
                    else: body.append({'runs': runs(p)})
                cards.append({'t': t, 'body': body})
            blocks.append({'k': 'cards', 'cards': cards})
        elif n.name == 'section' and 'rules-card' in c:
            blocks.append({'k': 'rules-start', 't': n.select_one('.rules-k').get_text().strip()})
            walk(n); blocks.append({'k': 'rules-end'})
        elif 'rules-k' in c: continue
        elif n.name == 'details':
            blocks.append({'k': 'h3', 't': WS.sub(' ', n.summary.get_text()).strip()})
            walk(n.select_one('.mk-body') or n)
        elif n.name in ('ul', 'ol'): blocks.append({'k': n.name, 'items': lst(n)})
        elif n.name == 'blockquote': blocks.append({'k': 'quote', 'runs': runs(n)})
        elif n.name == 'p':
            r = runs(n)
            if r: blocks.append({'k': 'p', 'runs': r})
        elif n.name in ('div', 'section'): walk(n)
        else: print('skip', n.name, c, file=sys.stderr)
walk(root)
json.dump(blocks, open('blocks.json', 'w'), ensure_ascii=False, indent=0)
from collections import Counter
print(Counter(b['k'] for b in blocks)); print(sum(1 for b in blocks for _ in [0] if 'OVĚŘ' in json.dumps(b, ensure_ascii=False)))
