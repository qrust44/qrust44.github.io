#!/bin/sh
# Makes every downloadable text on the site in the house style (../hrot_formatovani.md): .docx, then .odt and .pdf from it,
# plus the LibreOffice template. Needs IBM Plex Sans installed for the PDF (fonts.google.com/specimen/IBM+Plex+Sans).
set -e
cd "$(dirname "$0")"
OUT=../../assets/texts
(cd ../manual && python3 parse.py)
(cd ../bakalarka && python3 parse.py)
node build.js ../manual/blocks.json $OUT/jak-jednat-s-policii.docx
node build.js ../fialova/blocks.json $OUT/fialova-vlada.docx
node build.js ../bakalarka/blocks.json $OUT/prava-zvirat-bez-statu-navrh.docx
node build.js --template hrot-sablona.docx
for f in $OUT/jak-jednat-s-policii $OUT/fialova-vlada $OUT/prava-zvirat-bez-statu-navrh; do
  soffice --headless --convert-to odt --outdir $OUT $f.docx >/dev/null
  soffice --headless --convert-to pdf --outdir $OUT $f.docx >/dev/null
done
soffice --headless --convert-to ott hrot-sablona.docx >/dev/null && rm hrot-sablona.docx
