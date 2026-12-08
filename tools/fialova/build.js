/* Fialova vláda as a Word file, in the same look as the police-stop manual (tools/manual/build.js) and the site:
   black pages, the site's fonts (embedded), a colour and a pixel icon for every chapter, the parts along a rail
   in that colour, the Hrot star small in the corner of the cover, at the foot of every page and at the end.
   Reads blocks.json (parse.py reads them from the original Word file, source.docx), icons/ and ../manual/art/star.png.
   Writes fialova-vlada.docx; LibreOffice makes the .odt and .pdf from it. */
const fs = require("fs");
const { Document, Packer, Paragraph, TextRun, ExternalHyperlink, Table, TableRow, TableCell, WidthType, BorderStyle, ShadingType,
  AlignmentType, LevelFormat, Footer, PageNumber, ImageRun, VerticalAlign, TableLayoutType, CharacterSet } = require("docx");
const B = JSON.parse(fs.readFileSync("blocks.json", "utf8"));

// the house style (the same as the manual)
// black paper by default, white paper with PAPER=white (the palette is in ../docstyle.js)
const S = require("../docstyle.js");
const { PAGE, DARK, INK, GREY, MUTED, SOFT, EDGE, DOT, LINK, YEL, VIOLET, RULE } = S;
// the chapters: violet first (it's the purple government), then the other section colours; the sources in yellow
const COL = ["B49CF0", "E67AA9", "F0C848", "7FE0A8", "EC685A"].map(S.C);
const SANS = "Redaction 10", BOLD = "Redaction 10 bold", PIX = "Departure Mono", HEAD = "Redaction 50";
const PAGE_W = 11906, PAGE_H = 16838, MARG = 1300, TEXT_W = PAGE_W - 2 * MARG;
const none = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" }, NOB = { top: none, bottom: none, left: none, right: none, insideHorizontal: none, insideVertical: none };
const fill = f => ({ type: ShadingType.CLEAR, fill: f, color: "auto" });
const fnt = f => f === BOLD ? SANS : f || SANS;
const T = (text, o = {}) => new TextRun({ text, font: fnt(o.font), size: o.size || 21, color: o.color || INK, bold: o.bold || o.font === BOLD, italics: o.italics, characterSpacing: o.sp });
const img = (file, w, h) => new ImageRun({ type: "png", data: fs.readFileSync(file), transformation: { width: w, height: h } });
const STAR = h => img(S.STAR, Math.round(h * 79 / 118), h);
const cap = s => s.slice(0, 1) + s.slice(1).toLowerCase();

function R(runs, o = {}) {
  return (runs || []).map(r => {
    const base = { text: r.t, font: fnt(o.font), bold: !!(r.b || o.bold), italics: !!(r.i || o.italics), size: o.size || 21, color: o.color || INK };
    return r.href ? new ExternalHyperlink({ link: r.href, children: [new TextRun({ ...base, color: LINK, underline: {} })] }) : new TextRun(base);
  });
}
const P = (children, o = {}) => new Paragraph({ children, spacing: { before: 0, after: 80, line: 290, ...(o.spacing || {}) }, ...o });
const label = (t, color) => new Paragraph({ keepNext: true, spacing: { before: 140, after: 40 }, children: [T(t.toUpperCase(), { font: PIX, size: 16, color, sp: 20 })] });
const edge = { style: BorderStyle.SINGLE, size: 4, color: EDGE };
const box = (children, { shade, left, leftSize = 18, width = TEXT_W, pad = [60, 60, 260, 60], frame }) => new Table({
  width: { size: width, type: WidthType.DXA }, columnWidths: [width], layout: TableLayoutType.FIXED, borders: NOB,
  rows: [new TableRow({ children: [new TableCell({ width: { size: width, type: WidthType.DXA }, shading: shade ? fill(shade) : undefined,
    margins: { top: pad[0], bottom: pad[1], left: pad[2], right: pad[3] },
    borders: { top: frame ? edge : none, bottom: frame ? edge : none, right: frame ? edge : none, left: left ? { style: BorderStyle.SINGLE, size: leftSize, color: left } : frame ? edge : none }, children })] })],
});
const spacer = (after = 40) => new Paragraph({ spacing: { before: 0, after }, children: [] });
const dotted = () => new Paragraph({ spacing: { before: 240, after: 240 }, border: { bottom: { style: BorderStyle.DOTTED, size: 6, color: DOT, space: 1 } }, children: [] });
const numbering = { config: [{ reference: "src", levels: [{ level: 0, format: LevelFormat.BULLET, text: "›", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 300, hanging: 240 } }, run: { color: YEL, font: PIX } } }] }] };
let inst = 0;

// ---------- read the blocks into chapters and points ----------
const cover = B[0];
const chapters = [];
for (const b of B.slice(1)) {
  if (b.k === "chapter") chapters.push({ kicker: b.kicker, t: cap(b.title), note: b.note, src: /ZDROJE/.test(b.title), items: [] });
  else if (b.k === "item" || b.k === "src-h") chapters.at(-1).items.push({ n: b.n, t: b.t, blocks: [] });
  else chapters.at(-1).items.at(-1).blocks.push(b);
}
const plural = n => n === 1 ? "1 bod" : n < 5 ? `${n} body` : `${n} bodů`;
const when = (/(stav k \S+ \d{4})/.exec(cover.foot) || [, ""])[1];
const yrs = (/(\d{4}–\d{4})/.exec(cover.title) || [, ""])[1];
const name = cap(cover.title.replace(yrs, "").trim());

// ---------- the cover ----------
const toc = new Table({
  width: { size: TEXT_W, type: WidthType.DXA }, columnWidths: [200, 160, TEXT_W - 360], layout: TableLayoutType.FIXED, borders: NOB,
  rows: chapters.map((ch, i) => {
    const col = ch.src ? YEL : COL[i % COL.length];
    return new TableRow({ cantSplit: true, children: [
      new TableCell({ width: { size: 200, type: WidthType.DXA }, verticalAlign: VerticalAlign.CENTER, borders: NOB, margins: { top: 60, bottom: 60, left: 0, right: 0 },
        children: [new Paragraph({ spacing: { after: 0 }, children: [T("■", { font: PIX, size: 18, color: col })] })] }),
      new TableCell({ width: { size: 160, type: WidthType.DXA }, borders: NOB, children: [new Paragraph({ children: [] })] }),
      new TableCell({ width: { size: TEXT_W - 360, type: WidthType.DXA }, borders: { top: none, bottom: { style: BorderStyle.DOTTED, size: 4, color: RULE }, left: none, right: none }, margins: { top: 60, bottom: 60, left: 0, right: 0 },
        children: [new Paragraph({ spacing: { after: 0 }, children: [T((ch.src ? "··" : String(i + 1).padStart(2, "0")) + "   ", { font: PIX, size: 18, color: col }), T(ch.t, { size: 21, color: INK }),
          ...(ch.src ? [] : [T("   " + plural(ch.items.length), { font: PIX, size: 15, color: MUTED })])] })] }),
    ] });
  }),
});
const front = [
  new Paragraph({ spacing: { after: 160 }, children: [T(`text / kritika z pohledu svobody / ${when}`, { font: PIX, size: 17, color: VIOLET, sp: 10 })] }),
  new Paragraph({ spacing: { after: 0, line: 860, lineRule: "exact" }, children: [T(name, { font: HEAD, size: 80, color: INK })] }),
  new Paragraph({ spacing: { after: 240, line: 860, lineRule: "exact" }, children: [T(yrs, { font: HEAD, size: 80, color: VIOLET }), T(".", { font: HEAD, size: 80, color: INK })] }),
  new Paragraph({ spacing: { after: 160 }, children: [T(cover.sub + ".", { size: 25, color: INK, bold: true })] }),
  new Paragraph({ spacing: { after: 420, line: 300 }, children: [T(cover.intro, { size: 21, color: GREY })] }),
  new Paragraph({ spacing: { after: 120 }, children: [T("/ obsah", { font: PIX, size: 17, color: MUTED, sp: 10 })] }),
  toc,
  new Paragraph({ spacing: { before: 420 }, children: [T("Don't trust, verify. ", { size: 18, color: GREY, italics: true, bold: true }), T("Ke každému bodu jsou na konci zdroje, odkazy jsou klikací.", { size: 18, color: GREY, italics: true })] }),
];

// ---------- the chapters ----------
const groups = chapters.map((ch, i) => {
  const kids = [], col = ch.src ? YEL : COL[i % COL.length];
  kids.push(new Table({
    width: { size: TEXT_W, type: WidthType.DXA }, columnWidths: [1100, TEXT_W - 1100], layout: TableLayoutType.FIXED, borders: NOB,
    rows: [new TableRow({ cantSplit: true, children: [
      new TableCell({ width: { size: 1100, type: WidthType.DXA }, verticalAlign: VerticalAlign.CENTER, borders: { top: none, bottom: { style: BorderStyle.SINGLE, size: 12, color: col }, left: none, right: none }, margins: { top: 80, bottom: 160, left: 0, right: 0 },
        children: [new Paragraph({ children: [img(`${S.ICONS}/${String(i + 1).padStart(2, "0")}.png`, 52, 52)] })] }),
      new TableCell({ width: { size: TEXT_W - 1100, type: WidthType.DXA }, verticalAlign: VerticalAlign.BOTTOM, borders: { top: none, bottom: { style: BorderStyle.SINGLE, size: 12, color: col }, left: none, right: none }, margins: { top: 80, bottom: 160, left: 0, right: 0 },
        children: [new Paragraph({ spacing: { after: 60 }, children: [T(ch.src ? "/ don't trust, verify" : `/ ${String(i + 1).padStart(2, "0")} / ${plural(ch.items.length)}`, { font: PIX, size: 17, color: col, sp: 10 })] }),
          new Paragraph({ spacing: { after: 0 }, children: [T(ch.t, { font: HEAD, size: ch.t.length > 30 ? 40 : 48, color: INK })] })] }),
    ] })],
  }));
  kids.push(spacer(200));
  if (ch.note) kids.push(P([T(ch.note, { color: GREY })], { spacing: { after: 240 } }));
  ch.items.forEach((it, k) => {
    if (k) kids.push(ch.src ? spacer(160) : dotted());
    kids.push(new Paragraph({ keepNext: true, spacing: { before: 0, after: ch.src ? 60 : 120 }, children: [T(it.n + "  ", { font: PIX, size: ch.src ? 22 : 30, color: col }), T(it.t, { font: BOLD, size: ch.src ? 21 : 26 })] }));
    if (ch.src) {   // the sources: a list of links under each point
      const n = ++inst;
      it.blocks.forEach(b => b.k === "link" && kids.push(new Paragraph({ numbering: { reference: "src", level: 0, instance: n }, spacing: { after: 40, line: 260 },
        children: [new ExternalHyperlink({ link: b.href, children: [new TextRun({ text: b.t, font: SANS, size: 18, color: LINK, underline: {} })] })] })));
      return;
    }
    // the text runs along the rail; a table of numbers stands on its own between two stretches of rail, so it can break across pages
    let inner = [];
    const flush = () => { if (inner.length) kids.push(box(inner, { left: col, leftSize: 12, pad: [40, 40, 260, 0] })); inner = []; };
    for (const b of it.blocks) {
      if (b.k === "label") inner.push(label(b.t, col));
      else if (b.k === "p") inner.push(P(R(b.runs)));
      else if (b.k === "table") { flush(); kids.push(spacer(60), table(b, col), spacer(60)); if (b.note) inner.push(label(b.note.k, MUTED), P([T(b.note.t, { size: 17, color: GREY })])); }
    }
    flush();
  });
  return kids;
});
// a table of numbers: a quiet head, the figures in the mono font on the right, the last row (the one everything is compared with) in the chapter's colour
function table(b, col) {
  const w = TEXT_W - 300, cw = [w - 3000, 1500, 1500];
  const cell = (t, j, o = {}) => new TableCell({ width: { size: cw[j], type: WidthType.DXA }, shading: o.shade ? fill(o.shade) : undefined, borders: { top: none, left: none, right: none, bottom: { style: BorderStyle.DOTTED, size: 4, color: EDGE } },
    margins: { top: 60, bottom: 60, left: j ? 80 : 120, right: 120 },
    children: [new Paragraph({ alignment: j ? AlignmentType.RIGHT : AlignmentType.LEFT, spacing: { after: 0, line: 250 }, children: [T(t, { font: o.head || j ? PIX : SANS, size: o.head ? 14 : j ? 17 : 18, color: o.color || (o.head ? MUTED : INK), sp: o.head ? 10 : undefined })] })] });
  return new Table({
    width: { size: w, type: WidthType.DXA }, columnWidths: cw, layout: TableLayoutType.FIXED, borders: NOB, indent: { size: 260, type: WidthType.DXA },
    rows: [new TableRow({ tableHeader: true, children: b.head.map((t, j) => cell(t.toLowerCase(), j, { head: true, shade: DARK })) }),
      ...b.rows.map((r, i) => new TableRow({ cantSplit: true, children: r.map((t, j) => cell(t, j, i === b.rows.length - 1 ? { color: col } : {})) }))],
  });
}
// the end: the star on its own
groups.at(-1).push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 900, after: 120 }, children: [STAR(72)] }));
groups.at(-1).push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 60 }, children: [T("hrot.org/fialova-vlada", { font: PIX, size: 15, color: MUTED })] }));

const coverFoot = new Footer({ children: [new Paragraph({ alignment: AlignmentType.LEFT, children: [STAR(34), T("   hrot.org", { font: PIX, size: 16, color: MUTED })] })] });
const pageNo = new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [STAR(15), new TextRun({ text: "  ", font: PIX, size: 16 }), new TextRun({ children: [PageNumber.CURRENT], font: PIX, size: 16, color: MUTED })] })] });
const FONTS = [["Redaction 10", "redaction-10-latin-400-normal"], ["Redaction 50", "redaction-50-latin-400-normal"], ["Departure Mono", "departure-mono-400"]];
const page = top => ({ page: { size: { width: PAGE_W, height: PAGE_H }, margin: { top, bottom: 1100, left: MARG, right: MARG, header: 0, footer: 708 } } });
const doc = new Document({
  creator: "Hrot", lastModifiedBy: "Hrot", title: `${name} ${yrs}`, description: "hrot.org/fialova-vlada",
  background: { color: PAGE },
  fonts: FONTS.map(([n, f]) => ({ name: n, data: fs.readFileSync(`../manual/fonts/${f}.ttf`), characterSet: CharacterSet.ANSI })),
  styles: { default: { document: { run: { font: SANS, size: 21, color: INK } } } },
  numbering,
  sections: [
    { properties: page(1300), footers: { default: coverFoot }, children: front },
    ...groups.map(g => ({ properties: page(1200), footers: { default: pageNo }, children: g })),
  ],
});
Packer.toBuffer(doc).then(buf => { fs.writeFileSync(`fialova-vlada${S.SUFFIX}.docx`, buf); console.log("ok", buf.length); });
