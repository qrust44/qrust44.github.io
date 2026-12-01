/* The police-stop manual as a properly typeset Word file. Reads blocks.json (from parse.py). */
const fs = require("fs");
const D = require("docx");
const { Document, Packer, Paragraph, TextRun, ExternalHyperlink, Table, TableRow, TableCell, WidthType, BorderStyle, ShadingType,
  AlignmentType, LevelFormat, Header, Footer, PageNumber, TabStopType, PageBreak } = D;
const B = JSON.parse(fs.readFileSync("blocks.json", "utf8"));

const RED = "A8322A", INK = "1F1F1F", MUTED = "6B6B6B", LINE = "D9D2CC", PAPER = "F6F1EC", WARN = "FFF3E0", WARNB = "E08A1E", RULES = "FFFBEA";
const SERIF = "Georgia", SANS = "Arial";
const PAGE_W = 11906, MARG = 1134, TEXT_W = PAGE_W - 2 * MARG;   // A4, 2 cm margins

// inline runs -> docx runs
function R(runs, o = {}) {
  const out = [];
  for (const r of runs || []) {
    if (r.q) {   // the "check this" tag: a small yellow label
      out.push(new TextRun({ text: " OVĚŘ ", bold: true, size: 14, font: SANS, color: "5A4300", shading: { type: ShadingType.CLEAR, fill: "FFD54A", color: "auto" }, characterSpacing: 10 }));
      continue;
    }
    const base = { text: r.t, bold: !!(r.b || o.bold), italics: !!(r.i || o.italics), font: r.code ? "Courier New" : o.font || SANS, size: o.size || 21, color: o.color || INK };
    if (r.href) out.push(new ExternalHyperlink({ link: r.href, children: [new TextRun({ ...base, color: RED, underline: {} })] }));
    else out.push(new TextRun(base));
  }
  return out;
}
const P = (children, o = {}) => new Paragraph({ children, spacing: { after: 120, line: 288, ...(o.spacing || {}) }, ...o });
const none = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
const NOB = { top: none, bottom: none, left: none, right: none };
const box = (children, { fill, left, edge = 4, all, width = TEXT_W, pad = 160 }) => new Table({
  width: { size: width, type: WidthType.DXA }, columnWidths: [width],
  rows: [new TableRow({ cantSplit: false, children: [new TableCell({
    width: { size: width, type: WidthType.DXA },
    shading: fill ? { type: ShadingType.CLEAR, fill, color: "auto" } : undefined,
    margins: { top: pad, bottom: pad - 40, left: pad + 60, right: pad + 60 },
    borders: all ? { top: all, bottom: all, left: all, right: all } : { ...NOB, left: { style: BorderStyle.SINGLE, size: edge * 8, color: left } },
    children,
  })] })],
});

// numbering: a fresh instance for every ordered list so each starts at 1
const numbering = { config: [
  { reference: "bul", levels: [0, 1, 2].map(l => ({ level: l, format: LevelFormat.BULLET, text: ["•", "–", "·"][l], alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 400 + l * 360, hanging: 260 } }, run: { color: RED } } })) },
  { reference: "box", levels: [0, 1].map(l => ({ level: l, format: LevelFormat.BULLET, text: "☐", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 460 + l * 360, hanging: 320 } }, run: { color: RED, font: "Segoe UI Symbol", size: 22 } } })) },
  { reference: "num", levels: [0, 1].map(l => ({ level: l, format: l ? LevelFormat.LOWER_LETTER : LevelFormat.DECIMAL, text: l ? "%2)" : "%1.", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 460 + l * 360, hanging: 360 } }, run: { bold: true, color: RED } } })) },
  { reference: "rule", levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 560, hanging: 480 } }, run: { bold: true, color: RED, font: SERIF, size: 26 } } }] },
] };
let inst = 0;

function list(b, ctx) {
  const n = ++inst, out = [];
  for (const it of b.items) {
    const lvl = Math.min(it.lvl, ctx.rules ? 0 : 2);
    const ref = ctx.rules && lvl === 0 ? "rule" : it.box ? "box" : b.k === "ol" && it.lvl === 0 ? "num" : b.k === "ol" && it.lvl === 1 ? "bul" : "bul";
    if (it.cont) { out.push(P(R(it.runs), { indent: { left: 460 + lvl * 360 } })); continue; }
    out.push(new Paragraph({ children: R(it.runs, ctx.rules ? { size: 22 } : {}), numbering: { reference: ref, level: ref === "rule" ? 0 : lvl, instance: n },
      spacing: { after: ctx.rules ? 110 : 70, line: 276 } }));
  }
  return out;
}

function cards(b) {
  const w1 = Math.round(TEXT_W * .3), w2 = TEXT_W - w1;
  const line = { style: BorderStyle.SINGLE, size: 4, color: LINE };
  return new Table({
    width: { size: TEXT_W, type: WidthType.DXA }, columnWidths: [w1, w2],
    rows: b.cards.map(c => new TableRow({ cantSplit: true, children: [
      new TableCell({ width: { size: w1, type: WidthType.DXA }, shading: { type: ShadingType.CLEAR, fill: PAPER, color: "auto" },
        borders: { top: line, bottom: line, left: none, right: none }, margins: { top: 100, bottom: 100, left: 140, right: 140 },
        children: [new Paragraph({ children: [new TextRun({ text: c.t, bold: true, font: SANS, size: 20, color: INK })], spacing: { line: 264 } })] }),
      new TableCell({ width: { size: w2, type: WidthType.DXA }, borders: { top: line, bottom: line, left: none, right: none }, margins: { top: 100, bottom: 60, left: 180, right: 100 },
        children: c.body.map(p => new Paragraph({ spacing: { after: 60, line: 264 }, children: [
          ...(p.label ? [new TextRun({ text: p.label.toUpperCase() + "  ", bold: true, size: 15, font: SANS, color: RED, characterSpacing: 10 })] : []), ...R(p.runs, { size: 20 })] })) }),
    ] })),
  });
}

// ---------- the document ----------
const kids = [];
let ctx = {}, rulesBuf = null, chap = 0;
const target = () => rulesBuf || kids;
const H2 = B.filter(b => b.k === "h2");
for (const b of B) {
  const out = target();
  if (b.k === "title") {
    out.push(new Paragraph({ children: [new TextRun({ text: "MANUÁL · SILNIČNÍ KONTROLA", font: SANS, size: 17, bold: true, color: RED, characterSpacing: 40 })], spacing: { after: 160 } }));
    out.push(new Paragraph({ children: [new TextRun({ text: b.t, font: SERIF, size: 52, bold: true, color: INK })], spacing: { after: 200 } }));
  } else if (b.k === "kicker") {
    out.push(new Paragraph({ children: [new TextRun({ text: `${b.t.replace(/^Manuál · /, "")} · Hrot · qrust44.codeberg.page`, font: SANS, size: 18, color: MUTED })],
      border: { bottom: { style: BorderStyle.SINGLE, size: 12, color: RED, space: 10 } }, spacing: { after: 320 } }));
  } else if (b.k === "lead") {
    out.push(box([P(R(b.runs, { size: 26, font: SERIF }), { spacing: { after: 0, line: 300 } })], { left: RED, edge: 4, pad: 120 }));
    out.push(P([], { spacing: { after: 120 } }));
  } else if (b.k === "warn") {
    out.push(box([
      new Paragraph({ children: [new TextRun({ text: "⚠  " + b.t.toUpperCase(), bold: true, font: SANS, size: 18, color: "8A4B00", characterSpacing: 20 })], spacing: { after: 100 } }),
      ...b.items.map(r => new Paragraph({ children: R(r, { size: 20 }), numbering: { reference: "bul", level: 0, instance: ++inst }, spacing: { after: 60, line: 264 } })),
    ], { fill: WARN, left: WARNB, edge: 4 }));
    // a short table of contents
    out.push(new Paragraph({ children: [new TextRun({ text: "OBSAH", bold: true, font: SANS, size: 17, color: RED, characterSpacing: 40 })], spacing: { before: 360, after: 120 } }));
    H2.forEach((h, i) => out.push(new Paragraph({ tabStops: [{ type: TabStopType.LEFT, position: 520 }], spacing: { after: 30 },
      children: [new TextRun({ text: String(i + 1).padStart(2, "0"), font: SANS, size: 18, bold: true, color: RED }), new TextRun({ text: "\t" + h.t, font: SANS, size: 20, color: INK })] })));
  } else if (b.k === "h2") {
    chap++;
    const brk = /^Zlatá pravidla/.test(b.t) ;
    out.push(new Paragraph({ pageBreakBefore: chap === 1 || brk, keepNext: true, keepLines: true, spacing: { before: brk || chap === 1 ? 0 : 440, after: 200 },
      border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: LINE, space: 6 } },
      children: [new TextRun({ text: String(chap).padStart(2, "0") + "  ", font: SANS, size: 24, bold: true, color: RED }), new TextRun({ text: b.t, font: SERIF, size: 34, bold: true, color: INK })] }));
  } else if (b.k === "h3") {
    out.push(new Paragraph({ keepNext: true, keepLines: true, spacing: { before: 260, after: 90 },
      children: [new TextRun({ text: "▸ ", color: RED, font: SANS, size: 22 }), new TextRun({ text: b.t, bold: true, font: SANS, size: 23, color: INK })] }));
  } else if (b.k === "legend") {
    out.push(P(R(b.runs, { size: 19, color: MUTED, italics: true })));
  } else if (b.k === "cards") {
    out.push(cards(b)); out.push(P([], { spacing: { after: 80 } }));
  } else if (b.k === "rules-start") {
    rulesBuf = []; ctx = { rules: true };
    rulesBuf.push(new Paragraph({ children: [new TextRun({ text: "✂  " + b.t.toUpperCase() + " · VYTISKNI A NECH V PŘIHRÁDCE", bold: true, font: SANS, size: 17, color: RED, characterSpacing: 30 })], spacing: { after: 180 } }));
  } else if (b.k === "rules-end") {
    const inner = rulesBuf; rulesBuf = null; ctx = {};
    kids.push(box(inner, { fill: RULES, all: { style: BorderStyle.DASHED, size: 12, color: INK }, pad: 240 }));
  } else if (b.k === "ul" || b.k === "ol") {
    out.push(...list(b, ctx));
  } else if (b.k === "quote") {
    out.push(box([P(R(b.runs, { italics: true }), { spacing: { after: 0 } })], { left: LINE, edge: 3, pad: 100 }));
  } else if (b.k === "p") {
    if (!ctx.rules && b.runs.length === 1 && b.runs[0].b && b.runs[0].t.length < 60) {   // a bold line on its own is a small heading
      out.push(new Paragraph({ keepNext: true, spacing: { before: 200, after: 70 }, children: [new TextRun({ text: b.runs[0].t.toUpperCase(), bold: true, font: SANS, size: 17, color: RED, characterSpacing: 20 })] }));
      continue;
    }
    out.push(P(R(b.runs, ctx.rules ? { size: 20, color: MUTED, italics: true } : {})));
  }
}

const doc = new Document({
  creator: "Hrot", title: "Jak jednat s policií při silniční kontrole", description: "qrust44.codeberg.page/silnicni-kontrola",
  styles: { default: { document: { run: { font: SANS, size: 21, color: INK } } } },
  numbering,
  sections: [{
    properties: { page: { size: { width: PAGE_W, height: 16838 }, margin: { top: 1134, bottom: 1134, left: MARG, right: MARG, header: 567, footer: 567 } }, titlePage: true },
    headers: { default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: "Jak jednat s policií při silniční kontrole", font: SANS, size: 16, color: MUTED })] })] }) },
    footers: {
      default: new Footer({ children: [new Paragraph({ tabStops: [{ type: TabStopType.RIGHT, position: TEXT_W }], children: [
        new TextRun({ text: "qrust44.codeberg.page/silnicni-kontrola", font: SANS, size: 16, color: MUTED }),
        new TextRun({ children: ["\t", PageNumber.CURRENT, " / ", PageNumber.TOTAL_PAGES], font: SANS, size: 16, color: MUTED })] })] }),
      first: new Footer({ children: [new Paragraph({ children: [new TextRun({ text: "Nejsem právník. Ber to jako shrnutí zdrojů, ne jako právní radu.", font: SANS, size: 16, color: MUTED, italics: true })] })] }),
    },
    children: kids,
  }],
});
Packer.toBuffer(doc).then(buf => { fs.writeFileSync("jak-jednat-s-policii.docx", buf); console.log("ok", buf.length); });
