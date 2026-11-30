/* ASCII art: turns a picture into text. The picture never leaves your browser. */
(function () {
  const $ = s => document.querySelector(s);
  const out = $("#as-out"); if (!out) return;
  const SETS = { classic: " .:-=+*#%@", fine: " .'`^\",:;Il!i><~+_-?][}{1)(|/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$", blocks: " ░▒▓█", binary: " 01", hash: " ·•#", dots: " ⠁⠃⠇⡇⣇⣧⣷⣿" };
  const S = { cols: 90, set: "classic", custom: "", invert: false, colour: false, contrast: 1.15, bright: 0 };
  let img = null;
  const esc = c => c === "<" ? "&lt;" : c === ">" ? "&gt;" : c === "&" ? "&amp;" : c;

  function run() {
    if (!img) return;
    const chars = S.set === "custom" ? (S.custom || " #") : SETS[S.set];
    const cols = S.cols, rows = Math.max(1, Math.round(cols * (img.naturalHeight / img.naturalWidth) * .5));
    const c = document.createElement("canvas"); c.width = cols; c.height = rows; const g = c.getContext("2d", { willReadFrequently: true });
    g.drawImage(img, 0, 0, cols, rows);
    const d = g.getImageData(0, 0, cols, rows).data;
    let txt = "", html = "";
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const i = (y * cols + x) * 4, a = d[i + 3] / 255;
        let v = (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255;
        v = v * a + (S.invert ? 1 : 0) * (1 - a);                // transparent pixels count as background
        v = Math.max(0, Math.min(1, (v - .5) * S.contrast + .5 + S.bright));
        if (S.invert) v = 1 - v;                                    // dark text on light paper: dense characters for dark pixels
        const ch = chars[Math.min(chars.length - 1, Math.floor(v * chars.length))];
        txt += ch;
        html += S.colour && ch.trim() ? `<span style="color:rgb(${d[i]},${d[i + 1]},${d[i + 2]})">${esc(ch)}</span>` : esc(ch);
      }
      txt += "\n"; html += "\n";
    }
    out.innerHTML = S.colour ? html : "";
    if (!S.colour) out.textContent = txt;
    out.dataset.txt = txt;
    out.classList.toggle("inv", S.invert);
    $("#as-meta").textContent = `${cols} × ${rows} characters`;
    fit();
  }
  function fit() { // shrink the font so the whole picture fits the box
    const w = out.parentElement.clientWidth - 24; const fs = Math.max(4, Math.min(14, w / (S.cols * .6)));
    out.style.fontSize = fs + "px"; out.style.lineHeight = (fs * 1.0) + "px";
  }
  addEventListener("resize", fit);
  function load(src) { const i = new Image(); i.onload = () => { img = i; run(); }; i.src = src; }
  function file(f) { if (!f || !/^image\//.test(f.type)) return; const r = new FileReader(); r.onload = () => load(r.result); r.readAsDataURL(f); $("#as-name").textContent = f.name; }
  $("#as-file").addEventListener("change", e => file(e.target.files[0]));
  const drop = $("#as-drop");
  ["dragenter", "dragover"].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.add("over"); }));
  ["dragleave", "drop"].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.remove("over"); }));
  drop.addEventListener("drop", e => file(e.dataTransfer.files[0]));
  addEventListener("paste", e => { const it = [...(e.clipboardData?.items || [])].find(i => i.type.startsWith("image/")); if (it) file(it.getAsFile()); });
  $("#as-cols").addEventListener("input", e => { S.cols = +e.target.value; $("#as-cols-v").textContent = S.cols; run(); });
  $("#as-contrast").addEventListener("input", e => { S.contrast = +e.target.value; run(); });
  $("#as-bright").addEventListener("input", e => { S.bright = +e.target.value; run(); });
  $("#as-inv").addEventListener("change", e => { S.invert = e.target.checked; run(); });
  $("#as-col").addEventListener("change", e => { S.colour = e.target.checked; run(); });
  $("#as-custom").addEventListener("input", e => { S.custom = e.target.value; S.set = "custom"; sync(); run(); });
  document.querySelectorAll('[data-seg="set"] button').forEach(b => b.addEventListener("click", () => { S.set = b.dataset.v; sync(); run(); }));
  function sync() { document.querySelectorAll('[data-seg="set"] button').forEach(b => b.setAttribute("aria-pressed", String(b.dataset.v === S.set))); }
  document.querySelectorAll("[data-sample]").forEach(b => b.addEventListener("click", () => { load(b.dataset.sample); $("#as-name").textContent = b.textContent.trim(); }));
  function save(name, data, type) { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([data], { type })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }
  $("#as-copy").addEventListener("click", () => { const t = out.dataset.txt || ""; (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => { $("#as-copy").textContent = "Copied"; setTimeout(() => $("#as-copy").textContent = "Copy text", 1500); }).catch(() => {}); });
  window.QRX && QRX.bar($("#as-x"), {
    id: "ascii", small: true, print: false, formats: ["txt", "html", "md"], name: "ascii-art",
    extra: {
      txt: { label: () => (document.documentElement.lang === "cs" ? "Prostý text (.txt)" : "Plain text (.txt)"), make: async () => ({ blob: new Blob([out.dataset.txt || ""], { type: "text/plain;charset=utf-8" }), ext: "txt" }) },
      html: { label: () => (document.documentElement.lang === "cs" ? "Webová stránka (.html)" : "Web page (.html)"), make: async () => ({ blob: new Blob([`<!doctype html><meta charset="utf-8"><title>ASCII art</title><body style="margin:0;background:${S.invert ? "#f1efe8" : "#0b0b0b"}"><pre style="font:10px/10px monospace;color:${S.invert ? "#111" : "#f1efe8"};margin:16px">${S.colour ? out.innerHTML : (out.dataset.txt || "").replace(/[<>&]/g, esc)}</pre>`], { type: "text/html" }), ext: "html" }) },
      md: { label: () => "Markdown (.md)", make: async () => ({ blob: new Blob(["```\n" + (out.dataset.txt || "") + "\n```\n"], { type: "text/markdown" }), ext: "md" }) },
    },
  });
  sync(); load("assets/lab/avatars/cross/01-black-white.png");
})();
