/* export.js: one way to take a document or a table away from this site.
   Print it, or download it in the format that suits it: PDF, Word (.docx), LibreOffice (.odt, .ods),
   Excel (.xlsx), Markdown, plain text, HTML or CSV.
   Everything is made here in your browser, nothing is uploaded. JSZip and jsPDF only load when a format needs them.

   A document is a list of blocks:
     { k: "h", lvl: 1-3, runs }        heading
     { k: "p", runs, small }           paragraph
     { k: "ul" | "ol", items: [{ runs, lvl, check }] }   list; check is true/false for a checklist
     { k: "table", head: [..], rows: [[..]], title }      cells are strings or numbers
     { k: "code", text }               preformatted
   A run is { t: "text", b, i, code, a: "https://…" }. */
(() => {
  const cs = () => document.documentElement.lang === "cs";
  const L = (en, c) => (cs() ? c : en);

  /* ---------- formats ---------- */
  const FMT = {
    pdf: { label: () => "PDF", ext: "pdf", type: "application/pdf" },
    docx: { label: () => "Word (.docx)", ext: "docx", type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" },
    odt: { label: () => "LibreOffice Writer (.odt)", ext: "odt", type: "application/vnd.oasis.opendocument.text" },
    md: { label: () => "Markdown (.md)", ext: "md", type: "text/markdown;charset=utf-8" },
    txt: { label: () => L("Plain text (.txt)", "Prostý text (.txt)"), ext: "txt", type: "text/plain;charset=utf-8" },
    html: { label: () => L("Web page (.html)", "Webová stránka (.html)"), ext: "html", type: "text/html;charset=utf-8" },
    xlsx: { label: () => "Excel (.xlsx)", ext: "xlsx", type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" },
    ods: { label: () => "LibreOffice Calc (.ods)", ext: "ods", type: "application/vnd.oasis.opendocument.spreadsheet" },
    csv: { label: () => "CSV", ext: "csv", type: "text/csv;charset=utf-8" },
  };
  const DOC = ["pdf", "docx", "odt", "md", "txt", "html"], SHEET = ["xlsx", "ods", "csv", "pdf"];

  /* ---------- helpers ---------- */
  const xml = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "");
  const plain = runs => (runs || []).map(r => r.t).join("");
  const cellText = c => (c == null ? "" : typeof c === "number" ? String(c) : String(c));
  const outer = u => /^(https?:|mailto:)/.test(u || "");
  const loaded = {};
  const load = src => loaded[src] || (loaded[src] = new Promise((ok, no) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = () => { delete loaded[src]; no(new Error("load " + src)); }; document.head.appendChild(s); }));
  const zipLib = () => (window.JSZip ? Promise.resolve() : load("vendor/jszip.min.js"));

  /* ---------- from the page: turn an element into blocks ---------- */
  const SKIP = "button, script, style, img, svg, canvas, input, select, textarea, video, audio, .no-export, .tool-go, .xbar, [hidden], [aria-hidden='true']";
  const INL = new Set(["A", "B", "STRONG", "I", "EM", "CODE", "KBD", "SPAN", "SMALL", "BR", "ABBR", "MARK", "Q", "SUP", "SUB", "U", "S", "TIME", "LABEL", "DFN", "VAR", "SAMP", "WBR"]);
  function runsOf(el, st = {}) {
    const out = [];
    for (const n of el.childNodes) {
      if (n.nodeType === 3) { const t = n.nodeValue.replace(/\s+/g, " "); if (t) out.push({ t, ...st }); continue; }
      if (n.nodeType !== 1 || n.matches(SKIP)) continue;
      const tag = n.tagName;
      if (tag === "BR") { out.push({ t: "\n", ...st }); continue; }
      if (tag === "UL" || tag === "OL") continue; // nested lists are handled by the list
      const s = { ...st };
      if (tag === "B" || tag === "STRONG") s.b = true;
      if (tag === "I" || tag === "EM" || tag === "Q") s.i = true;
      if (tag === "CODE" || tag === "KBD" || tag === "SAMP") s.code = true;
      if (tag === "A" && n.getAttribute("href")) { const h = n.href; if (outer(h)) s.a = h; else if (!/^#/.test(n.getAttribute("href"))) s.a = h; }
      out.push(...runsOf(n, s));
    }
    return out;
  }
  const tidy = runs => {
    const r = runs.filter(x => x.t);
    // merge neighbours with the same look, trim the edges
    const m = [];
    for (const x of r) { const p = m[m.length - 1]; if (p && p.b === x.b && p.i === x.i && p.code === x.code && p.a === x.a) p.t += x.t; else m.push({ ...x }); }
    if (m.length) { m[0].t = m[0].t.replace(/^\s+/, ""); m[m.length - 1].t = m[m.length - 1].t.replace(/\s+$/, ""); }
    m.forEach(x => { x.t = x.t.replace(/ *\n */g, "\n"); });
    return m.filter(x => x.t);
  };
  function fromDOM(root) {
    const blocks = []; let minH = 9;
    root.querySelectorAll("h1,h2,h3,h4,h5").forEach(h => { if (!h.closest(SKIP)) minH = Math.min(minH, +h.tagName[1]); });
    const list = (el, lvl, items) => {
      for (const li of el.children) {
        if (li.tagName !== "LI" || li.matches(SKIP)) continue;
        const box = li.querySelector(":scope > input[type=checkbox], :scope > label > input[type=checkbox]");
        const runs = tidy(runsOf(li));
        if (runs.length) items.push({ runs, lvl, check: box ? box.checked : li.classList.contains("done") ? true : undefined });
        li.querySelectorAll(":scope > ul, :scope > ol").forEach(sub => list(sub, lvl + 1, items));
      }
      return items;
    };
    const walk = el => {
      for (const n of el.children) {
        if (n.matches(SKIP)) continue;
        const tag = n.tagName;
        if (/^H[1-5]$/.test(tag)) { const runs = tidy(runsOf(n)); if (runs.length) blocks.push({ k: "h", lvl: Math.min(3, +tag[1] - minH + 2), runs }); }
        else if (tag === "UL" || tag === "OL") { const items = list(n, 0, []); if (items.length) blocks.push({ k: tag === "OL" ? "ol" : "ul", items }); }
        else if (tag === "TABLE") {
          const rows = [...n.querySelectorAll("tr")].map(tr => [...tr.children].map(td => plain(tidy(runsOf(td)))));
          const hasHead = n.querySelector("thead") || (n.rows[0] && [...n.rows[0].children].every(c => c.tagName === "TH"));
          blocks.push({ k: "table", head: hasHead ? rows.shift() : null, rows });
        }
        else if (tag === "PRE") { const c = n.cloneNode(true); c.querySelectorAll(SKIP).forEach(x => x.remove()); blocks.push({ k: "code", text: c.textContent.replace(/^\n+|\s+$/g, "") }); }
        else if (tag === "DL") { for (const d of n.querySelectorAll("dt, dd")) { const runs = tidy(runsOf(d)); if (runs.length) blocks.push({ k: "p", runs: d.tagName === "DT" ? runs.map(r => ({ ...r, b: true })) : runs }); } }
        else if (tag === "DETAILS") walk(n);
        else {
          const kids = [...n.children].filter(c => !c.matches(SKIP));
          const inline = kids.every(c => INL.has(c.tagName));
          if (inline) { const runs = tidy(runsOf(n)); if (runs.length) blocks.push({ k: "p", runs, small: n.classList.contains("muted") || tag === "FIGCAPTION" }); }
          else walk(n);
        }
      }
    };
    walk(root);
    return blocks;
  }

  /* ---------- plain text ---------- */
  function toTXT(blocks) {
    const o = [], rt = runs => runs.map(r => (r.a && outer(r.a) && r.a.replace(/^mailto:/, "") !== r.t.trim() ? `${r.t} (${r.a.replace(/^mailto:/, "")})` : r.t)).join("");
    const wrapCols = (head, rows) => {
      const all = (head ? [head] : []).concat(rows).map(r => r.map(cellText));
      const w = all[0].map((_, i) => Math.min(40, Math.max(...all.map(r => (r[i] || "").length))));
      const line = r => r.map((c, i) => (c || "").padEnd(w[i])).join("  ").replace(/\s+$/, "");
      const out = []; if (head) { out.push(line(all[0])); out.push(w.map(n => "-".repeat(n)).join("  ")); }
      all.slice(head ? 1 : 0).forEach(r => out.push(line(r))); return out.join("\n");
    };
    for (const b of blocks) {
      if (b.k === "h") { const t = plain(b.runs); o.push(b.lvl === 1 ? t.toUpperCase() + "\n" + "=".repeat(t.length) : b.lvl === 2 ? t + "\n" + "-".repeat(t.length) : t); }
      else if (b.k === "p") o.push(rt(b.runs));
      else if (b.k === "ul" || b.k === "ol") { let n = 0; o.push(b.items.map(it => "  ".repeat(it.lvl) + (it.check !== undefined ? (it.check ? "[x] " : "[ ] ") : b.k === "ol" && !it.lvl ? `${++n}. ` : "- ") + rt(it.runs).replace(/\n/g, "\n" + "  ".repeat(it.lvl + 1))).join("\n")); }
      else if (b.k === "table") o.push((b.title ? b.title + "\n\n" : "") + wrapCols(b.head, b.rows));
      else if (b.k === "code") o.push(b.text.split("\n").map(l => "    " + l).join("\n"));
    }
    return o.join("\n\n") + "\n";
  }

  /* ---------- Markdown ---------- */
  function toMD(blocks) {
    const e = s => s.replace(/([\\*_`\[\]])/g, "\\$1");
    const rt = runs => runs.map(r => { let t = r.code ? "`" + r.t + "`" : e(r.t); if (!r.code) { const lead = t.match(/^\s*/)[0], tail = t.match(/\s*$/)[0], core = t.trim(); if (core) { let c = core; if (r.b) c = `**${c}**`; if (r.i) c = `*${c}*`; t = lead + c + tail; } } if (r.a) t = `[${t}](${r.a})`; return t; }).join("").replace(/\n/g, "  \n");
    const o = [];
    for (const b of blocks) {
      if (b.k === "h") o.push("#".repeat(b.lvl) + " " + rt(b.runs));
      else if (b.k === "p") o.push(b.small ? "*" + plain(b.runs).trim() + "*" : rt(b.runs));
      else if (b.k === "ul" || b.k === "ol") { let n = 0; o.push(b.items.map(it => "  ".repeat(it.lvl) + (b.k === "ol" && !it.lvl ? `${++n}. ` : "- ") + (it.check !== undefined ? (it.check ? "[x] " : "[ ] ") : "") + rt(it.runs)).join("\n")); }
      else if (b.k === "table") { const c = s => cellText(s).replace(/\|/g, "\\|").replace(/\n/g, " "); const head = b.head || b.rows[0].map(() => ""); o.push((b.title ? `**${e(b.title)}**\n\n` : "") + ["| " + head.map(c).join(" | ") + " |", "|" + head.map(() => " --- ").join("|") + "|", ...b.rows.map(r => "| " + r.map(c).join(" | ") + " |")].join("\n")); }
      else if (b.k === "code") o.push("```\n" + b.text + "\n```");
    }
    return o.join("\n\n") + "\n";
  }

  /* ---------- HTML (also what Print uses) ---------- */
  function toHTML(blocks, title) {
    const rt = runs => runs.map(r => { let t = xml(r.t).replace(/\n/g, "<br>"); if (r.code) t = `<code>${t}</code>`; if (r.b) t = `<b>${t}</b>`; if (r.i) t = `<i>${t}</i>`; if (r.a) t = `<a href="${xml(r.a)}">${t}</a>`; return t; }).join("");
    const body = blocks.map(b => {
      if (b.k === "h") return `<h${b.lvl}>${rt(b.runs)}</h${b.lvl}>`;
      if (b.k === "p") return `<p${b.small ? ' class="small"' : ""}>${rt(b.runs)}</p>`;
      if (b.k === "ul" || b.k === "ol") {
        let h = "", depth = -1;
        const open = b.k === "ol" ? "<ol>" : "<ul>", close = b.k === "ol" ? "</ol>" : "</ul>";
        b.items.forEach(it => { while (depth < it.lvl) { h += depth < 0 ? open : "<ul>"; depth++; } while (depth > it.lvl) { h += "</ul>"; depth--; } h += `<li${it.check !== undefined ? ' class="chk"' : ""}>${it.check !== undefined ? (it.check ? "☑ " : "☐ ") : ""}${rt(it.runs)}</li>`; });
        while (depth > 0) { h += "</ul>"; depth--; } return h + close;
      }
      if (b.k === "table") return `${b.title ? `<p><b>${xml(b.title)}</b></p>` : ""}<table>${b.head ? `<thead><tr>${b.head.map(c => `<th>${xml(cellText(c))}</th>`).join("")}</tr></thead>` : ""}<tbody>${b.rows.map(r => `<tr>${r.map(c => `<td${typeof c === "number" ? ' class="n"' : ""}>${xml(cellText(c))}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
      if (b.k === "code") return `<pre>${xml(b.text)}</pre>`;
      return "";
    }).join("\n");
    return `<!doctype html>
<html lang="${cs() ? "cs" : "en"}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${xml(title || "")}</title>
<style>body{font:16px/1.6 "IBM Plex Sans",system-ui,sans-serif;color:#141414;background:#fff;max-width:46em;margin:40px auto;padding:0 20px}h1{font-size:1.9em;line-height:1.2;margin:0 0 .6em}h2{font-size:1.35em;margin:1.6em 0 .4em}h3{font-size:1.1em;margin:1.3em 0 .3em}p.small{color:#555;font-size:.9em}a{color:#1a4fd6}li.chk{list-style:none;margin-left:-1.2em}table{border-collapse:collapse;width:100%;margin:.6em 0 1.2em;font-size:.92em}th,td{border:1px solid #bbb;padding:5px 8px;text-align:left;vertical-align:top}th{background:#f0f0f0}td.n{text-align:right;font-variant-numeric:tabular-nums}pre,code{font-family:"IBM Plex Mono",ui-monospace,monospace;font-size:.9em}pre{background:#f4f4f4;padding:10px 12px;white-space:pre-wrap}.src{margin-top:3em;color:#777;font-size:.8em}@media print{body{margin:0;max-width:none}a{color:inherit}}</style>
</head><body>
${body}
<p class="src">Hrot · ${xml(location.href.split("#")[0])}</p>
</body></html>
`;
  }

  /* ---------- Word (.docx) ---------- */
  async function toDOCX(blocks, title) {
    await zipLib();
    const rels = []; const rid = u => { rels.push(u); return "rL" + rels.length; };
    const run = r => {
      const pr = (r.b ? "<w:b/>" : "") + (r.i ? "<w:i/>" : "") + (r.code ? '<w:rFonts w:ascii="Consolas" w:hAnsi="Consolas" w:cs="Consolas"/><w:shd w:val="clear" w:color="auto" w:fill="F0F0F0"/>' : "") + (r.a ? '<w:color w:val="1A4FD6"/><w:u w:val="single"/>' : "");
      const parts = r.t.split("\n").map(s => `<w:t xml:space="preserve">${xml(s)}</w:t>`).join("<w:br/>");
      const w = `<w:r>${pr ? `<w:rPr>${pr}</w:rPr>` : ""}${parts}</w:r>`;
      return r.a && outer(r.a) ? `<w:hyperlink r:id="${rid(r.a)}">${w}</w:hyperlink>` : w;
    };
    const runs = rs => rs.map(run).join("");
    const para = (inner, style, extra = "") => `<w:p>${style || extra ? `<w:pPr>${style ? `<w:pStyle w:val="${style}"/>` : ""}${extra}</w:pPr>` : ""}${inner}</w:p>`;
    const tc = (t, head, num) => `<w:tc><w:tcPr><w:tcMar><w:left w:w="80" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tcMar>${head ? '<w:shd w:val="clear" w:color="auto" w:fill="EEEEEE"/>' : ""}</w:tcPr><w:p><w:pPr><w:spacing w:before="40" w:after="40"/>${num ? '<w:jc w:val="right"/>' : ""}</w:pPr><w:r>${head ? "<w:rPr><w:b/></w:rPr>" : ""}<w:t xml:space="preserve">${xml(cellText(t))}</w:t></w:r></w:p></w:tc>`;
    const B = "<w:top w:val=\"single\" w:sz=\"4\" w:color=\"AAAAAA\"/><w:left w:val=\"single\" w:sz=\"4\" w:color=\"AAAAAA\"/><w:bottom w:val=\"single\" w:sz=\"4\" w:color=\"AAAAAA\"/><w:right w:val=\"single\" w:sz=\"4\" w:color=\"AAAAAA\"/><w:insideH w:val=\"single\" w:sz=\"4\" w:color=\"AAAAAA\"/><w:insideV w:val=\"single\" w:sz=\"4\" w:color=\"AAAAAA\"/>";
    const body = blocks.map(b => {
      if (b.k === "h") return para(runs(b.runs), b.lvl === 1 ? "Title" : "Heading" + (b.lvl - 1));
      if (b.k === "p") return para(runs(b.runs), b.small ? "Small" : "");
      if (b.k === "ul" || b.k === "ol") { let n = 0; return b.items.map(it => { const mark = it.check !== undefined ? (it.check ? "☑" : "☐") : b.k === "ol" && !it.lvl ? `${++n}.` : "•"; return para(`<w:r><w:t xml:space="preserve">${mark}</w:t></w:r><w:r><w:tab/></w:r>` + runs(it.runs), "ListParagraph", `<w:ind w:left="${360 * (it.lvl + 1) + 60}" w:hanging="360"/>`); }).join(""); }
      if (b.k === "table") { const cols = (b.head || b.rows[0] || []).length; return (b.title ? para(`<w:r><w:rPr><w:b/></w:rPr><w:t xml:space="preserve">${xml(b.title)}</w:t></w:r>`) : "") + `<w:tbl><w:tblPr><w:tblW w:w="5000" w:type="pct"/><w:tblBorders>${B}</w:tblBorders><w:tblLook w:val="04A0"/></w:tblPr><w:tblGrid>${"<w:gridCol/>".repeat(cols)}</w:tblGrid>${b.head ? `<w:tr><w:trPr><w:tblHeader/></w:trPr>${b.head.map(c => tc(c, true)).join("")}</w:tr>` : ""}${b.rows.map(r => `<w:tr>${r.map(c => tc(c, false, typeof c === "number")).join("")}</w:tr>`).join("")}</w:tbl>` + para(""); }
      if (b.k === "code") return b.text.split("\n").map(l => para(`<w:r><w:t xml:space="preserve">${xml(l)}</w:t></w:r>`, "Code")).join("");
      return "";
    }).join("");
    const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
    const doc = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${W}><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1247" w:right="1247" w:bottom="1247" w:left="1247" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`;
    const st = (id, name, rpr, ppr = "", based = "Normal") => `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${name}"/><w:basedOn w:val="${based}"/><w:next w:val="Normal"/><w:qFormat/>${ppr ? `<w:pPr>${ppr}</w:pPr>` : ""}<w:rPr>${rpr}</w:rPr></w:style>`;
    const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles ${W}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:eastAsia="Arial" w:cs="Arial"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:lang w:val="${cs() ? "cs-CZ" : "en-GB"}"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="140" w:line="288" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>
${st("Title", "Title", '<w:b/><w:sz w:val="44"/>', '<w:spacing w:after="240"/>')}${st("Heading1", "heading 1", '<w:b/><w:sz w:val="32"/>', '<w:keepNext/><w:spacing w:before="320" w:after="120"/><w:outlineLvl w:val="0"/>')}${st("Heading2", "heading 2", '<w:b/><w:sz w:val="26"/>', '<w:keepNext/><w:spacing w:before="240" w:after="80"/><w:outlineLvl w:val="1"/>')}${st("ListParagraph", "List Paragraph", "", '<w:spacing w:after="60"/>')}${st("Small", "Small", '<w:color w:val="666666"/><w:sz w:val="19"/>')}${st("Code", "Code", '<w:rFonts w:ascii="Consolas" w:hAnsi="Consolas" w:cs="Consolas"/><w:sz w:val="19"/>', '<w:spacing w:after="0"/><w:shd w:val="clear" w:color="auto" w:fill="F4F4F4"/>')}</w:styles>`;
    const z = new JSZip();
    z.file("[Content_Types].xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`);
    z.file("_rels/.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`);
    z.file("docProps/core.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${xml(title || "")}</dc:title></cp:coreProperties>`);
    z.file("word/_rels/document.xml.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>${rels.map((u, i) => `<Relationship Id="rL${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="${xml(u)}" TargetMode="External"/>`).join("")}</Relationships>`);
    z.file("word/document.xml", doc); z.file("word/styles.xml", styles);
    return z.generateAsync({ type: "blob", mimeType: FMT.docx.type, compression: "DEFLATE" });
  }

  /* ---------- OpenDocument: shared bits ---------- */
  const ODF_NS = 'xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" xmlns:table="urn:oasis:names:tc:opendocument:xmlns:table:1.0" xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0" xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:meta="urn:oasis:names:tc:opendocument:xmlns:meta:1.0" office:version="1.3"';
  async function odfZip(mime, content, styles, title) {
    await zipLib();
    const z = new JSZip();
    z.file("mimetype", mime, { compression: "STORE" });
    z.file("META-INF/manifest.xml", `<?xml version="1.0" encoding="UTF-8"?><manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.3"><manifest:file-entry manifest:full-path="/" manifest:media-type="${mime}"/><manifest:file-entry manifest:full-path="content.xml" manifest:media-type="text/xml"/><manifest:file-entry manifest:full-path="styles.xml" manifest:media-type="text/xml"/><manifest:file-entry manifest:full-path="meta.xml" manifest:media-type="text/xml"/></manifest:manifest>`);
    z.file("content.xml", content); z.file("styles.xml", styles);
    z.file("meta.xml", `<?xml version="1.0" encoding="UTF-8"?><office:document-meta ${ODF_NS}><office:meta><dc:title>${xml(title || "")}</dc:title><meta:generator>Hrot</meta:generator></office:meta></office:document-meta>`);
    return z.generateAsync({ type: "blob", mimeType: mime, compression: "DEFLATE" });
  }

  /* ---------- LibreOffice Writer (.odt) ---------- */
  function toODT(blocks, title) {
    const span = r => { const st = r.code ? "Tc" : r.b && r.i ? "Tbi" : r.b ? "Tb" : r.i ? "Ti" : ""; const t = xml(r.t).replace(/\n/g, "<text:line-break/>").replace(/ {2,}/g, m => ` <text:s text:c="${m.length - 1}"/>`); let s = st ? `<text:span text:style-name="${st}">${t}</text:span>` : t; if (r.a && outer(r.a)) s = `<text:a xlink:type="simple" xlink:href="${xml(r.a)}">${s}</text:a>`; return s; };
    const rs = runs => runs.map(span).join("");
    const body = blocks.map(b => {
      if (b.k === "h") return b.lvl === 1 ? `<text:p text:style-name="Title">${rs(b.runs)}</text:p>` : `<text:h text:style-name="Heading_20_${b.lvl - 1}" text:outline-level="${b.lvl - 1}">${rs(b.runs)}</text:h>`;
      if (b.k === "p") return `<text:p text:style-name="${b.small ? "Small" : "Text_20_body"}">${rs(b.runs)}</text:p>`;
      if (b.k === "ul" || b.k === "ol") { let n = 0; return b.items.map(it => { const mark = it.check !== undefined ? (it.check ? "☑" : "☐") : b.k === "ol" && !it.lvl ? `${++n}.` : "•"; return `<text:p text:style-name="L${Math.min(it.lvl, 3)}">${mark}<text:tab/>${rs(it.runs)}</text:p>`; }).join(""); }
      if (b.k === "table") { const cols = (b.head || b.rows[0] || []).length; const cell = (c, h) => `<table:table-cell table:style-name="Cell" office:value-type="string"><text:p text:style-name="${h ? "TH" : typeof c === "number" ? "TN" : "TD"}">${xml(cellText(c))}</text:p></table:table-cell>`; return (b.title ? `<text:p text:style-name="Text_20_body"><text:span text:style-name="Tb">${xml(b.title)}</text:span></text:p>` : "") + `<table:table table:style-name="Tbl"><table:table-column table:number-columns-repeated="${cols}"/>${b.head ? `<table:table-header-rows><table:table-row>${b.head.map(c => cell(c, true)).join("")}</table:table-row></table:table-header-rows>` : ""}${b.rows.map(r => `<table:table-row>${r.map(c => cell(c)).join("")}</table:table-row>`).join("")}</table:table><text:p text:style-name="Text_20_body"/>`; }
      if (b.k === "code") return b.text.split("\n").map(l => `<text:p text:style-name="Code">${xml(l).replace(/ {2,}/g, m => ` <text:s text:c="${m.length - 1}"/>`)}</text:p>`).join("");
      return "";
    }).join("");
    const lst = n => `<style:style style:name="L${n}" style:family="paragraph" style:parent-style-name="Text_20_body"><style:paragraph-properties fo:margin-left="${0.65 * (n + 1)}cm" fo:text-indent="-0.6cm" fo:margin-bottom="0.1cm"><style:tab-stops><style:tab-stop style:position="0cm"/></style:tab-stops></style:paragraph-properties></style:style>`;
    const content = `<?xml version="1.0" encoding="UTF-8"?><office:document-content ${ODF_NS}><office:automatic-styles>
<style:style style:name="Tb" style:family="text"><style:text-properties fo:font-weight="bold"/></style:style><style:style style:name="Ti" style:family="text"><style:text-properties fo:font-style="italic"/></style:style><style:style style:name="Tbi" style:family="text"><style:text-properties fo:font-weight="bold" fo:font-style="italic"/></style:style><style:style style:name="Tc" style:family="text"><style:text-properties style:font-name="Liberation Mono" fo:font-family="'Liberation Mono'" fo:background-color="#f0f0f0"/></style:style>
${[0, 1, 2, 3].map(lst).join("")}
<style:style style:name="Tbl" style:family="table"><style:table-properties style:width="17cm" table:align="left" fo:margin-bottom="0.3cm"/></style:style>
<style:style style:name="Cell" style:family="table-cell"><style:table-cell-properties fo:padding="0.08cm" fo:border="0.5pt solid #aaaaaa"/></style:style>
<style:style style:name="TH" style:family="paragraph"><style:text-properties fo:font-weight="bold"/></style:style><style:style style:name="TD" style:family="paragraph"/><style:style style:name="TN" style:family="paragraph"><style:paragraph-properties fo:text-align="end"/></style:style>
</office:automatic-styles><office:body><office:text>${body}</office:text></office:body></office:document-content>`;
    const styles = `<?xml version="1.0" encoding="UTF-8"?><office:document-styles ${ODF_NS}><office:styles>
<style:default-style style:family="paragraph"><style:text-properties style:font-name="Liberation Sans" fo:font-family="'Liberation Sans', Arial" fo:font-size="11pt" fo:language="${cs() ? "cs" : "en"}" fo:country="${cs() ? "CZ" : "GB"}"/></style:default-style>
<style:style style:name="Standard" style:family="paragraph" style:class="text"/>
<style:style style:name="Text_20_body" style:display-name="Text body" style:family="paragraph" style:parent-style-name="Standard"><style:paragraph-properties fo:margin-bottom="0.22cm" fo:line-height="125%"/></style:style>
<style:style style:name="Title" style:family="paragraph" style:parent-style-name="Standard"><style:paragraph-properties fo:margin-bottom="0.4cm"/><style:text-properties fo:font-size="22pt" fo:font-weight="bold"/></style:style>
<style:style style:name="Heading_20_1" style:display-name="Heading 1" style:family="paragraph" style:parent-style-name="Standard" style:default-outline-level="1"><style:paragraph-properties fo:margin-top="0.55cm" fo:margin-bottom="0.2cm" fo:keep-with-next="always"/><style:text-properties fo:font-size="16pt" fo:font-weight="bold"/></style:style>
<style:style style:name="Heading_20_2" style:display-name="Heading 2" style:family="paragraph" style:parent-style-name="Standard" style:default-outline-level="2"><style:paragraph-properties fo:margin-top="0.4cm" fo:margin-bottom="0.15cm" fo:keep-with-next="always"/><style:text-properties fo:font-size="13pt" fo:font-weight="bold"/></style:style>
<style:style style:name="Small" style:family="paragraph" style:parent-style-name="Text_20_body"><style:text-properties fo:font-size="9.5pt" fo:color="#666666"/></style:style>
<style:style style:name="Code" style:family="paragraph" style:parent-style-name="Standard"><style:paragraph-properties fo:background-color="#f4f4f4"/><style:text-properties style:font-name="Liberation Mono" fo:font-family="'Liberation Mono'" fo:font-size="9.5pt"/></style:style>
</office:styles><office:automatic-styles><style:page-layout style:name="pm1"><style:page-layout-properties fo:page-width="21cm" fo:page-height="29.7cm" fo:margin-top="2.2cm" fo:margin-bottom="2.2cm" fo:margin-left="2.2cm" fo:margin-right="2.2cm"/></style:page-layout></office:automatic-styles><office:master-styles><style:master-page style:name="Standard" style:page-layout-name="pm1"/></office:master-styles></office:document-styles>`;
    return odfZip(FMT.odt.type, content, styles, title);
  }

  /* ---------- spreadsheets ---------- */
  const tablesOf = blocks => blocks.filter(b => b.k === "table");
  const sheetName = (t, i, used) => { let n = String(t || L("Sheet", "List") + " " + (i + 1)).replace(/[\[\]:*?\/\\]/g, " ").slice(0, 31).trim() || "Sheet" + (i + 1); while (used.has(n)) n = n.slice(0, 28) + " " + (i + 1); used.add(n); return n; };
  async function toXLSX(blocks, title) {
    await zipLib();
    const tabs = tablesOf(blocks), used = new Set(), z = new JSZip();
    const col = i => { let s = ""; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
    tabs.forEach((t, si) => {
      const all = (t.head ? [t.head] : []).concat(t.rows);
      const widths = (all[0] || []).map((_, ci) => Math.min(60, Math.max(8, ...all.map(r => cellText(r[ci]).length + 2))));
      const rows = all.map((r, ri) => `<row r="${ri + 1}">${r.map((c, ci) => { const ref = col(ci) + (ri + 1), s = t.head && ri === 0 ? ' s="1"' : ""; return typeof c === "number" && isFinite(c) ? `<c r="${ref}"${s}><v>${c}</v></c>` : `<c r="${ref}" t="inlineStr"${s}><is><t xml:space="preserve">${xml(cellText(c))}</t></is></c>`; }).join("")}</row>`).join("");
      z.file(`xl/worksheets/sheet${si + 1}.xml`, `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">${t.head ? '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' : ""}<cols>${widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join("")}</cols><sheetData>${rows}</sheetData></worksheet>`);
    });
    const names = tabs.map((t, i) => sheetName(t.title, i, used));
    z.file("[Content_Types].xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${tabs.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}</Types>`);
    z.file("_rels/.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`);
    z.file("xl/workbook.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${names.map((n, i) => `<sheet name="${xml(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets></workbook>`);
    z.file("xl/_rels/workbook.xml.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${tabs.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}<Relationship Id="rId${tabs.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`);
    z.file("xl/styles.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFEEEEEE"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`);
    return z.generateAsync({ type: "blob", mimeType: FMT.xlsx.type, compression: "DEFLATE" });
  }
  function toODS(blocks, title) {
    const tabs = tablesOf(blocks), used = new Set();
    const cell = (c, h) => typeof c === "number" && isFinite(c) ? `<table:table-cell office:value-type="float" office:value="${c}"${h ? ' table:style-name="ce1"' : ""}><text:p>${xml(cellText(c))}</text:p></table:table-cell>` : `<table:table-cell office:value-type="string"${h ? ' table:style-name="ce1"' : ""}><text:p>${xml(cellText(c))}</text:p></table:table-cell>`;
    const sheets = tabs.map((t, i) => {
      const all = (t.head ? [t.head] : []).concat(t.rows), n = (all[0] || []).length;
      const widths = (all[0] || []).map((_, ci) => Math.min(9, Math.max(2, 0.22 * Math.max(...all.map(r => cellText(r[ci]).length + 2)))));
      return `<table:table table:name="${xml(sheetName(t.title, i, used))}">${widths.map((w, ci) => `<table:table-column table:style-name="co${i}_${ci}"/>`).join("") || `<table:table-column table:number-columns-repeated="${n}"/>`}${all.map((r, ri) => `<table:table-row>${r.map(c => cell(c, t.head && ri === 0)).join("")}</table:table-row>`).join("")}</table:table>`;
    }).join("");
    const colStyles = tabs.map((t, i) => { const all = (t.head ? [t.head] : []).concat(t.rows); return (all[0] || []).map((_, ci) => `<style:style style:name="co${i}_${ci}" style:family="table-column"><style:table-column-properties style:column-width="${Math.min(9, Math.max(2, 0.22 * Math.max(...all.map(r => cellText(r[ci]).length + 2)))).toFixed(2)}cm"/></style:style>`).join(""); }).join("");
    const content = `<?xml version="1.0" encoding="UTF-8"?><office:document-content ${ODF_NS}><office:automatic-styles>${colStyles}<style:style style:name="ce1" style:family="table-cell"><style:table-cell-properties fo:background-color="#eeeeee"/><style:text-properties fo:font-weight="bold"/></style:style></office:automatic-styles><office:body><office:spreadsheet>${sheets}</office:spreadsheet></office:body></office:document-content>`;
    const styles = `<?xml version="1.0" encoding="UTF-8"?><office:document-styles ${ODF_NS}><office:styles/></office:document-styles>`;
    return odfZip(FMT.ods.type, content, styles, title);
  }
  function toCSV(blocks) {
    const q = c => { const s = cellText(c); return /[",;\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
    return tablesOf(blocks).map(t => (t.title && tablesOf(blocks).length > 1 ? q(t.title) + "\r\n" : "") + (t.head ? [t.head] : []).concat(t.rows).map(r => r.map(q).join(",")).join("\r\n")).join("\r\n\r\n") + "\r\n";
  }

  /* ---------- PDF ---------- */
  let fontsB64 = null;
  const b64 = buf => { const u = new Uint8Array(buf); let s = ""; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
  async function pdfLib() {
    if (!window.jspdf) await load("vendor/jspdf.umd.min.js");
    if (!fontsB64) {
      const f = await Promise.all(["regular", "semibold", "italic"].map(w => fetch(`vendor/fonts/plex-sans-${w}.ttf`).then(r => { if (!r.ok) throw new Error("font"); return r.arrayBuffer(); })));
      fontsB64 = f.map(b64);
    }
  }
  async function toPDF(blocks, title) {
    await pdfLib();
    const doc = new window.jspdf.jsPDF({ unit: "pt", format: "a4", compress: true });
    doc.addFileToVFS("pr.ttf", fontsB64[0]); doc.addFont("pr.ttf", "Plex", "normal");
    doc.addFileToVFS("pb.ttf", fontsB64[1]); doc.addFont("pb.ttf", "Plex", "bold");
    doc.addFileToVFS("pi.ttf", fontsB64[2]); doc.addFont("pi.ttf", "Plex", "italic");
    doc.setProperties({ title: title || "", creator: "Hrot" });
    const PW = doc.internal.pageSize.getWidth(), PH = doc.internal.pageSize.getHeight(), M = 56, R = PW - M, BOT = PH - M;
    let y = M;
    const face = r => (r.b ? "bold" : r.i ? "italic" : "normal");
    const font = (st, size) => { doc.setFont("Plex", st); doc.setFontSize(size); };
    const need = h => { if (y + h > BOT) { doc.addPage(); y = M; } };
    // break runs into words, lay them out on lines no wider than w
    function lines(runs, size, w) {
      const toks = [];
      runs.forEach(r => r.t.split(/(\n| +)/).forEach(p => { if (p) toks.push({ ...r, t: p }); }));
      const out = []; let line = [], x = 0;
      const push = () => { while (line.length && /^ +$/.test(line[line.length - 1].t)) { x -= line.pop().w; } out.push(line); line = []; x = 0; };
      for (const tk of toks) {
        if (tk.t === "\n") { push(); continue; }
        font(face(tk), size); let tw = doc.getTextWidth(tk.t);
        if (/^ +$/.test(tk.t)) { if (!line.length) continue; line.push({ ...tk, w: tw }); x += tw; continue; }
        if (x + tw > w && line.length) push();
        // a single word longer than the line: cut it
        while (tw > w) { let n = tk.t.length; while (n > 1 && doc.getTextWidth(tk.t.slice(0, n)) > w) n--; line.push({ ...tk, t: tk.t.slice(0, n), w: doc.getTextWidth(tk.t.slice(0, n)) }); push(); tk.t = tk.t.slice(n); tw = doc.getTextWidth(tk.t); }
        line.push({ ...tk, w: tw }); x += tw;
      }
      if (line.length) push();
      return out;
    }
    function draw(runs, size, x0, w, lh, color = [20, 20, 20]) {
      for (const ln of lines(runs, size, w)) {
        need(lh); let x = x0;
        for (const s of ln) {
          font(face(s), size);
          if (s.code) { doc.setFillColor(238, 238, 238); doc.rect(x, y - size * 0.82, s.w, size * 1.12, "F"); }
          if (s.a) doc.setTextColor(26, 79, 214); else doc.setTextColor(...color);
          doc.text(s.t, x, y);
          if (s.a && outer(s.a) && s.t.trim()) doc.link(x, y - size * 0.85, s.w, size * 1.1, { url: s.a });
          x += s.w;
        }
        y += lh;
      }
    }
    for (const b of blocks) {
      if (b.k === "h") {
        const size = b.lvl === 1 ? 22 : b.lvl === 2 ? 15 : 12.5;
        y += b.lvl === 1 ? 0 : b.lvl === 2 ? 14 : 8; need(size * 2.6);
        draw(b.runs.map(r => ({ ...r, b: true })), size, M, R - M, size * 1.25);
        y += b.lvl === 1 ? 8 : 3;
      } else if (b.k === "p") {
        const size = b.small ? 9 : 10.5;
        draw(b.runs, size, M, R - M, size * 1.5, b.small ? [100, 100, 100] : undefined); y += 6;
      } else if (b.k === "ul" || b.k === "ol") {
        let n = 0;
        for (const it of b.items) {
          const ind = M + 16 * it.lvl, tx = ind + 16; need(16);
          font("normal", 10.5); doc.setTextColor(20, 20, 20); doc.setDrawColor(40, 40, 40); doc.setLineWidth(0.8);
          if (it.check !== undefined) { doc.rect(ind, y - 8, 8.5, 8.5); if (it.check) { doc.line(ind + 1.8, y - 3.8, ind + 3.8, y - 1.6); doc.line(ind + 3.8, y - 1.6, ind + 7.4, y - 6.8); } }
          else doc.text(b.k === "ol" && !it.lvl ? `${++n}.` : "•", ind, y);
          draw(it.runs, 10.5, tx, R - tx, 15); y += 2;
        }
        y += 4;
      } else if (b.k === "table") {
        if (b.title) { need(30); draw([{ t: b.title, b: true }], 10.5, M, R - M, 15); }
        const all = (b.head ? [b.head] : []).concat(b.rows).map(r => r.map(cellText));
        const n = (all[0] || []).length; if (!n) continue;
        const size = n > 6 ? 8 : 9, pad = 4, lh = size * 1.35, avail = R - M;
        const natural = [...Array(n)].map((_, i) => Math.max(28, ...all.map((r, ri) => { font(b.head && ri === 0 ? "bold" : "normal", size); return Math.min(220, doc.getTextWidth(r[i] || "") + pad * 2 + 1); })));
        const sum = natural.reduce((a, c) => a + c, 0), cw = natural.map(c => c * Math.min(1.6, avail / sum)), tw = cw.reduce((a, c) => a + c, 0);
        const rowCells = (r, head) => r.map((c, i) => { font(head ? "bold" : "normal", size); return doc.splitTextToSize(c || "", cw[i] - pad * 2); });
        const drawRow = (r, head) => {
          const cells = rowCells(r, head), h = Math.max(...cells.map(c => c.length || 1)) * lh + pad * 2;
          if (y + h > BOT) { doc.addPage(); y = M; if (b.head && !head) drawRow(all[0], true); }
          let x = M;
          if (head) { doc.setFillColor(238, 238, 238); doc.rect(M, y, tw, h, "F"); }
          doc.setDrawColor(170, 170, 170); doc.setLineWidth(0.5);
          cells.forEach((c, i) => { doc.rect(x, y, cw[i], h); font(head ? "bold" : "normal", size); doc.setTextColor(20, 20, 20); const num = !head && typeof (b.rows[0] || [])[i] === "number"; c.forEach((t, k) => doc.text(t, num ? x + cw[i] - pad : x + pad, y + pad + size * 0.95 + k * lh, num ? { align: "right" } : undefined)); x += cw[i]; });
          y += h;
        };
        all.forEach((r, ri) => drawRow(r, !!b.head && ri === 0));
        y += 14;
      } else if (b.k === "code") {
        for (const l of b.text.split("\n")) { need(13); doc.setFillColor(244, 244, 244); doc.rect(M - 4, y - 9.5, R - M + 8, 13, "F"); font("normal", 9); doc.setTextColor(30, 30, 30); doc.text(doc.splitTextToSize(l || " ", R - M)[0], M, y); y += 13; }
        y += 6;
      }
    }
    const pages = doc.getNumberOfPages(), src = "Hrot · " + location.host;
    for (let i = 1; i <= pages; i++) { doc.setPage(i); font("normal", 8); doc.setTextColor(130, 130, 130); doc.text(src, M, PH - 28); doc.text(`${i} / ${pages}`, R, PH - 28, { align: "right" }); }
    return doc.output("blob");
  }

  /* ---------- make a file ---------- */
  async function make(fmt, blocks, title) {
    const f = FMT[fmt];
    if (fmt === "pdf") return toPDF(blocks, title);
    if (fmt === "docx") return toDOCX(blocks, title);
    if (fmt === "odt") return toODT(blocks, title);
    if (fmt === "xlsx") return toXLSX(blocks, title);
    if (fmt === "ods") return toODS(blocks, title);
    const text = fmt === "md" ? toMD(blocks) : fmt === "txt" ? toTXT(blocks) : fmt === "html" ? toHTML(blocks, title) : fmt === "csv" ? "﻿" + toCSV(blocks) : "";
    return new Blob([text], { type: f.type });
  }
  const save = (blob, name) => { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
  // print a clean black-on-white copy, without touching the page itself
  function printBlocks(blocks, title) {
    const fr = document.createElement("iframe");
    fr.setAttribute("aria-hidden", "true"); fr.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden";
    document.body.appendChild(fr);
    fr.onload = () => { try { fr.contentWindow.focus(); fr.contentWindow.print(); } catch (e) {} setTimeout(() => fr.remove(), 1500); };
    fr.srcdoc = toHTML(blocks, title);
  }

  /* ---------- the controls: Print · Download · [format] ---------- */
  function bar(host, o) {
    if (!host) return;
    const fmts = o.formats || DOC, extra = o.extra || {};
    const key = "qr:fmt:" + (o.id || fmts.join(""));
    let pick = fmts[0]; try { const v = localStorage.getItem(key); if (v && fmts.includes(v)) pick = v; } catch (e) {}
    // typeset documents can come on black paper (the default, like the site) or on white paper for printing
    const papers = o.papers ? [["black", () => L("Black paper", "Černý papír")], ["white", () => L("White paper, for printing", "Bílý papír, na tisk")]] : null;
    const pkey = "qr:paper:" + (o.id || "doc");
    let paper = "black"; try { if (localStorage.getItem(pkey) === "white") paper = "white"; } catch (e) {}
    host.classList.add("xbar");
    const label = f => (extra[f] ? extra[f].label() : FMT[f].label());
    const paint = () => {
      const sel = host.querySelector("select"), cur = sel ? sel.value : pick;
      host.innerHTML = `${o.print === false ? "" : `<button type="button" class="btn${o.small ? " small" : ""}" data-x="print"><i aria-hidden="true">⎙</i> ${L("Print", "Tisk")}</button>`}<span class="xbar-dl"><button type="button" class="btn ghost${o.small ? " small" : ""}" data-x="dl"><i aria-hidden="true">↓</i> ${L("Download", "Stáhnout")}</button><select aria-label="${L("File format", "Formát souboru")}" data-no-i18n>${fmts.map(f => `<option value="${f}"${f === cur ? " selected" : ""}>${xml(label(f))}</option>`).join("")}</select></span>${papers ? `<select class="xbar-paper" aria-label="${L("Paper", "Papír")}" data-no-i18n${extra[cur] ? "" : " hidden"}>${papers.map(([v, l]) => `<option value="${v}"${v === paper ? " selected" : ""}>${xml(l())}</option>`).join("")}</select>` : ""}`;
    };
    paint();
    host.addEventListener("change", e => {
      if (e.target.classList.contains("xbar-paper")) { paper = e.target.value; try { localStorage.setItem(pkey, paper); } catch (x) {} return; }
      if (e.target.tagName === "SELECT") { pick = e.target.value; try { localStorage.setItem(key, pick); } catch (x) {} const ps = host.querySelector(".xbar-paper"); if (ps) ps.hidden = !extra[pick]; }
    });
    host.addEventListener("click", async e => {
      const b = e.target.closest("[data-x]"); if (!b) return;
      if (b.dataset.x === "print") { if (typeof o.print === "function") o.print(); else printBlocks(o.blocks(), o.title ? o.title() : ""); return; }
      const fmt = host.querySelector(".xbar-dl select").value, was = b.innerHTML;
      b.disabled = true; b.innerHTML = `<i aria-hidden="true">…</i> ${L("Making it", "Připravuju")}`;
      try {
        const name = (typeof o.name === "function" ? o.name() : o.name) || "hrot";
        if (extra[fmt]) { const r = await extra[fmt].make(papers ? paper : undefined); save(r.blob, `${name}${r.suffix || ""}.${r.ext}`); }
        else save(await make(fmt, o.blocks(), o.title ? o.title() : ""), `${name}.${FMT[fmt].ext}`);
        b.innerHTML = was; b.disabled = false;
        if (o.done) o.done(b);
      } catch (x) {
        b.innerHTML = was; b.disabled = false;
        alert(L("Couldn't make that file. If you're offline, try another format, or reload the page once you're online.", "Ten soubor se nepodařilo vytvořit. Jestli jsi offline, zkus jiný formát, nebo stránku znovu načti, až budeš online."));
      }
    });
    addEventListener("qr:i18n", paint);
    return { repaint: paint };
  }

  window.QRX = { bar, fromDOM, make, printBlocks, DOC, SHEET, toTXT };
})();
