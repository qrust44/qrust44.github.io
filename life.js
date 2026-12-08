/* Game of Life: Conway's four rules on a grid of pixels. Nobody is in charge, and still gliders fly and guns fire.
   Click or drag to draw, then let it run. A pattern can be shared as a link (it lives after the #). */
(function () {
  const cv = document.getElementById("lf-cv"); if (!cv) return;
  const $ = s => document.querySelector(s), g = cv.getContext("2d");
  const W = 96, H = 60, K = 10;   // cells across and down, pixels per cell
  cv.width = W * K; cv.height = H * K;
  let A = new Uint8Array(W * H), age = new Uint16Array(W * H), gen = 0, run = false, speed = 8, last = 0;
  // the site's section colours: a cell changes colour as it gets older
  const COL = ["#f0c848", "#ec6a48", "#e67aa9", "#b49cf0", "#7cc4e8", "#7fe0a8", "#a9bba0"];
  const at = (x, y) => A[((y + H) % H) * W + ((x + W) % W)];
  function step() {
    const B = new Uint8Array(W * H), G = new Uint16Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let n = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dx || dy) n += at(x + dx, y + dy);
      const i = y * W + x, alive = A[i] ? n === 2 || n === 3 : n === 3;
      if (alive) { B[i] = 1; G[i] = A[i] ? Math.min(age[i] + 1, 9999) : 0; }
    }
    A = B; age = G; gen++;
  }
  function draw() {
    g.fillStyle = "#000"; g.fillRect(0, 0, cv.width, cv.height);
    g.fillStyle = "#111"; for (let x = 0; x <= W; x += 8) g.fillRect(x * K, 0, 1, cv.height); for (let y = 0; y <= H; y += 8) g.fillRect(0, y * K, cv.width, 1);
    let pop = 0;
    for (let i = 0; i < A.length; i++) if (A[i]) { pop++; g.fillStyle = COL[Math.min(COL.length - 1, Math.floor(Math.log2(age[i] + 1)))]; g.fillRect((i % W) * K + 1, Math.floor(i / W) * K + 1, K - 1, K - 1); }
    $("#lf-gen").textContent = gen; $("#lf-pop").textContent = pop;
  }
  function loop(t) { if (run && t - last > 1000 / speed) { step(); draw(); last = t; } requestAnimationFrame(loop); }
  requestAnimationFrame(loop);
  const play = on => { run = on; $("#lf-play").textContent = run ? "❚❚ Pause" : "▶ Play"; $("#lf-play").setAttribute("aria-pressed", String(run)); };
  // patterns, as rows of the classic plaintext format: O alive, . dead
  const PAT = {
    glider: ".O.\n..O\nOOO",
    lwss: ".O..O\nO....\nO...O\nOOOO.",
    pulsar: "..OOO...OOO..\n.............\nO....O.O....O\nO....O.O....O\nO....O.O....O\n..OOO...OOO..\n.............\n..OOO...OOO..\nO....O.O....O\nO....O.O....O\nO....O.O....O\n.............\n..OOO...OOO..",
    gun: "........................O...........\n......................O.O...........\n............OO......OO............OO\n...........O...O....OO............OO\nOO........O.....O...OO..............\nOO........O...O.OO....O.O...........\n..........O.....O.......O...........\n...........O...O....................\n............OO......................",
    acorn: ".O.....\n...O...\nOO..OOO",
  };
  function put(name) {
    const rows = PAT[name].split("\n"), h = rows.length, w = Math.max(...rows.map(r => r.length));
    const ox = Math.floor((W - w) / 2), oy = Math.floor((H - h) / 2);
    rows.forEach((r, y) => [...r].forEach((c, x) => { if (c === "O") { A[(oy + y) * W + ox + x] = 1; age[(oy + y) * W + ox + x] = 0; } }));
    draw();
  }
  function clear() { A.fill(0); age.fill(0); gen = 0; draw(); }
  // drawing with the mouse or a finger: the first cell you touch decides whether you draw or erase
  let paint = null;
  const cell = e => { const r = cv.getBoundingClientRect(); return [Math.floor((e.clientX - r.left) / r.width * W), Math.floor((e.clientY - r.top) / r.height * H)]; };
  cv.addEventListener("pointerdown", e => { const [x, y] = cell(e), i = y * W + x; paint = A[i] ? 0 : 1; A[i] = paint; age[i] = 0; cv.setPointerCapture(e.pointerId); draw(); });
  cv.addEventListener("pointermove", e => { if (paint === null) return; const [x, y] = cell(e); if (x < 0 || y < 0 || x >= W || y >= H) return; A[y * W + x] = paint; age[y * W + x] = 0; draw(); });
  addEventListener("pointerup", () => { paint = null; });
  $("#lf-play").addEventListener("click", () => play(!run));
  $("#lf-step").addEventListener("click", () => { play(false); step(); draw(); });
  $("#lf-clear").addEventListener("click", () => { play(false); clear(); });
  $("#lf-rand").addEventListener("click", () => { for (let i = 0; i < A.length; i++) { A[i] = Math.random() < .22 ? 1 : 0; age[i] = 0; } gen = 0; draw(); });
  $("#lf-speed").addEventListener("input", e => { speed = +e.target.value; });
  document.querySelectorAll("[data-pat]").forEach(b => b.addEventListener("click", () => { play(false); clear(); put(b.dataset.pat); }));
  // a link with the pattern in it: one bit per cell, packed into base64, after the #
  $("#lf-share").addEventListener("click", () => {
    const bytes = new Uint8Array(Math.ceil(A.length / 8)); A.forEach((v, i) => { if (v) bytes[i >> 3] |= 1 << (i & 7); });
    const code = btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    const url = location.href.split("#")[0] + "#p=" + code;
    history.replaceState(null, "", url);
    (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(() => { $("#lf-msg").textContent = "Link copied."; }, () => { $("#lf-msg").textContent = "The link is in the address bar now."; });
  });
  const m = /#p=([\w-]+)/.exec(location.hash);
  if (m) { try { const s = atob(m[1].replace(/-/g, "+").replace(/_/g, "/")); for (let i = 0; i < A.length; i++) A[i] = (s.charCodeAt(i >> 3) >> (i & 7)) & 1; } catch (e) { put("gun"); } draw(); }
  else put("gun");
})();
