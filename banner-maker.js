/* Banner maker: headers for X, Nostr and YouTube, drawn on a canvas in your browser. */
(function () {
  const $ = s => document.querySelector(s);
  const cv = $("#bn-cv"); if (!cv) return;

  const SIZES = { x: [1500, 500], yt: [2560, 1440], phone: [1440, 3200], desk: [3840, 2160] };
  const NAMES = { x: "banner-x-nostr-1500x500", yt: "banner-youtube-2560x1440", phone: "wallpaper-phone-1440x3200", desk: "wallpaper-desktop-3840x2160" };
  const WALL = cv.dataset.mode === "wallpaper", KEY = WALL ? "qr:wallpaper" : "qr:banner";
  const S = { fmt: WALL ? "phone" : "x", bg: "aurora", c1: "#5b1fa6", c2: "#0f6b5a", c3: "#0b0b10", layout: "trio", text: "Peace, love, anarchy.", tc: "#f1efe8",
    sym: { peace: true, heart: true, anarchy: true }, size: 100, box: false, safe: true, seed: 44, grain: 5, mark: "trio", own: false, tint: true };
  try { Object.assign(S, JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) {}
  if (!Array.isArray(S.els)) S.els = [];
  if (!SIZES[S.fmt] || (WALL !== ['phone', 'desk'].includes(S.fmt))) S.fmt = WALL ? "phone" : "x";
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ ...S, els: S.els.filter(e => e.t !== "img") })); } catch (e) {} };
  let bgImg = null, sel = -1;   // your own background picture lives only in memory, it is never stored

  /* ---------- the three symbols, cut out of my trio image ---------- */
  const SYM = {};
  const trio = new Image(); trio.src = "assets/ui/trio.png";
  trio.onload = () => {
    const c = document.createElement("canvas"); c.width = 171; c.height = 54; const g = c.getContext("2d"); g.drawImage(trio, 0, 0);
    const d = g.getImageData(0, 0, 171, 54).data;
    [["peace", 0, 15], ["heart", 20, 34], ["anarchy", 40, 57]].forEach(([k, a, b]) => {
      const w = b - a, s = document.createElement("canvas"); s.width = w; s.height = 18; const sg = s.getContext("2d"), id = sg.createImageData(w, 18);
      for (let y = 0; y < 18; y++) for (let x = 0; x < w; x++) { const i = ((y * 3 + 1) * 171 + (a + x) * 3 + 1) * 4, o = (y * w + x) * 4; for (let k2 = 0; k2 < 4; k2++) id.data[o + k2] = d[i + k2]; }
      sg.putImageData(id, 0, 0); SYM[k] = s;
    });
    draw();
  };

  /* ---------- the big marks for a lock screen: assets/ui/marks.png, one pixel per cell (tools/wallpapers/marks.py) ---------- */
  // [x in the sheet, width, height, x inside the trio]; the heart sits one cell right so the gaps on both sides match
  const MK = { peace: [0, 22, 27, 0], heart: [23, 22, 27, 35], anarchy: [46, 23, 27, 70], star: [70, 79, 118, 0] };
  const OWN = { peace: "#3cd7ff", heart: "#ff4d6d", anarchy: "#ffd23f" };   // the trio's own colours
  const LOCK_Y = 1250 / 2532;   // the middle of the marks: under the clock and the widgets, above the music player
  const marks = new Image(); marks.src = "assets/ui/marks.png"; marks.onload = () => draw();
  function mark(g, k, x, y, u, col) {
    if (!marks.complete || !marks.naturalWidth) return;
    const [sx, w, h] = MK[k], c = document.createElement("canvas"); c.width = w; c.height = h;
    const cg = c.getContext("2d"); cg.drawImage(marks, sx, 0, w, h, 0, 0, w, h); cg.globalCompositeOperation = "source-in"; cg.fillStyle = col; cg.fillRect(0, 0, w, h);
    g.imageSmoothingEnabled = false; g.drawImage(c, Math.round(x), Math.round(y), w * u, h * u);
  }
  const lockY = (fmt, H) => Math.round(H * (fmt === "phone" ? LOCK_Y : .5));
  function lock(g, fmt, W, H) {
    const cy = lockY(fmt, H), base = Math.min(W, H * .45);
    if (S.mark === "star") { const u = Math.max(1, Math.round(base * 7 / 1440)); mark(g, "star", W / 2 - Math.floor(79 * u / 2), cy - Math.floor(118 * u / 2), u, S.tc); return; }
    const u = Math.max(1, Math.round(base * 11 / 1440)), ox = Math.round(W / 2 - 46 * u), y = cy - Math.floor(27 * u / 2);
    ["peace", "heart", "anarchy"].filter(k => S.sym[k]).forEach(k => mark(g, k, ox + MK[k][3] * u, y, u, S.own ? OWN[k] : S.tc));
  }

  /* ---------- noise and dithering ---------- */
  const B8 = [[0, 32, 8, 40, 2, 34, 10, 42], [48, 16, 56, 24, 50, 18, 58, 26], [12, 44, 4, 36, 14, 46, 6, 38], [60, 28, 52, 20, 62, 30, 54, 22], [3, 35, 11, 43, 1, 33, 9, 41], [51, 19, 59, 27, 49, 17, 57, 25], [15, 47, 7, 39, 13, 45, 5, 37], [63, 31, 55, 23, 61, 29, 53, 21]];
  const th = (x, y) => (B8[y & 7][x & 7] + .5) / 64;
  function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) ^ Math.imul(s ^ (s >>> 13), 3266489917)) >>> 0) / 4294967296; }
  function noise2(seed) {
    const r = rng(seed), P = new Float32Array(256 * 256); for (let i = 0; i < P.length; i++) P[i] = r();
    const v = (x, y) => P[((y & 255) << 8) | (x & 255)], sm = t => t * t * (3 - 2 * t);
    const n = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = sm(x - xi), yf = sm(y - yi);
      const a = v(xi, yi), b = v(xi + 1, yi), c = v(xi, yi + 1), d = v(xi + 1, yi + 1); return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf; };
    return (x, y) => (n(x, y) * .6 + n(x * 2.1, y * 2.1) * .3 + n(x * 4.3, y * 4.3) * .1);
  }
  const hex = c => { c = c.replace("#", ""); return [0, 2, 4].map(i => parseInt(c.slice(i, i + 2), 16)); };

  /* each background fills a small w × h buffer with colour indices, then gets scaled up */
  const BG = {
    solid: (w, h, set) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) set(x, y, 2); },
    gradient: (w, h, set) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const t = (x / w * .7 + y / h * .3); set(x, y, t > th(x, y) ? 1 : 0); } },
    aurora: (w, h, set) => { const n = noise2(S.seed); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const v = n(x / 34, y / 22 + Math.sin(x / 40) * .6), t = (v - .32) * 2.4;
      set(x, y, t > .55 + th(x, y) * .4 ? 0 : t > .2 + th(x, y) * .35 ? 1 : 2); } },
    plasma: (w, h, set) => { const r = rng(S.seed)() * 9; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const v = (Math.sin(x / 17 + r) + Math.sin(y / 11 - r) + Math.sin((x + y) / 23) + Math.sin(Math.hypot(x - w / 2, y - h / 2) / 13)) / 8 + .5;
      set(x, y, v + (th(x, y) - .5) * .25 > .62 ? 0 : v + (th(x, y) - .5) * .25 > .42 ? 1 : 2); } },
    stars: (w, h, set) => { const r = rng(S.seed); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const d = Math.hypot((x - w / 2) / w, (y - h / 2) / h * .6); set(x, y, (1 - d * 2.2) * .6 > th(x, y) ? 1 : 2); }
      for (let i = 0; i < w * h / 90; i++) set(Math.floor(r() * w), Math.floor(r() * h), r() < .15 ? 0 : 3); },
    sunset: (w, h, set) => { const hz = Math.floor(h * .62);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        if (y < hz) { const t = y / hz; set(x, y, t * .9 > th(x, y) ? 1 : 2);
          const sx = w / 2, sy = hz - h * .04, R = h * .28; if (Math.hypot(x - sx, y - sy) < R && y < hz) { const k = (y - (sy - R)) / (R * 1.2); if (!(k > .45 && (y % 6) < 1 + k * 3)) set(x, y, 0); } }
        else { const t = (y - hz) / (h - hz); set(x, y, 2);
          if ((y - hz) > 0 && Math.abs(((y - hz) ** 1.6) % (8 + t * 12)) < 1.4) set(x, y, 1);
          const fx = (x - w / 2) / Math.max(1, (y - hz)); if (Math.abs((fx * 24) % 4) < .35 * (1 + t)) set(x, y, 1); } } },
    waves: (w, h, set) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) set(x, y, 2);
      for (let k = -8; k < h + 8; k += 7) for (let x = 0; x < w; x++) { const y = Math.round(k + Math.sin(x / 26 + k / 9) * 4 + Math.sin(x / 9 + k) * 1.2); if (y >= 0 && y < h) set(x, y, (k / 7) % 3 === 0 ? 0 : 1); } },
    topo: (w, h, set) => { const n = noise2(S.seed); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const v = n(x / 40, y / 40) * 18, f = v - Math.floor(v); set(x, y, f < .09 ? (Math.floor(v) % 4 === 0 ? 0 : 1) : 2); } },
    onebit: (w, h, set) => { const n = noise2(S.seed); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) set(x, y, n(x / 30, y / 30) * 1.2 - .1 > th(x, y) ? 0 : 2); },
    grid: (w, h, set) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) set(x, y, (x % 12 === 0 || y % 12 === 0) ? 1 : 2); },
    // the blueprint banner's paper: a thin line every 9 cells, a strong one every 45, crossing where the lock screen's marks sit
    blueprint: (w, h, set) => { const cx = Math.floor(w / 2), cy = Math.floor(lockY(S.fmt, h * S.grain) / S.grain);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const dx = ((x - cx) % 45 + 45) % 45, dy = ((y - cy) % 45 + 45) % 45; set(x, y, !dx || !dy ? 0 : dx % 9 === 0 || dy % 9 === 0 ? 1 : 2); } },
    // the six stripes of the pride flag (its own colours, whatever the colour pickers say)
    pride: (w, h, set) => { const P = [[228, 3, 3], [255, 140, 0], [255, 237, 0], [0, 128, 38], [0, 77, 255], [117, 7, 135]];
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) set(x, y, P[Math.min(5, Math.floor(y * 6 / h))]); },
  };
  const PRESET = {
    aurora: ["#7b4dff", "#13c49a", "#07080d"], plasma: ["#a03cff", "#1d8f6a", "#0b0b14"], stars: ["#ffd23f", "#1a2a66", "#04050a"], sunset: ["#ffb347", "#c2368f", "#140a2a"],
    waves: ["#3cd7ff", "#2a3f6b", "#070b14"], topo: ["#3dff6e", "#13552a", "#03100a"], onebit: ["#e8e8e8", "#777777", "#0a0a0a"], gradient: ["#3b1468", "#120a24", "#0b0b10"],
    solid: ["#ffd23f", "#111213", "#111213"], grid: ["#ffd23f", "#2a2416", "#0e0c08"], blueprint: ["#2a5ca8", "#1c4a92", "#123a7a"], pride: ["#e40303", "#004dff", "#0c0b10"],
  };

  /* ---------- drawing ---------- */
  function background(g, W, H) {
    if (S.bg === "photo") { g.fillStyle = S.c3; g.fillRect(0, 0, W, H); if (bgImg) { const k = Math.max(W / bgImg.width, H / bgImg.height), w = bgImg.width * k, h = bgImg.height * k; g.imageSmoothingEnabled = true; g.drawImage(bgImg, (W - w) / 2, (H - h) / 2, w, h); } return; }
    const p = S.grain, w = Math.ceil(W / p), h = Math.ceil(H / p);
    const buf = document.createElement("canvas"); buf.width = w; buf.height = h; const bg = buf.getContext("2d"), id = bg.createImageData(w, h);
    const pal = [hex(S.c1), hex(S.c2), hex(S.c3), [255, 255, 255]];
    const set = (x, y, i) => { if (x < 0 || y < 0 || x >= w || y >= h) return; const o = (y * w + x) * 4, c = Array.isArray(i) ? i : pal[i]; id.data[o] = c[0]; id.data[o + 1] = c[1]; id.data[o + 2] = c[2]; id.data[o + 3] = 255; };
    (BG[S.bg] || BG.solid)(w, h, set);
    bg.putImageData(id, 0, 0); g.imageSmoothingEnabled = false; g.drawImage(buf, 0, 0, w * p, h * p);
  }
  function sym(g, k, x, y, s) { if (SYM[k]) { g.imageSmoothingEnabled = false; g.drawImage(SYM[k], Math.round(x), Math.round(y), SYM[k].width * s, 18 * s); } }
  const on = () => ["peace", "heart", "anarchy"].filter(k => S.sym[k]);
  function content(g, cx, cy, boxW, boxH) {
    const u = Math.max(2, Math.round(Math.min(boxW / 1500, boxH / 500) * 6 * S.size / 100)); // symbol pixel size
    const fs = u * 9, font = `500 ${fs}px "Pixelify Sans Variable", "Pixelify Sans", monospace`;
    g.font = font; g.textBaseline = "middle"; g.fillStyle = S.tc; g.textAlign = "center";
    const syms = on(), gap = u * 8;
    const panel = (w, h) => { if (!S.box) return; g.save(); g.fillStyle = S.layout === "sticker" ? S.tc : "rgba(8,8,10,.86)"; const pad = u * 6; g.fillRect(Math.round(cx - w / 2 - pad), Math.round(cy - h / 2 - pad), Math.round(w + pad * 2), Math.round(h + pad * 2)); g.restore(); };
    if (S.layout === "trio" || S.layout === "symbols") {
      const sw = syms.reduce((a, k) => a + SYM[k]?.width * u || 0, 0) + gap * Math.max(0, syms.length - 1);
      const tw = S.layout === "trio" && S.text ? g.measureText(S.text).width : 0, totalH = 18 * u + (tw ? u * 6 + fs : 0);
      panel(Math.max(sw, tw), totalH);
      let x = cx - sw / 2; const y = cy - totalH / 2;
      syms.forEach(k => { sym(g, k, x, y, u); x += (SYM[k]?.width || 0) * u + gap; });
      if (tw) { g.fillStyle = S.tc; g.fillText(S.text, cx, y + 18 * u + u * 6 + fs / 2); }
    } else if (S.layout === "inline") {
      const words = S.text.split(/\s+/).filter(Boolean), parts = []; words.forEach((wd, i) => { parts.push(["t", wd]); if (syms[i]) parts.push(["s", syms[i]]); });
      const s2 = Math.max(1, Math.round(u * .6)), sp = u * 3;
      const width = parts.reduce((a, [t, v]) => a + (t === "t" ? g.measureText(v).width : (SYM[v]?.width || 0) * s2) + sp, -sp);
      panel(width, 18 * s2); let x = cx - width / 2; g.textAlign = "left";
      parts.forEach(([t, v]) => { if (t === "t") { g.fillStyle = S.tc; g.fillText(v, x, cy); x += g.measureText(v).width + sp; } else { sym(g, v, x, cy - 9 * s2, s2); x += (SYM[v]?.width || 0) * s2 + sp; } });
    } else if (S.layout === "stack") {
      const words = S.text.replace(/[.,!]/g, "").split(/\s+/).filter(Boolean).slice(0, 4).map(w => w.toUpperCase()), lh = fs * 1.25;
      g.font = `700 ${fs}px "Pixelify Sans Variable", "Pixelify Sans", monospace`; g.textAlign = "left";
      const widths = words.map(w => g.measureText(w).width), maxW = Math.max(...widths) + u * 4 + 18 * u * .8, totalH = lh * words.length;
      panel(maxW, totalH); const colours = [S.tc, S.c1, S.c2, S.tc];
      words.forEach((w, i) => { const y = cy - totalH / 2 + lh * i + lh / 2, x = cx - maxW / 2; g.fillStyle = colours[i] || S.tc; g.fillText(w, x, y); if (syms[i]) sym(g, syms[i], x + widths[i] + u * 4, y - 9 * u * .8, Math.max(1, Math.round(u * .8))); });
    } else if (S.layout === "sticker") {
      const s2 = Math.max(1, Math.round(u * .8)), k = syms[syms.length - 1] || null, tw = g.measureText(S.text).width, w = tw + (k ? (SYM[k].width * s2 + u * 4) : 0);
      g.save(); g.fillStyle = S.c1; const pad = u * 5; g.fillRect(Math.round(cx - w / 2 - pad), Math.round(cy - 9 * s2 - pad), Math.round(w + pad * 2), Math.round(18 * s2 + pad * 2)); g.restore();
      let x = cx - w / 2; if (k) { const c = document.createElement("canvas"); c.width = SYM[k].width; c.height = 18; const cg = c.getContext("2d"); cg.drawImage(SYM[k], 0, 0); cg.globalCompositeOperation = "source-in"; cg.fillStyle = S.c3; cg.fillRect(0, 0, c.width, 18); g.imageSmoothingEnabled = false; g.drawImage(c, x, cy - 9 * s2, c.width * s2, 18 * s2); x += SYM[k].width * s2 + u * 4; }
      g.textAlign = "left"; g.fillStyle = S.c3; g.fillText(S.text, x, cy);
    } else if (S.layout === "text") { panel(g.measureText(S.text).width, fs); g.fillStyle = S.tc; g.fillText(S.text, cx, cy); }
  }
  /* free layout: your own texts, symbols and pictures, placed anywhere. Positions are kept relative
     to a box (the whole banner for X, the always-visible strip for YouTube), so both sizes match. */
  // the area where text and symbols go: YouTube's always-visible strip, the middle of a phone screen (below the clock), the centre of a desktop
  const boxOf = fmt => { const [W, H] = SIZES[fmt]; return fmt === "yt" ? [(W - 1546) / 2, (H - 423) / 2, 1546, 423] : fmt === "phone" ? [W * .06, H * .4, W * .88, H * .24] : fmt === "desk" ? [W * .2, H * .3, W * .6, H * .4] : [W * .05, H * .1, W * .9, H * .8]; };
  const CAT = new Image(); CAT.src = "assets/cat/head.png";
  function free(g, fmt, mark) {
    const [bx, by, bw, bh] = boxOf(fmt);
    S.els.forEach((e, i) => {
      const x = bx + e.x * bw, y = by + e.y * bh, sz = e.s * bh;
      let w = 0, h = 0;
      g.save();
      if (e.t === "text") {
        g.font = `${e.b ? 700 : 500} ${Math.round(sz)}px ${e.f === "mono" ? "ui-monospace, Menlo, monospace" : '"Pixelify Sans Variable", "Pixelify Sans", monospace'}`;
        g.textAlign = "center"; g.textBaseline = "middle"; w = g.measureText(e.text || " ").width; h = sz * 1.1;
        if (e.box) { g.fillStyle = e.bc || "#111213"; const p = sz * .35; g.fillRect(x - w / 2 - p, y - h / 2 - p * .6, w + p * 2, h + p * 1.2); }
        g.fillStyle = e.c; g.fillText(e.text, x, y);
      } else {
        const src = e.t === "sym" ? SYM[e.k] : e.t === "cat" ? CAT : e.img; if (src && (src.width || src.naturalWidth)) {
          const iw = src.width || src.naturalWidth, ih = src.height || src.naturalHeight; h = sz; w = iw * (sz / ih);
          g.imageSmoothingEnabled = e.t === "img"; g.drawImage(src, Math.round(x - w / 2), Math.round(y - h / 2), Math.round(w), Math.round(h));
        }
      }
      g.restore();
      if (mark) { e._bb = [x - w / 2, y - h / 2, w, h]; if (i === sel) { g.save(); g.strokeStyle = "#ff5fa2"; g.lineWidth = 3; g.setLineDash([10, 8]); g.strokeRect(x - w / 2 - 8, y - h / 2 - 8, w + 16, h + 16); g.restore(); } }
    });
  }
  function paint(g, fmt, mark) {
    const [W, H] = SIZES[fmt]; g.clearRect(0, 0, W, H); background(g, W, H);
    if (S.layout === "free") free(g, fmt, mark);
    else if (S.layout === "lock") lock(g, fmt, W, H);
    else { const [bx, by, bw, bh] = boxOf(fmt); content(g, bx + bw / 2, by + bh / 2, bw, bh); }
  }
  const ctx = cv.getContext("2d");
  function draw() {
    const [W, H] = SIZES[S.fmt]; cv.width = W; cv.height = H; paint(ctx, S.fmt, true); edPanel();
    if (S.fmt === "yt" && S.safe) { ctx.strokeStyle = "rgba(255,255,255,.55)"; ctx.setLineDash([12, 10]); ctx.lineWidth = 3; ctx.strokeRect((W - 1546) / 2, (H - 423) / 2, 1546, 423); ctx.setLineDash([]); }
    save();
  }

  /* ---------- controls ---------- */
  function sync() {
    document.querySelectorAll("[data-seg]").forEach(sg => { const k = sg.dataset.seg; sg.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.v === String(S[k])))); });
    ["c1", "c2", "c3", "tc"].forEach(k => { $("#bn-" + k).value = S[k]; });
    $("#bn-text").value = S.text; $("#bn-size").value = S.size; $("#bn-grain").value = S.grain; $("#bn-box").checked = S.box; $("#bn-safe").checked = S.safe;
    ["peace", "heart", "anarchy"].forEach(k => { $("#bn-s-" + k).checked = !!S.sym[k]; });
    $("#bn-safe").closest("label").hidden = S.fmt !== "yt";
    cv.classList.toggle("free", S.layout === "free");
    const lk = $("#bn-lock"); if (lk) { lk.hidden = S.layout !== "lock"; $("#bn-own").checked = S.own; }
    const tn = $("#bn-tint"); if (tn) tn.checked = S.tint;
  }
  document.querySelectorAll("[data-seg]").forEach(sg => sg.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return; const k = sg.dataset.seg; S[k] = b.dataset.v;
    if (k === "bg" && PRESET[S.bg]) [S.c1, S.c2, S.c3] = PRESET[S.bg];
    if (k === "bg" && S.bg === "blueprint") { S.grain = 4; S.tc = "#e8f0ff"; }
    if (k === "bg" && S.bg === "pride") S.tc = "#0c0b10";
    if (k === "layout" && S.layout === "free") toFree();
    sync(); draw();
  }));
  ["c1", "c2", "c3", "tc"].forEach(k => $("#bn-" + k).addEventListener("input", e => { S[k] = e.target.value; draw(); }));
  $("#bn-text").addEventListener("input", e => { S.text = e.target.value; draw(); });
  $("#bn-size").addEventListener("input", e => { S.size = +e.target.value; draw(); });
  $("#bn-grain").addEventListener("input", e => { S.grain = +e.target.value; draw(); });
  $("#bn-box").addEventListener("change", e => { S.box = e.target.checked; draw(); });
  $("#bn-safe").addEventListener("change", e => { S.safe = e.target.checked; draw(); });
  if ($("#bn-own")) $("#bn-own").addEventListener("change", e => { S.own = e.target.checked; draw(); });
  if ($("#bn-tint")) $("#bn-tint").addEventListener("change", e => { S.tint = e.target.checked; save(); });
  ["peace", "heart", "anarchy"].forEach(k => $("#bn-s-" + k).addEventListener("change", e => { S.sym[k] = e.target.checked; draw(); }));
  /* ---------- free layout: add, pick, drag, edit ---------- */
  const ed = $("#bn-ed");
  function toFree() { // start the free layout from what's on the banner now
    if (S.els.length) return;
    const on2 = on();
    S.els = on2.map((k, i) => ({ t: "sym", k, x: .5 + (i - (on2.length - 1) / 2) * .13, y: .36, s: .3 }));
    if (S.text) S.els.push({ t: "text", text: S.text, x: .5, y: .72, s: .16, c: S.tc });
  }
  function add(e) { if (S.layout !== "free") { S.layout = "free"; toFree(); } S.els.push(Object.assign({ x: .5, y: .5, s: .25 }, e)); sel = S.els.length - 1; sync(); draw(); }
  document.querySelectorAll("[data-add]").forEach(b => b.addEventListener("click", () => {
    const k = b.dataset.add;
    if (k === "text") add({ t: "text", text: "Your text", c: "#f1efe8", s: .16 });
    else if (k === "cat") add({ t: "cat", s: .35 });
    else add({ t: "sym", k, s: .3 });
  }));
  function pickFile(cb) { const i = document.createElement("input"); i.type = "file"; i.accept = "image/*"; i.onchange = () => { const f = i.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { const im = new Image(); im.onload = () => cb(im); im.src = r.result; }; r.readAsDataURL(f); }; i.click(); }
  $("#bn-add-img").addEventListener("click", () => pickFile(im => add({ t: "img", img: im, s: .5 })));
  $("#bn-bgimg").addEventListener("click", () => pickFile(im => { bgImg = im; S.bg = "photo"; sync(); draw(); }));
  function edPanel() {
    const e = S.els[sel]; ed.hidden = S.layout !== "free" || !e;
    $("#bn-free-hint").hidden = S.layout !== "free";
    if (!e) return;
    $("#bn-ed-text").closest("label").hidden = e.t !== "text"; $("#bn-ed-tx").hidden = e.t !== "text";
    if (e.t === "text") { if (document.activeElement !== $("#bn-ed-text")) $("#bn-ed-text").value = e.text; $("#bn-ed-c").value = e.c; $("#bn-ed-b").checked = !!e.b; $("#bn-ed-box").checked = !!e.box; $("#bn-ed-mono").checked = e.f === "mono"; }
    $("#bn-ed-s").value = e.s;
  }
  const E = () => S.els[sel];
  $("#bn-ed-text").addEventListener("input", ev => { E().text = ev.target.value; draw(); });
  $("#bn-ed-c").addEventListener("input", ev => { E().c = ev.target.value; draw(); });
  $("#bn-ed-s").addEventListener("input", ev => { E().s = +ev.target.value; draw(); });
  $("#bn-ed-b").addEventListener("change", ev => { E().b = ev.target.checked; draw(); });
  $("#bn-ed-box").addEventListener("change", ev => { E().box = ev.target.checked; draw(); });
  $("#bn-ed-mono").addEventListener("change", ev => { E().f = ev.target.checked ? "mono" : ""; draw(); });
  $("#bn-ed-del").addEventListener("click", () => { S.els.splice(sel, 1); sel = -1; draw(); });
  $("#bn-ed-up").addEventListener("click", () => { const e = S.els.splice(sel, 1)[0]; S.els.push(e); sel = S.els.length - 1; draw(); });
  $("#bn-ed-dup").addEventListener("click", () => { const e = Object.assign({}, E(), { x: E().x + .04, y: E().y + .06 }); S.els.push(e); sel = S.els.length - 1; draw(); });
  let drag = null;
  const pt = ev => { const r = cv.getBoundingClientRect(); return [(ev.clientX - r.left) * cv.width / r.width, (ev.clientY - r.top) * cv.height / r.height]; };
  cv.addEventListener("pointerdown", ev => {
    if (S.layout !== "free") return;
    const [x, y] = pt(ev); sel = -1;
    for (let i = S.els.length - 1; i >= 0; i--) { const b = S.els[i]._bb; if (b && x >= b[0] - 10 && x <= b[0] + b[2] + 10 && y >= b[1] - 10 && y <= b[1] + b[3] + 10) { sel = i; break; } }
    if (sel >= 0) { const [, , bw, bh] = boxOf(S.fmt); drag = { x, y, ox: S.els[sel].x, oy: S.els[sel].y, bw, bh }; cv.setPointerCapture(ev.pointerId); }
    draw();
  });
  cv.addEventListener("pointermove", ev => { if (!drag) return; const [x, y] = pt(ev), e = S.els[sel]; e.x = drag.ox + (x - drag.x) / drag.bw; e.y = drag.oy + (y - drag.y) / drag.bh; draw(); });
  addEventListener("pointerup", () => { drag = null; });
  addEventListener("keydown", ev => { if (S.layout === "free" && sel >= 0 && (ev.key === "Delete" || ev.key === "Backspace") && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { S.els.splice(sel, 1); sel = -1; draw(); } });
  $("#bn-free-clear").addEventListener("click", () => { S.els = []; sel = -1; draw(); });

  $("#bn-seed").addEventListener("click", () => { S.seed = Math.floor(Math.random() * 1e6); draw(); });
  /* a pair: the picture as it is for the lock screen, the background alone for the home screen.
     iOS shows the home screen a touch greyer (about +12 red, −3 blue), so for an iPhone the lock screen gets the same shift. */
  function render(fmt, only) {
    const [W, H] = SIZES[fmt], c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d");
    if (only === "home") { g.clearRect(0, 0, W, H); background(g, W, H); } else paint(g, fmt, false);
    if (only === "lock" && S.tint) { const id = g.getImageData(0, 0, W, H), d = id.data; for (let i = 0; i < d.length; i += 4) { d[i] = Math.min(255, d[i] + 12); d[i + 2] = Math.max(0, d[i + 2] - 3); } g.putImageData(id, 0, 0); }
    return c;
  }
  const save2 = (c, name) => c.toBlob(b => { const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); });
  function dl(fmt) {
    if (fmt === "pair") { const [W, H] = SIZES.phone; save2(render("phone", "lock"), `hrot-wallpaper-lock-${W}x${H}.png`); setTimeout(() => save2(render("phone", "home"), `hrot-wallpaper-home-${W}x${H}.png`), 400); return; }
    save2(render(fmt), `hrot-${NAMES[fmt]}.png`);
  }
  // for tools/wallpapers/premade.js, which makes the ready-made pairs with this same code
  window.qrWall = { set: o => { Object.assign(S, o); sync(); draw(); }, png: (fmt, only) => render(fmt, only).toDataURL("image/png"), ready: () => marks.complete && !!SYM.peace };
  document.querySelectorAll("[data-dl]").forEach(b => b.addEventListener("click", () => dl(b.dataset.dl)));
  sync();
  (document.fonts ? document.fonts.load('500 40px "Pixelify Sans Variable"').catch(() => {}) : Promise.resolve()).then(draw);
})();
