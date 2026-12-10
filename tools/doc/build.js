/* Any text from the site -> a plain white Word file in the house style (../hrot_formatovani.md).
   White paper, near-black text, headings in one dark blue, IBM Plex Sans, nothing else.
   Usage: node build.js ../manual/blocks.json ../../assets/texts/jak-jednat-s-policii.docx
          node build.js --template hrot-sablona.docx   (an empty file with just the styles, for LibreOffice) */
const fs = require("fs");
const { Document, Packer, Paragraph, TextRun, ExternalHyperlink, Table, TableRow, TableCell, WidthType, BorderStyle, ShadingType,
  AlignmentType, LevelFormat, Footer, PageNumber, HeadingLevel, TableLayoutType } = require("docx");

// ---------- the style (keep in step with ../hrot_formatovani.md) ----------
const FONT = "IBM Plex Sans";
const INK = "1A1A1A", ACCENT = "1F3A5F", GREY = "5F6368", RULE = "C9CED6", TINT = "F3F5F8", LINK = "1F4E8C", MARK = "8A5A00";
const pt = n => n * 2;                       // docx counts half-points for size
const tw = n => Math.round(n * 20);          // and twentieths of a point for spacing
const LINE = 276;                            // line spacing 1.15
const PAGE_W = 11906, PAGE_H = 16838, MARG = 1418, TEXT_W = PAGE_W - 2 * MARG;   // A4, 2.5 cm margins

const styles = {
  default: {
    document: { run: { font: FONT, size: pt(11), color: INK }, paragraph: { spacing: { before: 0, after: tw(6), line: LINE, lineRule: "auto" } } },
    title: { run: { font: FONT, size: pt(26), bold: true, color: ACCENT }, paragraph: { spacing: { before: 0, after: tw(6), line: 240, lineRule: "auto" } } },
    heading1: { run: { font: FONT, size: pt(16), bold: true, color: ACCENT }, paragraph: { spacing: { before: tw(18), after: tw(6), line: 240, lineRule: "auto" }, keepNext: true, keepLines: true } },
    heading2: { run: { font: FONT, size: pt(13), bold: true, color: ACCENT }, paragraph: { spacing: { before: tw(12), after: tw(4), line: 240, lineRule: "auto" }, keepNext: true, keepLines: true } },
    heading3: { run: { font: FONT, size: pt(11), bold: true, color: ACCENT }, paragraph: { spacing: { before: tw(10), after: tw(2), line: 240, lineRule: "auto" }, keepNext: true, keepLines: true } },
    hyperlink: { run: { color: LINK, underline: { type: "single", color: LINK } } },
  },
  paragraphStyles: [
    { id: "Subtitle", name: "Subtitle", basedOn: "Normal", next: "Normal", run: { font: FONT, size: pt(12), color: GREY }, paragraph: { spacing: { before: 0, after: tw(14) } } },
    { id: "Quote", name: "Quote", basedOn: "Normal", next: "Normal", run: { font: FONT, color: INK }, paragraph: { indent: { left: 567 }, spacing: { after: tw(4) } } },
    { id: "Caption", name: "Caption", basedOn: "Normal", next: "Normal", run: { font: FONT, size: pt(9), color: GREY }, paragraph: { spacing: { before: tw(3), after: tw(9) } } },
    { id: "TableText", name: "Table Contents", basedOn: "Normal", run: { font: FONT, size: pt(10) }, paragraph: { spacing: { before: 0, after: 0, line: 240, lineRule: "auto" } } },
  ],
};
const numbering = { config: [
  { reference: "bul", levels: [0, 1, 2].map(l => ({ level: l, format: LevelFormat.BULLET, text: ["•", "–", "·"][l], alignment: AlignmentType.LEFT,
    style: { paragraph: { indent: { left: 357 + l * 357, hanging: 357 } }, run: { color: ACCENT, font: FONT } } })) },
  { reference: "box", levels: [0, 1].map(l => ({ level: l, format: LevelFormat.BULLET, text: "☐", alignment: AlignmentType.LEFT,
    style: { paragraph: { indent: { left: 357 + l * 357, hanging: 357 } }, run: { color: ACCENT, font: "DejaVu Sans" } } })) },
] };
let lists = 0;
const numRef = () => { const r = "num" + lists++; numbering.config.push({ reference: r, levels: [0, 1].map(l => ({ level: l,
  format: l ? LevelFormat.LOWER_LETTER : LevelFormat.DECIMAL, text: l ? "%2)" : "%1.", alignment: AlignmentType.LEFT,
  style: { paragraph: { indent: { left: 454 + l * 357, hanging: 454 } }, run: { color: ACCENT, bold: true, font: FONT } } })) }); return r; };

// ---------- pieces ----------
const T = (text, o = {}) => new TextRun({ text, ...o });
function R(runs, o = {}) {
  const out = [];
  for (const r of runs || []) {
    if (r.q) { out.push(T("[ověř]", { bold: true, color: MARK, size: pt(9) })); continue; }
    const base = { text: r.t, bold: !!(r.b || o.bold), italics: !!(r.i || o.italics), color: o.color, size: o.size };
    if (r.href) out.push(new ExternalHyperlink({ link: r.href, children: [new TextRun({ ...base, style: "Hyperlink" })] }));
    else out.push(new TextRun(base));
  }
  return out;
}
const P = (children, o = {}) => new Paragraph({ children, ...o });
const H = (level, text) => P([T(text)], { heading: [HeadingLevel.HEADING_1, HeadingLevel.HEADING_2, HeadingLevel.HEADING_3][level - 1] });
// a quiet box: light tint, a thin dark-blue line on the left
const none = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
const box = children => new Table({
  width: { size: TEXT_W, type: WidthType.DXA }, columnWidths: [TEXT_W], layout: TableLayoutType.FIXED,
  borders: { top: none, bottom: none, left: none, right: none, insideHorizontal: none, insideVertical: none },
  rows: [new TableRow({ children: [new TableCell({ width: { size: TEXT_W, type: WidthType.DXA }, shading: { type: ShadingType.CLEAR, fill: TINT, color: "auto" },
    margins: { top: 140, bottom: 80, left: 240, right: 200 },
    borders: { top: none, bottom: none, right: none, left: { style: BorderStyle.SINGLE, size: 18, color: ACCENT } }, children })] })],
});
const gap = (after = 6) => P([], { spacing: { before: 0, after: tw(after) } });
const list = (items, kind) => {
  const ref = kind === "ol" ? numRef() : null;
  return items.map(it => P(R(it.runs), { numbering: { reference: it.box ? "box" : ref || "bul", level: it.lvl || 0 }, spacing: { after: tw(3) } }));
};
const table = (head, rows) => {
  const n = head.length, first = Math.round(TEXT_W * 0.56), rest = Math.floor((TEXT_W - first) / (n - 1)), widths = [first, ...Array(n - 1).fill(rest)];
  const line = { style: BorderStyle.SINGLE, size: 4, color: RULE };
  const cell = (t, i, h) => new TableCell({ width: { size: widths[i], type: WidthType.DXA }, margins: { top: 70, bottom: 70, left: 100, right: 100 },
    shading: h ? { type: ShadingType.CLEAR, fill: TINT, color: "auto" } : undefined,
    children: [P([T(t, { bold: h })], { style: "TableText", alignment: i ? AlignmentType.RIGHT : AlignmentType.LEFT })] });
  return new Table({ width: { size: TEXT_W, type: WidthType.DXA }, columnWidths: widths, layout: TableLayoutType.FIXED,
    borders: { top: line, bottom: line, left: none, right: none, insideHorizontal: line, insideVertical: none },
    rows: [new TableRow({ tableHeader: true, children: head.map((t, i) => cell(t, i, true)) }), ...rows.map(r => new TableRow({ children: r.map((t, i) => cell(t, i)) }))] });
};
// "SVOBODA SLOVA A PROJEVU" -> "Svoboda slova a projevu"; leaves short all-caps words like ČR or EU alone
const KEEP = new Set(["ČR", "EU", "DPH", "OSVČ", "ČT", "KSČM", "USA", "NATO", "ODS", "TOP", "ANO", "SPD", "STAN", "KDU-ČSL", "NÚKIB"]);
const sentence = s => { if (s !== s.toUpperCase()) return s;
  const l = s.split(/(\s+)/).map(w => { const bare = w.replace(/[^\p{L}-]/gu, ""); return KEEP.has(bare) ? w : w.toLocaleLowerCase("cs"); }).join("");
  return l.replace(/\p{L}/u, c => c.toLocaleUpperCase("cs")); };
const unslash = s => s.replace(/^\/\/\s*/, "").replace(/\s{2,}/g, " ");

// ---------- blocks -> document ----------
function body(B) {
  const out = [];
  const meta = { title: "" };
  for (let i = 0; i < B.length; i++) {
    const b = B[i];
    switch (b.k) {
      // the title and what's under it
      case "title": meta.title = b.t; out.push(P([T(b.t)], { heading: HeadingLevel.TITLE })); break;
      case "kicker": out.push(P([T(b.t)], { style: "Subtitle" })); break;
      case "cover":
        meta.title = sentence(b.title);
        out.push(P([T(sentence(unslash(b.kicker)))], { style: "Subtitle", spacing: { after: tw(2) } }));
        out.push(P([T(meta.title)], { heading: HeadingLevel.TITLE }));
        if (b.sub) out.push(P([T(b.sub)], { style: "Subtitle" }));
        if (b.intro) out.push(P([T(b.intro, { size: pt(12) })], { spacing: { after: tw(10) } }));
        if (b.foot) out.push(P([T(b.foot.replace(/\s{2,}/g, " · ").replace("VERIFY. ·", "verify ·").replace("DON'T TRUST,", "Don't trust,"), { color: GREY, size: pt(10) })]));
        break;
      case "lead": out.push(P(R(b.runs, { size: pt(12) }), { spacing: { after: tw(12) } })); break;
      // notes
      case "warn": out.push(box([P([T(b.t, { bold: true, color: ACCENT })], { spacing: { after: tw(4) } }), ...b.items.map(r => P(R(r), { spacing: { after: tw(4) } }))]), gap(8)); break;
      case "legend": out.push(P(R(b.runs, { size: pt(10) }), { style: "Caption" })); break;
      case "rules-start": {
        const inner = [P([T(b.t, { bold: true, color: ACCENT })], { spacing: { after: tw(4) } })];
        for (i++; i < B.length && B[i].k !== "rules-end"; i++) inner.push(...(B[i].k === "p" ? [P(R(B[i].runs))] : list(B[i].items, B[i].k)));
        out.push(box(inner), gap(8)); break;
      }
      // headings
      case "chapter":
        out.push(P([T(sentence(unslash(b.kicker)), { color: GREY, size: pt(10) })], { spacing: { before: tw(22), after: 0 }, keepNext: true }));
        out.push(P([T(sentence(b.title))], { heading: HeadingLevel.HEADING_1, spacing: { before: tw(2), after: tw(6) } }));
        if (b.note) out.push(P([T(b.note)]));
        break;
      case "h2": out.push(H(1, b.t)); break;
      case "h3": out.push(H(2, b.t)); break;
      case "item": out.push(H(2, `${b.n}  ${b.t}`)); break;
      case "src-h": out.push(H(3, `${b.n}  ${b.t}`)); break;
      case "label": out.push(H(3, sentence(b.t))); break;
      // text
      case "p": out.push(P(R(b.runs))); break;
      case "q": out.push(P(R(b.runs), { style: "Quote" })); break;
      case "ul": case "ol": out.push(...list(b.items, b.k), gap(3)); break;
      case "cards": for (const c of b.cards) { out.push(H(3, c.t)); for (const x of c.body) out.push(P([...(x.label ? [T(x.label + ": ", { bold: true })] : []), ...R(x.runs)])); } break;
      case "table": out.push(table(b.head.map(sentence), b.rows), gap(8)); break;
      case "link": out.push(P([new ExternalHyperlink({ link: b.href, children: [new TextRun({ text: b.t, style: "Hyperlink" })] })], { numbering: { reference: "bul", level: 0 }, spacing: { after: tw(2) } })); break;
      case "rules-end": break;
      default: throw new Error("unknown block " + b.k);
    }
  }
  return { children: out.flat(), meta };
}

const footer = new Footer({ children: [P([T("hrot.org", { color: GREY, size: pt(9) }), T("\t"), new TextRun({ children: [PageNumber.CURRENT], color: GREY, size: pt(9) })],
  { tabStops: [{ type: "right", position: TEXT_W }] })] });

function make(children, title) {
  return new Document({
    creator: "Hrot", title, styles, numbering,
    sections: [{ properties: { page: { size: { width: PAGE_W, height: PAGE_H }, margin: { top: MARG, bottom: MARG, left: MARG, right: MARG, footer: 567 } } },
      footers: { default: footer }, children }],
  });
}

const [a, b] = process.argv.slice(2);
let doc;
if (a === "--template") {
  // every style once, so the template shows what it has
  doc = make([P([T("Nadpis dokumentu")], { heading: HeadingLevel.TITLE }), P([T("Podtitulek")], { style: "Subtitle" }),
    H(1, "Nadpis 1"), P([T("Běžný text. Příliš žluťoučký kůň úpěl ďábelské ódy.")]), H(2, "Nadpis 2"), P([T("Odrážka")], { numbering: { reference: "bul", level: 0 } }),
    H(3, "Nadpis 3"), P([T("Citace nebo odsazený odstavec.")], { style: "Quote" }), P([T("Popisek")], { style: "Caption" })], "Šablona");
} else {
  const { children, meta } = body(JSON.parse(fs.readFileSync(a, "utf8")));
  doc = make(children, meta.title);
}
Packer.toBuffer(doc).then(buf => { fs.writeFileSync(b, buf); console.log("ok", b); });
