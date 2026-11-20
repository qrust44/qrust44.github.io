/* Avatar maker: the 16 px sphynx head, your colours, your spots, your background.
   Everything is drawn on a canvas in your browser. Nothing is uploaded. */
(function () {
  const $ = s => document.querySelector(s);
  const cv = $("#av-cv"); if (!cv) return;
  const ctx = cv.getContext("2d");

  /* ---------- the head: one letter per pixel, by role ---------- */
  // o outline · s skin · n shade (nose, mouth) · p pink inner ear · y iris · k pupil · . empty
  const HEAD = [
    "................",
    "o..............o",
    "oo............oo",
    "opo..........opo",
    "opso........ospo",
    "osssoooooooossso",
    "osssssssssssssso",
    "osssssnssnssssso",
    "osyksssssssskyso",
    "osyksssssssskyso",
    "osssssssssssssso",
    ".osssssppssssso.",
    ".osssssnnssssso.",
    "..osssssssssso..",
    "...oooooooooo...",
    "................",
  ];
  // the spots of my own cat: the left ear, a patch under the right ear, one on the cheek
  const CLASSIC = "0,1 0,2 1,2 0,3 1,3 2,3 0,4 1,4 2,4 3,4 1,5 2,5 3,5 4,5 10,5 11,5 12,5 13,5 2,6 3,6 10,6 11,6 12,6 13,6 10,7 11,7 12,7 13,7 11,8 3,11 4,11 5,11 3,12 4,12 5,12 4,13".split(" ");

  /* ---------- palettes ---------- */
  const SKIN = {
    sphynx: ["#c9957f", "#ecc7b4", "#b17f6b", "#f2a39a"], grey: ["#6d6f78", "#a7a9b2", "#5d5f68", "#e2a3a8"], white: ["#b9b4ac", "#f4f1ea", "#a8a39c", "#f2a39a"],
    black: ["#0d0d0f", "#2b2a30", "#141417", "#7a4f5a"], ginger: ["#b8642a", "#f0a24f", "#a35522", "#f6b3a0"], cream: ["#c9a77a", "#f3dfbd", "#b48f60", "#f2a39a"],
    lilac: ["#8f7c99", "#cdbbd6", "#7a6886", "#f0b0c4"], mint: ["#3f9a7a", "#8fe0c2", "#2f7d61", "#ffb3c8"],
  };
  const SPOTS = { grey: ["#3a383e", "#5b5860"], black: ["#0b0b0c", "#232227"], ginger: ["#9c4b1a", "#e0832f"], white: ["#c9c4bc", "#fbf9f4"], cream: ["#b8935c", "#e8cc9c"], pink: ["#b8577d", "#ff7fb0"] };
  const EYES = { yellow: ["#ffd23f", "#ffd23f"], green: ["#58e07a", "#58e07a"], blue: ["#4fb6ff", "#4fb6ff"], copper: ["#ff9f43", "#ff9f43"], odd: ["#4fb6ff", "#ffd23f"], red: ["#ff4d6d", "#ff4d6d"] };

  /* ---------- state ---------- */
  const S = {
    size: 28, hx: 6, hy: 6, cat: true, mirror: false, skin: "sphynx", skinC: null, spot: "grey", eyes: "yellow", bg: "black", c1: "#ffd23f", c2: "#111213",
    spots: new Set(CLASSIC), paint: {}, tool: "spots", color: "#ffd23f", round: true,
  };
  const undo = [];
  const snap = () => { undo.push(JSON.stringify({ spots: [...S.spots], paint: S.paint })); if (undo.length > 60) undo.shift(); };
  try { const sv = JSON.parse(localStorage.getItem("qr:avatar") || "null"); if (sv) { Object.assign(S, sv, { spots: new Set(sv.spots || CLASSIC) }); } } catch (e) {}
  const save = () => { try { localStorage.setItem("qr:avatar", JSON.stringify({ ...S, spots: [...S.spots] })); } catch (e) {} };

  /* ---------- colour helpers ---------- */
  const hex = c => { c = c.replace("#", ""); return [0, 2, 4].map(i => parseInt(c.slice(i, i + 2), 16)); };
  const toHex = a => "#" + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
  const shade = (c, k) => toHex(hex(c).map(v => v * k));
  const mix = (a, b, t) => toHex(hex(a).map((v, i) => v + (hex(b)[i] - v) * t));
  function skinPal() {
    if (S.skin === "custom" && S.skinC) return [shade(S.skinC, .78), S.skinC, shade(S.skinC, .7), mix(S.skinC, "#f2a39a", .6)];
    return SKIN[S.skin] || SKIN.sphynx;
  }

  /* ---------- backgrounds, drawn pixel by pixel with ordered dithering ---------- */
  const B4 = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
  function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) ^ Math.imul(s ^ (s >>> 13), 3266489917)) >>> 0) / 4294967296; }
  function grad(px, N, cols, f) {
    const n = cols.length - 1;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const t = Math.max(0, Math.min(.9999, f(x, y))) * n, i = Math.floor(t), fr = t - i;
      px(x, y, fr > .38 + .24 * (B4[y % 4][x % 4] + .5) / 16 ? cols[i + 1] : cols[i]);
    }
  }
  const BG = {
    transparent: () => {},
    solid: (px, N) => grad(px, N, [S.c1, S.c1], () => 0),
    gradient: (px, N) => grad(px, N, [S.c1, S.c2], (x, y) => y / (N - 1)),
    black: (px, N) => grad(px, N, ["#111213", "#111213"], () => 0),
    white: (px, N) => grad(px, N, ["#ffffff", "#ffffff"], () => 0),
    viewfinder: (px, N) => {
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) px(x, y, y % 2 ? "#151617" : "#1b1c1e");
      const a = 2, b = N - 3;
      [[a, a, 1, 1], [b, a, -1, 1], [a, b, 1, -1], [b, b, -1, -1]].forEach(([x, y, dx, dy]) => { for (let k = 0; k < 3; k++) { px(x + dx * k, y, "#ffd23f"); px(x, y + dy * k, "#ffd23f"); } });
    },
    ancap: (px, N) => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) px(x, y, x + y < N - 1 ? "#ffd23f" : "#111213"); },
    sunset: (px, N) => {
      grad(px, N, ["#2d1b4e", "#7b2d6b", "#e0556b", "#ff9f43", "#ffd23f"], (x, y) => y / (N - 1));
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { if ((x - 3) ** 2 + (y - N * .62) ** 2 <= 5) px(x, y, "#ffe28a"); if (y >= N * .8 + Math.round(1.5 * Math.sin(x / 3.2))) px(x, y, "#2d1b4e"); }
    },
    sky: (px, N) => {
      grad(px, N, ["#5ec8ff", "#a8e3ff"], (x, y) => y / N);
      [[4, 3], [N - 4, N - 4]].forEach(([cx, cy]) => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (((x - cx) / 3.6) ** 2 + ((y - cy) / 1.6) ** 2 <= 1 || ((x - cx - 1.5) / 2) ** 2 + ((y - cy + 1.2) / 1.5) ** 2 <= 1) px(x, y, "#ffffff"); });
    },
    night: (px, N) => {
      grad(px, N, ["#0b1026", "#1b2450", "#2e3a78"], (x, y) => y / N); const r = rng(9);
      for (let i = 0; i < N / 2; i++) px(Math.floor(r() * N), Math.floor(r() * N), ["#ffffff", "#c9d3ff", "#ffe9a8"][i % 3]);
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if ((x - N + 6) ** 2 + (y - 5) ** 2 <= 8 && !((x - N + 4.6) ** 2 + (y - 4) ** 2 <= 6)) px(x, y, "#ffe9a8");
    },
    meadow: (px, N) => {
      grad(px, N, ["#8fd3ff", "#cfeeff"], (x, y) => y / (N * .7));
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { if (y >= N * .75 + ((x >> 2) % 2)) px(x, y, "#3f9a46"); if ((x - N + 3) ** 2 + (y - 3) ** 2 <= 6) px(x, y, "#ffd23f"); }
    },
    bitcoin: (px, N) => {
      grad(px, N, ["#e9750a", "#f7931a", "#ffad42"], (x, y) => 1 - y / N);
      [".#.#.", "####.", ".#..#", ".###.", ".#..#", "####.", ".#.#."].forEach((r, j) => [...r].forEach((c, i) => { if (c === "#") px(Math.floor(N / 2) - 2 + i, j, "#ffffff"); }));
    },
    monero: (px, N) => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) px(x, y, y >= N * .62 ? "#4d4d4d" : "#f26822"); },
    colours: (px, N) => grad(px, N, ["#8e30eb", "#e1306c", "#f77737", "#ffd23f"], (x, y) => (x + (N - y)) / (2 * N - 2)),
    matrix: (px, N) => {
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) px(x, y, y % 2 ? "#06110a" : "#081a0e");
      const r = rng(44);
      for (let x = 1; x < N; x += 2) { const st = Math.floor(r() * (N + 12)) - 12, ln = 4 + Math.floor(r() * 7); for (let k = 0; k < ln; k++) { const y = st + k; if (y >= 0 && y < N) px(x, y, k < ln - 1 ? "#0f5a24" : "#3dff6e"); } }
    },
    pastel: (px, N) => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) px(x, y, ((x >> 2) + (y >> 2)) % 2 ? "#ffd6e6" : "#d6f5e8"); },
  };

  /* ---------- render the N × N image into an ImageData-like grid ---------- */
  function render() {
    const N = S.size, img = new Array(N * N).fill(null);
    const px = (x, y, c) => { if (x >= 0 && y >= 0 && x < N && y < N) img[y * N + x] = c; };
    (BG[S.bg] || BG.transparent)(px, N);
    const [ol, sk, sh, pk] = skinPal(), [sd, sp] = SPOTS[S.spot] || SPOTS.grey, eyes = EYES[S.eyes] || EYES.yellow;
    if (S.cat) for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const r = HEAD[y][x]; if (!r || r === ".") continue;
      const spot = S.spots.has(x + "," + y);
      let c;
      if (r === "o") c = spot ? sd : ol;
      else if (r === "s") c = spot ? sp : sk;
      else if (r === "n") c = spot ? shade(sp, .8) : sh;
      else if (r === "p") c = spot ? mix(sd, pk, .55) : pk;
      else if (r === "y") c = x < 8 ? eyes[0] : eyes[1];
      else if (r === "k") c = "#111213";
      px(S.hx + x, S.hy + y, c);
    }
    for (const k in S.paint) { const [x, y] = k.split(",").map(Number); if (x < N && y < N) img[y * N + x] = S.paint[k] === "clear" ? null : S.paint[k]; }
    return img;
  }
  function paintTo(c2, img, N, scale) {
    c2.clearRect(0, 0, N * scale, N * scale);
    img.forEach((c, i) => { if (!c) return; c2.fillStyle = c; c2.fillRect((i % N) * scale, Math.floor(i / N) * scale, scale, scale); });
  }
  const minis = [...document.querySelectorAll(".av-mini canvas")];
  function draw() {
    const N = S.size, img = render(), sc = Math.floor(cv.width / N);
    cv.dataset.n = N;
    ctx.clearRect(0, 0, cv.width, cv.height);
    // checkerboard so transparency is visible
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { ctx.fillStyle = (x + y) % 2 ? "#2a2b2e" : "#222326"; ctx.fillRect(x * sc, y * sc, sc, sc); }
    img.forEach((c, i) => { if (!c) return; ctx.fillStyle = c; ctx.fillRect((i % N) * sc, Math.floor(i / N) * sc, sc, sc); });
    if (S.grid) { ctx.strokeStyle = "rgba(255,255,255,.08)"; for (let i = 0; i <= N; i++) { ctx.beginPath(); ctx.moveTo(i * sc + .5, 0); ctx.lineTo(i * sc + .5, N * sc); ctx.moveTo(0, i * sc + .5); ctx.lineTo(N * sc, i * sc + .5); ctx.stroke(); } }
    cv.style.setProperty("--fit", (N * sc) + "px");
    minis.forEach(m => { m.width = m.height = N * 4; paintTo(m.getContext("2d"), img, N, 4); });
    $("#av-wrap").classList.toggle("round", S.round);
    save();
  }

  /* ---------- controls ---------- */
  function seg(name, key, after) {
    document.querySelectorAll(`[data-seg="${name}"] button`).forEach(b => {
      b.setAttribute("aria-pressed", String(b.dataset.v === String(S[key])));
      b.onclick = () => { S[key] = isNaN(+b.dataset.v) || key === "skin" ? b.dataset.v : +b.dataset.v; if (after) after(); sync(); draw(); };
    });
  }
  function sync() {
    ["size", "skin", "spot", "eyes", "bg", "tool"].forEach(k => document.querySelectorAll(`[data-seg="${k}"] button`).forEach(b => b.setAttribute("aria-pressed", String(b.dataset.v === String(S[k])))));
    $("#av-c1").value = S.c1; $("#av-c2").value = S.c2; $("#av-color").value = S.color;
    $("#av-round").checked = S.round; $("#av-grid").checked = !!S.grid; $("#av-cat").checked = S.cat; $("#av-mirror").checked = !!S.mirror;
    document.querySelectorAll(".av-catonly").forEach(el => el.classList.toggle("dim", !S.cat));
    document.querySelectorAll(".av-bgc").forEach(el => el.hidden = !["solid", "gradient"].includes(S.bg));
    $("#av-c2").closest("label").hidden = S.bg !== "gradient";
    $("#av-hint").textContent = { spots: "Click the cat to add or remove spots.", paint: "Paint any pixel. Right-click picks a colour.", fill: "Fill an area of one colour.", erase: "Click to remove your paint and show what's under it.", hole: "Click to make a pixel see-through." }[S.tool];
  }
  const centre = () => { S.hx = Math.floor((S.size - 16) / 2); S.hy = Math.floor((S.size - 16) / 2) + (S.size >= 28 && S.size < 64 ? 1 : 0); };
  seg("size", "size", () => { centre(); });
  seg("skin", "skin"); seg("spot", "spot"); seg("eyes", "eyes"); seg("bg", "bg"); seg("tool", "tool");
  $("#av-skinc").oninput = e => { S.skin = "custom"; S.skinC = e.target.value; sync(); draw(); };
  $("#av-c1").oninput = e => { S.c1 = e.target.value; draw(); };
  $("#av-c2").oninput = e => { S.c2 = e.target.value; draw(); };
  $("#av-color").oninput = e => { S.color = e.target.value; S.tool = "paint"; sync(); };
  $("#av-round").onchange = e => { S.round = e.target.checked; draw(); };
  $("#av-grid").onchange = e => { S.grid = e.target.checked; draw(); };
  document.querySelectorAll("[data-move]").forEach(b => b.onclick = () => {
    const [dx, dy] = b.dataset.move.split(",").map(Number);
    S.hx = Math.max(-8, Math.min(S.size - 8, S.hx + dx)); S.hy = Math.max(-8, Math.min(S.size - 8, S.hy + dy)); draw();
  });
  document.querySelectorAll("[data-pattern]").forEach(b => b.onclick = () => {
    snap(); const p = b.dataset.pattern;
    if (p === "classic") S.spots = new Set(CLASSIC);
    else if (p === "none") S.spots = new Set();
    else if (p === "mirror") S.spots = new Set(CLASSIC.map(k => { const [x, y] = k.split(",").map(Number); return (15 - x) + "," + y; }));
    else if (p === "random") {
      const r = rng(Date.now()), set = new Set(), n = 2 + Math.floor(r() * 3);
      for (let i = 0; i < n; i++) { const cx = 1 + r() * 14, cy = 2 + r() * 11, rx = 1.2 + r() * 2.6, ry = 1 + r() * 2;
        for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1 && "osnp".includes(HEAD[y][x])) set.add(x + "," + y); }
      S.spots = set;
    }
    draw();
  });
  $("#av-undo").onclick = () => { const u = undo.pop(); if (!u) return; const o = JSON.parse(u); S.spots = new Set(o.spots); S.paint = o.paint; draw(); };
  $("#av-clear").onclick = () => { snap(); S.paint = {}; draw(); };
  $("#av-dice").onclick = () => {
    snap(); const pick = o => { const k = Object.keys(o); return k[Math.floor(Math.random() * k.length)]; };
    S.skin = pick(SKIN); S.spot = pick(SPOTS); S.eyes = pick(EYES); S.bg = pick(BG); if (S.bg === "transparent") S.bg = "night";
    document.querySelector('[data-pattern="random"]').click(); sync(); draw();
  };

  /* ---------- clicking on the canvas ---------- */
  let down = false, lastKey = "";
  function at(e) {
    const r = cv.getBoundingClientRect(), N = S.size, sc = Math.floor(cv.width / N);
    const x = Math.floor((e.clientX - r.left) * (cv.width / r.width) / sc), y = Math.floor((e.clientY - r.top) * (cv.height / r.height) / sc);
    return x >= 0 && y >= 0 && x < N && y < N ? [x, y] : null;
  }
  let spotMode = null;
  // bucket fill: everything connected that has the same colour as the clicked pixel
  function fill(x0, y0) {
    const N = S.size, img = render(), want = img[y0 * N + x0], seen = new Set([y0 * N + x0]), q = [[x0, y0]];
    while (q.length) {
      const [x, y] = q.pop(); S.paint[x + "," + y] = S.color;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => { const nx = x + dx, ny = y + dy, i = ny * N + nx;
        if (nx >= 0 && ny >= 0 && nx < N && ny < N && !seen.has(i) && img[i] === want) { seen.add(i); q.push([nx, ny]); } });
    }
  }
  function act(e, first) {
    const p = at(e); if (!p) return; const key = p.join(",");
    if (!first && key === lastKey) return; lastKey = key;
    if (S.tool === "spots") {
      const hx = p[0] - S.hx, hy = p[1] - S.hy;
      if (hx < 0 || hy < 0 || hx > 15 || hy > 15 || !"osnp".includes(HEAD[hy][hx])) return;
      const k = hx + "," + hy; if (first) spotMode = !S.spots.has(k);
      spotMode ? S.spots.add(k) : S.spots.delete(k);
    } else {
      const pts = [p]; if (S.mirror) pts.push([S.size - 1 - p[0], p[1]]);
      pts.forEach(([x, y]) => {
        const k = x + "," + y;
        if (S.tool === "paint") S.paint[k] = S.color;
        else if (S.tool === "erase") delete S.paint[k];
        else if (S.tool === "hole") S.paint[k] = "clear";
        else if (S.tool === "fill" && first) fill(x, y);
      });
    }
    draw();
  }
  cv.addEventListener("pointerdown", e => {
    if (e.button === 2) return;
    e.preventDefault(); cv.setPointerCapture(e.pointerId); down = true; lastKey = ""; snap(); act(e, true);
  });
  cv.addEventListener("pointermove", e => { if (down) act(e, false); });
  addEventListener("pointerup", () => { down = false; });
  cv.addEventListener("contextmenu", e => {
    e.preventDefault(); const p = at(e); if (!p) return; const c = render()[p[1] * S.size + p[0]];
    if (c) { S.color = c; S.tool = "paint"; sync(); }
  });

  /* ---------- export ---------- */
  function exportPng(scale, name) {
    const N = S.size, c = document.createElement("canvas"); c.width = c.height = N * scale;
    paintTo(c.getContext("2d"), render(), N, scale);
    c.toBlob(b => { const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); });
  }
  $("#av-png").onclick = () => { const k = Math.max(1, Math.round(1008 / S.size)), n = S.size * k; exportPng(k, `qrust44-avatar-${n}x${n}.png`); }
  $("#av-cat").onchange = e => { S.cat = e.target.checked; draw(); };
  $("#av-mirror").onchange = e => { S.mirror = e.target.checked; };
  document.querySelectorAll(".av-pal button").forEach(b => b.onclick = () => { S.color = b.dataset.c; S.tool = S.tool === "fill" ? "fill" : "paint"; sync(); });
  document.querySelectorAll("[data-start]").forEach(b => b.onclick = () => {
    snap();
    if (b.dataset.start === "blank") Object.assign(S, { cat: false, bg: "transparent", paint: {}, tool: "paint", round: false, size: +b.dataset.size || 32 });
    else Object.assign(S, { cat: true, bg: "black", paint: {}, tool: "spots", size: 28, spots: new Set(CLASSIC) });
    centre(); sync(); draw();
  });
  // stamps: my three symbols, dropped into the middle of your canvas as paint
  const STAMP = {};
  const trio = new Image(); trio.src = "assets/ui/trio.png";
  trio.onload = () => {
    const c = document.createElement("canvas"); c.width = 171; c.height = 54; const g = c.getContext("2d"); g.drawImage(trio, 0, 0); const d = g.getImageData(0, 0, 171, 54).data;
    [["peace", 0, 15], ["heart", 20, 34], ["anarchy", 40, 57]].forEach(([k, a, b]) => { const px = []; for (let y = 0; y < 18; y++) for (let x = a; x < b; x++) { const i = ((y * 3 + 1) * 171 + x * 3 + 1) * 4; if (d[i + 3] > 128) px.push([x - a, y, "#" + [d[i], d[i + 1], d[i + 2]].map(v => v.toString(16).padStart(2, "0")).join("")]); } STAMP[k] = { w: b - a, px }; });
  };
  document.querySelectorAll("[data-stamp]").forEach(b => b.onclick = () => {
    const st = STAMP[b.dataset.stamp]; if (!st) return; snap();
    const bb = st.px.reduce((m, [x, y]) => [Math.min(m[0], y), Math.max(m[1], y)], [99, 0]), h = bb[1] - bb[0] + 1;
    const ox = Math.floor((S.size - st.w) / 2), oy = Math.floor((S.size - h) / 2) - bb[0];
    st.px.forEach(([x, y, c]) => { const X = ox + x, Y = oy + y; if (X >= 0 && Y >= 0 && X < S.size && Y < S.size) S.paint[X + "," + Y] = S.stampColor ? S.color : c; });
    draw();
  });
  $("#av-small").onclick = () => exportPng(1, `qrust44-avatar-${S.size}x${S.size}.png`);
  $("#av-reset").onclick = () => { snap(); Object.assign(S, { size: 28, skin: "sphynx", spot: "grey", eyes: "yellow", bg: "black", spots: new Set(CLASSIC), paint: {} }); centre(); sync(); draw(); };

  sync(); draw();
})();
