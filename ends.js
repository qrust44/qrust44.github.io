/* ends.js: one small pixel world, drawn the same way everywhere on the site, a different place for each part of it.
     home ............ the mountain from my window, a village below: yellow at dusk on top, under the northern lights at the bottom
     Digital Autonomy  a cabin off the grid: forest, a lake, a solar panel, smoke from the chimney
     Development ..... a town of lit windows
     Research ........ open fields, a road and one big tree to think under
     Lab ............. an observatory on a hill and a hot-air balloon
     Contact ......... a coast with a lighthouse, a little boat and paper planes carrying messages
     Bitcoin & Monero  a mine in the hills: a timbered entrance, rails, a cart bringing out orange ore, a lantern
     This site ....... a house with the home server and a dish, power lines and a radio mast; a satellite goes over
   Behind every page there is a very quiet map of that place: soft fields of the section's colour and contour lines,
   dithered like everything else and only a few percent bright, so the text always stays in front.
   At the bottom of every page it is night, across the whole width. At the top of each section's main page it is
   the same place at dusk, the sky in that section's colour, and its edges dissolve into the page in dithered pixels.
   Drawn on a tiny canvas and scaled up, so every pixel is a real pixel. It stops when it's off screen,
   and stands still if you prefer less motion. */
(function () {
  const sec = document.body.dataset.sec || "home";
  const V = { home: "home", da: "forest", btc: "mine", web: "town", res: "plains", lab: "observatory", con: "coast", site: "radio" }[sec] || "radio";
  const ACC = { home: [240, 200, 72], da: [127, 224, 168], btc: [247, 147, 26], web: [124, 196, 232], res: [236, 104, 90], lab: [230, 122, 169], con: [180, 156, 240], site: [169, 187, 160] }[sec] || [240, 200, 72];
  const LAND = { home: [150, 135, 210], btc: [200, 128, 60] }[sec] || ACC;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const dith = (x, y, v) => v * 16 > BAYER[(y & 3) * 4 + (x & 3)];   // 1-bit dither, like the rest of the site
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  const css = c => `rgb(${c[0]},${c[1]},${c[2]})`;
  const rng = s => () => { s |= 0; s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };

  const foot = document.querySelector(".site-footer");
  if (foot) {
    const box = document.createElement("div"); box.className = "px-end"; foot.before(box); scene(box, false);
    // reaching the end of the page: the map on the left steps aside, so the whole landscape shows
    // (only on pages long enough to scroll through; on a short page the index would vanish right away)
    new IntersectionObserver(e => document.body.classList.toggle("at-end", e[0].isIntersecting && document.documentElement.scrollHeight > innerHeight * 1.6 && scrollY > 200), { threshold: .35 }).observe(box);
  }
  // backdrop();   // switched off for now: the site without the contour lines behind it
  const art = document.querySelector(".sec-art");
  if (art && !art.classList.contains("hx-art")) { const box = document.createElement("div"); box.className = "px-top"; art.prepend(box); art.classList.add("has-scene"); scene(box, true); }
  // the chapter card: the title assembles itself out of the same dither as the pictures, once, as you arrive
  const title = art && art.parentElement.querySelector("h1");
  if (title && !still && "maskImage" in document.body.style || title && !still && "webkitMaskImage" in document.body.style) {
    const frames = [...Array(17)].map((_, k) => { const c = canvas(4, 4), x = c.getContext("2d"); x.fillStyle = "#000"; for (let i = 0; i < 16; i++) if (BAYER[i] < k) x.fillRect(i % 4, i >> 2, 1, 1); return `url(${c.toDataURL()})`; });
    const set = v => { title.style.maskImage = title.style.webkitMaskImage = v; title.style.maskSize = title.style.webkitMaskSize = "4px 4px"; };
    set(frames[0]); let k = 0;
    const step = () => { k++; if (k >= 16) { title.style.maskImage = title.style.webkitMaskImage = ""; return; } set(frames[k]); setTimeout(step, 38); };
    setTimeout(step, 260);
  }

function scene(box, dusk) {
  box.dataset.v = V; box.setAttribute("aria-hidden", "true");
  const cv = canvas(1, 1); box.appendChild(cv);
  const g = cv.getContext("2d");
  let seed = dusk ? 7 : 0; for (const ch of V + location.pathname) seed = (seed * 31 + ch.charCodeAt(0)) | 0;
  let W = 0, H = 0, P = 4, sky, land, mask, top, stars, wins, fx, body;
  // only on the Lab's own page, only in the night at the bottom: the balloon can be clicked all the way up the page
  const climb = !dusk && V === "observatory" && /\/lab(\.html)?$/.test(location.pathname);
  let flown = false;   // once it has gone up (and popped), it doesn't come back until the page is loaded again
  const dot = (c, x, y, col) => { c.fillStyle = css(col); c.fillRect(Math.round(x), Math.round(y), 1, 1); };
  const rect = (c, x, y, w, h, col) => { c.fillStyle = css(col); c.fillRect(Math.round(x), Math.round(y), w, h); };

  function build() {
    P = innerWidth < 600 ? 3 : 4;
    W = Math.max(60, Math.ceil(box.clientWidth / P));
    const cap = dusk && box.parentElement && +box.parentElement.dataset.maxh ? Math.floor(+box.parentElement.dataset.maxh / P) : 96;
    H = window.qrSceneH ? window.qrSceneH : dusk ? Math.max(30, Math.min(240, cap, Math.round(W / (cap > 96 ? 2.3 : 3.3)))) : ({ home: 62, town: 56 }[V] || 58);
    cv.width = W; cv.height = H; cv.style.height = H * P + "px";
    const R = rng(seed), ph = () => R() * 6.28, S = (k, a, f, p) => a * Math.sin(k * f + p);
    fx = { peak: null, ring: null, flies: [], planes: [], birds: [], smoke: [], water: null, beam: null, mast: null, slit: null, balloon: null, boat: null, sat: null, shoot: null, nextShoot: 2 + R() * 6, chimney: null, cart: null, lamp: null, wheel: null };
    wins = [];

    /* ---------- the sky ---------- */
    sky = canvas(W, H); const s = sky.getContext("2d");
    if (dusk) {   // bands from night at the top to the section's colour at the horizon, dithered where they meet
      const B = [[10, 9, 22], mix(ACC, [28, 20, 58], .72), mix(ACC, [40, 26, 60], .3), ACC, mix(ACC, [255, 238, 205], .55)];
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const f = Math.min(B.length - 1.001, Math.max(0, (y / (H * .66)) ** 1.15 * (B.length - 1))), i = Math.floor(f);
        dot(s, x, y, dith(x, y, f - i) ? B[i + 1] : B[i]);
      }
    } else {      // night: a faint glow of colour low over the horizon
      const glow = mix(mix(ACC, [40, 30, 70], .35), [0, 0, 0], .62);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (dith(x, y, Math.max(0, (y - H * .35) / (H * .45)) ** 2 * .32)) dot(s, x, y, glow);
    }
    // the sun at dusk; at night a moon where the place has one (the home page has the northern lights instead)
    body = dusk ? { x: W * ({ town: .7, coast: .72, forest: .74, observatory: .3, mine: .8 }[V] || .28), y: H * .6, r: Math.round(H * .17), sun: true }
      : ({ forest: { x: W * .8, y: H * .2, r: 5 }, plains: { x: W * .2, y: H * .6, r: Math.min(12, Math.round(H * .24)), big: true }, coast: { x: W * .7, y: H * .22, r: 5 }, observatory: { x: W * .2, y: H * .18, r: 4 }, mine: { x: W * .78, y: H * .22, r: 6, coin: true } })[V] || null;
    if (body) {
      body.x = Math.round(body.x); body.y = Math.round(body.y);
      const halo = body.big ? 1.35 : 1.3;
      for (let y = -body.r - 4; y <= body.r + 4; y++) for (let x = -body.r - 4; x <= body.r + 4; x++) {
        const d = Math.hypot(x, y) / body.r, X = body.x + x, Y = body.y + y;
        if (d <= 1) dot(s, X, Y, body.sun ? (dith(X, Y, Math.max(0, y / body.r + .2)) ? mix(ACC, [255, 240, 215], .75) : [255, 246, 228])
          : body.big ? mix([255, 226, 160], ACC, d * .6) : body.coin ? (d > .78 ? [255, 214, 150] : [255, 240, 214]) : [255, 246, 222]);
        else if (!body.sun && d < halo && dith(X, Y, body.big ? (halo - d) * 1.4 : .5)) dot(s, X, Y, mix([0, 0, 0], body.big ? ACC : [255, 246, 222], body.big ? .55 : .3));
      }
    }

    /* ---------- the land ---------- */
    land = canvas(W, H); const l = land.getContext("2d");
    const far = dusk ? mix(ACC, [26, 18, 44], .7) : mix(LAND, [8, 8, 14], .8);
    const near = dusk ? mix(ACC, [10, 8, 18], .88) : mix(LAND, [5, 5, 9], .9);
    const dark = mix(near, [0, 0, 0], .35);
    const rim = dusk ? mix(far, [255, 230, 200], .25) : mix(far, LAND, .3);
    const fill = (ys, col, lit) => { for (let x = 0; x < W; x++) { rect(l, x, ys[x], 1, H - ys[x], col); if (lit) dot(l, x, ys[x], lit); } };
    const prof = (base, amps) => { const p = amps.map(() => ph()); return [...Array(W)].map((_, x) => Math.round(base + amps.reduce((a, [A, f], i) => a + S(x, A, f, p[i]), 0))); };
    const pine = (x, y, h, col = dark) => { for (let k = 0; k < h; k++) { const w = Math.floor((k + 1) / 2); rect(l, x - w, y - h + k, w * 2 + 1, 1, col); } dot(l, x, y, col); };
    const house = (x, y, col = dark, on = .6) => {
      rect(l, x, y - 5, 7, 6, col); for (let k = 0; k < 4; k++) rect(l, x - 1 + k, y - 6 - k, 9 - 2 * k, 1, col);
      wins.push({ x: x + 1, y: y - 4, on: R() < (dusk ? on * .6 : on), w: 2 }, { x: x + 4, y: y - 4, on: R() < (dusk ? on * .4 : on * .7), w: 2 });
    };
    const ground = prof(H * .8, [[2.2, .06], [1, .17]]);
    const flock = () => { fx.birds = [...Array(5)].map((_, i) => ({ dx: i * 5 - (i % 2) * 2, dy: Math.abs(i - 2) * 2 })); fx.birdX = R() * W; };

    if (V === "home") {        // the lopsided peak from my window, a village and pines below
      const peakX = W * (.62 + R() * .1), peakW = Math.min(46, W * .16);
      const ridge = prof(H * .62, [[3.2, .045], [1.6, .11], [.8, .23]]).map((r, x) => { const d = (x - peakX) / peakW; return d > -1 && d < 1.4 ? Math.round(r - (d < 0 ? 1 + d : Math.max(0, 1 - d / 1.4)) ** 1.15 * H * .4) : r; });
      fill(ridge, far, rim); fill(ground, near);
      const px0 = Math.round(peakX); let pk = px0; for (let x = px0 - 12; x <= px0 + 12; x++) if (x >= 0 && x < W && ridge[x] < ridge[pk]) pk = x;
      fx.peak = { x: pk, y: ridge[pk] + 1 };   // the summit: something is hidden up there
      if (dusk) { const rx = Math.round(W * (.14 + R() * .22)); fx.ring = { x: rx, y: Math.min(ground[rx] + 3, Math.round(H * .85)) }; }   // a ring someone lost in the grass
      for (let x = 3; x < W - 3; x += 4 + Math.floor(R() * 10)) if (R() < .55 && !(fx.ring && Math.abs(x - fx.ring.x) < 3)) pine(x, ground[x], 4 + Math.floor(R() * 5));
      const n = Math.max(2, Math.round(W / 70)); for (let i = 0; i < n; i++) { const hx = Math.floor((i + .3 + R() * .4) * W / n); house(hx, ground[hx]); }
      fx.flies = dusk ? [] : [...Array(12)].map(() => ({ x: R() * W, y: H * (.62 + R() * .3), p: ph(), s: .2 + R() * .5, c: [225, 255, 140] }));
    }

    if (V === "forest") {      // a cabin of my own: jagged mountains, a wall of pines, a lake, a shore
      const ridge = [...Array(W)].map((_, x) => Math.round(H * .5 + 4 * Math.abs(Math.sin(x * .07 + 1)) + 5 * Math.abs(Math.sin(x * .031 + 2)) - 3 * Math.abs(Math.sin(x * .13))));
      fill(ridge, far, rim);
      const shore = Math.round(H * .74), lakeEnd = Math.round(H * .9);
      const treeLine = prof(shore - 2, [[1.5, .09], [.8, .3]]);
      fill(treeLine, near);
      // the cabin in a little clearing, a solar panel on the roof, smoke from the chimney
      const cx = Math.round(W * .3), cy = shore - 1;   // the cabin stands on the shore itself, not up on the treeline
      for (let x = cx - 3; x < cx + 15; x++) if (treeLine[x] > cy - 1) rect(l, x, cy - 1, 1, shore - cy + 1, near);
      for (let x = 0; x < W; x += 2 + Math.floor(R() * 2)) if (x < cx - 5 || x > cx + 16) pine(x, treeLine[x] + 1, 6 + Math.floor(R() * 7), mix(near, [0, 0, 0], .2));
      rect(l, cx, cy - 6, 11, 7, dusk ? [58, 40, 30] : [40, 28, 22]);
      for (let k = 0; k < 4; k++) rect(l, cx - 1 + k, cy - 7 - k, 13 - 2 * k, 1, dark);
      rect(l, cx + 7, cy - 12, 2, 4, dark); fx.chimney = { x: cx + 7.5, y: cy - 13 };
      rect(l, cx + 1, cy - 8, 3, 1, [90, 130, 200]); rect(l, cx + 2, cy - 9, 3, 1, [120, 160, 220]);
      wins.push({ x: cx + 2, y: cy - 4, on: true, w: 2, keep: true }, { x: cx + 7, y: cy - 4, on: !dusk, w: 2 });
      // the lake: dark water with still lines, the near shore with reeds
      const water = mix(dusk ? ACC : LAND, [6, 8, 14], dusk ? .55 : .86);
      rect(l, 0, shore, W, lakeEnd - shore, water);
      for (let y = shore + 2; y < lakeEnd; y += 3) for (let x = 0; x < W; x++) if (dith(x, y, .18)) dot(l, x, y, mix(water, [255, 255, 255], .12));
      for (let k = 0; k < 6; k++) if (k % 2 === 0 || k < 2) rect(l, cx + (k & 1), shore + k, 11 - (k & 1), 1, mix(water, dusk ? [58, 40, 30] : [40, 28, 22], .45 - k * .06));
      rect(l, cx + 2, shore + 3, 2, 1, mix(water, [255, 210, 120], .35));
      const front = prof(lakeEnd, [[1, .1]]); fill(front, near);
      for (let x = 2; x < W; x += 3 + Math.floor(R() * 7)) if (R() < .5) rect(l, x, front[x] - 2 - Math.floor(R() * 2), 1, 3, dark);
      fx.water = { y0: shore, y1: lakeEnd };
    }

    if (V === "town") {        // a skyline: blocks of different heights with a grid of windows
      fill(ground, near);
      // a long hill on the left, rising out of the ground and running on behind the town, with big white letters on it; one has fallen
      const hw = Math.max(46, Math.round(W * .2)), x0 = dusk ? Math.round(W * .1) : 0, hc = x0 + hw * .45, hy = Math.round(H * .42);
      const hill = [...Array(W)].map((_, x) => { const d = (x - hc) / (hw * (x < hc ? .9 : 1.5)); return Math.min(ground[x], Math.round(hy + (1 - Math.cos(Math.min(1, Math.abs(d)) * Math.PI)) / 2 * (ground[x] - hy) + S(x, .8, .3, 1))); });
      for (let x = 0; x < W; x++) if (hill[x] < ground[x]) { rect(l, x, hill[x], 1, ground[x] - hill[x], far); dot(l, x, hill[x], rim); }
      for (let x = 2; x < W; x += 4 + Math.floor(R() * 6)) if (hill[x] < ground[x] - 3 && R() < .5 && Math.abs(x - hc) > 22) pine(x, hill[x] + 2, 3 + Math.floor(R() * 3), mix(far, [0, 0, 0], .3));
      const F = { Q: [7, 5, 5, 7, 1], R: [6, 5, 6, 5, 5], U: [5, 5, 5, 5, 7], S: [7, 4, 7, 1, 7], T: [7, 2, 2, 2, 2], 4: [5, 5, 7, 1, 1] };
      const sign = dusk ? [236, 230, 220] : [150, 150, 160];
      [..."QRUST4"].forEach((ch, i) => { const lx = Math.round(hc) - 16 + i * 5, ly = Math.round((Math.max(...hill.slice(lx, lx + 3)) + hill[Math.round(hc)]) / 2) + 6; F[ch].forEach((row, r) => { for (let c = 0; c < 3; c++) if (row & (4 >> c)) dot(l, lx + c, ly - 5 + r, sign); }); });
      const fx4 = Math.round(hc) + 16, fy4 = hill[fx4] + 8;   // the last 4, lying on its side further down the slope
      F[4].forEach((row, r) => { for (let c = 0; c < 3; c++) if (row & (4 >> c)) dot(l, fx4 + r, fy4 + c - 2, sign); });
      let x = Math.round(x0 + hw * .9);
      while (x < W - 6) {
        const bw = 6 + Math.floor(R() * 9), bh = 10 + Math.floor(R() * (H * (dusk ? .36 : .55))), t0 = ground[x] - bh;
        rect(l, x, t0, bw, bh + 6, mix(near, ACC, .08));
        for (let wy = t0 + 2; wy < ground[x] - 2; wy += 3) for (let wx = x + 1; wx < x + bw - 1; wx += 2) wins.push({ x: wx, y: wy, on: R() < (dusk ? .18 : .35), cool: R() < .25 });
        if (bh > H * .4 && !fx.mast) { fx.mast = { x: x + (bw >> 1), y: t0 - 4 }; rect(l, fx.mast.x, t0 - 3, 1, 3, near); }
        x += bw + 1 + Math.floor(R() * 4);
      }
    }

    if (V === "plains") {      // open fields, a road to the horizon, one big tree to think under
      const hz = Math.round(H * .68);
      fill(prof(hz - 3, [[1.4, .03], [.6, .09]]), far, rim);
      rect(l, 0, hz, W, H - hz, near);
      for (let y = hz + 1, gap = 1; y < H; y += gap, gap = Math.min(5, gap + .7)) for (let x = 0; x < W; x++) if (dith(x, Math.round(y), .35)) dot(l, x, y, mix(near, ACC, dusk ? .22 : .1));   // furrows, wider as they come closer
      const rx = W * .44;   // the road
      for (let y = hz; y < H; y++) { const k = (y - hz) / (H - hz), w = 1 + k * 16, c = rx + (1 - k) * W * .08; rect(l, c - w / 2, y, Math.ceil(w), 1, mix(near, ACC, dusk ? .4 : .2)); }
      const tx = Math.round(W * .72), ty = hz + 2, r = Math.max(6, Math.round(H * .13));   // the tree
      rect(l, tx, ty - r - 4, 2, r + 5, dark);
      for (let y = -r; y <= r; y++) for (let x = -r - 3; x <= r + 3; x++) { const d = Math.hypot(x / 1.3, y) / r; if (d < .82 || (d < 1 && dith(tx + x, ty - r - 6 + y, (1 - d) * 5))) dot(l, tx + x, ty - r - 6 + y, dark); }
      flock();
    }

    if (V === "observatory") { // a hill with an observatory, fireflies, a balloon drifting by
      fill(prof(H * .62, [[2.5, .05], [1, .14]]), far, rim);
      const hx = W * .62, hill = [...Array(W)].map((_, x) => Math.round(Math.min(H * .84 + S(x, 1.2, .08, 1), H * .5 + ((x - hx) / (W * .2)) ** 2 * H * .32)));
      fill(hill, near);
      const dx = Math.round(hx), dy = hill[dx], r = 6;
      rect(l, dx - 6, dy - 5, 13, 6, [36, 34, 44]);
      for (let y = -r; y <= 0; y++) for (let x = -r; x <= r; x++) if (Math.hypot(x, y) <= r) dot(l, dx + x, dy - 5 + y, [52, 50, 64]);
      for (let k = 0; k < 7; k++) dot(l, dx + 2 + k, dy - 9 - k, [90, 88, 104]);          // the telescope, poking out
      fx.slit = { x: dx + 1, y: dy - 10 };
      for (let x = 3; x < W - 3; x += 5 + Math.floor(R() * 9)) if (R() < .5 && Math.abs(x - dx) > 12) pine(x, hill[x] + 1, 4 + Math.floor(R() * 4));
      fx.flies = dusk ? [] : [...Array(20)].map(() => ({ x: R() * W, y: H * (.66 + R() * .3), p: ph(), s: .2 + R() * .5, c: R() < .4 ? [255, 150, 200] : [225, 255, 140] }));
      fx.balloon = flown ? null : { x: R() * W, y: H * (dusk ? .3 : .26), s: .5 + R() * .3 };
    }

    if (V === "coast") {       // a cliff with a lighthouse, the sea, a boat, paper planes with messages
      const sl = Math.round(H * .66), edge = Math.round(W * .3);
      fill([...Array(W)].map((_, x) => x > W * .55 ? Math.round(sl - 1 - 2 * Math.max(0, Math.sin(x * .05))) : H), far);   // far islands
      const sea = mix(dusk ? ACC : LAND, [6, 8, 16], dusk ? .55 : .86);
      rect(l, 0, sl, W, H - sl, sea);
      for (let y = sl + 2, gap = 2; y < H; y += gap, gap = Math.min(5, gap + .6)) for (let x = 0; x < W; x++) if (dith(x, Math.round(y), .16)) dot(l, x, y, mix(sea, [255, 255, 255], .16));
      const cliff = [...Array(W)].map((_, x) => x <= edge ? Math.round(sl - 7 + S(x, 1.2, .09, 2)) : H);
      fill(cliff, near); rect(l, edge - 1, cliff[edge - 1], 2, H, dark);
      const lx = edge - 7, ly = cliff[lx];
      for (let k = 0; k < 15; k++) { const w = k < 6 ? 5 : 4; rect(l, lx - (w >> 1), ly - k, w, 1, Math.floor(k / 3) % 2 ? mix(ACC, [255, 255, 255], .2) : [236, 232, 224]); }
      rect(l, lx - 2, ly - 18, 5, 3, [40, 36, 48]); rect(l, lx - 3, ly - 16, 7, 1, dark); dot(l, lx, ly - 19, dark);
      fx.beam = { x: lx, y: ly - 17 };
      house(lx - 14, cliff[lx - 14], dark, .7);
      fx.water = { y0: sl, y1: H };
      fx.boat = { x: W * .6, y: sl + 4, s: .6 };
      fx.planes = [...Array(Math.max(2, Math.round(W / 140)))].map(() => ({ x: R() * W, y: 5 + R() * (H * .3), s: .25 + R() * .25, p: ph() }));
    }

    if (V === "mine") {        // a mine in the hills: rock, a timbered entrance, a headframe with a turning wheel, rails, a cart bringing out ore
      fill(prof(H * .56, [[2.4, .04], [1.2, .11]]), far, rim);
      const hx = W * .34, hw = Math.max(44, W * .2), ey = Math.round(H * .8);
      const hill = [...Array(W)].map((_, x) => { const d = Math.abs(x - hx) / hw; return Math.round(Math.min(ey + 1, H * .42 + (d < 1 ? (1 - Math.cos(d * Math.PI)) / 2 : 1 + (d - 1) * .3) * (ey - H * .42) + S(x, 1.6, .17, 1) + S(x, .8, .41, 2))); });
      fill(hill, near, mix(near, ACC, .25));
      for (let i = 0; i < W * 1.2; i++) { const x = Math.floor(R() * W), y = hill[x] + 2 + Math.floor(R() * 12); if (y < ey - 1) dot(l, x, y, mix(near, ACC, .12 + R() * .1)); }   // ore glints in the rock
      const ex = Math.round(hx + hw * .22);                // the entrance: a dark arch in timber
      for (let y = -8; y <= 0; y++) for (let x = -4; x <= 4; x++) if (y > -5 || Math.hypot(x, (y + 5) * 1.2) <= 4.4) dot(l, ex + x, ey + y, [4, 3, 6]);
      const wood = dusk ? [92, 60, 34] : [64, 42, 26];
      rect(l, ex - 5, ey - 8, 2, 9, wood); rect(l, ex + 4, ey - 8, 2, 9, wood); rect(l, ex - 6, ey - 10, 13, 2, mix(wood, [255, 255, 255], .1));
      fx.lamp = { x: ex + 7, y: ey - 7 }; rect(l, ex + 6, ey - 8, 3, 1, dark);
      const tx = Math.round(hx - hw * .24), ty = (() => { let lo = 0; for (const x of [tx - 4, tx + 4]) { const c = l.getImageData(x, 0, 1, H).data; let y = Math.round(H * .3); while (y < H && c[y * 4 + 3] === 0) y++; lo = Math.max(lo, y); } return lo + 1; })(), th = Math.max(9, Math.min(Math.round(H * .26), ty - Math.round(H * .3)));   // the headframe up on the shoulder
      for (let k = 0; k < th; k++) { const w = Math.round(1 + (k / th) * 4); dot(l, tx - w, ty - th + k, wood); dot(l, tx + w, ty - th + k, wood); if (k % 4 === 2) rect(l, tx - w, ty - th + k, w * 2 + 1, 1, wood); }
      for (let k = 0; k < th * .8; k++) dot(l, tx + 2 + k * .55, ty - th + 1 + k, wood);   // the back leg
      fx.wheel = { x: tx, y: ty - th - 3, r: 3 };
      rect(l, 0, ey + 1, W, H - ey - 1, near);
      for (let x = ex - 3; x < W; x++) { dot(l, x, ey, [96, 92, 100]); if (x % 3 === 0) dot(l, x, ey + 1, wood); }   // the rails and their sleepers
      for (let x = 3; x < W - 3; x += 4 + Math.floor(R() * 9)) if (R() < .55 && Math.abs(x - hx) > hw * 1.1) pine(x, Math.min(hill[x], ey) + 1, 4 + Math.floor(R() * 5));
      const px = Math.round(W * .66), pr = 7;              // the heap of what came out, glowing a little
      for (let y = -pr; y <= 0; y++) for (let x = -pr * 2; x <= pr * 2; x++) if (Math.hypot(x / 2, y) <= pr) dot(l, px + x, ey + y, R() < .14 ? mix(ACC, [255, 230, 170], .3) : mix(near, ACC, .18 + (-y / pr) * .1));
      fx.cart = { x0: ex, x1: px - pr * 2 - 5, y: ey - 1, k: R() };
      house(Math.round(W * .84), ey + 1, dark, .7);
    }
    if (V === "radio") {       // where the site lives: a house with the home server and a dish, power lines, a radio mast
      fill(prof(H * .64, [[2, .04], [1, .12]]), far, rim);
      fill(ground, near);
      const line = dusk ? dark : mix(far, [255, 255, 255], .1);
      const hx = Math.round(W * .24); house(hx, ground[hx], dark, .9);
      wins.push({ x: hx + 1, y: ground[hx] - 2, on: true, w: 1, server: true });                 // the server's little light
      rect(l, hx + 6, ground[hx] - 11, 1, 3, dark); rect(l, hx + 4, ground[hx] - 13, 4, 1, dark); dot(l, hx + 3, ground[hx] - 14, dark); dot(l, hx + 8, ground[hx] - 14, dark);   // the dish
      const poles = []; for (let x = 6; x < W; x += 34) poles.push([x, ground[Math.min(W - 1, x)]]);
      for (const [x, y] of poles) { rect(l, x, y - 12, 1, 12, line); rect(l, x - 2, y - 11, 5, 1, line); }
      for (let i = 0; i < poles.length - 1; i++) { const [a, ya] = poles[i], [b, yb] = poles[i + 1];
        for (let x = a; x <= b; x++) { const k = (x - a) / (b - a); dot(l, x, ya - 11 + (yb - ya) * k + 12 * k * (1 - k), mix(line, [120, 120, 130], .25)); } }
      const mx = Math.round(W * .8), my = ground[mx], mh = Math.round(H * .55);
      for (let k = 0; k < mh; k++) { const w = Math.max(1, Math.round((k / mh) * 5)); dot(l, mx - w, my - mh + k, line); dot(l, mx + w, my - mh + k, line); if (k % 4 === 0) rect(l, mx - w, my - mh + k, w * 2 + 1, 1, line); }
      fx.mast = { x: mx, y: my - mh - 1 };
      if (!dusk) fx.sat = { x: -5, y: 4 + R() * H * .2, v: 2.2, wait: 3 + R() * 5 };
    }

    // what's land and what's sky: the top of the land in each column, for the stars and the shooting stars
    const id = l.getImageData(0, 0, W, H).data; top = new Array(W).fill(H);
    for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) if (id[(y * W + x) * 4 + 3]) { top[x] = y; break; }
    stars = [];
    const ns = Math.round(W * H / (dusk ? 900 : 90));
    for (let i = 0; i < ns; i++) { const x = Math.floor(R() * W), y = Math.floor(R() * (dusk ? H * .22 : top[x] - 3)); if (y > 0 && !(body && Math.hypot(x - body.x, y - body.y) < body.r * 1.6)) stars.push({ x, y, p: ph(), s: .6 + R() * 1.6, b: R() < .12 }); }
    if (dusk && V !== "coast" && !fx.birds.length) flock();

    // the edges: at dusk the picture dissolves into the page on every side (at night the sky is already as dark as the page)
    mask = canvas(W, H); const m = mask.getContext("2d"); m.fillStyle = "#000";
    const fw = Math.max(10, W * .1), ft = H * .28, fb = H * .14;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const e = dusk ? Math.min(1, x / fw, (W - 1 - x) / fw, y / ft, (H - 1 - y) / fb) : 1;
      if (!dith(x, y, e)) m.fillRect(x, y, 1, 1);
    }
  }

  function plane(x, y) { // a 6×3 paper plane
    for (const [a, b] of [[0, 0], [1, 0], [2, 0], [3, 1], [4, 1], [5, 1], [1, 1], [2, 1], [0, 2], [1, 2], [2, 2]]) dot(g, x + a, y + b, [255, 255, 255]);
    dot(g, x + 2, y + 1, mix(ACC, [255, 255, 255], .3));
  }

  let t = 0, last = 0, raf = 0, visible = false;
  function frame(now) {
    raf = 0;
    if (!still && now - last < 80) { raf = requestAnimationFrame(frame); return; }   // ~12 frames a second is plenty for pixels
    const dt = last ? Math.min(.2, (now - last) / 1000) : 0; last = now; t += dt;
    g.globalCompositeOperation = "source-over";
    g.clearRect(0, 0, W, H);
    g.drawImage(sky, 0, 0);
    for (const s of stars) { const v = .5 + .5 * Math.sin(t * s.s + s.p); if (v > .35) dot(g, s.x, s.y, s.b ? mix(ACC, [255, 255, 255], .5) : v > .8 ? [255, 255, 255] : [138, 138, 150]); }
    if (V === "home" && !dusk) {   // the northern lights: dithered curtains that sway
      for (let x = 0; x < W; x++) {
        const y0 = Math.round(H * .14 + 3 * Math.sin(x * .045 + t * .3) + 1.5 * Math.sin(x * .12 - t * .55));
        const len = 9 + Math.round(5 * Math.sin(x * .07 + t * .45)), a = Math.max(0, .1 + .55 * Math.sin(x * .025 - t * .22) * Math.sin(x * .011 + t * .07));
        for (let k = 0; k < len; k++) if (dith(x, y0 + k, a * (1 - k / len) ** 1.4)) dot(g, x, y0 + k, k < len * .4 ? [190, 255, 215] : mix([127, 224, 168], [180, 156, 240], Math.max(0, Math.sin(x * .02 + t * .2))));
      }
    }
    if (fx.sat && !still) {        // a satellite crossing the sky, blinking
      const s = fx.sat; if (s.wait > 0) s.wait -= dt; else { s.x += dt * s.v; if (s.x > W + 5) { s.x = -5; s.wait = 8 + Math.random() * 10; } }
      if (s.wait <= 0 && Math.sin(t * 6) > -.3) dot(g, s.x, s.y + s.x * .08, [255, 255, 255]);
    }
    if (!dusk && fx.shower > t && !fx.shoot && Math.random() < .5) fx.nextShoot = 0;   // starman: one after another
    if (!still && (!dusk || fx.shoot)) {   // a shooting star now and then (and wherever you click the sky)
      if (!dusk) fx.nextShoot -= dt;
      if (!dusk && !fx.shoot && fx.nextShoot <= 0) fx.shoot = { x: W * (.3 + Math.random() * .65), y: 2 + Math.random() * H * .2, k: 0 };
      if (fx.shoot) {
        const s = fx.shoot; s.k += dt * 38;
        for (let i = 0; i < 7; i++) { const x = Math.round(s.x - s.k + i), y = Math.round(s.y + (s.k - i) * .45); if (x >= 0 && x < W && y < top[x]) dot(g, x, y, i < 2 ? [255, 255, 255] : i < 4 ? [200, 200, 216] : [85, 85, 106]); }
        if (s.k > 26) { fx.shoot = null; fx.nextShoot = 6 + Math.random() * 10; }
      }
    }
    if (fx.balloon) {              // a hot-air balloon, striped in the Lab's colour
      const b = fx.balloon;
      if (b.ty != null) b.y += still ? b.ty - b.y : (b.ty - b.y) * Math.min(1, dt * 2.5);   // climbing: it keeps the height it was given
      if (!still) { b.x += dt * 1.6 * b.s; if (b.x > W + 8) b.x = -8; if (b.ty == null) { if (b.lift > 0) { b.y -= dt * 6; b.lift -= dt; } else if (b.y < b.y0) b.y += dt * 1.5; } }
      const bx = Math.round(b.x), by = Math.round(b.y + Math.sin(t * .7) * 1.2);
      balloonAt(g, bx, by);
      if (b.ty != null && b.y < 5) {   // its top is at the edge of the picture: from here on it flies over the page itself
        const r = cv.getBoundingClientRect(), k = r.width / W;
        flown = true; fx.balloon = null;
        fly(r.left + bx * k, r.top + by * k + scrollY, k, (b.y - b.ty) * k);
      }
    }
    g.drawImage(land, 0, 0);
    if (!dusk && fx.monolith > t) {   // a black slab, standing where it wasn't before
      const mx = Math.round(W * .5), my = top[mx];
      for (let k = 0; k < 14; k++) { rect(g, mx - 2, my - 14 + k, 5, 1, [4, 4, 6]); dot(g, mx - 3, my - 14 + k, [70, 70, 80]); }
      rect(g, mx - 3, my - 15, 6, 1, [110, 110, 120]);
    }
    if (fx.water && body) {        // light on the water: a broken path under the sun or the moon
      const w = fx.water;
      for (let y = w.y0 + 1; y < w.y1; y += 2) if (still || Math.sin(t * 2.2 + y * 1.7) > -.2) {
        const half = 1 + (y - w.y0) * .35 + Math.sin(t * 1.5 + y) * 1.2;
        rect(g, body.x - half, y, Math.max(1, Math.round(half * 2)), 1, body.sun ? mix(ACC, [255, 240, 215], .6) : [230, 226, 210]);
      }
    }
    if (fx.beam) {                 // the lighthouse sweeps the sea
      if (fx.fast > t && !still) fx.beamT = (fx.beamT || 0) + dt * 3; const a = (t + (fx.beamT || 0)) * .9, c = Math.cos(a), dir = c > 0 ? 1 : -1, len = Math.abs(c) * W * .5;
      for (let d = 2; d < len; d++) { const hh = d * .1; for (let y = -hh; y <= hh; y++) { const X = fx.beam.x + dir * d, Y = Math.round(fx.beam.y + y); if (X >= 0 && X < W && dith(X, Y, .45 * (1 - d / len) * Math.abs(c))) dot(g, X, Y, [255, 236, 180]); } }
      dot(g, fx.beam.x, fx.beam.y, [255, 236, 180]); dot(g, fx.beam.x - 1, fx.beam.y, [255, 220, 150]); dot(g, fx.beam.x + 1, fx.beam.y, [255, 220, 150]);
    }
    if (fx.boat) {                 // a little sailing boat
      const b = fx.boat; if (!still) { b.x += dt * 1.1 * b.s * (fx.fast > t ? 6 : 1); if (b.x > W + 8) b.x = -8; }
      const bx = Math.round(b.x), by = b.y + (Math.sin(t * 1.6) > .3 ? 1 : 0);
      rect(g, bx - 3, by, 7, 1, [40, 30, 26]); rect(g, bx - 2, by + 1, 5, 1, [40, 30, 26]); rect(g, bx, by - 6, 1, 6, [40, 30, 26]);
      for (let k = 0; k < 5; k++) rect(g, bx + 1, by - 6 + k, Math.ceil((k + 1) * .7), 1, [240, 236, 226]);
    }
    // windows: warm light, and now and then someone turns one on or off
    if (!still && Math.random() < dt * (V === "town" ? 3 : .5) && wins.length) { const w = wins[(Math.random() * wins.length) | 0]; if (!w.server && !w.keep) w.on = !w.on; }
    if (fx.ring) { const r = fx.ring, glint = (t % 5) < .35; dot(g, r.x, r.y, glint ? [255, 236, 160] : [150, 118, 52]); if (glint) for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) dot(g, r.x + a, r.y + b, [200, 160, 70]); }
    for (const w of wins) if (w.on) { g.fillStyle = w.server ? (Math.sin(t * 5) > 0 ? "#7fe0a8" : "#2c5a42") : w.cool ? css(mix(ACC, [255, 255, 255], .4)) : "#ffd27a"; g.fillRect(w.x, w.y, w.w || 1, 1); }
    if (fx.cart) {                 // the cart: out of the mine with ore, empty back in
      const c = fx.cart; if (!still) c.k = (c.k + dt / (fx.fast > t ? 3 : 14)) % 1;
      const ph = c.k < .5 ? c.k * 2 : 2 - c.k * 2, full = c.k < .5, x = Math.round(c.x0 + (c.x1 - c.x0) * (ph < .1 ? 0 : (ph - .1) / .9));
      if (x > c.x0 + 3) {
        rect(g, x - 3, c.y - 4, 7, 4, [58, 54, 62]); rect(g, x - 4, c.y - 5, 9, 1, [96, 92, 100]);
        dot(g, x - 2, c.y, [20, 20, 24]); dot(g, x + 2, c.y, [20, 20, 24]);
        if (full) { rect(g, x - 3, c.y - 6, 7, 1, ACC); dot(g, x - 1, c.y - 7, mix(ACC, [255, 236, 190], .5)); dot(g, x + 1, c.y - 7, ACC); }
      }
    }
    if (fx.wheel) {                // the winding wheel turns while the cart is moving
      if (fx.fast > t && !still) fx.wheelT = (fx.wheelT || 0) + dt * 6; const w = fx.wheel, a = still ? 0 : t * 1.4 + (fx.wheelT || 0), col = dusk ? [92, 60, 34] : [96, 70, 46];
      for (let k = 0; k < 16; k++) { const q = k / 16 * 6.283; dot(g, w.x + Math.round(Math.cos(q) * w.r), w.y + Math.round(Math.sin(q) * w.r), col); }
      for (let k = 0; k < 2; k++) { const q = a + k * 1.571; for (let r = -w.r; r <= w.r; r++) dot(g, w.x + Math.round(Math.cos(q) * r), w.y + Math.round(Math.sin(q) * r), col); }
    }
    if (fx.lamp) { const on = Math.sin(t * 7) > -.85; dot(g, fx.lamp.x, fx.lamp.y, on ? [255, 214, 120] : [150, 110, 60]); if (on && !dusk) for (const [a, b] of [[-1, 0], [1, 0], [0, 1]]) if (dith(fx.lamp.x + a, fx.lamp.y + b, .5)) dot(g, fx.lamp.x + a, fx.lamp.y + b, [120, 84, 40]); }
    if (fx.slit) rect(g, fx.slit.x, fx.slit.y, 1, 3, Math.sin(t * (fx.fast > t ? 9 : .8)) > -.6 ? [255, 214, 140] : [120, 96, 70]);
    if (fx.mast) rect(g, fx.mast.x, fx.mast.y, 1, 1, Math.sin(t * (fx.fast > t ? 16 : 3)) > 0 ? [255, 90, 90] : [90, 30, 30]);
    if (fx.chimney) {              // smoke from the cabin
      if (!still && Math.random() < dt * 3) fx.smoke.push({ x: fx.chimney.x, y: fx.chimney.y, a: 0 });
      if (still && !fx.smoke.length) for (let k = 0; k < 8; k++) fx.smoke.push({ x: fx.chimney.x + k * .6, y: fx.chimney.y - k * 1.6, a: k * .5 });
      fx.smoke = fx.smoke.filter(p => (p.a += still ? 0 : dt) < 4.5);
      for (const p of fx.smoke) { if (!still) { p.y -= dt * 2.6; p.x += dt * (1.1 + Math.sin(p.a * 2) * .6); } if (dith(Math.round(p.x), Math.round(p.y), 1 - p.a / 4.5)) dot(g, p.x, p.y, dusk ? [235, 230, 240] : [150, 150, 160]); }
    }
    for (const f of fx.flies) {
      const x = Math.round(f.x + 6 * Math.sin(t * f.s + f.p)), y = Math.round(f.y + 3 * Math.sin(t * f.s * 1.7 + f.p));
      if (Math.sin(t * 2 * f.s + f.p * 3) > -.2) dot(g, ((x % W) + W) % W, y, f.c);
    }
    for (const p of fx.planes) { if (!still) p.x += dt * 14 * p.s; if (p.x > W + 8) p.x = -8; plane(Math.round(p.x), Math.round(p.y + 2 * Math.sin(t * .8 + p.p))); }
    if (fx.birds.length) {
      if (!still) { fx.birdX += dt * 6; if (fx.birdX > W + 30) fx.birdX = -30; }
      const flap = Math.sin(t * 6) > 0, col = dusk ? mix(ACC, [8, 6, 14], .8) : mix(ACC, [255, 255, 255], .25);
      for (const b of fx.birds) { const x = Math.round(fx.birdX + b.dx), y = Math.round(H * .3 + b.dy + Math.sin(t + b.dx) * .6);
        dot(g, x - 1, y - (flap ? 1 : 0), col); dot(g, x, y, col); dot(g, x + 1, y - (flap ? 1 : 0), col); }
    }
    g.globalCompositeOperation = "destination-out"; g.drawImage(mask, 0, 0); g.globalCompositeOperation = "source-over";
    if (!still && visible) raf = requestAnimationFrame(frame);
  }
  const go = () => { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } };
  if (!dusk) addEventListener("qr:scene", ev => { if (ev.detail === "monolith") fx.monolith = t + 40; if (ev.detail === "starman") fx.shower = t + 7; go(); });
  build(); requestAnimationFrame(frame);
  /* things you can click: the sky (a shooting star), lit windows (on and off), and whatever lives in this place */
  const at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
  const near = (o, x, y, d) => o && Math.hypot(o.x - x, o.y - y) < d;
  const target = (x, y) => {
    if (near(fx.chimney, x, y, 7)) return "smoke";
    if (fx.beam && near(fx.beam, x, y, 7)) return "beam";
    if (fx.balloon && near(fx.balloon, x, y, 7)) return "balloon";
    if (fx.boat && near(fx.boat, x, y, 7)) return "boat";
    if ((fx.wheel && near(fx.wheel, x, y, 8)) || (fx.cart && Math.abs(y - fx.cart.y) < 6 && x > fx.cart.x0 - 6 && x < fx.cart.x1 + 6) || near(fx.lamp, x, y, 5)) return "mine";
    if ((fx.mast && near(fx.mast, x, y, 6)) || (fx.slit && near(fx.slit, x, y, 6))) return "fast";
    if (near(fx.ring, x, y, 4)) return "ring";
    if (near(fx.peak, x, y, 5)) return "peak";
    if (wins.some(w => Math.abs(w.x - x) < 2.5 && Math.abs(w.y - y) < 2.5)) return "window";
    if (fx.birds.length && Math.abs(fx.birdX + 10 - x) < 16 && Math.abs(H * .3 - y) < 6) return "birds";
    const c = Math.max(0, Math.min(W - 1, Math.round(x)));
    if (y < top[c] - 2) return "sky";
    return null;
  };
  cv.style.pointerEvents = "auto";
  cv.addEventListener("mousemove", e => { const [x, y] = at(e), k = target(x, y); cv.style.cursor = k && k !== "sky" ? "pointer" : k === "sky" ? "crosshair" : ""; });
  cv.addEventListener("click", e => {
    const [x, y] = at(e), k = target(x, y); if (!k) return;
    const ach = id => V === "home" && window.qrAch && qrAch.unlock(id), Tr = s => (window.qrT ? qrT(s) : s);
    if (k === "sky") { fx.shoot = { x: x + 8, y: Math.max(1, y - 3), k: 0 }; ach("rocket"); }
    if (k === "peak" && window.qrHunt) qrHunt.letter(1);   // something was left on the summit
    if (k === "ring") {
      const h = document.documentElement;
      if (!h.classList.contains("wraith")) { h.classList.add("wraith"); setTimeout(() => h.classList.remove("wraith"), 5200); ach("ring");
        window.qrToast && qrToast(`<b>${Tr("You put on the ring.")}</b> ${Tr("For a moment, nobody can see you. For longer, there is")} <a href="digital-autonomy.html#g-tor">Tor</a>.`); }
    }
    if (k === "smoke") for (let i = 0; i < 14; i++) fx.smoke.push({ x: fx.chimney.x + Math.random() * 2, y: fx.chimney.y - Math.random() * 3, a: Math.random() * .6 });
    if (k === "beam" || k === "boat" || k === "mine" || k === "fast") fx.fast = t + 3;
    if (k === "balloon") { const b = fx.balloon; if (climb) b.ty = Math.min(b.ty == null ? b.y : b.ty, b.y) - 10; else { b.y0 = b.y0 || b.y; b.lift = 1.2; } }
    if (k === "window") { const w = wins.filter(w => Math.abs(w.x - x) < 2.5 && Math.abs(w.y - y) < 2.5)[0]; if (w && !w.server) { w.on = !w.on; if (!w.on) ach("lamp"); } }
    if (k === "birds") { fx.birdX += 40; ach("spider"); }
    if (still) requestAnimationFrame(frame); else go();
  });
  new IntersectionObserver(e => { visible = e[0].isIntersecting; if (visible) go(); }, { rootMargin: "100px" }).observe(box);
  let rw = innerWidth;
  addEventListener("resize", () => { if (innerWidth === rw) return; rw = innerWidth; build(); go(); if (still) requestAnimationFrame(frame); });
  if (dusk) addEventListener("qr:refit", () => { build(); go(); if (still) requestAnimationFrame(frame); });   // the intro asked for a lower picture
  document.addEventListener("visibilitychange", () => { if (!document.hidden && visible) go(); });
}

/* the balloon, 9 pixels round, striped in the section's colour, with its basket */
function balloonAt(c, bx, by) {
  const px = (x, y, col) => { c.fillStyle = css(col); c.fillRect(x, y, 1, 1); };
  for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) if (Math.hypot(x, y * 1.1) <= 4.3) px(bx + x, by + y, ((x + 8) >> 1) % 2 ? ACC : [250, 240, 230]);
  px(bx - 2, by + 5, [90, 80, 80]); px(bx + 2, by + 5, [90, 80, 80]); c.fillStyle = css([120, 84, 60]); c.fillRect(bx - 1, by + 6, 3, 2);
}

/* Lab only: the balloon has left the picture at the bottom. Each click sends it a good way further up the page
   (and the page follows it); the last click, just under the very top, is one too many and it pops. */
function fly(vx, docY, P, rest) {
  const U = 41, C = 20, c = canvas(U, U), g = c.getContext("2d");
  const el = document.createElement("div"); el.className = "px-fly"; el.setAttribute("aria-hidden", "true");
  c.style.width = c.style.height = U * P + "px"; el.appendChild(c);
  const hit = document.createElement("i"); Object.assign(hit.style, { left: (C - 8) * P + "px", top: (C - 8) * P + "px", width: 17 * P + "px", height: 20 * P + "px" });
  el.appendChild(hit); document.body.appendChild(el);
  const top = Math.max(8 * P, 110);                         // where it goes up: just below the top of the page, with room left for the fire
  if (document.fonts) document.fonts.load("16px Tiny5").catch(() => {});
  const step = () => Math.max(240, innerHeight * .6, document.documentElement.scrollHeight / 16);   // about 15 clicks, however long the page
  let y = docY, ty = docY - Math.max(0, rest), t = 0, last = 0, last1 = false;
  const follow = to => { const want = Math.max(0, to - innerHeight * .45); if (want < scrollY - 4) scrollTo({ top: want, behavior: still ? "auto" : "smooth" }); };
  hit.addEventListener("click", () => {
    if (last1) return;
    if (ty - step() <= top + step() * .35) { ty = top; last1 = true; follow(0); }   // not enough room for another climb: this one is the last
    else { ty -= step(); follow(ty); }
  });
  function frame(now) {
    const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now; t += dt;
    y += still ? ty - y : (ty - y) * Math.min(1, dt * 2.2);
    const lo = 16 * P, hi = Math.max(lo, document.documentElement.clientWidth - 16 * P), want = Math.min(hi, Math.max(lo, vx));   // never half off the side of the screen
    vx += still ? want - vx : (want - vx) * Math.min(1, dt * 2);
    const sway = still ? 0 : Math.sin(t * .4) * 3 * P, bob = still ? 0 : Math.sin(t * .7) * 1.2 * P;
    if (last1 && Math.abs(y - ty) < P * 1.5) { el.remove(); boom(vx + sway, y - scrollY + bob, P); return; }   // there: one click too many
    el.style.transform = `translate(${Math.round(vx - C * P - P / 2 + sway)}px, ${Math.round(y - scrollY - C * P - P / 2 + bob)}px)`;
    g.clearRect(0, 0, U, U); balloonAt(g, C, C);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

/* ...and it goes up in flames, far more than a balloon ever should: a white-out, a fireball where it was, shock rings
   across the whole screen, and then a mushroom cloud that rises from the bottom of the screen and fills it, burning from
   white through yellow, orange and red down to smoke, with a dust skirt rolling along the ground, sparks, the page shaking
   and a huge BOOM. All in the same big pixels as everything else, gone again after a few seconds. */
function boom(cx, cy, P) {
  const S = innerWidth < 600 ? 3 : 4, W = Math.ceil(innerWidth / S), H = Math.ceil(innerHeight / S);
  const c = canvas(W, H), g = c.getContext("2d");
  c.className = "px-boom"; c.setAttribute("aria-hidden", "true"); c.style.width = W * S + "px"; c.style.height = H * S + "px";
  const tint = document.createElement("div"); tint.className = "px-boom-tint";
  document.body.append(tint, c);
  const rnd = Math.random, ease = x => 1 - (1 - Math.max(0, Math.min(1, x))) ** 3;
  const FIRE = [[255, 255, 240], [255, 244, 160], [255, 204, 70], [250, 140, 34], [226, 76, 24], [150, 36, 22], [84, 46, 44], [52, 42, 48], [34, 30, 36]];
  const BX = cx / S, BY = cy / S, GX = W / 2, GY = H + 3;                       // where the balloon was; ground zero below the screen
  const RX = Math.min(W * .46, H * .62), RY = RX * .5, END = 7;
  const F = new Float32Array(W * H);
  const sparks = [...Array(160)].map(() => ({ a: rnd() * 6.28, v: 20 + rnd() * 90, life: .7 + rnd() * 1.6, hot: rnd() < .6 }));
  const shreds = [...Array(18)].map((_, i) => ({ a: rnd() * 6.28, v: 10 + rnd() * 25, spin: rnd() * 9, c: i % 2 ? ACC : [250, 240, 230] }));
  const dust = [...Array(90)].map(() => ({ x: rnd(), v: .4 + rnd(), y: rnd() * 6 }));
  const cap = [...Array(16)].map((_, i) => ({ a: i / 16 * 6.28, r: .5 + rnd() * .25, w: rnd() * 6.28 }));
  const NS = Math.max(12, Math.ceil(H * .66 / Math.max(2, RX * .12))), stem = [...Array(NS)].map((_, i) => ({ h: i / (NS - 1), w: rnd() * 6.28, r: .9 + rnd() * .3 }));   // close enough to make one column, however tall the screen
  const skirt = [...Array(14)].map((_, i) => ({ x: i / 13 * 2 - 1, r: .7 + rnd() * .5, w: rnd() * 6.28 }));
  const body = document.body;
  let t0 = 0, bx0 = W, by0 = H, bx1 = 0, by1 = 0;
  const puff = (x, y, r) => {                                                     // one round puff into the field
    if (r < 1) return; const xa = Math.max(0, Math.floor(x - r)), xb = Math.min(W - 1, Math.ceil(x + r)), ya = Math.max(0, Math.floor(y - r)), yb = Math.min(H - 1, Math.ceil(y + r));
    if (xa > xb || ya > yb) return; bx0 = Math.min(bx0, xa); bx1 = Math.max(bx1, xb); by0 = Math.min(by0, ya); by1 = Math.max(by1, yb);
    for (let yy = ya; yy <= yb; yy++) for (let xx = xa; xx <= xb; xx++) { const d = 1 - Math.hypot(xx - x, yy - y) / r; if (d > F[yy * W + xx]) F[yy * W + xx] = d; }
  };
  const ring = (x, y, r, a, col) => { for (let q = 0; q < 6.28; q += .7 / Math.max(6, r)) { const px = Math.round(x + Math.cos(q) * r), py = Math.round(y + Math.sin(q) * r * .55); if (px >= 0 && py >= 0 && px < W && py < H && dith(px, py, a)) { g.fillStyle = css(col); g.fillRect(px, py, 1, 1); } } };
  function draw(k) {
    g.clearRect(0, 0, W, H);
    F.fill(0); bx0 = W; by0 = H; bx1 = 0; by1 = 0;
    // 1. the balloon itself: a small fireball where it was
    if (k < 1.6) { const r = 3 + 22 * ease(k / .4); for (let i = 0; i < 7; i++) puff(BX + Math.cos(i * .9) * r * .45, BY + Math.sin(i * .9) * r * .45 - k * 4, r * (i ? .55 : .75)); }
    // 2. the mushroom: a stem, a rolling cap, a skirt of dust along the ground
    const m = ease((k - .35) / 2.6), capY = GY - H * .66 * m - 4, rx = RX * (.25 + .75 * m), ry = RY * (.3 + .7 * m);
    if (k > .35) {
      for (const p of skirt) puff(GX + p.x * rx * 1.5 * (.5 + m * .7), GY - 2 + Math.sin(k * 2 + p.w) * 1.5, ry * .55 * p.r * (.6 + m * .6));
      for (const p of stem) { const y = GY - (GY - capY) * p.h; puff(GX + Math.sin(k * 1.6 + p.w + p.h * 4) * rx * .05, y, rx * .17 * p.r * (1.6 - p.h * .7)); }
      for (const p of cap) { const a = p.a + k * .55, x = GX + Math.cos(a) * rx * .62, y = capY + Math.sin(a) * ry * .45 + Math.sin(k * 1.3 + p.w) * 1.2; puff(x, y, ry * p.r * (1 + .2 * Math.sin(k + p.w))); }
      puff(GX, capY - ry * .15, ry * .78);
    }
    // the fire: the field turned into colour, cooling over time, the core of the cap hottest longest
    const cool = Math.min(1, k / 5.2), fade = k > 5.4 ? (k - 5.4) / (END - 5.4) : 0;
    for (let y = by0; y <= by1; y++) for (let x = bx0; x <= bx1; x++) {
      let v = F[y * W + x]; if (v <= 0) continue;
      if (fade && dith(x, y, fade)) continue;
      v += (Math.sin(x * 1.7 + k * 9) + Math.sin(y * 1.3 - k * 7)) * .05;
      const core = k > .35 ? Math.max(0, 1 - Math.hypot((x - GX) / (rx * .7), (y - capY) / (ry * .9))) * (1 - cool) * 1.6 : 0;
      const f = Math.max(0, Math.min(FIRE.length - 1.001, (1 - v) * 3.6 + cool * 6.4 - core)), i = Math.floor(f);
      g.fillStyle = css(dith(x, y, f - i) ? FIRE[i + 1] : FIRE[i]); g.fillRect(x, y, 1, 1);
    }
    // 3. shock rings: one from the balloon, two from the ground, racing out past the edges
    if (k < .9) ring(BX, BY, 4 + W * 1.1 * ease(k / .9), 1 - k / .9, FIRE[1]);
    if (k > .3 && k < 1.6) ring(GX, GY, W * 1.2 * ease((k - .3) / 1.3), 1 - (k - .3) / 1.3, FIRE[2]);
    if (k > .7 && k < 2.2) ring(GX, GY - 2, W * .9 * ease((k - .7) / 1.5), (1 - (k - .7) / 1.5) * .7, [255, 236, 214]);
    // 4. sparks and the bits of the balloon, flying and falling
    for (const s of sparks) {
      if (k > s.life) continue; const e = ease(k / s.life * 1.3), x = Math.round(BX + Math.cos(s.a) * s.v * e), y = Math.round(BY + Math.sin(s.a) * s.v * e + 26 * k * k);
      const h = k / s.life; g.fillStyle = css(FIRE[Math.min(5, Math.floor(h * 4) + (s.hot ? 0 : 2))]); g.fillRect(x, y, 1, 1); if (h < .4) g.fillRect(x - Math.round(Math.cos(s.a)), y - Math.round(Math.sin(s.a)), 1, 1);
    }
    for (const b of shreds) { const x = Math.round(BX + Math.cos(b.a) * b.v * Math.min(1, k * 2)), y = Math.round(BY + Math.sin(b.a) * b.v * Math.min(1, k * 2) + 30 * k * k);
      if (y < H) { g.fillStyle = css(k > 1.6 ? FIRE[6] : b.c); g.fillRect(x, y, Math.sin(k * b.spin) > 0 ? 2 : 1, 1); } }
    // 5. dust thrown sideways along the bottom
    if (k > .5) for (const d of dust) { const side = d.x < .5 ? -1 : 1, x = Math.round(GX + side * (W * .55) * ease((k - .5) / 2.5) * d.v * (.4 + d.x)), y = Math.round(H - 1 - d.y - Math.sin(k * 3 + d.x * 20) * 1.5);
      if (!(fade && dith(x, y, fade))) { g.fillStyle = css(FIRE[7]); g.fillRect(x, y, 2, 1); } }
    // 6. the white-out, at the very start
    if (k < .7) { g.fillStyle = `rgba(255,250,236,${k < .12 ? .95 : .95 * (1 - (k - .12) / .58)})`; g.fillRect(0, 0, W, H); }
    // 7. BOOM, as big as the screen allows
    if (k > .15 && k < 3.6) {
      const s = Math.round(Math.min(W / 4.6, H / 2.6) * (k < .35 ? .5 + k / .35 * .65 : k < .55 ? 1.15 - (k - .35) / .2 * .15 : 1));
      g.font = `${s}px Tiny5, "Pixelify Sans Variable", monospace`; g.textAlign = "center"; g.textBaseline = "middle";
      const tx = W / 2, ty = H * .3, j = k < 1.2 ? Math.round((rnd() - .5) * 3) : 0;
      if (k < 3.1 || dith(Math.round(tx), Math.round(ty), 1 - (k - 3.1) / .5)) {
        g.fillStyle = css(FIRE[8]); for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2], [2, 2], [3, 3], [4, 4]]) g.fillText("BOOM!", tx + dx + j, ty + dy);
        g.fillStyle = css(FIRE[4]); g.fillText("BOOM!", tx + j, ty + 2); g.fillStyle = css(FIRE[1]); g.fillText("BOOM!", tx + j, ty);
      }
    }
    // the page glows orange and shakes: hard at first, then a long rumble as the cloud goes up
    tint.style.opacity = k < .3 ? 1 : Math.max(0, 1 - (k - .3) / 4.5);
    if (!still) { const a = k < .8 ? 26 * (1 - k / .8) + 4 : k < 3 ? 4 * (1 - (k - .8) / 2.2) : 0;
      body.style.translate = a > .5 ? `${Math.round((rnd() - .5) * a)}px ${Math.round((rnd() - .5) * a)}px` : ""; }
  }
  const done = () => { c.remove(); tint.remove(); body.style.translate = ""; };
  if (still) { draw(2.2); setTimeout(done, 1800); return; }
  (function frame(now) {
    if (!t0) t0 = now; const k = (now - t0) / 1000;
    if (k > END) return done();
    draw(k); requestAnimationFrame(frame);
  })(performance.now());
}

/* the backdrop: quiet contour lines behind the whole page, in the section's colour, made once and then left alone */
function backdrop() {
  const box = document.createElement("div"); box.className = "px-back"; box.setAttribute("aria-hidden", "true");
  const cv = canvas(1, 1); box.appendChild(cv); document.body.prepend(box);
  let made = "";
  function make() {
    // the drawing covers the whole page and scrolls with it, so empty places further down get their share too
    box.style.height = "0px"; const sh = Math.max(innerHeight, document.documentElement.scrollHeight); box.style.height = sh + "px";   // the page's own height, not grown by this drawing
    const S = 3, W = Math.ceil(document.documentElement.clientWidth / S), H = Math.ceil(sh / S);
    if (made === W + "x" + H) return; made = W + "x" + H;
    cv.width = W; cv.height = H;
    let seed = 99; for (const ch of V) seed = (seed * 31 + ch.charCodeAt(0)) | 0;
    const R = rng(seed), U = Math.max(W, 260), waves = [...Array(5)].map(() => ({ a: R() * 6.28, f: (.7 + R() * 1.6) / U * 6.28, p: R() * 6.28, w: .5 + R() }));
    const warp = [R() * 6.28, R() * 6.28], k = 1 / U;
    const field = (x, y) => {   // smooth hills of value, gently warped so they read as shapes, not stripes
      const X = x + U * .08 * Math.sin(y * k * 5 + warp[0]), Y = y + U * .08 * Math.sin(x * k * 7 + warp[1]);
      let v = 0, t = 0; for (const o of waves) { v += o.w * Math.sin((X * Math.cos(o.a) + Y * Math.sin(o.a)) * o.f + o.p); t += o.w; }
      return .5 + .5 * v / t;
    };
    const img = cv.getContext("2d").createImageData(W, H), d = img.data;
    let inPic = () => false;
    const put = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= W || y >= H || inPic(x, y)) return; const i = (y * W + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; };
    const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
    const lum = c => .2126 * c[0] + .7152 * c[1] + .0722 * c[2];
    const lumTo = (c, L) => c.map(v => Math.min(255, Math.round(v * L / Math.max(1, lum(c)))));
    const content = document.querySelector(".page > .content");
    const cr = content ? content.getBoundingClientRect() : null;
    const colL = cr && innerWidth >= 900 ? cr.left / S : -1, colR = cr && innerWidth >= 900 ? cr.right / S : -1;
    const inText = x => colL < 0 || (x > colL - 2 && x < colR + 2);   // behind the text (and everywhere on a phone) everything is a little dimmer
    // the pictures (the one at the top and the landscape at the bottom) stay clean
    const zones = [...document.querySelectorAll(".sec-art, .px-end")].map(el => { const r = el.getBoundingClientRect(); return { l: r.left / S - 3, r: r.right / S + 3, t: (r.top + scrollY) / S - 4, b: (r.bottom + scrollY) / S + 4 }; });
    const hit = (x, y, m = 0) => zones.find(z => x > z.l - m && x < z.r + m && y > z.t - m && y < z.b + m);
    inPic = (x, y) => !!hit(x, y);
    const bright = (x, c) => (inText(x) ? c.map(v => Math.round(v * .6)) : c);
    // quiet contour lines in the section's colour, like a map of a landscape that isn't there;
    // every third line a little stronger, as on a real map; solid and the same everywhere, so no line ever stops halfway
    const K = 10, F = new Float32Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) F[y * W + x] = field(x, y) * K;
    const C_LINE = lumTo(ACC, 12), C_MAIN = lumTo(ACC, 20);
    for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++) {
      const i = y * W + x, a = Math.floor(F[i]), b = Math.max(Math.floor(F[i + 1]), Math.floor(F[i + W]));
      if (a === b && a === Math.min(Math.floor(F[i + 1]), Math.floor(F[i + W]))) continue;
      const lv = Math.max(a, b), main = lv % 3 === 0;
      put(x, y, main ? C_MAIN : C_LINE);
    }
    cv.getContext("2d").putImageData(img, 0, 0);
  }
  make();
  let tm = 0; const again = () => { clearTimeout(tm); tm = setTimeout(make, 300); };
  addEventListener("resize", again); addEventListener("load", again);
  if (window.ResizeObserver) new ResizeObserver(again).observe(document.body);   // the page grew or shrank (fonts, opened sections)
}
})();

/* The lap time, in the footer: how long this page took, how much it weighed, how many requests went
   to anyone else and how many cookies it left. Measured just now, in your browser; nothing is sent anywhere. */
(function () {
  const wrap = document.querySelector(".site-footer .wrap"); if (!wrap || !window.performance || !performance.getEntriesByType) return;
  function lap() {
    const nav = performance.getEntriesByType("navigation")[0];
    const res = performance.getEntriesByType("resource");
    const ms = nav && nav.loadEventEnd > 0 ? nav.loadEventEnd - nav.startTime : performance.now();
    const size = e => e.encodedBodySize || e.transferSize || 0;
    const bytes = (nav ? size(nav) : 0) + res.reduce((a, e) => a + size(e), 0);
    const away = res.filter(e => { try { return new URL(e.name).origin !== location.origin; } catch (x) { return false; } }).length;
    const cookies = document.cookie ? document.cookie.split(";").filter(s => s.trim()).length : 0;
    const cs = document.documentElement.lang === "cs";
    const num = (n, d) => cs ? n.toFixed(d).replace(".", ",") : n.toFixed(d);
    const kb = bytes ? (bytes > 1e6 ? num(bytes / 1e6, 1) + " MB" : Math.round(bytes / 1000) + " kB") : "";
    const p = document.createElement("p"); p.className = "lap";
    p.title = cs ? "Změřeno teď, ve tvém prohlížeči. Nikam se nic neposílá." : "Measured just now, in your browser. Nothing is sent anywhere.";
    const parts = [`<b>${num(ms / 1000, 2)} s</b>`].concat(kb ? [kb] : [],
      [cs ? `${away} ${away === 1 ? "požadavek" : away > 1 && away < 5 ? "požadavky" : "požadavků"} jinam` : `${away} ${away === 1 ? "request" : "requests"} elsewhere`,
       cs ? `${cookies} cookies` : `${cookies} ${cookies === 1 ? "cookie" : "cookies"}`]);
    p.innerHTML = `<span>${cs ? "Tahle stránka" : "This page"}:</span> ${parts.join(" · ")}`;
    p.dataset.noI18n = "";
    const pgp = wrap.querySelector(".pgp-end"); pgp ? pgp.before(p) : wrap.append(p);
  }
  if (document.readyState === "complete") setTimeout(lap, 0); else addEventListener("load", () => setTimeout(lap, 0));
})();

/* Lap times for projects (Development): the old site and mine, side by side, from the numbers in data-lap. */
(function () {
  const cs = document.documentElement.lang === "cs";
  document.querySelectorAll(".proj[data-lap]").forEach(p => {
    let d; try { d = JSON.parse(p.dataset.lap); } catch (e) { return; }
    if (!d.before || !d.after) return;
    const rows = [["s", cs ? "načtení" : "load", v => (cs ? v.toFixed(1).replace(".", ",") : v.toFixed(1)) + " s"], ["kb", cs ? "váha" : "weight", v => v >= 1000 ? (v / 1000).toFixed(1) + " MB" : v + " kB"],
      ["req", cs ? "požadavky" : "requests", v => v], ["trackers", cs ? "trackery" : "trackers", v => v]];
    const bar = (v, max) => `<i style="width:${max ? Math.max(2, Math.round(v / max * 100)) : 0}%"></i>`;
    const box = document.createElement("div"); box.className = "lapb"; box.dataset.noI18n = "";
    box.innerHTML = `<p class="lapb-h">${cs ? "Časomíra" : "Lap times"}</p>` + rows.map(([k, label, fmt]) => {
      const a = d.before[k], b = d.after[k], m = Math.max(a, b);
      return `<div class="lapb-r"><span class="lapb-k">${label}</span><span class="lapb-v old">${bar(a, m)}<b>${fmt(a)}</b></span><span class="lapb-v new">${bar(b, m)}<b>${fmt(b)}</b></span></div>`;
    }).join("") + `<p class="lapb-l"><span class="old">${cs ? "původní web" : "the old site"}</span> <span class="new">${cs ? "můj" : "mine"}</span></p>`;
    (p.querySelector(".proj-info") || p).append(box);
  });
})();
