/* Badge maker: a classic 88 × 31 button, like the ones old websites linked each other with. */
(function () {
  const $ = s => document.querySelector(s);
  const cv = $("#bd-cv"); if (!cv) return;
  const W = 88, H = 31;

  /* a 3 × 5 pixel font, one string of 15 bits per character (rows top to bottom) */
  const F = {
    A: "010101111101101", B: "110101110101110", C: "011100100100011", D: "110101101101110", E: "111100110100111", F: "111100110100100", G: "011100101101011",
    H: "101101111101101", I: "111010010010111", J: "001001001101010", K: "101101110101101", L: "100100100100111", M: "101111111101101", N: "110101101101101",
    O: "010101101101010", P: "110101110100100", Q: "010101101110011", R: "110101110101101", S: "011100010001110", T: "111010010010010", U: "101101101101111",
    V: "101101101101010", W: "101101111111101", X: "101101010101101", Y: "101101010010010", Z: "111001010100111",
    0: "111101101101111", 1: "010110010010111", 2: "110001010100111", 3: "110001010001110", 4: "101101111001001", 5: "111100110001110", 6: "011100111101111",
    7: "111001010010010", 8: "111101111101111", 9: "111101111001110", " ": "000000000000000", ".": "000000000000010", ",": "000000000010100", "!": "010010010000010",
    "?": "110001010000010", "-": "000000111000000", ":": "000010000010000", "/": "001001010100100", "'": "010010000000000", "+": "000010111010000",
    "&": "010101010101011", "#": "101111101111101", "@": "010101111100011", "(": "001010010010001", ")": "100010010010100", "_": "000000000000111", "=": "000111000111000",
    "<": "001010100010001", ">": "100010001010100", "*": "101010101000000", "$": "011110010011110", "%": "101001010100101",
  };
  const ICONS = {
    none: null,
    peace: ["..###..", ".#.#.#.", "#..#..#", "#..#..#", "#.###.#", "##.#.##", ".#.#.#.", "..###.."],
    heart: [".##.##.", "#######", "#######", "#######", ".#####.", "..###..", "...#..."],
    anarchy: ["...#...", "..###..", ".#####.", "#.#.#.#", "#.#.#.#", "#######", ".#...#.", "#.....#"],
    cat: ["#......#", "##....##", "#.####.#", "#......#", "#.#..#.#", "#......#", ".#.##.#.", "..####.."],
    bitcoin: [".#.#.", "####.", ".#..#", ".###.", ".#..#", "####.", ".#.#."],
    key: [".###.....", "#...#....", "#...#####", "#...#.#.#", ".###....."],
  };
  const S = { l1: "QRUST44", l2: "PEACE LOVE", bg: "#111213", bg2: "#2a2416", fg: "#ffd23f", fg2: "#f1efe8", ic: "#ff4d6d", icon: "anarchy", style: "bevel", gradient: true, big: false };
  try { Object.assign(S, JSON.parse(localStorage.getItem("qr:badge") || "{}")); } catch (e) {}

  const B4 = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
  const hex = c => { c = c.replace("#", ""); return [0, 2, 4].map(i => parseInt(c.slice(i, i + 2), 16)); };
  const toHex = a => "#" + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
  const light = (c, k) => toHex(hex(c).map(v => v + (255 - v) * k)), dark = (c, k) => toHex(hex(c).map(v => v * (1 - k)));

  function textW(t, s) { return t ? t.length * 4 * s - s : 0; }
  function text(g, t, x, y, c, s) {
    g.fillStyle = c;
    [...t.toUpperCase()].forEach((ch, i) => { const f = F[ch] || F["?"]; for (let k = 0; k < 15; k++) if (f[k] === "1") g.fillRect(x + (i * 4 + k % 3) * s, y + Math.floor(k / 3) * s, s, s); });
  }
  function render(g) {
    g.clearRect(0, 0, W, H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { g.fillStyle = S.gradient && (y / (H - 1)) > (B4[y % 4][x % 4] + .5) / 16 ? S.bg2 : S.bg; g.fillRect(x, y, 1, 1); }
    // frame
    if (S.style === "bevel") {
      g.fillStyle = light(S.bg, .45); g.fillRect(0, 0, W, 1); g.fillRect(0, 0, 1, H);
      g.fillStyle = dark(S.bg, .6); g.fillRect(0, H - 1, W, 1); g.fillRect(W - 1, 0, 1, H);
      g.fillStyle = "#000"; g.fillRect(1, H - 2, W - 1, 0);
    } else if (S.style === "border") { g.fillStyle = S.fg; g.fillRect(0, 0, W, 1); g.fillRect(0, H - 1, W, 1); g.fillRect(0, 0, 1, H); g.fillRect(W - 1, 0, 1, H); }
    else if (S.style === "double") { g.fillStyle = S.fg; [[0, 0, W, 1], [0, H - 1, W, 1], [0, 0, 1, H], [W - 1, 0, 1, H], [2, 2, W - 4, 1], [2, H - 3, W - 4, 1], [2, 2, 1, H - 4], [W - 3, 2, 1, H - 4]].forEach(r => g.fillRect(...r)); }
    // icon block
    let x0 = 4; const ic = ICONS[S.icon];
    if (S.style === "split" || ic) {
      if (S.style === "split") { g.fillStyle = S.fg; g.fillRect(0, 0, 25, H); g.fillStyle = "#000"; g.fillRect(25, 0, 1, H); }
      if (ic) {
        const s = ic.length <= 5 ? 3 : 2, iw = ic[0].length * s, ih = ic.length * s, bx = S.style === "split" ? Math.round((25 - iw) / 2) : 4, by = Math.round((H - ih) / 2);
        g.fillStyle = S.style === "split" ? S.bg : S.ic;
        ic.forEach((r, y) => [...r].forEach((c, x) => { if (c === "#") g.fillRect(bx + x * s, by + y * s, s, s); }));
        x0 = S.style === "split" ? 27 : bx + iw + 3;
      } else if (S.style === "split") x0 = 27;
    }
    // text, centred in what's left
    const room = W - x0 - 3, l1 = S.l1.slice(0, 20), l2 = S.l2.slice(0, 20);
    let s1 = S.big && textW(l1, 2) <= room ? 2 : 1;
    if (!l2) { const tx = x0 + Math.max(0, Math.floor((room - textW(l1, s1)) / 2)); text(g, l1, tx, Math.round((H - 5 * s1) / 2), S.fg, s1); }
    else {
      if (s1 === 2 && 10 + 2 + 5 > H - 6) s1 = 2;
      const h1 = 5 * s1, total = h1 + 3 + 5, ty = Math.round((H - total) / 2);
      text(g, l1, x0 + Math.max(0, Math.floor((room - textW(l1, s1)) / 2)), ty, S.fg, s1);
      text(g, l2, x0 + Math.max(0, Math.floor((room - textW(l2, 1)) / 2)), ty + h1 + 3, S.fg2, 1);
    }
  }
  const ctx = cv.getContext("2d");
  function draw() {
    render(ctx);
    const big = $("#bd-big-cv"); if (big) { const g = big.getContext("2d"); g.imageSmoothingEnabled = false; g.clearRect(0, 0, big.width, big.height); g.drawImage(cv, 0, 0, big.width, big.height); }
    try { localStorage.setItem("qr:badge", JSON.stringify(S)); } catch (e) {}
    const url = location.origin && location.protocol.startsWith("http") ? location.origin + "/" : "https://qrust44.codeberg.page/";
    $("#bd-code").value = `<a href="${url}"><img src="badge.png" width="88" height="31" alt="${(S.l1 + " " + S.l2).trim()}" style="image-rendering: pixelated"></a>`;
  }
  function sync() {
    ["l1", "l2"].forEach(k => $("#bd-" + k).value = S[k]);
    ["bg", "bg2", "fg", "fg2", "ic"].forEach(k => $("#bd-" + k).value = S[k]);
    $("#bd-grad").checked = S.gradient; $("#bd-bigt").checked = S.big;
    document.querySelectorAll("[data-seg]").forEach(sg => sg.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.v === S[sg.dataset.seg]))));
    $("#bd-bg2").closest("label").hidden = !S.gradient;
  }
  ["l1", "l2"].forEach(k => $("#bd-" + k).addEventListener("input", e => { S[k] = e.target.value; draw(); }));
  ["bg", "bg2", "fg", "fg2", "ic"].forEach(k => $("#bd-" + k).addEventListener("input", e => { S[k] = e.target.value; draw(); }));
  $("#bd-grad").addEventListener("change", e => { S.gradient = e.target.checked; sync(); draw(); });
  $("#bd-bigt").addEventListener("change", e => { S.big = e.target.checked; draw(); });
  document.querySelectorAll("[data-seg]").forEach(sg => sg.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; S[sg.dataset.seg] = b.dataset.v; sync(); draw(); }));
  const PRE = {
    mine: { l1: "QRUST44", l2: "PEACE LOVE", bg: "#111213", bg2: "#2a2416", fg: "#ffd23f", fg2: "#f1efe8", ic: "#ff4d6d", icon: "anarchy", style: "bevel", gradient: true },
    linux: { l1: "LINUX", l2: "POWERED", bg: "#0c1610", bg2: "#06200f", fg: "#00ff41", fg2: "#b8ffcc", ic: "#00ff41", icon: "cat", style: "border", gradient: true },
    btc: { l1: "BITCOIN", l2: "ACCEPTED", bg: "#f7931a", bg2: "#c46a00", fg: "#ffffff", fg2: "#2a1600", ic: "#ffffff", icon: "bitcoin", style: "bevel", gradient: true },
    nocookie: { l1: "NO COOKIES", l2: "NO TRACKING", bg: "#14101d", bg2: "#241a3a", fg: "#c79bff", fg2: "#f1efe8", ic: "#c79bff", icon: "key", style: "double", gradient: true },
    retro: { l1: "BEST VIEWED", l2: "WITH EYES", bg: "#c0c0c0", bg2: "#a0a0a0", fg: "#000080", fg2: "#000000", ic: "#000080", icon: "none", style: "bevel", gradient: false },
  };
  document.querySelectorAll("[data-pre]").forEach(b => b.addEventListener("click", () => { Object.assign(S, PRE[b.dataset.pre]); sync(); draw(); }));
  function dl(scale) {
    const c = document.createElement("canvas"); c.width = W * scale; c.height = H * scale; const g = c.getContext("2d"); g.imageSmoothingEnabled = false; g.drawImage(cv, 0, 0, c.width, c.height);
    c.toBlob(b => { const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = scale === 1 ? "badge.png" : `badge@${scale}x.png`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); });
  }
  $("#bd-dl1").addEventListener("click", () => dl(1));
  $("#bd-dl2").addEventListener("click", () => dl(2));
  $("#bd-copy").addEventListener("click", () => { const t = $("#bd-code"); t.select(); (navigator.clipboard ? navigator.clipboard.writeText(t.value) : Promise.reject()).then(() => { $("#bd-copy").textContent = "Copied"; setTimeout(() => $("#bd-copy").textContent = "Copy code", 1500); }).catch(() => document.execCommand && document.execCommand("copy")); });
  sync(); draw();
})();
