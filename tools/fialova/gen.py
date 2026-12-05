"""blocks.json (from parse.py) -> fialova-vlada.html, in the same frame as every other page of the site."""
import json, html, re, sys
B = json.load(open(sys.argv[1] if len(sys.argv) > 1 else 'blocks.json', encoding='utf-8'))
OUT = '../../fialova-vlada.html'
# the chapter colours of the document: purple, rose, orange, green, cyan; the sources get the site's yellow
COL = ['232, 121, 249', '251, 113, 133', '251, 146, 60', '74, 222, 128', '34, 211, 238']
E = lambda s: html.escape(s, quote=False)
def R(runs):
    out = ''
    for r in runs:
        t = E(r['t'])
        if r.get('b'): t = f'<b>{t}</b>'
        if r.get('i'): t = f'<i>{t}</i>'
        if r.get('href'): t = f'<a href="{html.escape(r["href"])}" rel="noopener">{t}</a>'
        out += t
    return out
def slug(s):
    s = s.lower()
    for a, b in zip('áčďéěíňóřšťúůýž', 'acdeeinorstuuyz'): s = s.replace(a, b)
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')
cap = lambda s: s[:1] + s[1:].lower()

cover = B[0]
body, ch, open_item, open_src = [], -1, False, False
titles = {b['n']: b['t'] for b in B if b['k'] == 'item'}
def close():
    global open_item, open_src
    if open_item: body.append('      </div>'); open_item = False
    if open_src: body.append('      </ul>'); open_src = False
for b in B[1:]:
    k = b['k']
    if k == 'chapter':
        close(); ch += 1
        src = b['title'] == 'ZDROJE'
        col = '240, 200, 72' if src else COL[ch % len(COL)]
        kick = E(b['kicker'].replace('//', '').strip()).replace('  ·  ', ' · ')
        body.append(f'      <h2 id="{"zdroje" if src else slug(b["title"])}" class="fv-ch" style="--c: {col}"><span class="fv-kick">// {kick}</span>{E(cap(b["title"]))}</h2>')
        if b.get('note'): body.append(f'      <p class="fv-note">{E(b["note"])}</p>')
        cur = col
    elif k == 'item':
        close()
        body.append(f'      <h3 id="bod-{b["n"]}" class="fv-item" style="--c: {cur}"><span class="fv-n">{b["n"]}</span>{E(b["t"])}</h3>')
        body.append(f'      <div class="fv-body" style="--c: {cur}">'); open_item = True
    elif k == 'label':
        body.append(f'        <p class="fv-lab">// {E(b["t"])}</p>')
    elif k == 'p':
        body.append(f'        <p>{R(b["runs"])}</p>')
    elif k == 'table':
        HL = ' class="fv-hl"'
        rows = ''.join(f'<tr{HL if i == len(b["rows"]) - 1 else ""}><td>{E(r[0])}</td><td>{E(r[1])}</td><td>{E(r[2])}</td></tr>' for i, r in enumerate(b['rows']))
        h = b['head']
        body.append(f'        <div class="fv-tw"><table class="fv-table"><thead><tr><th>{E(h[0])}</th><th>{E(h[1])}</th><th>{E(h[2])}</th></tr></thead><tbody>{rows}</tbody></table></div>')
        if b.get('note'): body.append(f'        <div class="fv-pozn"><p class="fv-lab">// {E(b["note"]["k"])}</p><p>{E(b["note"]["t"])}</p></div>')
    elif k == 'src-h':
        close()
        body.append(f'      <h3 class="fv-sh" id="zdroje-{b["n"]}"><a href="#bod-{b["n"]}"><span class="fv-n">{b["n"]}</span>{E(b["t"])}</a></h3>')
        body.append('      <ul class="fv-src">'); open_src = True
    elif k == 'link':
        body.append(f'        <li><a href="{html.escape(b["href"])}" rel="noopener">{E(b["t"])}</a></li>')
close()

# the table of contents, as on the cover of the document
toc, ch = [], -1
for b in B[1:]:
    if b['k'] == 'chapter' and b['title'] != 'ZDROJE':
        ch += 1
        if toc: toc.append('</ul></li>')
        n = b['kicker'].split('·')[-1].strip().lower()
        toc.append(f'<li style="--c: {COL[ch % len(COL)]}"><a class="fv-tc" href="#{slug(b["title"])}">{E(cap(b["title"]))}</a> <span class="fv-cnt">· {E(n)}</span><ul>')
    elif b['k'] == 'item': toc.append(f'<li><a href="#bod-{b["n"]}"><span class="fv-n">{b["n"]}</span>{E(b["t"])}</a></li>')
toc.append('</ul></li>')

title = 'Fialova vláda 2021–2025'
desc = E(cover['sub']) + '. Co se stalo a proč je to problém, s ověřenými zdroji ke každému bodu.'
tpl = open('../../bakalarka-navrh.html', encoding='utf-8').read()
head = tpl[:tpl.index('<main>')]
foot = tpl[tpl.index('<footer'):]
head = head.replace('Bakalářka: hrubý návrh — Hrot', f'{title}: kritika z pohledu svobody — Hrot').replace('bakalarka-navrh.html', 'fialova-vlada.html')
head = re.sub(r'(<meta (?:name|property)="(?:og:)?description" content=")[^"]*', lambda m: m.group(1) + desc, head)
foot = foot.replace('<script src="download.js"></script>', '<script src="download.js"></script>\n<script src="export.js"></script>\n<script src="fialova.js"></script>')
foot_kicker = E(cover['foot']).replace("DON'T TRUST, VERIFY.", '').strip()
page = f'''{head}<main>
  <div class="wrap page">

    <div class="content fv" data-title="Fialova vláda">
      <h1>Fialova vláda <span class="fv-yr">2021–2025</span><span class="dot">.</span></h1>
      <p class="mk-kicker"><span class="lang-badge" data-l="cs">CZ</span> Kritika z pohledu svobody · stav k prosinci 2026</p>
      <p class="tag-row"><a class="tag-chip" href="research.html?tag=philosophy#texts">Philosophy &amp; politics</a></p>
      <p class="lead"><b class="hl">{E(cover['sub'])}.</b> {E(cover['intro'])}</p>
      <div class="mk-x" id="mk-x"></div>
      <nav class="fv-toc" aria-label="Obsah"><p class="fv-lab">// Obsah</p><ul>{''.join(toc)}</ul></nav>
      <p class="fv-verify"><b>Don't trust, verify.</b> Ke každému bodu jsou <a href="#zdroje">na konci ověřené zdroje</a>.</p>

{chr(10).join(body)}

    </div>
  </div>
</main>

{foot}'''
open(OUT, 'w', encoding='utf-8').write(page)
print('ok', len(page))
