/* The police-stop manual as a Word file, in the look of the site: black pages, the site's fonts (embedded) and section colours,
   simple pixel icons, the Hrot star on the cover, at the foot of every page and at the end.
   Every chapter gets a colour and an icon, its parts are numbered and run along a rail in that colour.
   Reads blocks.json (from parse.py), icons/ (from icons.py) and art/star.png. */
const fs = require("fs");
const { Document, Packer, Paragraph, TextRun, ExternalHyperlink, Table, TableRow, TableCell, WidthType, BorderStyle, ShadingType,
  AlignmentType, LevelFormat, Footer, PageNumber, ImageRun, VerticalAlign, HeightRule, TableLayoutType, PageBreak, CharacterSet } = require("docx");
const B = JSON.parse(fs.readFileSync("blocks.json", "utf8"));

// the house style
// the site: black, near-white text, grey for the quiet parts, square panels with a thin edge, the section colours
// black paper by default, white paper with PAPER=white (the palette is in ../docstyle.js)
const S = require("../docstyle.js");
const { PAGE, DARK, INK, GREY, MUTED, SOFT, EDGE, DOT, LINK, YEL, GREEN, LIGHT, RED, RULE, CHIP } = S;
const BRIGHT = ["F0C848", "7FE0A8", "7CC4E8", "EC685A", "E67AA9", "B49CF0", "A9BBA0"].map(S.C), DEEP = BRIGHT;
const NC = BRIGHT.length;
// the site's fonts: Redaction for text and headings, Departure Mono for numbers and labels
const SANS = "Redaction 10", BOLD = "Redaction 10 bold", PIX = "Departure Mono", HEAD = "Redaction 50";
const PAGE_W = 11906, PAGE_H = 16838, MARG = 1300, TEXT_W = PAGE_W - 2 * MARG;
const none = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" }, NOB = { top: none, bottom: none, left: none, right: none, insideHorizontal: none, insideVertical: none };
const fill = f => ({ type: ShadingType.CLEAR, fill: f, color: "auto" });
const fnt = f => f === BOLD ? SANS : f || SANS;
const T = (text, o = {}) => new TextRun({ text, font: fnt(o.font), size: o.size || 21, color: o.color || INK, bold: o.bold || o.font === BOLD, italics: o.italics, characterSpacing: o.sp, underline: o.u ? {} : undefined });
const img = (file, w, h) => new ImageRun({ type: "png", data: fs.readFileSync(file), transformation: { width: w, height: h } });

// inline runs -> docx runs
function R(runs, o = {}) {
  const out = [];
  for (const r of runs || []) {
    if (r.q) { out.push(new TextRun({ text: " OVĚŘ ", font: PIX, size: 15, color: "000000", shading: fill(CHIP) })); continue; }
    const base = { text: r.t, font: r.code ? PIX : fnt(o.font), bold: !!(r.b || o.bold), italics: !!(r.i || o.italics), size: o.size || 21, color: o.color || INK };
    if (r.href) out.push(new ExternalHyperlink({ link: r.href, children: [new TextRun({ ...base, color: o.link || LINK, underline: {} })] }));
    else out.push(new TextRun(base));
  }
  return out;
}
const P = (children, o = {}) => new Paragraph({ children, spacing: { before: 0, after: 80, line: 290, ...(o.spacing || {}) }, ...o });
const label = (t, color) => new Paragraph({ keepNext: true, spacing: { before: 140, after: 40 }, children: [T(t.toUpperCase(), { font: PIX, size: 16, color, sp: 20 })] });
// a table with one cell: used for the rail, the note boxes and the card for the glovebox
const edge = { style: BorderStyle.SINGLE, size: 4, color: EDGE };
const box = (children, { shade, left, leftSize = 18, width = TEXT_W, pad = [60, 60, 260, 60], frame }) => new Table({
  width: { size: width, type: WidthType.DXA }, columnWidths: [width], layout: TableLayoutType.FIXED, borders: NOB,
  rows: [new TableRow({ children: [new TableCell({ width: { size: width, type: WidthType.DXA }, shading: shade ? fill(shade) : undefined,
    margins: { top: pad[0], bottom: pad[1], left: pad[2], right: pad[3] },
    borders: { top: frame ? edge : none, bottom: frame ? edge : none, right: frame ? edge : none, left: left ? { style: BorderStyle.SINGLE, size: leftSize, color: left } : frame ? edge : none }, children })] })],
});
const spacer = (after = 40) => new Paragraph({ spacing: { before: 0, after }, children: [] });
const dotted = () => new Paragraph({ spacing: { before: 240, after: 240 }, border: { bottom: { style: BorderStyle.DOTTED, size: 6, color: DOT, space: 1 } }, children: [] });

// lists: › bullets in the chapter's colour, numbers, check boxes
const numbering = { config: [] };
for (let c = 0; c < NC + 2; c++) {
  const col = c < NC ? BRIGHT[c] : c === NC ? YEL : GREY, deep = col;
  numbering.config.push(
    { reference: "bul" + c, levels: [0, 1, 2].map(l => ({ level: l, format: LevelFormat.BULLET, text: ["›", "–", "·"][l], alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 300 + l * 340, hanging: 240 } }, run: { color: col, font: PIX } } })) },
    { reference: "box" + c, levels: [0, 1].map(l => ({ level: l, format: LevelFormat.BULLET, text: "□", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 340 + l * 340, hanging: 300 } }, run: { color: deep, font: PIX, size: 22 } } })) },
    { reference: "num" + c, levels: [0, 1].map(l => ({ level: l, format: l ? LevelFormat.LOWER_LETTER : LevelFormat.DECIMAL_ZERO, text: l ? "%2)" : "%1", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 440 + l * 340, hanging: 440 } }, run: { color: deep, font: PIX, size: 22 } } })) },
  );
}
let inst = 0;
function list(b, c, o = {}) {
  const n = ++inst, out = [];
  for (const it of b.items) {
    const lvl = Math.min(it.lvl, 2);
    const ref = (it.box ? "box" : b.k === "ol" && it.lvl < 2 ? (it.lvl ? "bul" : "num") : "bul") + c;
    if (it.cont) { out.push(P(R(it.runs, o), { indent: { left: 440 + lvl * 340 } })); continue; }
    out.push(new Paragraph({ children: R(it.runs, o), numbering: { reference: ref, level: ref.startsWith("num") ? Math.min(lvl, 1) : lvl, instance: n }, spacing: { after: 50, line: 280 } }));
  }
  return out;
}

// the cards: a black bar with the title in the chapter's colour, the text on light grey under it
function cards(b, c) {
  const w = TEXT_W - 300, line = edge;
  return new Table({
    width: { size: w, type: WidthType.DXA }, columnWidths: [w], layout: TableLayoutType.FIXED, borders: NOB,
    rows: b.cards.flatMap(k => [
      new TableRow({ cantSplit: true, children: [new TableCell({ width: { size: w, type: WidthType.DXA }, shading: fill(DARK), borders: { top: edge, bottom: none, left: edge, right: edge }, margins: { top: 70, bottom: 70, left: 160, right: 120 },
        children: [new Paragraph({ keepNext: true, children: [T(k.t, { font: BOLD, size: 20, color: BRIGHT[c] || YEL })] })] })] }),
      new TableRow({ cantSplit: true, children: [new TableCell({ width: { size: w, type: WidthType.DXA }, shading: fill(SOFT), borders: { top: none, left: edge, right: edge, bottom: line }, margins: { top: 90, bottom: 60, left: 160, right: 120 },
        children: k.body.map(p => new Paragraph({ spacing: { after: 60, line: 270 }, children: [
          ...(p.label ? [T(p.label.toUpperCase() + "   ", { font: PIX, size: 15, color: DEEP[c] || MUTED })] : []), ...R(p.runs, { size: 19 })] })) })] }),
      new TableRow({ children: [new TableCell({ width: { size: w, type: WidthType.DXA }, borders: { top: none, bottom: none, left: none, right: none }, margins: { top: 0, bottom: 0, left: 0, right: 0 }, children: [new Paragraph({ spacing: { after: 0, line: 160 }, children: [] })] })] }),
    ]),
  });
}

// ---------- read the blocks into chapters ----------
const title = B.find(b => b.k === "title").t, lead = B.find(b => b.k === "lead"), warn = B.find(b => b.k === "warn"), legend = B.find(b => b.k === "legend");
const kicker = B.find(b => b.k === "kicker").t;   // "Manuál · listopad 2026"
const when = kicker.split("·").pop().trim();
const chapters = [];
for (const b of B) {
  if (b.k === "h2") chapters.push({ t: b.t, parts: [{ t: null, blocks: [] }] });
  else if (!chapters.length || ["title", "kicker", "lead", "warn", "legend"].includes(b.k)) continue;
  else if (b.k === "h3" && !chapters.at(-1).rules) chapters.at(-1).parts.push({ t: b.t, blocks: [] });
  else { if (b.k === "rules-start") chapters.at(-1).rules = true; if (b.k === "rules-end") chapters.at(-1).rules = false; chapters.at(-1).parts.at(-1).blocks.push(b); }
}
const plural = n => n === 1 ? "1 část" : n < 5 ? `${n} části` : `${n} částí`;
const isSrc = ch => /^Zdroje/.test(ch.t);

// ---------- the cover ----------
const STAR = (h) => img(S.STAR, Math.round(h * 79 / 118), h);
const toc = new Table({
  width: { size: TEXT_W, type: WidthType.DXA }, columnWidths: [200, 160, TEXT_W - 360], layout: TableLayoutType.FIXED, borders: NOB,
  rows: chapters.map((ch, i) => {
    const col = isSrc(ch) ? YEL : BRIGHT[i % NC], n = ch.parts.filter(p => p.t).length;
    return new TableRow({ cantSplit: true, children: [
      // a pixel square in the chapter's colour
      new TableCell({ width: { size: 200, type: WidthType.DXA }, verticalAlign: VerticalAlign.CENTER, borders: { top: none, bottom: none, left: none, right: none }, margins: { top: 60, bottom: 60, left: 0, right: 0 },
        children: [new Paragraph({ spacing: { after: 0 }, children: [T("■", { font: PIX, size: 18, color: col })] })] }),
      new TableCell({ width: { size: 160, type: WidthType.DXA }, borders: { top: none, bottom: none, left: none, right: none }, children: [new Paragraph({ children: [] })] }),
      new TableCell({ width: { size: TEXT_W - 360, type: WidthType.DXA }, borders: { top: none, bottom: { style: BorderStyle.DOTTED, size: 4, color: RULE }, left: none, right: none }, margins: { top: 60, bottom: 60, left: 0, right: 0 },
        children: [new Paragraph({ spacing: { after: 0 }, children: [T(String(i + 1).padStart(2, "0") + "   ", { font: PIX, size: 18, color: col }), T(ch.t, { size: 21, color: INK }),
          ...(n ? [T("   " + plural(n), { font: PIX, size: 15, color: MUTED })] : [])] })] }),
    ] });
  }),
});
const leadBold = lead.runs.filter(r => r.b).map(r => r.t).join("").trim(), leadRest = lead.runs.filter(r => !r.b).map(r => r.t).join("").trim();
const cover = [
  // the title comes first; the path above it is written like the address line on the site
  new Paragraph({ spacing: { after: 160 }, children: [T("manuál / silniční kontrola / " + when, { font: PIX, size: 17, color: RED, sp: 10 })] }),
  new Paragraph({ spacing: { after: 0, line: 860, lineRule: "exact" }, children: [T("Jak jednat s policií", { font: HEAD, size: 80, color: INK })] }),
  new Paragraph({ spacing: { after: 240, line: 860, lineRule: "exact" }, children: [T("při silniční kontrole", { font: HEAD, size: 80, color: RED }), T(".", { font: HEAD, size: 80, color: INK })] }),
  new Paragraph({ spacing: { after: 160 }, children: [T(leadBold, { size: 25, color: INK, bold: true })] }),
  new Paragraph({ spacing: { after: 420, line: 300 }, children: [T(leadRest, { size: 21, color: GREY })] }),
  new Paragraph({ spacing: { after: 120 }, children: [T("/ obsah", { font: PIX, size: 17, color: MUTED, sp: 10 })] }),
  toc,
  new Paragraph({ spacing: { before: 420 }, children: [T("Nejsem právník. Ber to jako shrnutí zdrojů, ne jako právní radu.", { size: 18, color: GREY, italics: true })] }),
];

// ---------- the chapters ----------
const kids = [];
// before the first chapter: the note before you start, in a framed panel
kids.push(box([
  label(warn.t, YEL),
  ...warn.items.map(r => new Paragraph({ children: R(r, { size: 19, color: LIGHT }), numbering: { reference: "bul" + NC, level: 0, instance: ++inst }, spacing: { after: 50, line: 270 } })),
  new Paragraph({ spacing: { before: 100, after: 40 }, children: R(legend.runs, { size: 17, color: GREY, italics: true }) }),
], { shade: SOFT, left: YEL, leftSize: 18, frame: true, pad: [100, 100, 240, 200] }));
kids.push(spacer(300));

const groups = [kids];
chapters.forEach((ch, i) => {
  if (i > 0) groups.push([]);
  const kids = groups[groups.length - 1];
  const src = isSrc(ch), c = src ? NC : i % NC, col = src ? YEL : BRIGHT[c], deep = col;
  const n = ch.parts.filter(p => p.t).length;
  // the chapter head: the pixel icon, a small label with the number, the title, a line in the chapter's colour
  kids.push(new Table({
    width: { size: TEXT_W, type: WidthType.DXA }, columnWidths: [1100, TEXT_W - 1100], layout: TableLayoutType.FIXED, borders: NOB,
    rows: [new TableRow({ cantSplit: true, children: [
      new TableCell({ width: { size: 1100, type: WidthType.DXA }, verticalAlign: VerticalAlign.CENTER, borders: { top: none, bottom: { style: BorderStyle.SINGLE, size: 12, color: col }, left: none, right: none }, margins: { top: 80, bottom: 160, left: 0, right: 0 },
        children: [new Paragraph({ children: [img(`${S.ICONS}/${String(i + 1).padStart(2, "0")}.png`, 52, 52)] })] }),
      new TableCell({ width: { size: TEXT_W - 1100, type: WidthType.DXA }, verticalAlign: VerticalAlign.BOTTOM, borders: { top: none, bottom: { style: BorderStyle.SINGLE, size: 12, color: col }, left: none, right: none }, margins: { top: 80, bottom: 160, left: 0, right: 0 },
        children: [new Paragraph({ spacing: { after: 60 }, children: [T(src ? "/ zdroje" : `/ ${String(i + 1).padStart(2, "0")}${n ? " / " + plural(n) : ""}`, { font: PIX, size: 17, color: col, sp: 10 })] }),
          new Paragraph({ spacing: { after: 0 }, children: [T(ch.t, { font: HEAD, size: ch.t.length > 34 ? 40 : 48, color: INK })] })] }),
    ] })],
  }));
  kids.push(spacer(200));
  let num = 0;
  ch.parts.forEach((part, k) => {
    if (part.t) {
      num++;
      if (num > 1 || ch.parts[0].blocks.length) kids.push(dotted());
      // a numbered part: the number in the chapter's colour, the title next to it
      kids.push(new Paragraph({ keepNext: true, spacing: { before: 0, after: 120 }, children: [T(String(num).padStart(2, "0") + "  ", { font: PIX, size: 30, color: col }), T(part.t, { font: BOLD, size: 26 })] }));
    }
    if (!part.blocks.length) return;
    // everything inside runs along a rail in the chapter's colour
    const inner = [];
    let rules = null;
    for (const b of part.blocks) {
      const out = rules || inner;
      if (b.k === "rules-start") { rules = [new Paragraph({ spacing: { after: 160 }, children: [T(`${b.t.toLowerCase()} / vytiskni a nech v přihrádce`, { font: PIX, size: 17, color: YEL, sp: 10 })] })]; continue; }
      if (b.k === "rules-end") {
        inner.push(box(rules, { shade: DARK, left: YEL, leftSize: 18, frame: true, pad: [260, 200, 320, 260], width: TEXT_W - 300 })); inner.push(spacer(80)); rules = null; continue;
      }
      const o = rules ? { color: LIGHT } : src ? { size: 18 } : {};
      if (b.k === "ul" || b.k === "ol") out.push(...list(b, rules ? NC : c, o));
      else if (b.k === "cards") { out.push(cards(b, c)); }
      else if (b.k === "quote") out.push(P(R(b.runs, { italics: true, color: GREY })));
      else if (b.k === "legend") out.push(P(R(b.runs, { size: 17, color: GREY, italics: true })));
      else if (b.k === "p") {
        if (!rules && b.runs.length === 1 && b.runs[0].b && b.runs[0].t.length < 60) { out.push(label(b.runs[0].t, deep)); continue; }
        out.push(P(R(b.runs, rules ? { size: 19, color: GREY, italics: true } : o), rules ? { spacing: { before: 120 } } : {}));
      }
    }
    kids.push(box(inner, { left: col, leftSize: 12, pad: [40, 40, 260, 0] }));
  });
});
// the end: the star on its own
const last = groups[groups.length - 1];
last.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 900, after: 120 }, children: [STAR(72)] }));
last.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 60 }, children: [T("hrot.org/silnicni-kontrola", { font: PIX, size: 15, color: MUTED })] }));

// the foot of the cover: the star and the address, in the bottom left corner
const coverFoot = new Footer({ children: [new Paragraph({ alignment: AlignmentType.LEFT, children: [STAR(34), T("   hrot.org", { font: PIX, size: 16, color: MUTED })] })] });
// the foot of every other page: the small star and the page number
const pageNo = new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [STAR(15), new TextRun({ text: "  ", font: PIX, size: 16 }), new TextRun({ children: [PageNumber.CURRENT], font: PIX, size: 16, color: MUTED })] })] });
const FONTS = [["Redaction 10", "redaction-10-latin-400-normal"], ["Redaction 50", "redaction-50-latin-400-normal"], ["Departure Mono", "departure-mono-400"]];
const doc = new Document({
  creator: "Hrot", lastModifiedBy: "Hrot", title, description: "hrot.org/silnicni-kontrola",
  background: { color: PAGE },
  // the fonts go inside the file, so Word and LibreOffice show the site's letters even where they aren't installed
  fonts: FONTS.map(([name, f]) => ({ name, data: fs.readFileSync(`fonts/${f}.ttf`), characterSet: CharacterSet.ANSI })),
  styles: { default: { document: { run: { font: SANS, size: 21, color: INK } } } },
  numbering,
  sections: [
    { properties: { page: { size: { width: PAGE_W, height: PAGE_H }, margin: { top: 1300, bottom: 1100, left: MARG, right: MARG, header: 0, footer: 708 } } }, footers: { default: coverFoot }, children: cover },
    ...groups.map((g, j) => ({ properties: { page: { size: { width: PAGE_W, height: PAGE_H }, margin: { top: 1200, bottom: 1100, left: MARG, right: MARG, header: 0, footer: 708 } } },
      footers: { default: pageNo }, children: g })),
  ],
});
Packer.toBuffer(doc).then(buf => { fs.writeFileSync(`jak-jednat-s-policii${S.SUFFIX}.docx`, buf); console.log("ok", buf.length); });
