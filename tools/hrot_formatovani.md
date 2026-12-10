# hrot_formatovani

The house style for every document offered for download on hrot.org (docx, odt, pdf).
Every document Hrot sends gets this look and goes on the site for download, unless Hrot says otherwise.

On the web page itself the text is in the look of the site (dark, the site's fonts and colours).
The file you download is a plain white document: black text, black headings, one modern sans-serif font. Nothing else.

## The style

Page
- A4, portrait. Margins 2.5 cm on every side. Footer 1 cm from the bottom edge.
- Footer: `hrot.org` on the left, the page number on the right, 9 pt, grey `#5F6368`. No header.

Font
- IBM Plex Sans everywhere (free, open licence: fonts.google.com/specimen/IBM+Plex+Sans).
- Only Regular, Italic and Bold. No underlining except links.

Colours
- Text `#1A1A1A` (near-black).
- Headings, list bullets and numbers, the line beside a note: the same `#1A1A1A`. Everything is black; no colour.
- Quiet text (subtitle, footer, captions): `#5F6368` (grey).
- Links `#1A1A1A`, underlined.
- Note box and table header background `#F3F5F8`, table lines `#C9CED6`.
- "[ověř]" marks: bold, `#8A5A00`.

Paragraph styles (names as in LibreOffice in English)

| Style | Size | Weight | Colour | Space above | Space below | Line spacing | Other |
|---|---|---|---|---|---|---|---|
| Default Paragraph Style | 11 pt | Regular | `#1A1A1A` | 0 | 6 pt (0.21 cm) | Proportional 115 % | Align left, not justified. Hyphenation off. |
| Title | 26 pt | Bold | `#1A1A1A` | 0 | 6 pt | Single | |
| Subtitle | 12 pt | Regular | `#5F6368` | 0 | 14 pt (0.49 cm) | Single | |
| Heading 1 | 16 pt | Bold | `#1A1A1A` | 18 pt (0.63 cm) | 6 pt | Single | Keep with next, do not split |
| Heading 2 | 13 pt | Bold | `#1A1A1A` | 12 pt (0.42 cm) | 4 pt (0.14 cm) | Single | Keep with next, do not split |
| Heading 3 | 11 pt | Bold | `#1A1A1A` | 10 pt (0.35 cm) | 2 pt (0.07 cm) | Single | Keep with next, do not split |
| Quote | 11 pt | Regular | `#1A1A1A` | 0 | 4 pt | 115 % | Indent left 1 cm |
| Caption | 9 pt | Regular | `#5F6368` | 3 pt | 9 pt | 115 % | |
| Table Contents | 10 pt | Regular | `#1A1A1A` | 0 | 0 | Single | Header row bold on `#F3F5F8` |

Lists
- Bullets `•`, then `–`, then `·`, in `#1A1A1A`. Indent 0.63 cm, hanging 0.63 cm, each level 0.63 cm further. 3 pt below each item.
- Numbers `1.` in bold `#1A1A1A`, then `a)`. Indent 0.8 cm, hanging 0.8 cm.
- Check lists: `☐`.

Notes ("Než začneš číst", "Jen hrubý návrh")
- A box the width of the text: background `#F3F5F8`, a 2¼ pt line on the left in `#1A1A1A`, inner margins about 0.4 cm.
- First line bold in `#1A1A1A`, then the text.

Tables
- Lines only between rows and at the top and bottom, `#C9CED6`, ½ pt. No side lines.
- Header row bold on `#F3F5F8`. Numbers aligned right.

Headings written in capitals in the source become normal sentences ("SVOBODA SLOVA" → "Svoboda slova").

## Making one

`doc/build.js` turns a `blocks.json` into the Word file; `doc/make.sh` makes all of them, then the `.odt` and `.pdf` with LibreOffice
(IBM Plex Sans must be installed for the PDF) and the empty LibreOffice template `doc/hrot-sablona.ott` with all the styles.

- `manual/parse.py` reads the police-stop page (silnicni-kontrola.html) → `manual/blocks.json`
- `fialova/parse.py` reads the original Word file (source.docx) → `fialova/blocks.json`
- `bakalarka/parse.py` reads the thesis draft page (bakalarka-navrh.html) → `bakalarka/blocks.json`

A new document gets its own folder with a `parse.py` like these, a line in `make.sh`, and a download bar on its page
(like `bakalarka.js`). The results go to `assets/texts/` as `name.docx`, `name.odt` and `name.pdf`.
