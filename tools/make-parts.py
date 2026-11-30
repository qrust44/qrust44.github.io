"""Writes the one-chapter pages (stack.html, guides.html…): a page shell around part.js, which reads the chapter
from its section page. Run from the site folder after adding a part: python3 tools/make-parts.py"""
import re, html as H
PARTS = [
  ("stack.html", "digital-autonomy.html", "stack", "My stack", "Every app I actually use, in 12 groups: open source where it works, and why.", "The apps I use, with screenshots, on their own page."),
  ("guides.html", "digital-autonomy.html", "guides", "Guides", "Short how-tos: backups, signatures, iPhone privacy, Linux from a USB stick, a home server, music.", "Short how-tos, on their own page."),
  ("makers.html", "lab.html", "makers", "Makers", "Make your own avatar, banner, badge, wallpaper or ASCII art. Everything runs in your browser.", "All the makers from the Lab."),
  ("toys.html", "lab.html", "toys", "Toys", "Small things to play with: a beat studio, a terminal and more.", "The toys from the Lab."),
  ("downloads.html", "lab.html", "downloads", "Free downloads", "My avatars, landscapes, banners and logos. Use them however you like.", "Avatars, banners, landscapes and logos to download."),
  ("tax.html", "bitcoin-monero.html", "tax", "Czech tax rules", "How Bitcoin and Monero are taxed in Czechia: the time test, the limit, and what to keep.", "The Czech tax rules for crypto, on their own page."),
  ("custody.html", "bitcoin-monero.html", "custody", "Self-custody", "How to keep your own Bitcoin and Monero: keys, seed, hardware wallet, step by step.", "Keeping your own coins, step by step."),
  ("verify.html", "contact.html", "verify", "Verify it's me", "My PGP key and how to check that a message or file really comes from me.", "My keys and how to check them."),
]
for out, src, ch, title, desc, lead in PARTS:
    s = open(src).read()
    head = s[:s.index('<body')]
    head = re.sub(r'<title>[^<]*</title>', '<title>%s — Hrot</title>' % H.escape(title), head)
    head = re.sub(r'(<meta name="description" content=")[^"]*', r'\g<1>' + H.escape(desc), head)
    head = re.sub(r'(<meta property="og:description" content=")[^"]*', r'\g<1>' + H.escape(desc), head)
    head = re.sub(r'(<meta property="og:title" content=")[^"]*', r'\g<1>%s — Hrot' % H.escape(title), head)
    head = head.replace('https://qrust44.codeberg.page/' + src, 'https://qrust44.codeberg.page/' + out)
    body_tag = re.search(r'<body[^>]*>', s).group(0)
    header = s[s.index('<header'):s.index('</header>') + 9]
    footer = s[s.index('<footer'):s.index('</footer>') + 9]
    main = ('<main>\n  <div class="wrap page">\n\n    <div class="content" data-title="%s" id="part" data-src="%s" data-ch="%s">\n'
            '      <h1>%s<span class="dot">.</span></h1>\n      <p class="lead part-lead">%s <span class="muted">Also part of <a href="%s#%s">%s</a>.</span></p>\n'
            '      <p class="part-wait muted">Loading…</p>\n      <noscript><p>This page needs JavaScript to pull in the chapter. <a href="%s#%s">Open it on its section page</a>.</p></noscript>\n'
            '    </div>\n  </div>\n</main>\n') % (H.escape(title), src, ch, H.escape(title), H.escape(lead), src, ch,
            H.escape(re.search(r'data-title="([^"]*)"', s).group(1)), src, ch)
    page = head + body_tag + '\n\n\n' + header + '\n\n' + main + '\n' + footer + '\n\n<script src="part.js"></script>\n</body>\n</html>\n'
    open(out, 'w').write(page)
    print(out)
