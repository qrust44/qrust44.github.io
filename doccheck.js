/* Document check: shows the hidden data inside PDF, Word, Excel, PowerPoint and LibreOffice files,
   and makes a clean copy of Office / LibreOffice files. Everything happens in this browser tab. */
(function () {
  const drop = document.getElementById("dc-drop");
  if (!drop) return;
  const input = document.getElementById("dc-input"), list = document.getElementById("dc-list");
  const esc = s => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  const loading = {};
  function loadScript(src) {
    return loading[src] || (loading[src] = new Promise((ok, fail) => {
      const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = () => { delete loading[src]; fail(new Error("Could not load " + src)); };
      document.head.appendChild(s);
    }));
  }
  async function zipLib() { if (!window.JSZip) await loadScript("vendor/jszip.min.js"); return window.JSZip; }
  async function pdfLib() {
    if (!window.pdfjsLib) { await loadScript("vendor/pdf.min.js"); window.pdfjsLib.GlobalWorkerOptions.workerSrc = "vendor/pdf.worker.min.js"; }
    return window.pdfjsLib;
  }

  const xml = s => new DOMParser().parseFromString(s, "application/xml");
  const txt = (doc, tag) => { const el = doc.getElementsByTagName(tag)[0]; return el ? el.textContent.trim() : ""; };
  const when = s => { if (!s) return ""; const d = new Date(s); return isNaN(d) ? s : d.toLocaleString(); };
  function pdfDate(s) {   // D:20240131120000+01'00'
    const m = /D:(\d{4})(\d{2})?(\d{2})?(\d{2})?(\d{2})?(\d{2})?/.exec(s || "");
    if (!m) return s || "";
    return new Date(+m[1], (+m[2] || 1) - 1, +m[3] || 1, +m[4] || 0, +m[5] || 0, +m[6] || 0).toLocaleString();
  }

  /* ---------- readers: each returns { kind, facts: [[label, value, warn?, note?]], warnings: [], clean: fn|null } ---------- */
  async function readOOXML(file, buf) {
    const JSZip = await zipLib(), zip = await JSZip.loadAsync(buf);
    const get = async p => (zip.file(p) ? await zip.file(p).async("string") : "");
    const facts = [], warnings = [];
    const core = await get("docProps/core.xml"), app = await get("docProps/app.xml"), custom = await get("docProps/custom.xml");
    if (core) {
      const d = xml(core);
      [["Author", "dc:creator", true], ["Last saved by", "cp:lastModifiedBy", true], ["Created", "dcterms:created", false, when], ["Last saved", "dcterms:modified", false, when],
       ["Last printed", "cp:lastPrinted", false, when], ["Revision", "cp:revision"], ["Title", "dc:title"], ["Subject", "dc:subject"], ["Keywords", "cp:keywords"], ["Description", "dc:description"]]
        .forEach(([l, t, w, f]) => { const v = txt(d, t); if (v) facts.push([l, f ? f(v) : v, !!w]); });
    }
    if (app) {
      const d = xml(app);
      [["Company", "Company", true], ["Manager", "Manager", true], ["Template", "Template", true], ["Editing time", "TotalTime", false, v => v + " min"], ["Made with", "Application"]]
        .forEach(([l, t, w, f]) => { const v = txt(d, t); if (v && v !== "0") facts.push([l, f ? f(v) : v, !!w]); });
    }
    if (custom) {
      const props = [...xml(custom).getElementsByTagName("property")].map(p => p.getAttribute("name") + ": " + p.textContent.trim());
      if (props.length) facts.push(["Custom fields", props.slice(0, 6).join(" · ") + (props.length > 6 ? " …" : ""), true]);
    }
    // comments, tracked changes, speaker notes, embedded files
    const names = Object.keys(zip.files);
    const commentFiles = names.filter(n => /(^|\/)comments\d*\.xml$|threadedComments|\/comments\/|commentsExtended/i.test(n));
    let nComments = 0; const people = new Set();
    for (const n of commentFiles) {
      const d = xml(await zip.file(n).async("string"));
      const cs = [...d.getElementsByTagName("w:comment"), ...d.getElementsByTagName("comment"), ...d.getElementsByTagName("p:cm"), ...d.getElementsByTagName("threadedComment")];
      nComments += cs.length;
      cs.forEach(c => { const a = c.getAttribute("w:author") || c.getAttribute("author"); if (a) people.add(a); });
    }
    const authors = await get("xl/persons/person.xml") + await get("ppt/commentAuthors.xml") + await get("word/people.xml");
    (authors.match(/(?:displayName|name|w:author)="([^"]+)"/g) || []).forEach(m => people.add(m.replace(/^[^"]*"|"$/g, "")));
    if (nComments) warnings.push(nComments > 1 ? `${nComments} comments inside the file. Anyone who opens it can read them.` : "1 comment inside the file. Anyone who opens it can read it.");
    const docXml = await get("word/document.xml");
    const ins = (docXml.match(/<w:ins\b/g) || []).length, del = (docXml.match(/<w:del\b/g) || []).length;
    (docXml.match(/w:author="([^"]+)"/g) || []).forEach(m => people.add(m.slice(10, -1)));
    if (ins + del) warnings.push(`Tracked changes: ${ins} insertion${ins === 1 ? "" : "s"} and ${del} deletion${del === 1 ? "" : "s"}. Deleted text is still in the file.`);
    const notes = names.filter(n => /^ppt\/notesSlides\/notesSlide\d+\.xml$/.test(n)).length;
    if (notes) warnings.push(`${notes} slide${notes > 1 ? "s" : ""} with speaker notes.`);
    if (people.size) facts.push(["Names inside", [...people].join(", "), true]);
    const media = names.filter(n => /\/media\/[^/]+\.(jpe?g|png|tiff?|heic|webp)$/i.test(n)).length;
    if (media) facts.push(["Embedded images", String(media), false, "Photos keep their own metadata, location included. Check them with Photo check before you paste them in."]);
    const hiddenSheets = (await get("xl/workbook.xml")).match(/state="(hidden|veryHidden)"/g);
    if (hiddenSheets) warnings.push(`${hiddenSheets.length} hidden sheet${hiddenSheets.length > 1 ? "s" : ""}.`);

    const clean = async () => {
      if (core) zip.file("docProps/core.xml", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:dcmitype="http://purl.org/dc/dcmitype/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"></cp:coreProperties>');
      if (app) zip.file("docProps/app.xml", app.replace(/<(Company|Manager|Template|HyperlinkBase)>[\s\S]*?<\/\1>/g, "").replace(/<(Company|Manager|Template)\s*\/>/g, "").replace(/<TotalTime>\d+<\/TotalTime>/, "<TotalTime>0</TotalTime>"));
      if (custom) zip.file("docProps/custom.xml", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/custom-properties" xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes"></Properties>');
      return zip.generateAsync({ type: "blob", compression: "DEFLATE", mimeType: file.type || "application/octet-stream" });
    };
    return { kind: "Office document", facts, warnings, clean, cleanNote: nComments || ins + del || notes ? "The clean copy removes the author, company, dates and other properties. Comments, tracked changes and notes are part of the content, so they stay: remove them in the app first (Word: Review → Delete all comments, Accept all changes)." : "" };
  }

  async function readODF(file, buf) {
    const JSZip = await zipLib(), zip = await JSZip.loadAsync(buf);
    const meta = zip.file("meta.xml") ? await zip.file("meta.xml").async("string") : "";
    const facts = [], warnings = [];
    if (meta) {
      const d = xml(meta);
      [["Author", "meta:initial-creator", true], ["Last saved by", "dc:creator", true], ["Created", "meta:creation-date", false, when], ["Last saved", "dc:date", false, when],
       ["Last printed", "meta:print-date", false, when], ["Printed by", "meta:printed-by", true], ["Revisions", "meta:editing-cycles"], ["Made with", "meta:generator"], ["Title", "dc:title"], ["Subject", "dc:subject"]]
        .forEach(([l, t, w, f]) => { const v = txt(d, t); if (v) facts.push([l, f ? f(v) : v, !!w]); });
      const tpl = d.getElementsByTagName("meta:template")[0];
      if (tpl && tpl.getAttribute("xlink:href")) facts.push(["Template", tpl.getAttribute("xlink:href"), true]);
      const ud = [...d.getElementsByTagName("meta:user-defined")].map(u => u.getAttribute("meta:name") + ": " + u.textContent);
      if (ud.length) facts.push(["Custom fields", ud.join(" · "), true]);
    }
    const content = zip.file("content.xml") ? await zip.file("content.xml").async("string") : "";
    const ann = (content.match(/<office:annotation\b/g) || []).length;
    if (ann) warnings.push(`${ann} comment${ann > 1 ? "s" : ""} inside the file.`);
    if (/<text:tracked-changes\b/.test(content)) warnings.push("Tracked changes are recorded. Deleted text is still in the file.");
    const clean = async () => {
      zip.file("meta.xml", '<?xml version="1.0" encoding="UTF-8"?>\n<office:document-meta xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:meta="urn:oasis:names:tc:opendocument:xmlns:meta:1.0" xmlns:dc="http://purl.org/dc/elements/1.1/" office:version="1.3"><office:meta/></office:document-meta>');
      const mt = zip.file("mimetype") ? await zip.file("mimetype").async("string") : "";
      if (mt) zip.file("mimetype", mt, { compression: "STORE" });       // must stay first and uncompressed
      return zip.generateAsync({ type: "blob", compression: "DEFLATE", mimeType: mt || file.type });
    };
    return { kind: "LibreOffice document", facts, warnings, clean, cleanNote: ann ? "Comments are part of the content, so the clean copy keeps them: delete them in the app first." : "" };
  }

  async function readPDF(file, buf) {
    const lib = await pdfLib();
    const pdf = await lib.getDocument({ data: new Uint8Array(buf), isEvalSupported: false, disableFontFace: true }).promise;
    const { info, metadata } = await pdf.getMetadata();
    const facts = [], warnings = [];
    [["Author", "Author", true], ["Title", "Title"], ["Subject", "Subject"], ["Keywords", "Keywords"], ["Made with", "Creator", true], ["Converted by", "Producer"],
     ["Created", "CreationDate", false, pdfDate], ["Last changed", "ModDate", false, pdfDate]]
      .forEach(([l, k, w, f]) => { const v = info && info[k]; if (v && String(v).trim()) facts.push([l, f ? f(v) : String(v), !!w]); });
    if (metadata) {
      const all = metadata.getAll ? metadata.getAll() : {};
      const keys = Object.keys(all);
      const who = keys.filter(k => /creator|author|lastmodifiedby|owner/i.test(k)).map(k => all[k]).filter(Boolean);
      if (keys.length) facts.push(["XMP block", `${keys.length} more field${keys.length > 1 ? "s" : ""}` + (who.length ? `, incl. ${who.join(", ")}` : ""), !!who.length]);
    }
    facts.push(["Pages", String(pdf.numPages)]);
    let nAnn = 0;
    for (let i = 1; i <= Math.min(pdf.numPages, 50); i++) {
      const a = await (await pdf.getPage(i)).getAnnotations();
      nAnn += a.filter(x => /Text|FreeText|Highlight|Popup|Ink|StrikeOut/.test(x.subtype)).length;
    }
    if (nAnn) warnings.push(`${nAnn} comment${nAnn > 1 ? "s" : ""} or highlight${nAnn > 1 ? "s" : ""} (annotations).`);
    return { kind: "PDF", facts, warnings, clean: null,
      cleanNote: "PDFs can't be cleaned safely in a browser. The simple way: open it and print it to a new PDF (“Save as PDF”). That leaves only the converter's name. On Linux, <code>mat2 file.pdf</code> does it properly." };
  }

  async function handle(file) {
    const card = document.createElement("article");
    card.className = "ph-card dc-card";
    card.innerHTML = `<div class="ph-info"><p class="ph-name"><b>${esc(file.name)}</b></p><p class="muted">Reading…</p></div>`;
    list.prepend(card);
    const info = card.querySelector(".ph-info");
    try {
      const buf = await file.arrayBuffer();
      const head = new Uint8Array(buf.slice(0, 5));
      const isPDF = String.fromCharCode(...head) === "%PDF-", isZip = head[0] === 0x50 && head[1] === 0x4b;
      let r;
      if (isPDF) r = await readPDF(file, buf);
      else if (isZip && /\.(od[tspg]|ot[tsp])$/i.test(file.name)) r = await readODF(file, buf);
      else if (isZip && /\.(docx|docm|xlsx|xlsm|pptx|pptm|dotx|potx|xltx)$/i.test(file.name)) r = await readOOXML(file, buf);
      else if (isZip) {   // unknown zip-based file: try both
        const z = await (await zipLib()).loadAsync(buf);
        r = z.file("meta.xml") ? await readODF(file, buf) : await readOOXML(file, buf);
      } else throw new Error("This doesn't look like a PDF, Office or LibreOffice file. Old .doc / .xls files aren't supported: save them as .docx / .xlsx first.");
      const risky = r.facts.filter(f => f[2]).length + r.warnings.length;
      info.innerHTML = `<p class="ph-name"><b>${esc(file.name)}</b> <span class="muted">· ${esc(r.kind)}</span></p>
        <p class="ph-verdict ${risky ? "bad" : "ok"}">${risky ? `${risky} thing${risky > 1 ? "s" : ""} worth a look before you share it.` : "Nothing personal found."}</p>
        ${r.facts.length ? `<dl class="ph-facts">${r.facts.map(([l, v, w, n]) => `<div${w ? ' class="w"' : ""}><dt>${esc(l)}</dt><dd>${esc(v)}${n ? `<small>${esc(n)}</small>` : ""}</dd></div>`).join("")}</dl>` : ""}
        ${r.warnings.length ? `<ul class="dc-warn">${r.warnings.map(w => `<li>${esc(w)}</li>`).join("")}</ul>` : ""}
        ${r.clean ? `<div class="btn-row"><button class="btn small" type="button">Download clean copy</button></div>` : ""}
        ${r.cleanNote ? `<p class="muted ph-more">${r.cleanNote}</p>` : ""}`;
      const b = info.querySelector("button");
      if (b) b.addEventListener("click", async () => {
        b.disabled = true; b.textContent = "Cleaning…";
        try {
          const blob = await r.clean();
          const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
          a.download = file.name.replace(/(\.[^.]+)$/, "-clean$1");
          document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 3000);
          b.textContent = "Downloaded ✓";
        } catch (e) { b.textContent = "Could not clean it"; }
      });
    } catch (e) {
      info.innerHTML = `<p class="ph-name"><b>${esc(file.name)}</b></p><p class="ph-verdict bad">${esc(e && e.message || "Could not read this file.")}</p>`;
    }
  }

  input.addEventListener("change", () => { [...input.files].forEach(handle); input.value = ""; });
  ["dragenter", "dragover"].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add("over"); }));
  ["dragleave", "drop"].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove("over"); }));
  drop.addEventListener("drop", e => { [...(e.dataTransfer && e.dataTransfer.files || [])].forEach(handle); });
})();
