# tools

Scripts that make files for the site. None of them run on the site itself.

## Documents for download

Every document offered for download (docx, odt, pdf) is typeset in the site's own look:

- black pages, Redaction for text and headings, Departure Mono for labels and numbers, all embedded in the file
- the cover opens with a short path line (`manuál / silniční kontrola / listopad 2026`) and the title; the Hrot star sits small in the bottom left corner with `hrot.org`
- every chapter has a colour from the site's sections and a simple pixel icon; its label uses slashes (`/ 05 / 2 části`)
- the text of each part runs along a thin rail in the chapter's colour
- every other page has the small star and the page number at the foot; the end of the document has the star on its own

`manual/build.js` (the police-stop manual) and `fialova/build.js` (Fialova vláda) both follow it. A new document gets its own folder with a `build.js` in the same style. LibreOffice makes the `.odt` and `.pdf` from the `.docx`:

    soffice --headless --convert-to odt file.docx
    soffice --headless --convert-to pdf file.docx

The results go to `assets/texts/`.
