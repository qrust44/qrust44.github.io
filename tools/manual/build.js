/* The police-stop manual as a Word file, in the same look as my other documents (Fialova vláda):
   a dark cover with the contents, every chapter in a black block with a pixel icon, numbered parts with a coloured rail,
   small "// labels", the sources at the end. Reads blocks.json (from parse.py), icons/ (from icons.py) and art/. */
const fs = require("fs");
const { Document, Packer, Paragraph, TextRun, ExternalHyperlink, Table, TableRow, TableCell, WidthType, BorderStyle, ShadingType,
  AlignmentType, LevelFormat, Footer, PageNumber, ImageRun, VerticalAlign, HeightRule, TableLayoutType, PageBreak } = require("docx");
const B = JSON.parse(fs.readFileSync("blocks.json", "utf8"));

// the house style
const DARK = "0B0D10", INK = "1A1D23", GREY = "9CA3AF", MUTED = "6B7280", SOFT = "F6F7F9", DOT = "C4C8CF", LINK = "2563EB", YEL = "F5B82E", GREEN = "4ADE80", LIGHT = "E5E7EB";
const BRIGHT = ["E879F9", "FB7185", "FB923C", "4ADE80", "22D3EE"], DEEP = ["A21CAF", "BE123C", "C2410C", "15803D", "0E7490"];
const SANS = "HROT Grotesk", BOLD = "HROT Grotesk Bold", PIX = "HROT Pixel";
const PAGE_W = 11906, PAGE_H = 16838, MARG = 1300, TEXT_W = PAGE_W - 2 * MARG;
const none = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" }, NOB = { top: none, bottom: none, left: none, right: none, insideHorizontal: none, insideVertical: none };
const fill = f => ({ type: ShadingType.CLEAR, fill: f, color: "auto" });
const T = (text, o = {}) => new TextRun({ text, font: o.font || SANS, size: o.size || 21, color: o.color || INK, bold: o.bold, italics: o.italics, characterSpacing: o.sp, underline: o.u ? {} : undefined });
const img = (file, w, h) => new ImageRun({ type: "png", data: fs.readFileSync(file), transformation: { width: w, height: h } });

// inline runs -> docx runs
function R(runs, o = {}) {
  const out = [];
  for (const r of runs || []) {
    if (r.q) { out.push(new TextRun({ text: " OVĚŘ ", font: BOLD, size: 14, color: "5A4300", shading: fill("FFD54A"), characterSpacing: 10 })); continue; }
    const base = { text: r.t, font: r.code ? "Courier New" : r.b || o.bold ? BOLD : o.font || SANS, italics: !!(r.i || o.italics), size: o.size || 21, color: o.color || INK };
    if (r.href) out.push(new ExternalHyperlink({ link: r.href, children: [new TextRun({ ...base, color: o.link || LINK, underline: {} })] }));
    else out.push(new TextRun(base));
  }
  return out;
}
const P = (children, o = {}) => new Paragraph({ children, spacing: { before: 0, after: 80, line: 290, ...(o.spacing || {}) }, ...o });
const label = (t, color) => new Paragraph({ keepNext: true, spacing: { before: 120, after: 40 }, children: [T("// " + t.toUpperCase(), { font: BOLD, size: 16, color, sp: 50 })] });
// a table with one cell: used for the rail, the note boxes and the card for the glovebox
const box = (children, { shade, left, leftSize = 18, width = TEXT_W, pad = [60, 60, 260, 60] }) => new Table({
  width: { size: width, type: WidthType.DXA }, columnWidths: [width], layout: TableLayoutType.FIXED, borders: NOB,
  rows: [new TableRow({ children: [new TableCell({ width: { size: width, type: WidthType.DXA }, shading: shade ? fill(shade) : undefined,
    margins: { top: pad[0], bottom: pad[1], left: pad[2], right: pad[3] },
    borders: { top: none, bottom: none, right: none, left: left ? { style: BorderStyle.SINGLE, size: leftSize, color: left } : none }, children })] })],
});
const spacer = (after = 40) => new Paragraph({ spacing: { before: 0, after }, children: [] });
const dotted = () => new Paragraph({ spacing: { before: 260, after: 260 }, border: { bottom: { style: BorderStyle.DOTTED, size: 8, color: DOT, space: 1 } }, children: [] });

// lists: › bullets in the chapter's colour, numbers, check boxes
const numbering = { config: [] };
for (let c = 0; c < BRIGHT.length + 2; c++) {
  const col = c < BRIGHT.length ? BRIGHT[c] : c === BRIGHT.length ? YEL : GREY, deep = c < BRIGHT.length ? DEEP[c] : c === BRIGHT.length ? YEL : MUTED;
  numbering.config.push(
    { reference: "bul" + c, levels: [0, 1, 2].map(l => ({ level: l, format: LevelFormat.BULLET, text: ["›", "–", "·"][l], alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 300 + l * 340, hanging: 240 } }, run: { color: col, font: BOLD } } })) },
    { reference: "box" + c, levels: [0, 1].map(l => ({ level: l, format: LevelFormat.BULLET, text: "☐", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 340 + l * 340, hanging: 300 } }, run: { color: deep, font: "Segoe UI Symbol", size: 22 } } })) },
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
  const w = TEXT_W - 300, line = { style: BorderStyle.SINGLE, size: 4, color: "E3E5E8" };
  return new Table({
    width: { size: w, type: WidthType.DXA }, columnWidths: [w], layout: TableLayoutType.FIXED, borders: NOB,
    rows: b.cards.flatMap(k => [
      new TableRow({ cantSplit: true, children: [new TableCell({ width: { size: w, type: WidthType.DXA }, shading: fill(DARK), borders: { top: none, bottom: none, left: none, right: none }, margins: { top: 70, bottom: 70, left: 160, right: 120 },
        children: [new Paragraph({ keepNext: true, children: [T(k.t.toUpperCase(), { font: BOLD, size: 16, color: BRIGHT[c] || YEL, sp: 40 })] })] })] }),
      new TableRow({ cantSplit: true, children: [new TableCell({ width: { size: w, type: WidthType.DXA }, shading: fill(SOFT), borders: { top: none, left: none, right: none, bottom: line }, margins: { top: 90, bottom: 60, left: 160, right: 120 },
        children: k.body.map(p => new Paragraph({ spacing: { after: 60, line: 270 }, children: [
          ...(p.label ? [T("// " + p.label.toUpperCase() + "   ", { font: BOLD, size: 14, color: DEEP[c] || MUTED, sp: 40 })] : []), ...R(p.runs, { size: 19 })] })) })] }),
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
const toc = new Table({
  width: { size: PAGE_W - 2500, type: WidthType.DXA }, columnWidths: [90, 160, PAGE_W - 2750], layout: TableLayoutType.FIXED, borders: NOB,
  rows: chapters.map((ch, i) => {
    const col = isSrc(ch) ? YEL : BRIGHT[i % 5], n = ch.parts.filter(p => p.t).length;
    return new TableRow({ cantSplit: true, children: [
      new TableCell({ width: { size: 90, type: WidthType.DXA }, shading: fill(col), borders: { top: none, bottom: none, left: none, right: none }, children: [new Paragraph({ children: [] })] }),
      new TableCell({ width: { size: 160, type: WidthType.DXA }, borders: { top: none, bottom: none, left: none, right: none }, children: [new Paragraph({ children: [] })] }),
      new TableCell({ width: { size: PAGE_W - 2750, type: WidthType.DXA }, borders: { top: none, bottom: none, left: none, right: none }, margins: { top: 50, bottom: 50, left: 0, right: 0 },
        children: [new Paragraph({ spacing: { after: 0 }, children: [T(String(i + 1).padStart(2, "0") + "  ", { font: PIX, size: 18, color: col }), T(ch.t.toUpperCase(), { size: 21, color: col }),
          ...(n ? [T("  ·  " + plural(n), { size: 15, color: GREY })] : [])] })] }),
    ] });
  }),
});
const leadBold = lead.runs.filter(r => r.b).map(r => r.t).join("").trim(), leadRest = lead.runs.filter(r => !r.b).map(r => r.t).join("").trim();
const cover = new Table({
  width: { size: PAGE_W, type: WidthType.DXA }, columnWidths: [PAGE_W], layout: TableLayoutType.FIXED, borders: NOB,
  rows: [new TableRow({ height: { value: PAGE_H - 300, rule: HeightRule.EXACT }, cantSplit: true, children: [new TableCell({
    width: { size: PAGE_W, type: WidthType.DXA }, shading: fill(DARK), borders: { top: none, bottom: none, left: none, right: none }, margins: { top: 800, bottom: 200, left: 1250, right: 1250 },
    children: [
      new Paragraph({ spacing: { after: 160 }, children: [T("// MANUÁL · SILNIČNÍ KONTROLA", { font: BOLD, size: 18, color: YEL, sp: 60 })] }),
      new Paragraph({ spacing: { after: 0, line: 1000, lineRule: "exact" }, children: [T("JAK JEDNAT", { font: PIX, size: 96, color: "FFFFFF" })] }),
      new Paragraph({ spacing: { after: 60, line: 1000, lineRule: "exact" }, children: [T("S POLICIÍ", { font: PIX, size: 96, color: "FFFFFF" })] }),
      new Paragraph({ spacing: { after: 160 }, children: [T("PŘI SILNIČNÍ KONTROLE", { font: PIX, size: 60, color: YEL })] }),
      new Paragraph({ spacing: { after: 200 }, children: [T(leadBold, { size: 24, color: GREEN })] }),
      new Paragraph({ spacing: { after: 360, line: 300 }, children: [T(leadRest, { size: 20, color: LIGHT })] }),
      new Paragraph({ spacing: { after: 160 }, children: [T("// OBSAH", { font: BOLD, size: 16, color: GREY, sp: 80 })] }),
      toc,
      new Paragraph({ spacing: { before: 520, after: 200 }, children: [img("art/cover-strip.png", 600, 93)] }),
      new Paragraph({ children: [T("DON'T TRUST, VERIFY.", { font: BOLD, size: 16, color: YEL, sp: 60 }), T("   Nejsem právník. Ber to jako shrnutí zdrojů, ne jako právní radu. · " + when + " · Hrot · hrot.org", { size: 15, color: GREY })] }),
    ] })] })],
});

// ---------- the chapters ----------
const kids = [];
// page 2: the note before you start, like the "// poznámka" boxes
kids.push(box([
  label(warn.t, MUTED),
  ...warn.items.map(r => new Paragraph({ children: R(r, { size: 19, color: "374151" }), numbering: { reference: "bul" + (BRIGHT.length + 1), level: 0, instance: ++inst }, spacing: { after: 50, line: 270 } })),
  new Paragraph({ spacing: { before: 100, after: 40 }, children: R(legend.runs, { size: 17, color: MUTED, italics: true }) }),
], { shade: SOFT, left: GREY, leftSize: 12, pad: [100, 100, 240, 200] }));
kids.push(spacer(300));

const groups = [kids];
chapters.forEach((ch, i) => {
  if (i > 0) groups.push([]);
  const kids = groups[groups.length - 1];
  const src = isSrc(ch), c = src ? BRIGHT.length : i % 5, col = src ? YEL : BRIGHT[c], deep = src ? "92400E" : DEEP[c];
  const n = ch.parts.filter(p => p.t).length;
  // the chapter head: a black block, a // kicker, the title in capitals, the icon on the right
  kids.push(new Table({
    width: { size: TEXT_W, type: WidthType.DXA }, columnWidths: [TEXT_W - 1500, 1500], layout: TableLayoutType.FIXED, borders: NOB,
    rows: [new TableRow({ cantSplit: true, children: [
      new TableCell({ width: { size: TEXT_W - 1500, type: WidthType.DXA }, shading: fill(DARK), borders: { top: none, bottom: none, left: none, right: none }, margins: { top: 300, bottom: 300, left: 360, right: 120 },
        children: [new Paragraph({ spacing: { after: 80 }, children: [T(src ? "// DON'T TRUST, VERIFY." : `// KAPITOLA ${String(i + 1).padStart(2, "0")}${n ? "  ·  " + plural(n).toUpperCase() : ""}`, { font: BOLD, size: 16, color: col, sp: 60 })] }),
          new Paragraph({ spacing: { after: 0 }, children: [T(ch.t.toUpperCase(), { font: PIX, size: ch.t.length > 34 ? 44 : 58, color: "FFFFFF" })] })] }),
      new TableCell({ width: { size: 1500, type: WidthType.DXA }, shading: fill(DARK), verticalAlign: VerticalAlign.CENTER, borders: { top: none, bottom: none, left: none, right: none },
        children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [img(`icons/${String(i + 1).padStart(2, "0")}.png`, 62, 62)] })] }),
    ] })],
  }));
  kids.push(spacer(160));
  let num = 0;
  ch.parts.forEach((part, k) => {
    if (part.t) {
      num++;
      if (num > 1 || ch.parts[0].blocks.length) kids.push(dotted());
      // a numbered part: the number in a black square, the title underlined in the chapter's colour
      kids.push(new Table({
        width: { size: TEXT_W, type: WidthType.DXA }, columnWidths: [820, TEXT_W - 820], layout: TableLayoutType.FIXED, borders: NOB,
        rows: [new TableRow({ cantSplit: true, children: [
          new TableCell({ width: { size: 820, type: WidthType.DXA }, shading: fill(DARK), verticalAlign: VerticalAlign.CENTER, borders: { top: none, bottom: none, left: none, right: none }, margins: { top: 60, bottom: 60, left: 108, right: 108 },
            children: [new Paragraph({ keepNext: true, alignment: AlignmentType.CENTER, children: [T(String(num).padStart(2, "0"), { font: PIX, size: 38, color: col })] })] }),
          new TableCell({ width: { size: TEXT_W - 820, type: WidthType.DXA }, verticalAlign: VerticalAlign.CENTER, borders: { top: none, left: none, right: none, bottom: { style: BorderStyle.SINGLE, size: 8, color: col } }, margins: { top: 60, bottom: 60, left: 220, right: 108 },
            children: [new Paragraph({ keepNext: true, children: [T(part.t, { font: BOLD, size: 25 })] })] }),
        ] })],
      }));
      kids.push(spacer(40));
    }
    if (!part.blocks.length) return;
    // everything inside runs along a rail in the chapter's colour
    const inner = [];
    let rules = null;
    for (const b of part.blocks) {
      const out = rules || inner;
      if (b.k === "rules-start") { rules = [new Paragraph({ spacing: { after: 160 }, children: [T(`// ${b.t.toUpperCase()}  ·  VYTISKNI A NECH V PŘIHRÁDCE`, { font: BOLD, size: 16, color: YEL, sp: 60 })] })]; continue; }
      if (b.k === "rules-end") {
        inner.push(box(rules, { shade: DARK, pad: [260, 200, 320, 260], width: TEXT_W - 300 })); inner.push(spacer(80)); rules = null; continue;
      }
      const o = rules ? { color: LIGHT, link: "93C5FD" } : src ? { size: 18 } : {};
      if (b.k === "ul" || b.k === "ol") out.push(...list(b, rules ? BRIGHT.length : c, o));
      else if (b.k === "cards") { out.push(cards(b, c)); }
      else if (b.k === "quote") out.push(P(R(b.runs, { italics: true, color: MUTED })));
      else if (b.k === "legend") out.push(P(R(b.runs, { size: 17, color: MUTED, italics: true })));
      else if (b.k === "p") {
        if (!rules && b.runs.length === 1 && b.runs[0].b && b.runs[0].t.length < 60) { out.push(label(b.runs[0].t, deep)); continue; }
        out.push(P(R(b.runs, rules ? { size: 19, color: "C9CED6", italics: true } : o), rules ? { spacing: { before: 120 } } : {}));
      }
    }
    kids.push(box(inner, { left: col, pad: [40, 40, 260, 0] }));
  });
});
// the end: the dark star and the name
const last = groups[groups.length - 1];
last.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 900, after: 120 }, children: [img("art/end-star.png", 42, 63)] }));
last.push(new Paragraph({ alignment: AlignmentType.CENTER, children: [T("HROT", { font: BOLD, size: 18, color: INK, sp: 160 })] }));
last.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 60 }, children: [T("hrot.org/silnicni-kontrola", { size: 15, color: GREY })] }));

const pageNo = new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ children: [PageNumber.CURRENT], font: SANS, size: 24, color: INK })] })] });
const doc = new Document({
  creator: "Hrot", title, description: "hrot.org/silnicni-kontrola",
  styles: { default: { document: { run: { font: SANS, size: 21, color: INK } } } },
  numbering,
  sections: [
    { properties: { page: { size: { width: PAGE_W, height: PAGE_H }, margin: { top: 0, bottom: 0, left: 0, right: 0, header: 0, footer: 0 } } }, children: [cover] },
    ...groups.map((g, j) => ({ properties: { page: { size: { width: PAGE_W, height: PAGE_H }, margin: { top: 1200, bottom: 1100, left: MARG, right: MARG, header: 0, footer: 708 }, ...(j ? {} : { pageNumbers: { start: 2 } }) } },
      footers: { default: pageNo }, children: g })),
  ],
});
Packer.toBuffer(doc).then(buf => { fs.writeFileSync("jak-jednat-s-policii.docx", buf); console.log("ok", buf.length); });
