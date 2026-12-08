"""Fialova vláda: the original Word file (source.docx) -> blocks.json, for the web page (gen.py) and the typeset document (build.js).
Reads the .docx itself (word/document.xml), so the page always says exactly what the document says."""
import json, re, sys, zipfile
from lxml import etree

SRC = sys.argv[1] if len(sys.argv) > 1 else 'source.docx'   # the original Word file; the one on the site is made from it by build.js
z = zipfile.ZipFile(SRC)
W = '{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'
R = '{http://schemas.openxmlformats.org/officeDocument/2006/relationships}'
doc = etree.fromstring(z.read('word/document.xml'))
rels = etree.fromstring(z.read('word/_rels/document.xml.rels'))
links = {r.get('Id'): r.get('Target') for r in rels}

def runs(p):
    """a paragraph as a list of {t, b, i, href}"""
    out = []
    def add(r, href=None):
        t = ''.join(x.text or '' for x in r.iter(W + 't'))
        if r.find(W + 'tab') is not None: t = t or ' '
        if not t: return
        rp = r.find(W + 'rPr')
        b = rp is not None and rp.find(W + 'b') is not None and rp.find(W + 'b').get(W + 'val') not in ('false', '0')
        i = rp is not None and rp.find(W + 'i') is not None and rp.find(W + 'i').get(W + 'val') not in ('false', '0')
        d = {'t': t}
        if b: d['b'] = 1
        if i: d['i'] = 1
        if href: d['href'] = href
        out.append(d)
    for n in p:
        if n.tag == W + 'r': add(n)
        elif n.tag == W + 'hyperlink':
            for r in n.iter(W + 'r'): add(r, links.get(n.get(R + 'id')))
    m = []
    for r in out:
        if m and {k: v for k, v in m[-1].items() if k != 't'} == {k: v for k, v in r.items() if k != 't'}: m[-1]['t'] += r['t']
        else: m.append(r)
    return m

text = lambda el: ''.join(x.text or '' for x in el.iter(W + 't')).strip()
def cells(tr): return tr.findall(W + 'tc')

blocks = []
body = doc.find(W + 'body')
first = True
for el in body:
    if el.tag == W + 'tbl':
        rows = el.findall(W + 'tr')
        c0 = cells(rows[0])
        t0 = text(c0[0])
        if first:   # the cover: everything comes from its paragraphs
            first = False
            ps = [text(p) for p in c0[0].iter(W + 'p') if text(p)]
            blocks.append({'k': 'cover', 'kicker': ps[0], 'title': ps[1], 'sub': ps[2], 'intro': ps[3], 'foot': ps[-1]})
            continue
        if t0.startswith('//') and len(c0) == 2:   # a chapter head (or the sources)
            ps = [text(p) for p in c0[0].iter(W + 'p') if text(p)]
            blocks.append({'k': 'chapter', 'kicker': ps[0], 'title': ps[1], 'note': ps[2] if len(ps) > 2 else ''})
            continue
        if re.fullmatch(r'\d\d', t0):   # a numbered point
            blocks.append({'k': 'item', 'n': t0, 't': text(c0[1])})
            continue
        # a table of numbers, with an optional note in its last row
        data, note = [], None
        for tr in rows:
            cs = [text(c) for c in cells(tr)]
            if cs[0].startswith('// '):
                ps = [p for p in cells(tr)[0].iter(W + 'p') if text(p)]
                note = {'k': text(ps[0])[3:].strip(), 't': ' '.join(text(p) for p in ps[1:])}
            else: data.append(cs)
        blocks.append({'k': 'table', 'head': data[0], 'rows': data[1:], 'note': note})
    elif el.tag == W + 'p':
        t = text(el)
        if not t: continue
        if t.startswith('// '): blocks.append({'k': 'label', 't': t[3:].strip()}); continue
        r = runs(el)
        numbered = el.find(f'{W}pPr/{W}numPr') is not None
        if numbered and r and r[0].get('href'): blocks.append({'k': 'link', 't': r[0]['t'].strip(), 'href': r[0]['href']}); continue
        m = re.match(r'^(\d\d)\s+(.*)$', t)
        if m and not any(x.get('href') for x in r): blocks.append({'k': 'src-h', 'n': m.group(1), 't': m.group(2)}); continue
        blocks.append({'k': 'p', 'runs': r})
json.dump(blocks, open(sys.argv[2] if len(sys.argv) > 2 else 'blocks.json', 'w'), ensure_ascii=False, indent=0)
from collections import Counter
print(Counter(b['k'] for b in blocks))
