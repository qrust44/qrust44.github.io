/* ==========================================================
   PromptCraft: attach files
   Everything is read locally in your browser – nothing is uploaded.
   Supported: PDF, DOCX, ODT, ODS, ODP, PPTX, XLSX, EPUB, Markdown, TXT, CSV/TSV, JSON, HTML.
   The heavier libraries (PDF.js, JSZip) live in /vendor and are only loaded when a file needs them.
   Result: window.pcAttachments = [{ name, text }], used by script.js when the prompt is built.
   ========================================================== */
(() => {
  "use strict";
  const drop = document.getElementById("pc-drop");
  if (!drop) return;
  const input = document.getElementById("pc-files");
  const list = document.getElementById("pc-filelist");
  const stats = document.getElementById("pc-stats");
  const form = document.getElementById("promptcraft");
  const submitBtn = form.querySelector('button[type="submit"]');

  const MAX_BYTES = 40 * 1024 * 1024;
  const WARN_CHARS = 120000;
  const items = [];
  let seq = 0;
  window.pcAttachments = [];

  /* ---------- load heavy libraries on demand ---------- */
  const loaded = {};
  const loadScript = src => loaded[src] || (loaded[src] = new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = src;
    s.onload = resolve;
    s.onerror = () => { delete loaded[src]; reject(new Error("could not load " + src + " (keep the vendor folder next to the pages)")); };
    document.head.appendChild(s);
  }));
  const needZip = () => (window.JSZip ? Promise.resolve() : loadScript("vendor/jszip.min.js"));
  const needPdf = async () => {
    await loadScript("vendor/pdf.min.js");
    // The worker is loaded as a normal script too: browsers refuse Web Workers on file:// pages,
    // so PDF.js then runs it on the main thread. Fine for study documents.
    await loadScript("vendor/pdf.worker.min.js");
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = "vendor/pdf.worker.min.js";
  };

  /* ---------- helpers ---------- */
  const xml = s => new DOMParser().parseFromString(s, "application/xml");
  const els = (n, name) => Array.from(n.getElementsByTagNameNS("*", name));
  const clean = s => s.replace(/\r\n?/g, "\n").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  const decode = buf => {
    let t;
    try { t = new TextDecoder("utf-8", { fatal: true }).decode(buf); }
    catch { t = new TextDecoder("windows-1250").decode(buf); }   // old Czech/Central European text files
    return t.replace(/^﻿/, "");
  };
  const openZip = async buf => {
    await needZip();
    try { return await window.JSZip.loadAsync(buf); }
    catch { throw new Error("could not open the file (damaged, or not the format its name says)"); }
  };
  const zipText = async (zip, path) => {
    const f = zip.file(path);
    if (!f) throw new Error("not a valid file (missing " + path + ")");
    return f.async("string");
  };

  function htmlToText(html) {
    const doc = new DOMParser().parseFromString(html, "text/html");
    doc.querySelectorAll("script,style,noscript,template").forEach(n => n.remove());
    doc.querySelectorAll("br").forEach(n => n.replaceWith("\n"));
    doc.querySelectorAll("h1,h2,h3,h4,h5,h6").forEach(h => h.prepend("#".repeat(+h.tagName[1]) + " "));
    doc.querySelectorAll("li").forEach(li => li.prepend("- "));
    doc.querySelectorAll("td,th").forEach(c => c.append(" | "));
    doc.querySelectorAll("p,div,h1,h2,h3,h4,h5,h6,li,tr,blockquote,pre,section,article,table,ul,ol").forEach(b => b.append("\n"));
    return (doc.body || doc.documentElement).textContent;
  }

  /* ---------- PDF ---------- */
  async function readPdf(buf) {
    await needPdf();
    let pdf;
    try {
      pdf = await window.pdfjsLib.getDocument({ data: new Uint8Array(buf), isEvalSupported: false, disableFontFace: true }).promise;
    } catch (e) {
      if (e && e.name === "PasswordException") throw new Error("the PDF is password-protected");
      throw new Error("could not open the PDF (damaged?)");
    }
    const out = [];
    for (let p = 1; p <= pdf.numPages; p++) {
      const page = await pdf.getPage(p);
      const content = await page.getTextContent();
      let t = "", lastY = null;
      for (const it of content.items) {
        const y = it.transform ? it.transform[5] : null;
        if (lastY !== null && y !== null && Math.abs(y - lastY) > 2 && t && !t.endsWith("\n")) t += "\n";
        t += it.str;
        if (it.hasEOL && !t.endsWith("\n")) t += "\n";
        if (y !== null) lastY = y;
      }
      page.cleanup();
      if (t.trim()) out.push("[Page " + p + "]\n" + t.trim());
    }
    await pdf.destroy();
    if (!out.length) throw new Error("no text found (probably a scan – there is no OCR here)");
    return out.join("\n\n");
  }

  /* ---------- Word (.docx) ---------- */
  const W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
  async function readDocx(zip) {
    const doc = xml(await zipText(zip, "word/document.xml"));
    // style id -> name, so "Heading 1" is recognised even in localised documents
    const styleName = {};
    const sf = zip.file("word/styles.xml");
    if (sf) {
      for (const st of els(xml(await sf.async("string")), "style")) {
        const nm = st.getElementsByTagNameNS(W, "name")[0];
        if (nm) styleName[st.getAttributeNS(W, "styleId")] = nm.getAttributeNS(W, "val") || "";
      }
    }
    const paraText = p => {
      let t = "";
      (function walk(n) {
        for (const c of n.children) {
          switch (c.localName) {
            case "t": t += c.textContent; break;
            case "tab": t += "\t"; break;
            case "br": case "cr": t += "\n"; break;
            case "pPr": case "rPr": case "Fallback": case "instrText": break;
            default: walk(c);
          }
        }
      })(p);
      return t;
    };
    const out = [];
    const block = n => {
      for (const c of n.children) {
        if (c.localName === "p") {
          const t = paraText(c).trim();
          if (!t) { out.push(""); continue; }
          const pPr = c.getElementsByTagNameNS(W, "pPr")[0];
          const ps = pPr && pPr.getElementsByTagNameNS(W, "pStyle")[0];
          const name = ps ? (styleName[ps.getAttributeNS(W, "val")] || ps.getAttributeNS(W, "val") || "") : "";
          const h = /^heading\s*(\d)/i.exec(name);
          const isTitle = /^title$/i.test(name);
          // bullets are either on the paragraph itself or come from a "List …" style
          const isList = (pPr && pPr.getElementsByTagNameNS(W, "numPr").length > 0) || /^list/i.test(name);
          out.push((h ? "#".repeat(Math.min(+h[1], 6)) + " " : isTitle ? "# " : isList ? "- " : "") + t);
        } else if (c.localName === "tbl") {
          for (const tr of c.children) {
            if (tr.localName !== "tr") continue;
            const cells = [];
            for (const tc of tr.children) if (tc.localName === "tc") cells.push(els(tc, "p").map(paraText).join(" ").trim());
            out.push(cells.join(" | "));
          }
          out.push("");
        } else if (c.localName !== "sectPr") block(c);   // content controls etc.
      }
    };
    block(els(doc, "body")[0]);
    return out.join("\n");
  }

  /* ---------- OpenDocument (.odt .ods .odp) ---------- */
  const T = "urn:oasis:names:tc:opendocument:xmlns:text:1.0";
  const TB = "urn:oasis:names:tc:opendocument:xmlns:table:1.0";
  function odfInline(n) {
    let t = "";
    for (const c of n.childNodes) {
      if (c.nodeType === 3) { t += c.nodeValue; continue; }
      if (c.nodeType !== 1) continue;
      switch (c.localName) {
        case "s": t += " ".repeat(+(c.getAttributeNS(T, "c") || 1)); break;
        case "tab": t += "\t"; break;
        case "line-break": t += "\n"; break;
        case "annotation": break;
        case "note": {
          const b = c.getElementsByTagNameNS(T, "note-body")[0];
          if (b) t += " [note: " + odfInline(b).replace(/\s+/g, " ").trim() + "] ";
          break;
        }
        default: t += odfInline(c);
      }
    }
    return t;
  }
  function odfTable(tbl, out) {
    for (const row of els(tbl, "table-row")) {
      const cells = [];
      for (const cell of row.children) {
        if (cell.localName !== "table-cell" && cell.localName !== "covered-table-cell") continue;
        const txt = els(cell, "p").map(p => odfInline(p).trim()).filter(Boolean).join(" ");
        const rep = +(cell.getAttributeNS(TB, "number-columns-repeated") || 1);
        for (let i = 0; i < Math.min(rep, txt ? 50 : 20); i++) cells.push(txt);
      }
      while (cells.length && !cells[cells.length - 1]) cells.pop();
      if (cells.some(Boolean)) out.push(cells.join(" | "));
    }
  }
  function odfBlocks(n, out, inList) {
    for (const c of n.children) {
      switch (c.localName) {
        case "h": out.push("#".repeat(Math.min(+(c.getAttributeNS(T, "outline-level") || 1), 6)) + " " + odfInline(c).trim()); break;
        case "p": { const t = odfInline(c).trim(); out.push(t && inList ? "- " + t : t); break; }
        case "list": odfBlocks(c, out, true); break;
        case "table": odfTable(c, out); out.push(""); break;
        case "tracked-changes": case "sequence-decls": case "forms": case "annotation": case "note": break;
        default: odfBlocks(c, out, inList);
      }
    }
  }
  async function readOdf(zip, ext) {
    const doc = xml(await zipText(zip, "content.xml"));
    const out = [];
    if (ext === "ods") {
      for (const tbl of els(doc, "spreadsheet")[0].children) {
        if (tbl.localName !== "table") continue;
        out.push("## " + (tbl.getAttributeNS(TB, "name") || "Sheet"));
        odfTable(tbl, out);
        out.push("");
      }
    } else if (ext === "odp") {
      els(els(doc, "presentation")[0], "page").forEach((pg, i) => { out.push("## Slide " + (i + 1)); odfBlocks(pg, out, false); out.push(""); });
    } else {
      odfBlocks(els(doc, "text")[0], out, false);
    }
    return out.join("\n");
  }

  /* ---------- PowerPoint (.pptx) ---------- */
  async function readPptx(zip) {
    const num = n => parseInt(n.match(/(\d+)\.xml$/)[1], 10);
    const names = Object.keys(zip.files).filter(n => /^ppt\/slides\/slide\d+\.xml$/.test(n)).sort((a, b) => num(a) - num(b));
    if (!names.length) throw new Error("no slides found");
    const out = [];
    for (const [i, n] of names.entries()) {
      out.push("## Slide " + (i + 1));
      const doc = xml(await zip.file(n).async("string"));
      for (const p of els(doc, "p")) {
        const t = els(p, "t").map(x => x.textContent).join("").trim();
        if (t) out.push(t);
      }
      out.push("");
    }
    return out.join("\n");
  }

  /* ---------- Excel (.xlsx) ---------- */
  async function readXlsx(zip) {
    const R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
    const shared = [];
    const sf = zip.file("xl/sharedStrings.xml");
    if (sf) for (const si of els(xml(await sf.async("string")), "si")) shared.push(els(si, "t").map(t => t.textContent).join(""));
    const wb = xml(await zipText(zip, "xl/workbook.xml"));
    const rels = xml(await zipText(zip, "xl/_rels/workbook.xml.rels"));
    const target = {};
    els(rels, "Relationship").forEach(r => { target[r.getAttribute("Id")] = r.getAttribute("Target"); });
    const out = [];
    for (const sh of els(wb, "sheet")) {
      let path = target[sh.getAttributeNS(R, "id")];
      if (!path) continue;
      path = path.startsWith("/") ? path.slice(1) : "xl/" + path;
      const f = zip.file(path);
      if (!f) continue;
      out.push("## " + (sh.getAttribute("name") || "Sheet"));
      for (const row of els(xml(await f.async("string")), "row")) {
        const cells = [];
        for (const c of els(row, "c")) {
          const type = c.getAttribute("t");
          const v = c.getElementsByTagNameNS("*", "v")[0];
          let val = "";
          if (type === "s" && v) val = shared[+v.textContent] || "";
          else if (type === "inlineStr") val = els(c, "t").map(t => t.textContent).join("");
          else if (type === "b" && v) val = v.textContent === "1" ? "TRUE" : "FALSE";
          else if (v) val = v.textContent;
          cells.push(val);
        }
        while (cells.length && !cells[cells.length - 1]) cells.pop();
        if (cells.length) out.push(cells.join(" | "));
      }
      out.push("");
    }
    return out.join("\n");
  }

  /* ---------- E-books (.epub) ---------- */
  async function readEpub(zip) {
    const root = els(xml(await zipText(zip, "META-INF/container.xml")), "rootfile")[0];
    const opfPath = root.getAttribute("full-path");
    const opf = xml(await zipText(zip, opfPath));
    const manifest = {};
    els(opf, "item").forEach(i => { manifest[i.getAttribute("id")] = i.getAttribute("href"); });
    const title = els(opf, "title")[0];
    const out = title ? ["# " + title.textContent.trim(), ""] : [];
    for (const ref of els(opf, "itemref")) {
      const href = manifest[ref.getAttribute("idref")];
      if (!href) continue;
      const path = decodeURIComponent(new URL(href, "http://x/" + opfPath).pathname.slice(1));
      const f = zip.file(path);
      if (f) out.push(htmlToText(await f.async("string")));
    }
    return out.join("\n");
  }

  /* ---------- dispatcher ---------- */
  const LEGACY = { doc: ".docx or .odt", xls: ".xlsx or .ods", ppt: ".pptx or .odp", rtf: ".docx or .odt" };
  async function extract(file) {
    if (file.size > MAX_BYTES) throw new Error("larger than 40 MB");
    const ext = (file.name.split(".").pop() || "").toLowerCase();
    const buf = await file.arrayBuffer();
    let text;
    switch (ext) {
      case "pdf": text = await readPdf(buf); break;
      case "docx": case "docm": text = await readDocx(await openZip(buf)); break;
      case "odt": case "ods": case "odp": text = await readOdf(await openZip(buf), ext); break;
      case "pptx": text = await readPptx(await openZip(buf)); break;
      case "xlsx": case "xlsm": text = await readXlsx(await openZip(buf)); break;
      case "epub": text = await readEpub(await openZip(buf)); break;
      case "html": case "htm": case "xhtml": text = htmlToText(decode(buf)); break;
      case "md": case "markdown": case "txt": case "text": case "csv": case "tsv": case "json": case "log": case "rst": case "tex":
        text = decode(buf); break;
      default:
        if (LEGACY[ext]) throw new Error("old ." + ext + " format: save it as " + LEGACY[ext] + " first");
        if (new Uint8Array(buf.slice(0, 4000)).includes(0)) throw new Error("unsupported file type (." + ext + ")");
        text = decode(buf);                      // unknown extension but looks like plain text
    }
    text = clean(text);
    if (!text) throw new Error("no text found in this file");
    return text;
  }

  /* ---------- list + state ---------- */
  const fmt = n => n.toLocaleString("en-US");
  const sizeLabel = b => (b < 1048576 ? Math.max(1, Math.round(b / 1024)) + " KB" : (b / 1048576).toFixed(1) + " MB");
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };

  function render() {
    list.replaceChildren();
    for (const it of items) {
      const li = el("li", it.state);
      const nm = el("span", "nm", it.name);
      nm.title = it.name;
      const meta = el("span", "meta",
        it.state === "busy" ? "reading" :
        it.state === "ok" ? fmt(it.chars) + " characters · " + sizeLabel(it.size) :
        "can't read: " + it.error);
      const rm = el("button", "btn ghost small", "Remove");
      rm.type = "button";
      rm.setAttribute("aria-label", "Remove " + it.name);
      rm.addEventListener("click", () => { items.splice(items.indexOf(it), 1); render(); });
      li.append(nm, meta, rm);
      list.appendChild(li);
    }
    window.pcAttachments = items.filter(i => i.state === "ok").map(i => ({ name: i.name, text: i.text }));
    const total = items.reduce((s, i) => s + (i.state === "ok" ? i.chars : 0), 0);
    const busy = items.some(i => i.state === "busy");
    stats.textContent = !items.length ? "" :
      busy ? "Reading files…" :
      fmt(total) + " characters from " + window.pcAttachments.length + " file" + (window.pcAttachments.length === 1 ? "" : "s") +
      " (about " + fmt(Math.round(total / 4)) + " tokens)." +
      (total > WARN_CHARS ? " That is very long: many AI assistants will cut it off, so consider fewer or shorter files." : "");
    submitBtn.disabled = busy;
  }

  function add(files) {
    for (const file of files) {
      if (items.some(i => i.name === file.name && i.size === file.size)) continue;
      const it = { name: file.name, size: file.size, text: "", chars: 0, state: "busy", error: "" };
      items.push(it);
      extract(file)
        .then(t => { it.text = t; it.chars = t.length; it.state = "ok"; })
        .catch(e => { it.state = "bad"; it.error = (e && e.message) || String(e); })
        .finally(render);
    }
    render();
  }

  /* ---------- wiring ---------- */
  drop.addEventListener("click", e => { if (e.target !== input) input.click(); });
  drop.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); input.click(); } });
  input.addEventListener("change", () => { add(Array.from(input.files)); input.value = ""; });
  ["dragenter", "dragover"].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.add("over"); }));
  ["dragleave", "drop"].forEach(t => drop.addEventListener(t, () => drop.classList.remove("over")));
  drop.addEventListener("drop", e => { e.preventDefault(); add(Array.from(e.dataTransfer.files)); });
  // a file dropped next to the box must not make the browser navigate away from the page
  ["dragover", "drop"].forEach(t => window.addEventListener(t, e => e.preventDefault()));
  form.addEventListener("reset", () => { items.length = 0; render(); });
})();
