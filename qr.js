/* QR code maker: a link, Wi-Fi, a Bitcoin or Monero address, or a contact, made in the browser.
   What you type is exactly what goes into the code, shown under it. Nothing is sent anywhere.
   The encoding is done by qrcode-generator (vendor/qrcode.js, MIT, Kazuhiko Arase). */
(function () {
  const root = document.getElementById("qr"); if (!root || !window.qrcode) return;
  qrcode.stringToBytes = qrcode.stringToBytesFuncs["UTF-8"];
  const f = document.getElementById("qr-form"), cv = document.getElementById("qr-canvas"), raw = document.getElementById("qr-raw"), meta = document.getElementById("qr-meta");
  const cs = () => document.documentElement.lang === "cs", L = (en, c) => cs() ? c : en;
  let kind = "text", code = null;
  // Wi-Fi and contact codes escape these characters with a backslash
  const esc = s => String(s).replace(/([\;,:"])/g, "\\$1");
  const num = s => String(s).trim().replace(",", ".");
  function payload(v) {
    if (kind === "wifi") return v.ssid.trim() ? `WIFI:T:${v.sec};S:${esc(v.ssid.trim())};${v.sec === "nopass" ? "" : `P:${esc(v.wpass)};`}${v.hidden ? "H:true;" : ""};` : "";
    if (kind === "btc") { if (!v.btc.trim()) return ""; const q = [v.btcamt.trim() && "amount=" + num(v.btcamt), v.btclabel.trim() && "label=" + encodeURIComponent(v.btclabel.trim())].filter(Boolean); return "bitcoin:" + v.btc.trim() + (q.length ? "?" + q.join("&") : ""); }
    if (kind === "xmr") { if (!v.xmr.trim()) return ""; const q = [v.xmramt.trim() && "tx_amount=" + num(v.xmramt), v.xmrdesc.trim() && "tx_description=" + encodeURIComponent(v.xmrdesc.trim())].filter(Boolean); return "monero:" + v.xmr.trim() + (q.length ? "?" + q.join("&") : ""); }
    if (kind === "card") { const p = [v.cname.trim() && "N:" + esc(v.cname.trim()), v.ctel.trim() && "TEL:" + esc(v.ctel.trim()), v.cmail.trim() && "EMAIL:" + esc(v.cmail.trim()), v.curl.trim() && "URL:" + esc(v.curl.trim())].filter(Boolean); return p.length ? "MECARD:" + p.join(";") + ";;" : ""; }
    return v.text;
  }
  function draw() {
    const v = Object.fromEntries(new FormData(f)); v.hidden = f.hidden.checked;
    const text = payload(v);
    raw.textContent = text || L("(nothing yet)", "(zatím nic)");
    const g = cv.getContext("2d");
    if (!text) { code = null; g.fillStyle = "#0b0b0b"; g.fillRect(0, 0, cv.width, cv.height); meta.textContent = L("Fill in the left side.", "Vyplň levou stranu."); return; }
    try { code = qrcode(0, v.ec); code.addData(text); code.make(); }
    catch (e) { code = null; meta.textContent = L("That's too much for one QR code. Make it shorter.", "Na jeden QR kód je to moc. Zkrať to."); return; }
    const n = code.getModuleCount(), q = 4, cell = Math.floor(cv.width / (n + q * 2)), off = Math.floor((cv.width - cell * n) / 2);
    g.fillStyle = "#fff"; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = "#000";
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (code.isDark(r, c)) g.fillRect(off + c * cell, off + r * cell, cell, cell);
    meta.textContent = L(`${n} × ${n} squares · ${new TextEncoder().encode(text).length} bytes`, `${n} × ${n} čtverečků · ${new TextEncoder().encode(text).length} bajtů`);
  }
  root.querySelectorAll("[data-k]").forEach(b => b.addEventListener("click", () => {
    kind = b.dataset.k;
    root.querySelectorAll("[data-k]").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
    f.querySelectorAll("[data-p]").forEach(p => p.hidden = p.dataset.p !== kind);
    draw();
  }));
  f.addEventListener("input", draw); f.addEventListener("change", draw); f.addEventListener("submit", e => e.preventDefault());
  const save = (blob, name) => { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 3000); };
  document.getElementById("qr-png").addEventListener("click", () => {
    if (!code) return;
    const n = code.getModuleCount(), q = 4, cell = Math.max(8, Math.ceil(1024 / (n + q * 2))), size = cell * (n + q * 2), c = document.createElement("canvas");
    c.width = c.height = size; const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, size, size); g.fillStyle = "#000";
    for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (code.isDark(r, k)) g.fillRect((k + q) * cell, (r + q) * cell, cell, cell);
    c.toBlob(b => save(b, "qr-code.png"));
  });
  document.getElementById("qr-svg").addEventListener("click", () => {
    if (!code) return;
    const n = code.getModuleCount(), q = 4, s = n + q * 2; let d = "";
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (code.isDark(r, c)) d += `M${c + q} ${r + q}h1v1h-1z`;
    save(new Blob([`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${s} ${s}" shape-rendering="crispEdges"><rect width="${s}" height="${s}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`], { type: "image/svg+xml" }), "qr-code.svg");
  });
  draw();
  addEventListener("qr:i18n", draw);
})();
