# hrot_formatovani

The house style for every document offered for download on hrot.org (docx, odt, pdf).
Every new document gets this look unless Hrot says otherwise.

## Two papers

- **Black paper** is the default and the look of the site. It's what a document gets unless the reader picks otherwise.
- **White paper** is the same document for printing. The reader picks it next to the download button ("Bílý papír, na tisk").
  The layout stays the same; the text turns dark, and every section colour is taken down to a deeper shade so it still reads on white
  (yellow `F0C848` → `9A6F00`, green `7FE0A8` → `1E8550`, blue `7CC4E8` → `1D6FA5`, red `EC685A` → `C0392B`,
  pink `E67AA9` → `B3386F`, violet `B49CF0` → `6A4CC4`, sage `A9BBA0` → `55704C`). The star turns near-black.
  The white files have `-bily` at the end of their name.

Both palettes live in `docstyle.js`. `PAPER=white node build.js` makes the white one.

## The look

- Redaction for text and headings, Departure Mono for labels and numbers, all embedded in the file.
- The cover opens with a short path line in the document's colour (`manuál / silniční kontrola / listopad 2026`), then the title,
  which is the biggest thing on the page, its second line in the document's colour. Then the lead, `/ obsah` and the contents.
- The Hrot star is small, in the bottom left corner of the cover, with `hrot.org` next to it. Never big, never at the top.
- Every chapter has a colour from the site's sections and a simple pixel icon (a 12×12 grid, one colour).
  Its label uses slashes: `/ 05 / 2 části`, `/ zdroje`, `/ obsah`.
- The text of each part runs along a thin rail in the chapter's colour. Small labels (`CO SE STALO`) are in the chapter's colour too.
- Tables: a quiet head row, numbers in the mono font on the right, dotted lines between rows.
- Every page after the cover has the small star and the page number at the foot. The end of the document has the star on its own and the address of its page.

## Making one

`manual/build.js` (the police-stop manual) and `fialova/build.js` (Fialova vláda) both follow it; a new document gets its own folder
with a `build.js` like them. The icons come from `manual/icons.py` and `fialova/icons.py`, for both papers. LibreOffice makes the `.odt` and `.pdf` from the `.docx`:

    node build.js && PAPER=white node build.js
    soffice --headless --convert-to odt file.docx
    soffice --headless --convert-to pdf file.docx

The results go to `assets/texts/`, the black ones as `name.ext` and the white ones as `name-bily.ext`.
