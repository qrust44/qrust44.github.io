/* sheetread.js: turns a file into rows of cells, right in the browser. Nothing is uploaded.
   CSV, TSV, TXT, XLSX, ODS, HTML and PDF (text PDFs, not scans).
   window.QRSheet.read(file) -> Promise<string[][]>
   The heavy libraries (JSZip, PDF.js) live in /vendor and load only when a file needs them. */
(() => {
  "use strict";
  const loaded = {};
  const loadScript = src => loaded[src] || (loaded[src] = new Promise((ok, no) => {
    const s = document.createElement("script"); s.src = src; s.onload = ok;
    s.onerror = () => { delete loaded[src]; no(new Error("could not load " + src)); };
    document.head.appendChild(s);
  }));
  const needZip = () => (window.JSZip ? Promise.resolve() : loadScript("vendor/jszip.min.js"));
  const needPdf = async () => {
    await loadScript("vendor/pdf.min.js"); await loadScript("vendor/pdf.worker.min.js");
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = "vendor/pdf.worker.min.js";
  };
  const xml = s => new DOMParser().parseFromString(s, "application/xml");
  const els = (n, name) => Array.from(n.getElementsByTagNameNS("*", name));
  const decode = buf => {
    let t; try { t = new TextDecoder("utf-8", { fatal: true }).decode(buf); } catch (e) { t = new TextDecoder("windows-1250").decode(buf); }
    return t.replace(/^﻿/, "");
  };
  const trimRows = rows => rows.map(r => { const c = r.map(x => String(x == null ? "" : x).trim()); while (c.length && !c[c.length - 1]) c.pop(); return c; }).filter(r => r.some(Boolean));

  /* ---------- text: guess the separator from the first lines ---------- */
  function text(t) {
    const lines = t.replace(/\r\n?/g, "\n").split("\n").filter(l => l.trim());
    const head = lines.slice(0, 20);
    const score = sep => { const n = head.map(l => split(l, sep).length); const max = Math.max(...n); return max < 2 ? 0 : n.filter(x => x === max).length * max; };
    const seps = ["\t", ";", ",", "|"]; let sep = seps.reduce((a, b) => (score(b) > score(a) ? b : a));
    if (!score(sep)) return trimRows(lines.map(l => l.trim().split(/\s{2,}/)));   // columns lined up with spaces
    return trimRows(lines.map(l => split(l, sep)));
  }
  function split(line, sep) {
    const out = []; let cur = "", q = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') { if (q && line[i + 1] === '"') { cur += '"'; i++; } else q = !q; }
      else if (ch === sep && !q) { out.push(cur); cur = ""; }
      else cur += ch;
    }
    out.push(cur); return out;
  }

  /* ---------- Excel ---------- */
  const colIx = ref => { const m = /^([A-Z]+)/.exec(ref || ""); if (!m) return -1; let n = 0; for (const ch of m[1]) n = n * 26 + ch.charCodeAt(0) - 64; return n - 1; };
  async function xlsx(buf) {
    await needZip(); const zip = await JSZip.loadAsync(buf);
    const shared = []; const sf = zip.file("xl/sharedStrings.xml");
    if (sf) for (const si of els(xml(await sf.async("string")), "si")) shared.push(els(si, "t").map(t => t.textContent).join(""));
    // which number formats are dates, so a serial number can be read as a day
    const dateStyle = new Set(); const st = zip.file("xl/styles.xml");
    if (st) {
      const d = xml(await st.async("string")), custom = {};
      els(d, "numFmt").forEach(f => { custom[f.getAttribute("numFmtId")] = f.getAttribute("formatCode") || ""; });
      const xfs = els(d, "cellXfs")[0]; if (xfs) Array.from(xfs.children).forEach((xf, i) => {
        const id = +xf.getAttribute("numFmtId"), code = custom[id] || "";
        if ((id >= 14 && id <= 22) || (id >= 45 && id <= 47) || (/[dy]/i.test(code.replace(/\[[^\]]*\]|"[^"]*"/g, "")) && !/0/.test(code))) dateStyle.add(i);
      });
    }
    const rows = [];
    const sheets = Object.keys(zip.files).filter(n => /^xl\/worksheets\/sheet\d+\.xml$/.test(n)).sort((a, b) => parseInt(a.match(/\d+/)) - parseInt(b.match(/\d+/)));
    for (const name of sheets) {
      for (const row of els(xml(await zip.file(name).async("string")), "row")) {
        const cells = [];
        for (const c of els(row, "c")) {
          const ix = colIx(c.getAttribute("r")), t = c.getAttribute("t"), v = c.getElementsByTagNameNS("*", "v")[0];
          let val = "";
          if (t === "s" && v) val = shared[+v.textContent] || "";
          else if (t === "inlineStr") val = els(c, "t").map(x => x.textContent).join("");
          else if (v) { val = v.textContent; if (t !== "str" && dateStyle.has(+(c.getAttribute("s") || 0)) && /^\d+(\.\d+)?$/.test(val)) val = serial(+val); }
          cells[ix >= 0 ? ix : cells.length] = val;
        }
        rows.push(Array.from(cells, x => x || ""));
      }
    }
    return trimRows(rows);
  }
  const serial = n => { const d = new Date(Date.UTC(1899, 11, 30) + Math.round(n * 864e5)); return d.toISOString().slice(0, 10); };

  /* ---------- LibreOffice ---------- */
  async function ods(buf) {
    await needZip(); const zip = await JSZip.loadAsync(buf);
    const f = zip.file("content.xml"); if (!f) throw new Error("not a spreadsheet");
    const OF = "urn:oasis:names:tc:opendocument:xmlns:office:1.0", TB = "urn:oasis:names:tc:opendocument:xmlns:table:1.0";
    const rows = [];
    for (const r of els(xml(await f.async("string")), "table-row")) {
      const rep = Math.min(+(r.getAttributeNS(TB, "number-rows-repeated") || 1), 1);
      const cells = [];
      for (const c of r.children) {
        if (c.localName !== "table-cell" && c.localName !== "covered-table-cell") continue;
        const type = c.getAttributeNS(OF, "value-type");
        let val = els(c, "p").map(p => p.textContent).join(" ");
        if (type === "date") val = (c.getAttributeNS(OF, "date-value") || val).slice(0, 10);
        else if (type === "float" || type === "currency" || type === "percentage") val = c.getAttributeNS(OF, "value") || val;
        const n = Math.min(+(c.getAttributeNS(TB, "number-columns-repeated") || 1), val ? 50 : 30);
        for (let i = 0; i < n; i++) cells.push(val);
      }
      for (let i = 0; i < rep; i++) rows.push(cells);
    }
    return trimRows(rows);
  }

  /* ---------- web pages: every <tr> is a row ---------- */
  function html(t) {
    const d = new DOMParser().parseFromString(t, "text/html");
    const trs = d.querySelectorAll("tr");
    if (!trs.length) return text(d.body ? d.body.innerText || d.body.textContent : "");
    return trimRows(Array.from(trs, tr => Array.from(tr.children, c => c.textContent.replace(/\s+/g, " "))));
  }

  /* ---------- PDF: words on one line make a row, the header's columns decide where each word belongs ---------- */
  async function pdf(buf) {
    await needPdf();
    let doc;
    try { doc = await pdfjsLib.getDocument({ data: new Uint8Array(buf), isEvalSupported: false, disableFontFace: true }).promise; }
    catch (e) { throw new Error(e && e.name === "PasswordException" ? "the PDF is password-protected" : "could not open the PDF"); }
    const lines = [];
    for (let p = 1; p <= doc.numPages; p++) {
      const page = await doc.getPage(p), content = await page.getTextContent();
      const items = content.items.filter(it => it.str && it.str.trim()).map(it => ({ x: it.transform[4], y: it.transform[5], w: it.width || it.str.length * 4, h: Math.abs(it.transform[3]) || 8, t: it.str }));
      items.sort((a, b) => b.y - a.y || a.x - b.x);
      let cur = null;
      for (const it of items) {
        if (!cur || Math.abs(cur.y - it.y) > Math.max(2, it.h * .4)) { cur = { y: it.y, items: [] }; lines.push(cur); }
        cur.items.push(it);
      }
      page.cleanup();
    }
    await doc.destroy();
    if (!lines.length) throw new Error("no text in this PDF (a scan? there is no OCR here)");
    // words close together are one cell
    const cellsOf = line => {
      const its = line.items.sort((a, b) => a.x - b.x), out = [];
      for (const it of its) {
        const last = out[out.length - 1];
        if (last && it.x - last.x1 < it.h * .5) { last.t += (it.x - last.x1 > it.h * .15 ? " " : "") + it.t; last.x1 = it.x + it.w; }
        else out.push({ x0: it.x, x1: it.x + it.w, t: it.t });
      }
      return out;
    };
    const rows = lines.map(cellsOf);
    // the header is the line that names a date column; without one, the line with the most cells
    const isHead = r => r.some(c => /^(date|datum|time|čas|cas)/i.test(c.t.trim())) && r.length >= 3;
    let head = rows.find(isHead) || rows.reduce((a, b) => (b.length > a.length ? b : a));
    // column borders sit halfway between the header's cells; every piece of text goes where its middle falls
    const cuts = head.slice(1).map((h, i) => (head[i].x1 + h.x0) / 2);
    const fit = line => {
      const out = new Array(head.length).fill("");
      for (const it of line.items.slice().sort((a, b) => a.x - b.x)) {
        const mid = it.x + it.w / 2; let k = 0; while (k < cuts.length && mid > cuts[k]) k++;
        out[k] = out[k] ? out[k] + " " + it.t.trim() : it.t.trim();
      }
      return out;
    };
    return trimRows(lines.map(fit));
  }

  async function read(file) {
    if (file.size > 30 * 1024 * 1024) throw new Error("larger than 30 MB");
    const ext = (file.name.split(".").pop() || "").toLowerCase(), buf = await file.arrayBuffer();
    if (ext === "pdf") return pdf(buf);
    if (ext === "xlsx" || ext === "xlsm") return xlsx(buf);
    if (ext === "ods") return ods(buf);
    if (ext === "xls") throw new Error("old .xls: save it as .xlsx or .ods first");
    const t = decode(buf);
    if (ext === "html" || ext === "htm" || /^\s*<(!doctype|html|table)/i.test(t)) return html(t);
    if (new Uint8Array(buf.slice(0, 2000)).includes(0)) throw new Error("this file type can't be read here");
    return text(t);
  }
  window.QRSheet = { read, text };
})();
