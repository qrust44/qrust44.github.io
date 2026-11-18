/* Photo check + What every site sees.
   Everything runs locally. No network requests, nothing stored. */
(function () {
  const T = s => (window.qrT ? qrT(s) : s);
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

  /* =====================================================================
     PHOTO CHECK
     ===================================================================== */
  const input = document.getElementById("ph-input");
  const drop = document.getElementById("ph-drop");
  const list = document.getElementById("ph-list");

  /* ---------- TIFF / EXIF reader ---------- */
  const TYPE_SIZE = [0, 1, 1, 2, 4, 8, 1, 1, 2, 4, 8, 4, 8];

  function readTiff(bytes, start) {
    const dv = new DataView(bytes.buffer, bytes.byteOffset + start, bytes.length - start);
    const le = dv.getUint16(0) === 0x4949;
    const u16 = o => dv.getUint16(o, le), u32 = o => dv.getUint32(o, le), i32 = o => dv.getInt32(o, le);
    if (u16(2) !== 42) throw new Error("not tiff");

    function ifd(off, seen) {
      const out = {};
      if (!off || off + 2 > dv.byteLength || seen.has(off)) return out;
      seen.add(off);
      const n = u16(off);
      for (let i = 0; i < n && i < 1000; i++) {
        const e = off + 2 + i * 12;
        if (e + 12 > dv.byteLength) break;
        const tag = u16(e), type = u16(e + 2), count = u32(e + 4);
        const size = (TYPE_SIZE[type] || 1) * count;
        const vo = size <= 4 ? e + 8 : u32(e + 8);
        if (vo + size > dv.byteLength) { out[tag] = null; continue; }
        let v;
        try {
          if (type === 2) {
            let str = ""; for (let k = 0; k < count; k++) { const c = dv.getUint8(vo + k); if (!c) break; str += String.fromCharCode(c); }
            v = str.trim();
          } else if (type === 3) { v = []; for (let k = 0; k < Math.min(count, 64); k++) v.push(u16(vo + k * 2)); }
          else if (type === 4) { v = []; for (let k = 0; k < Math.min(count, 64); k++) v.push(u32(vo + k * 4)); }
          else if (type === 9) { v = []; for (let k = 0; k < Math.min(count, 64); k++) v.push(i32(vo + k * 4)); }
          else if (type === 5 || type === 10) {
            v = []; for (let k = 0; k < Math.min(count, 16); k++) {
              const a = type === 5 ? u32(vo + k * 8) : i32(vo + k * 8), b = type === 5 ? u32(vo + k * 8 + 4) : i32(vo + k * 8 + 4);
              v.push(b ? a / b : 0);
            }
          } else if (type === 1 || type === 7) { v = []; for (let k = 0; k < Math.min(count, 64); k++) v.push(dv.getUint8(vo + k)); }
          else v = null;
        } catch (err) { v = null; }
        out[tag] = v;
      }
      return out;
    }
    const seen = new Set();
    const ifd0 = ifd(u32(4), seen);
    const exif = ifd0[0x8769] ? ifd(ifd0[0x8769][0], seen) : {};
    const gps = ifd0[0x8825] ? ifd(ifd0[0x8825][0], seen) : {};
    return { ifd0, exif, gps };
  }

  function first(v) { return Array.isArray(v) ? v[0] : v; }
  function dms(v, ref) {
    if (!Array.isArray(v) || v.length < 3) return null;
    let d = v[0] + v[1] / 60 + v[2] / 3600;
    if (ref === "S" || ref === "W") d = -d;
    return isFinite(d) ? d : null;
  }

  /* Turn parsed EXIF into human findings. */
  function summarise(t) {
    const f = [];
    const { ifd0, exif, gps } = t;
    const lat = dms(gps[2], gps[1]), lon = dms(gps[4], gps[3]);
    if (lat !== null && lon !== null && !(lat === 0 && lon === 0)) {
      let txt = `${Math.abs(lat).toFixed(5)}° ${lat < 0 ? "S" : "N"}, ${Math.abs(lon).toFixed(5)}° ${lon < 0 ? "W" : "E"}`;
      const alt = first(gps[6]);
      if (typeof alt === "number" && alt) txt += ` · ${Math.round(first(gps[5]) === 1 ? -alt : alt)} m above sea level`;
      f.push({ k: "Location", v: txt, warn: true, hint: "Precise to a few metres. Anyone who gets the file can see where it was taken." });
    }
    const when = exif[0x9003] || exif[0x9004] || ifd0[0x0132];
    if (when) {
      let w = String(when).replace(/^(\d{4}):(\d{2}):(\d{2})/, "$1-$2-$3");
      const tz = exif[0x9011] || exif[0x9010];
      if (tz) w += ` (UTC${tz})`;
      f.push({ k: "Taken", v: w, warn: true });
    }
    const dev = [ifd0[0x010f], ifd0[0x0110]].filter(Boolean).join(" ").replace(/^(\w+) \1 /i, "$1 ");
    if (dev) f.push({ k: "Device", v: dev, warn: true });
    const lens = exif[0xa434] || exif[0xa433];
    if (lens) f.push({ k: "Lens", v: lens });
    if (ifd0[0x0131]) f.push({ k: "Software", v: ifd0[0x0131] });
    const who = [ifd0[0x013b], exif[0xa430], ifd0[0x8298]].filter(Boolean);
    if (who.length) f.push({ k: "Name", v: who.join(" · "), warn: true, hint: "Owner, author or copyright stored in the file." });
    const serial = exif[0xa431] || exif[0xa435];
    if (serial) f.push({ k: "Serial number", v: serial, warn: true, hint: "Can link all photos taken with the same camera." });
    const total = Object.keys(ifd0).length + Object.keys(exif).length + Object.keys(gps).length;
    return { f, total, orient: first(ifd0[0x0112]) || 1 };
  }

  /* ---------- per-format: inspect + clean ---------- */
  const td = new TextDecoder("latin1");
  const ascii = (b, o, n) => td.decode(b.subarray(o, o + n));

  function jpeg(b) {
    const info = { found: [], tags: 0, extra: [], orient: 1 };
    const keep = [];
    let p = 2, sosAt = -1;
    keep.push(b.subarray(0, 2));
    while (p + 4 <= b.length) {
      if (b[p] !== 0xff) throw new Error("Unreadable JPEG");
      const m = b[p + 1];
      if (m === 0xff) { p++; continue; }
      if (m === 0xda) { sosAt = p; break; }
      if (m === 0xd8 || (m >= 0xd0 && m <= 0xd7) || m === 0x01) { keep.push(b.subarray(p, p + 2)); p += 2; continue; }
      const len = (b[p + 2] << 8) | b[p + 3];
      const seg = b.subarray(p, p + 2 + len);
      const body = b.subarray(p + 4, p + 2 + len);
      let drop = false;
      if (m === 0xe1) {
        drop = true;
        if (ascii(body, 0, 4) === "Exif") {
          try { const s = summarise(readTiff(body, 6)); info.found.push(...s.f); info.tags += s.total; info.orient = s.orient; } catch (e) { info.extra.push("EXIF block"); }
        } else if (ascii(body, 0, 28).startsWith("http://ns.adobe.com/xap")) {
          const x = ascii(body, 0, body.length);
          info.extra.push("XMP block" + (/GPSLatitude/.test(x) ? " (with location)" : ""));
          if (/GPSLatitude/.test(x) && !info.found.some(f => f.k === "Location")) info.found.push({ k: "Location", v: "stored in XMP", warn: true });
        } else info.extra.push("APP1 block");
      } else if (m === 0xed) { drop = true; info.extra.push("IPTC / Photoshop block"); }
      else if (m === 0xfe) { drop = true; info.extra.push("Text comment"); }
      else if (m === 0xe2) {
        if (ascii(body, 0, 3) === "MPF") { drop = true; info.extra.push("Extra embedded images"); }
      } else if ((m >= 0xe3 && m <= 0xec) || m === 0xef) { drop = true; info.extra.push("APP" + (m - 0xe0) + " block"); }
      if (!drop) keep.push(seg);
      p += 2 + len;
    }
    if (sosAt < 0) throw new Error("Unreadable JPEG");
    // image data up to the first End Of Image; anything after it (hidden extra images) is dropped
    let end = b.length;
    for (let i = sosAt + 2; i < b.length - 1; i++) if (b[i] === 0xff && b[i + 1] === 0xd9) { end = i + 2; break; }
    if (end < b.length - 16) info.extra.push("Data after the image");
    const parts = [keep[0]];
    if (info.orient > 1 && info.orient <= 8) parts.push(orientApp1(info.orient));
    parts.push(...keep.slice(1), b.subarray(sosAt, end));
    return { info, clean: concat(parts) };
  }

  /* Minimal EXIF with only the orientation tag, so a rotated photo stays upright. */
  function orientApp1(o) {
    return new Uint8Array([0xff, 0xe1, 0x00, 0x22, 0x45, 0x78, 0x69, 0x66, 0, 0,
      0x4d, 0x4d, 0x00, 0x2a, 0, 0, 0, 8,
      0, 1, 0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, o, 0, 0,
      0, 0, 0, 0]);
  }

  function png(b) {
    const info = { found: [], tags: 0, extra: [], orient: 1 };
    const parts = [b.subarray(0, 8)];
    let p = 8;
    const DROP = new Set(["tEXt", "zTXt", "iTXt", "eXIf", "tIME"]);
    while (p + 12 <= b.length) {
      const len = ((b[p] << 24) >>> 0) + (b[p + 1] << 16) + (b[p + 2] << 8) + b[p + 3];
      const type = ascii(b, p + 4, 4);
      const chunk = b.subarray(p, p + 12 + len);
      const data = b.subarray(p + 8, p + 8 + len);
      if (DROP.has(type)) {
        if (type === "eXIf") {
          try { const s = summarise(readTiff(data, 0)); info.found.push(...s.f); info.tags += s.total; } catch (e) { info.extra.push("EXIF block"); }
        } else if (type === "tIME") info.extra.push("Last-modified time");
        else {
          const z = data.indexOf(0), key = ascii(data, 0, z > 0 ? Math.min(z, 60) : 20);
          let val = "";
          if (type === "tEXt") val = ascii(data, z + 1, Math.min(120, len - z - 1));
          if (type === "iTXt" && data[z + 1] === 0) { // uncompressed only
            const rest = data.subarray(z + 3), q1 = rest.indexOf(0), q2 = q1 < 0 ? -1 : rest.indexOf(0, q1 + 1);
            if (q2 >= 0) val = new TextDecoder().decode(rest.subarray(q2 + 1, q2 + 121));
          }
          if (/XML:com\.adobe\.xmp/i.test(key)) info.extra.push("XMP block");
          else if (val && !/^\s*</.test(val)) info.found.push({ k: key, v: val.replace(/\s+/g, " ").slice(0, 100) });
          else info.extra.push(`Text “${key}”`);
        }
      } else parts.push(chunk);
      if (type === "IEND") break;
      p += 12 + len;
    }
    return { info, clean: concat(parts) };
  }

  function webp(b) {
    const info = { found: [], tags: 0, extra: [], orient: 1 };
    const le32 = o => (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0;
    const out = [];
    let p = 12, vp8x = -1, size = 4;
    while (p + 8 <= b.length) {
      const id = ascii(b, p, 4), len = le32(p + 4), full = 8 + len + (len & 1);
      const data = b.subarray(p + 8, p + 8 + len);
      if (id === "EXIF") {
        const off = ascii(data, 0, 4) === "Exif" ? 6 : 0;
        try { const s = summarise(readTiff(data, off)); info.found.push(...s.f); info.tags += s.total; } catch (e) { info.extra.push("EXIF block"); }
      } else if (id === "XMP ") info.extra.push("XMP block");
      else {
        const c = b.slice(p, p + full);
        if (id === "VP8X") { c[8] &= ~0x0c; vp8x = out.length; }
        out.push(c); size += c.length;
      }
      p += full;
    }
    const head = new Uint8Array(12);
    head.set(b.subarray(0, 12));
    head[4] = size & 255; head[5] = (size >> 8) & 255; head[6] = (size >> 16) & 255; head[7] = (size >>> 24) & 255;
    return { info, clean: concat([head, ...out]) };
  }

  function concat(parts) {
    const n = parts.reduce((a, p) => a + p.length, 0), o = new Uint8Array(n);
    let i = 0; parts.forEach(p => { o.set(p, i); i += p.length; });
    return o;
  }

  function kind(b) {
    if (b[0] === 0xff && b[1] === 0xd8) return "jpeg";
    if (b[0] === 0x89 && ascii(b, 1, 3) === "PNG") return "png";
    if (ascii(b, 0, 4) === "RIFF" && ascii(b, 8, 4) === "WEBP") return "webp";
    if (/ftyp(heic|heix|mif1|hevc)/.test(ascii(b, 4, 8))) return "heic";
    return null;
  }
  const fmtSize = n => n < 1024 * 1024 ? (n / 1024).toFixed(0) + " KB" : (n / 1048576).toFixed(1) + " MB";

  async function handle(file) {
    const card = document.createElement("article");
    card.className = "ph-card";
    list.prepend(card);
    let b;
    try { b = new Uint8Array(await file.arrayBuffer()); } catch (e) { card.innerHTML = `<p>${esc(file.name)}: could not read the file.</p>`; return; }
    const k = kind(b);
    if (!k || k === "heic") {
      card.innerHTML = `<div class="ph-info"><p class="ph-name">${esc(file.name)}</p><p class="muted">${k === "heic" ? "HEIC photo: most browsers cannot open it. Export it as JPEG first, then drop it here." : "Not a JPEG, PNG or WebP image."}</p></div>`;
      return;
    }
    let res;
    try { res = { jpeg, png, webp }[k](b); } catch (e) { card.innerHTML = `<div class="ph-info"><p class="ph-name">${esc(file.name)}</p><p class="muted">This file looks damaged, so it could not be checked.</p></div>`; return; }
    const { info, clean } = res;

    // verify the clean copy by reading it again
    let left = 0;
    try { left = { jpeg, png, webp }[k](clean).info; left = left.found.length + left.extra.length; } catch (e) { left = -1; }

    const url = URL.createObjectURL(new Blob([b], { type: file.type || "image/" + k }));
    const cleanUrl = URL.createObjectURL(new Blob([clean], { type: "image/" + k }));
    const base = file.name.replace(/\.[^.]+$/, "");
    const ext = (file.name.match(/\.[^.]+$/) || ["." + (k === "jpeg" ? "jpg" : k)])[0];
    const nothing = !info.found.length && !info.extra.length;
    const warn = info.found.some(f => f.warn && f.k === "Location");
    const other = info.tags - info.found.length;

    card.innerHTML = `
      <img class="ph-thumb" src="${url}" alt="">
      <div class="ph-info">
        <p class="ph-name">${esc(file.name)} <span class="muted">· ${fmtSize(b.length)}</span></p>
        <p class="ph-verdict ${nothing ? "ok" : warn ? "bad" : "meh"}">${nothing ? "✓ No hidden data found. This photo is already clean." : warn ? "! This photo reveals where it was taken." : "This photo carries hidden data."}</p>
        ${info.found.length ? `<dl class="ph-facts">${info.found.map(f => `<div${f.warn ? ' class="w"' : ""}><dt>${esc(f.k)}</dt><dd>${esc(f.v)}${f.hint ? `<small>${esc(f.hint)}</small>` : ""}</dd></div>`).join("")}</dl>` : ""}
        ${(other > 0 || info.extra.length) ? `<p class="ph-more muted">${[other > 0 ? `${other} more technical tag${other > 1 ? "s" : ""}` : "", ...info.extra].filter(Boolean).map(esc).join(" · ")}</p>` : ""}
        ${nothing ? "" : `<div class="btn-row"><a class="btn small" href="${cleanUrl}" download="${esc(base)}-clean${esc(ext)}">Download clean copy</a></div>
        <p class="ph-check muted">${left === 0 ? `Clean copy checked: nothing left${info.orient > 1 ? " except the orientation" : ""} · ${fmtSize(clean.length)}` : "Clean copy made."}</p>`}
      </div>`;
  }

  function take(files) { [...files].slice(0, 20).reverse().forEach(handle); }
  if (input) {
    input.addEventListener("change", () => { take(input.files); input.value = ""; });
    ["dragenter", "dragover"].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add("over"); }));
    ["dragleave", "drop"].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove("over"); }));
    drop.addEventListener("drop", e => e.dataTransfer && take(e.dataTransfer.files));
  }

  /* =====================================================================
     WHAT EVERY SITE SEES
     ===================================================================== */
  const fpList = document.getElementById("fp-list");
  if (!fpList) return;

  function hash(str) { // cyrb53
    let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (let i = 0; i < str.length; i++) { const c = str.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16).padStart(14, "0");
  }

  function system() {
    const ua = navigator.userAgent;
    const os = /Windows NT/.test(ua) ? "Windows" : /iPhone|iPad|iPod/.test(ua) ? "iOS" : /Mac OS X/.test(ua) ? (navigator.maxTouchPoints > 1 ? "iPadOS" : "macOS") : /Android/.test(ua) ? "Android" : /CrOS/.test(ua) ? "ChromeOS" : /Linux/.test(ua) ? "Linux" : "Unknown";
    const m = ua.match(/(Edg|OPR|Firefox|FxiOS|CriOS|Chrome|Version)\/([\d]+)/);
    let br = m ? { Edg: "Edge", OPR: "Opera", Firefox: "Firefox", FxiOS: "Firefox", CriOS: "Chrome", Chrome: "Chrome", Version: "Safari" }[m[1]] + " " + m[2] : "Unknown";
    if (navigator.brave) br = br.replace("Chrome", "Brave");
    return { os, br, ua };
  }

  function gpu() {
    try {
      const c = document.createElement("canvas");
      const gl = c.getContext("webgl") || c.getContext("experimental-webgl");
      if (!gl) return "Hidden or not available";
      const ext = gl.getExtension("WEBGL_debug_renderer_info");
      const r = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
      const v = ext ? gl.getParameter(ext.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR);
      return [v, r].filter(Boolean).join(" · ") || "Hidden";
    } catch (e) { return "Hidden or not available"; }
  }

  function canvasPrint() {
    try {
      const c = document.createElement("canvas"); c.width = 280; c.height = 60;
      const x = c.getContext("2d");
      x.textBaseline = "top"; x.font = "16px Arial"; x.fillStyle = "#f60"; x.fillRect(120, 5, 70, 22);
      x.fillStyle = "#069"; x.fillText("qRust44 fingerprint ✓ 😀", 4, 8);
      x.fillStyle = "rgba(102,204,0,.7)"; x.font = "18px Georgia"; x.fillText("Own your tools.", 8, 30);
      x.globalCompositeOperation = "multiply"; x.fillStyle = "#f0f"; x.beginPath(); x.arc(240, 30, 20, 0, 7); x.fill();
      return hash(c.toDataURL());
    } catch (e) { return "blocked"; }
  }

  const FONTS = ["Arial", "Helvetica", "Helvetica Neue", "Times New Roman", "Georgia", "Verdana", "Tahoma", "Trebuchet MS", "Courier New", "Comic Sans MS", "Impact",
    "Segoe UI", "Calibri", "Cambria", "Consolas", "Candara", "Franklin Gothic Medium", "Palatino Linotype",
    "Menlo", "Monaco", "Avenir", "Futura", "Gill Sans", "Optima", "Baskerville", "Didot", "American Typewriter", "Lucida Grande",
    "Ubuntu", "Cantarell", "DejaVu Sans", "Liberation Sans", "Noto Sans", "Fira Sans", "Roboto", "Open Sans", "Droid Sans", "Source Code Pro", "Inter", "JetBrains Mono"];
  function fonts() {
    try {
      const x = document.createElement("canvas").getContext("2d");
      const s = "mmmmmmmmmlli1WQ@#‰ 0Oo";
      const base = ["monospace", "serif", "sans-serif"].map(b => { x.font = `72px ${b}`; return x.measureText(s).width; });
      return FONTS.filter(f => ["monospace", "serif", "sans-serif"].some((b, i) => { x.font = `72px "${f}", ${b}`; return x.measureText(s).width !== base[i]; }));
    } catch (e) { return []; }
  }

  function run() {
    const s = system();
    const tz = (Intl.DateTimeFormat().resolvedOptions().timeZone) || "Unknown";
    const off = -new Date().getTimezoneOffset() / 60;
    const langs = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language]).join(", ");
    const scr = `${screen.width} × ${screen.height}, pixel ratio ${window.devicePixelRatio || 1}, ${screen.colorDepth}-bit colour`;
    const win = `${innerWidth} × ${innerHeight}`;
    const cores = navigator.hardwareConcurrency || "Hidden";
    const mem = navigator.deviceMemory ? `${navigator.deviceMemory} GB or more` : "Hidden (only some browsers tell)";
    const touch = navigator.maxTouchPoints ? `Yes, ${navigator.maxTouchPoints} touch points` : "No";
    const mq = q => window.matchMedia && matchMedia(q).matches;
    const prefs = [mq("(prefers-color-scheme: dark)") ? "dark mode" : "light mode", mq("(prefers-reduced-motion: reduce)") ? "reduced motion" : "", mq("(prefers-contrast: more)") ? "high contrast" : ""].filter(Boolean).join(", ");
    const g = gpu(), cv = canvasPrint(), fl = fonts();
    const dnt = navigator.globalPrivacyControl ? "Global Privacy Control on" : (navigator.doNotTrack === "1" ? "Do Not Track on" : "Off");

    const rows = [
      ["Browser", s.br, s.ua],
      ["System", s.os],
      ["Languages", langs],
      ["Time zone", `${tz} (UTC${off >= 0 ? "+" : ""}${off})`, "Narrows down where you are."],
      ["Screen", scr],
      ["Window", win],
      ["Processor", `${cores} cores`],
      ["Memory", mem],
      ["Touch screen", touch],
      ["Graphics", g, "Read through WebGL."],
      ["Fonts", fl.length ? `${fl.length} of ${FONTS.length} tested: ${fl.join(", ")}` : "None detected or hidden", "The mix of installed fonts is very personal."],
      ["Canvas", cv, "How your device draws a hidden test image. Tiny differences in hardware and drivers make it differ between devices."],
      ["Preferences", prefs],
      ["Privacy signal", dnt],
    ];
    fpList.innerHTML = rows.map(([k, v, h]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}${h ? `<small>${esc(h)}</small>` : ""}</dd></div>`).join("");
    // how easy you are to follow, out of five: each thing that gives a lot away, or that few people have, adds a star
    const common = ["1920×1080", "1366×768", "1536×864", "1440×900", "1280×720", "2560×1440", "390×844", "393×873", "414×896", "375×667", "360×800"];
    const stars = Math.min(5, [fl.length >= 6, !/Hidden/.test(g), cv !== "blocked", (navigator.languages || []).length > 1, !common.includes(screen.width + "×" + screen.height) || ![1, 2, 3].includes(window.devicePixelRatio || 1), dnt !== "Off"].filter(Boolean).length);
    const wb = document.getElementById("fp-wanted");
    if (wb) { wb.innerHTML = [...Array(5)].map((_, i) => `<i class="${i < stars ? "on" : ""}">★</i>`).join(""); wb.setAttribute("aria-label", T(`${stars} out of 5`)); }
    document.getElementById("fp-hash").textContent = hash([s.ua, langs, tz, scr, cores, mem, touch, g, cv, fl.join(), prefs].join("|"));
  }
  document.getElementById("fp-again").addEventListener("click", run);
  run();
})();
