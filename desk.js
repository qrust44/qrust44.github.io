/* desk.js: my desk on the home page, drawn the same way as the pictures at the top of the other sections (ends.js):
   a tiny canvas scaled up so every pixel is a real pixel, a dusk sky in bands of the page's colour, dithered where
   they meet, a big low sun, and everything in front of it as flat silhouettes in two or three tones with a lit rim.
   The other sections look out at a place; this one looks out of my window, at nothing but the sky.
   On the desk an old computer typing away, a lamp with a moth, a mug that steams, a cactus, a phone.
   On the walls a clock that shows your own time, a shelf with a toy rocket, a shelf of games, a hanging plant.
   Outside, clouds drift, birds go over, the first stars come out, now and then a shooting star or a plane.
   Most things do something when you click them. It stops when it's off screen and stands still if you prefer less motion. */
(function () {
  const fig = document.querySelector(".hx-art");
  if (!fig || !document.createElement("canvas").getContext) return;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ACC = [240, 200, 72];   // the home page's own colour
  const SEC = [[127, 224, 168], [247, 147, 26], [124, 196, 232], [236, 104, 90], [230, 122, 169], [180, 156, 240]];
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const dith = (x, y, v) => v * 16 > BAYER[(y & 3) * 4 + (x & 3)];
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  const css = c => `rgb(${c[0]},${c[1]},${c[2]})`;
  const rng = s => () => { s |= 0; s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };

  /* the palette of the section pictures, in the home page's yellow */
  const CREAM = [255, 238, 205], SUN = [255, 246, 228];
  const SKY = [[10, 9, 22], mix(ACC, [28, 20, 58], .72), mix(ACC, [40, 26, 60], .3), ACC, mix(ACC, CREAM, .55)];
  const FAR = mix(ACC, [26, 18, 44], .7), NEAR = mix(ACC, [10, 8, 18], .88), DARK = mix(NEAR, [0, 0, 0], .35);
  const RIM = mix(FAR, [255, 230, 200], .25), GLOW = mix(ACC, CREAM, .62);

  /* special days and seasons, by your own clock (?day=MM-DD tries one) */
  const qd = /[?&]day=(\d\d)-(\d\d)/.exec(location.search), now0 = new Date();
  const M = qd ? +qd[1] : now0.getMonth() + 1, D = qd ? +qd[2] : now0.getDate(), MD = M * 100 + D;
  const DAY = {
    xmas: MD >= 1201 || MD <= 106, newyear: MD === 1231 || MD === 101, halloween: MD >= 1024 && MD <= 1102,
    valentine: MD === 214, linux: MD === 825, btc: MD === 103 || MD === 1031,
    spring: MD >= 320 && MD <= 620, autumn: MD >= 923 && MD <= 1130,
  };
  const img = fig.querySelector("img");
  const cv = canvas(1, 1), g = cv.getContext("2d");
  cv.className = "hx-cv"; cv.setAttribute("role", "img");
  cv.setAttribute("aria-label", img ? img.alt : "My desk by the window at dusk");
  const box = document.createElement("div"); box.className = "px-top"; box.appendChild(cv);
  fig.prepend(box); fig.classList.add("has-cv", "has-scene");

  const dot = (c, x, y, col) => { c.fillStyle = css(col); c.fillRect(Math.round(x), Math.round(y), 1, 1); };
  const rect = (c, x, y, w, h, col) => { c.fillStyle = css(col); c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  // a silhouette from rows of text: # is the shape, its top pixels catch the light from the window
  const shape = (c, x0, y0, rows, col = NEAR, lit = RIM) => rows.forEach((r, j) => [...r].forEach((ch, i) => {
    if (ch === ".") return;
    const above = j === 0 || rows[j - 1][i] !== "#" && rows[j - 1][i] !== "o";
    dot(c, x0 + i, y0 + j, ch === "o" ? GLOW : ch === "d" ? DARK : above && lit ? lit : col);
  }));

  let W, H, P, sky, room, o, mask, lampOn = true;

  function build() {
    const cw = fig.clientWidth || 800;
    P = cw < 700 ? 2 : Math.max(1, Math.floor(cw / 290));   // on a phone the pixels stay big enough to see what's on the desk
    W = Math.ceil(cw / P); H = Math.round(W / 3.1);
    if (+fig.dataset.maxh) H = Math.max(innerHeight < 820 ? 60 : 70, Math.min(Math.round(W / 2.3), Math.floor(+fig.dataset.maxh / P)));   // a wide picture stays low enough for the intro to fit
    cv.width = W; cv.height = H; cv.style.height = H * P + "px";
    // the edges dissolve into the page in dithered pixels, like the pictures at the top of the sections
    mask = canvas(W, H); const m = mask.getContext("2d"); m.fillStyle = "#000";
    const fw = Math.max(10, W * .08), ft = H * .09, fb = H * .16;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!dith(x, y, Math.min(1, x / fw, (W - 1 - x) / fw, y / ft, (H - 1 - y) / fb))) m.fillRect(x, y, 1, 1);

    const R = rng(44), dy = Math.round(H * .7);
    const narrow = W < 240;   // a phone: the window takes more of the wall, the desk closes up
    const win = narrow ? { x: Math.round(W * .18), y: 3, w: Math.round(W * .64), h: dy - 6 } : { x: Math.round(W * .21), y: 3, w: Math.round(W * .58), h: dy - 6 };
    o = { dy, win, cx: W >> 1 };
    o.sun = { x: Math.round(win.x + win.w * .63), y: win.y + win.h + 2, r: Math.round(Math.min(win.h * .46, 30)) };

    /* ---------- the sky in the window: bands from night at the top to the yellow at the sill, and the sun going down ---------- */
    sky = canvas(W, H); const s = sky.getContext("2d");
    for (let y = win.y; y < win.y + win.h; y++) for (let x = win.x; x < win.x + win.w; x++) {
      const yy = y - win.y, f = Math.min(SKY.length - 1.001, Math.max(0, (yy / (win.h * .96)) ** 1.15 * (SKY.length - 1))), i = Math.floor(f);
      dot(s, x, y, dith(x, y, f - i) ? SKY[i + 1] : SKY[i]);
    }
    { const u = o.sun; for (let y = -u.r; y <= 0; y++) for (let x = -u.r; x <= u.r; x++) {
        const X = u.x + x, Y = u.y + y;
        if (Math.hypot(x, y) <= u.r && Y >= win.y && Y < win.y + win.h && X >= win.x && X < win.x + win.w) dot(s, X, Y, dith(X, Y, Math.max(0, y / u.r + .2)) ? mix(ACC, SUN, .75) : SUN);
      } }
    o.stars = [...Array(Math.round(win.w / 6))].map(() => ({ x: win.x + Math.floor(R() * win.w), y: win.y + Math.floor(R() * win.h * .32), p: R() * 6.28, s: .6 + R() * 1.4 }));
    o.clouds = [...Array(3)].map((_, i) => ({ x: win.x + R() * win.w, y: win.y + Math.round(win.h * (.3 + i * .17)), len: 14 + Math.round(R() * 18), v: .6 + R() * .8, c: i ? mix(ACC, CREAM, .3 + i * .1) : mix(FAR, ACC, .35) }));
    o.birds = [...Array(5)].map((_, i) => ({ dx: i * 5 - (i % 2) * 2, dy: Math.abs(i - 2) * 2 })); o.birdX = win.x + R() * win.w; o.birdY = win.y + Math.round(win.h * .28);

    /* ---------- the room: everything in front of the sky, in silhouette ---------- */
    room = canvas(W, H); const c = room.getContext("2d");
    rect(c, 0, 0, W, H, DARK);
    // the wall: the light from the window falls on it near the frame, dithered
    for (let y = 0; y < dy; y++) for (let x = 0; x < W; x++) {
      const d = x < win.x ? (win.x - x) / (W * .14) : x >= win.x + win.w ? (x - win.x - win.w) / (W * .14) : 9;
      if (d < 1 && dith(x, y, (1 - d) * .45)) dot(c, x, y, NEAR);
    }
    c.clearRect(win.x, win.y, win.w, win.h);
    // the window frame, the bars and the sill
    const wf = mix(NEAR, FAR, .25);
    rect(c, win.x - 2, win.y - 2, win.w + 4, 2, wf); rect(c, win.x - 2, win.y, 2, win.h, wf); rect(c, win.x + win.w, win.y, 2, win.h, wf);
    const mx0 = win.x + (win.w >> 1) - 1, my0 = win.y + Math.round(win.h * .42);
    rect(c, mx0, win.y, 2, win.h, wf); rect(c, win.x, my0, win.w, 1, wf);
    for (let y = win.y; y < win.y + win.h; y++) dot(c, mx0 + 1, y, y > my0 ? RIM : wf);
    rect(c, win.x - 5, win.y + win.h, win.w + 10, 3, NEAR); rect(c, win.x - 5, win.y + win.h, win.w + 10, 1, RIM);
    // curtains, gathered at both sides, their folds dithered
    for (const side of [0, 1]) for (let y = win.y; y < win.y + win.h; y++) {
      const wdt = 5 + Math.round(2 * (y - win.y) / win.h);
      for (let k = 0; k < wdt; k++) { const x = side ? win.x + win.w - 1 - k : win.x + k; dot(c, x, y, (k % 3 === 1) ? mix(FAR, NEAR, .5) : dith(x, y, .55) ? FAR : mix(FAR, RIM, .3)); }
    }
    // the desk: lighter where the window lights it, a bright edge, the dark front
    const depth = Math.max(8, Math.round((H - dy) * .62));
    o.depth = depth;
    for (let y = dy; y < H; y++) for (let x = 0; x < W; x++) {
      if (y >= dy + depth) { dot(c, x, y, mix(DARK, [0, 0, 0], .3)); continue; }
      const k = 1 - (y - dy) / depth, near = 1 - Math.min(1, Math.abs(x - o.sun.x) / (W * .4));
      dot(c, x, y, y === dy ? RIM : dith(x, y, .6 * k * k * k * near) ? mix(NEAR, FAR, .55) : NEAR);
    }
    rect(c, 0, dy + depth, W, 1, mix(NEAR, RIM, .3));

    // the clock on the left wall (its hands are live)
    o.clock = { x: Math.round(W * .12), y: Math.max(9, Math.round(H * .2)), r: 6 };
    for (let y = -7; y <= 7; y++) for (let x = -7; x <= 7; x++) { const d = Math.hypot(x, y); if (d < 6.6) dot(c, o.clock.x + x, o.clock.y + y, d > 5.6 ? (x > 0 ? RIM : NEAR) : DARK); }
    for (let k = 0; k < 12; k += 3) { const a = k * .5236; dot(c, o.clock.x + Math.round(Math.cos(a) * 4.6), o.clock.y + Math.round(Math.sin(a) * 4.6), FAR); }

    // a shelf on the left wall: books, and a toy rocket ready for the moon (drawn live, it can take off)
    const sx = Math.round(W * (narrow ? .06 : .07)), sw = Math.round(W * (narrow ? .11 : .12)), sy = Math.round(H * .48);
    rect(c, sx, sy, sw, 2, NEAR); rect(c, sx, sy, sw, 1, mix(NEAR, RIM, .6)); rect(c, sx + 2, sy + 2, 1, 3, NEAR); rect(c, sx + sw - 3, sy + 2, 1, 3, NEAR);
    let bx = sx + 2;
    for (let i = 0; i < (W < 240 ? 3 : 6); i++) { const bh = 6 + Math.floor(R() * 4), bw = i % 3 ? 2 : 3; rect(c, bx, sy - bh, bw, bh, i % 2 ? NEAR : mix(NEAR, DARK, .5)); rect(c, bx + bw - 1, sy - bh, 1, bh, mix(NEAR, RIM, .45)); bx += bw + 1; }
    o.rocket = { x: Math.min(sx + sw - 6, bx + 2), y: sy, hit: [bx, sy - 12, bx + 7, sy] };

    // a shelf of games on the right wall: two face out, the rest are spines (something is tucked between them)
    const gx = narrow ? win.x + win.w + 4 : Math.round(W * .82), gw = Math.round(W * .11), gy = Math.round(H * .46);
    rect(c, gx, gy, gw, 2, NEAR); rect(c, gx, gy, gw, 1, mix(NEAR, RIM, .6)); rect(c, gx + 2, gy + 2, 1, 3, NEAR); rect(c, gx + gw - 3, gy + 2, 1, 3, NEAR);
    let qx = gx + 1;
    for (let i = 0; i < 8 && qx < gx + gw - 3; i++) {
      const face = i === 0 || i === 6, h = face ? 12 : 11 + (i % 2), w = face ? 8 : 2;
      rect(c, qx, gy - h, w, h, face ? mix(NEAR, FAR, .3) : NEAR); rect(c, qx, gy - h, 1, h, mix(NEAR, RIM, .55));
      if (face) rect(c, qx + 1, gy - h + 1, w - 2, 2, mix(FAR, RIM, .4));
      qx += w + (face ? 2 : 1);
    }
    o.games = { hit: [gx - 1, gy - 14, gx + gw, gy + 2] };

    // the things on the desk, left to right; on a narrow screen they close up so nothing overlaps
    const mw = narrow ? 30 : 36, mh = narrow ? 22 : 26, kw = narrow ? 24 : 30, at = {};
    { let end = 0; for (const [k, x, w] of narrow ? [["mon", W * .3 - (mw >> 1), mw + 6], ["mug", W * .48, 8], ["lamp", W * .6 - 18, 26], ["cactus", W * .7 - 7, 15]]
      : [["mon", W * .34 - (mw >> 1), mw + 6], ["phone", W * .45 - 1, 9], ["mug", W * .52, 8], ["lamp", W * .63 - 18, 26], ["cactus", W * .73 - 7, 15]]) { at[k] = Math.max(Math.round(x), end + (narrow ? 2 : 3)); end = at[k] + w; } }
    // the monitor: an old box with a deep screen, standing against the window
    const mx = at.mon, my = dy - mh - 3;
    o.scr = { x: mx + 4, y: my + 3, w: mw - 8, h: mh - 9 };
    rect(c, mx, my, mw, mh, NEAR); rect(c, mx, my, mw, 1, RIM); rect(c, mx + mw - 1, my, 1, mh, mix(NEAR, RIM, .5));
    rect(c, mx + (mw >> 1) - 5, my + mh, 10, 3, NEAR); rect(c, mx + (mw >> 1) - 10, dy - 1, 20, 1, mix(NEAR, RIM, .4));
    dot(c, mx + mw - 4, my + mh - 3, ACC);   // the power light
    // the keyboard and the mouse, catching the light on their top edges and keys
    const kb = mix(NEAR, FAR, .45), key = mix(FAR, RIM, .55);
    o.kb = { hit: [mx, dy + 2, mx + kw + 9, dy + 9] };
    rect(c, mx + 2, dy + 3, kw, 4, kb); rect(c, mx + 2, dy + 3, kw, 1, RIM); rect(c, mx + 2, dy + 6, kw, 1, NEAR);
    for (let x = 0; x < kw - 3; x += 2) { dot(c, mx + 4 + x, dy + 4, key); if (x > 1 && x < kw - 6) dot(c, mx + 5 + x, dy + 5, key); }
    const ms = mx + kw + 5;
    rect(c, ms, dy + 4, 3, 3, kb); rect(c, ms, dy + 4, 3, 1, RIM); dot(c, ms + 1, dy + 5, key);
    for (let x = mx + kw + 2; x < ms; x++) dot(c, x, dy + 3, kb);
    // the ring someone left by the monitor
    o.ring = { x: mx - 8, y: dy + 7, hit: [mx - 11, dy + 4, mx - 3, dy + 12] };
    // the phone on its stand
    o.phone = narrow ? null : { x: at.phone + 1, y: dy - 9 };   // on a phone there's no room for another phone
    if (o.phone) { rect(c, o.phone.x - 1, dy + 3, 9, 2, NEAR); rect(c, o.phone.x, dy - 9, 7, 12, NEAR); rect(c, o.phone.x, dy - 9, 7, 1, RIM); rect(c, o.phone.x + 1, dy - 8, 5, 10, DARK); }
    // the mug
    const ux = at.mug, uy = dy + 4;
    shape(c, ux, uy - 7, ["######..", "######.#", "######.#", "######.#", "#######.", "######..", ".####..."], mix(NEAR, FAR, .6), RIM);
    for (let y = uy - 6; y < uy; y++) dot(c, ux + 5, y, mix(FAR, RIM, .5));
    o.mug = { x: ux + 3, y: uy - 8 };
    // the cactus in its pot, at the right
    const px = at.cactus + 7, py = dy + 7;
    o.cactus = { x: px, y: py, hit: [px - 8, py - 24, px + 9, py + 1] };
    shape(c, px - 7, py - 22, [
      "......###......", ".....#####.....", ".....#####.....", ".##..#####.....", ".##..#####..##.", ".##..#####..##.", ".##..#####..##.",
      ".#########..##.", "..########.###.", ".....#########.", ".....########..", ".....#####.....", ".....#####.....", ".....#####.....",
      ".....#####.....", "..###########..", "...#########...", "...#########...", "....#######....", "....#######....", "....#######....", "....#######...."]);
    // the lamp: a heavy base, two arms, the shade leaning over the desk (its light is live)
    const lx = at.lamp + 18, lb = { x: lx, y: dy + 4 }, j = { x: lx + 5, y: dy - 20 }, sh = { x: lx - 9, y: dy - 12 };
    rect(c, lb.x - 6, lb.y, 13, 3, NEAR); rect(c, lb.x - 6, lb.y, 13, 1, RIM);
    const line = (a, b) => { const n = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y)); for (let k = 0; k <= n; k++) { dot(c, a.x + (b.x - a.x) * k / n, a.y + (b.y - a.y) * k / n, NEAR); dot(c, a.x + 1 + (b.x - a.x) * k / n, a.y + (b.y - a.y) * k / n, mix(NEAR, RIM, .5)); } };
    line({ x: lb.x, y: lb.y - 1 }, j); line(j, { x: sh.x + 4, y: sh.y - 4 });
    for (let k = 0; k < 7; k++) rect(c, sh.x - 4 - k * .6, sh.y - 5 + k, 7 + k * 1.2, 1, k ? NEAR : RIM);
    o.lamp = { x: sh.x, y: sh.y + 2, hit: [sh.x - 10, sh.y - 8, lb.x + 8, lb.y + 4] };
    // the plant hanging in the right corner of the window (its leaves are live)
    o.vine = { x: win.x + win.w - 9, y: 0 };

    // fairy lights over the window, sagging between hooks (only around Christmas)
    o.wire = []; o.bulbs = [];
    const hooks = [win.x - 3, win.x + (win.w >> 2), win.x + (win.w >> 1), win.x + (3 * win.w >> 2), win.x + win.w + 3];
    for (let i = 0; i < hooks.length - 1; i++) {
      const x0 = hooks[i], x1 = hooks[i + 1], sag = (x1 - x0) * .1;
      for (let x = x0; x <= x1; x++) { const k = (x - x0) / (x1 - x0), y = Math.round(win.y + sag * 4 * k * (1 - k)); o.wire.push([x, y]); if ((x - x0) % 5 === 2) o.bulbs.push({ x, y: y + 1, c: [...SEC, ACC][o.bulbs.length % 7], p: R() * 6.28 }); }
    }
    o.typed = 0; o.lines = [...Array(8)].map(() => 3 + Math.floor(R() * 18)); o.moth = 0; o.ping = 6; o.steam = [];
  }

  let t = 0, last = 0, raf = 0, visible = false;
  function frame(now) {
    raf = 0;
    if (!still && now - last < 80) { raf = requestAnimationFrame(frame); return; }
    const dt = last ? Math.min(.2, (now - last) / 1000) : 0; last = now; t += dt;
    const { dy, win: v } = o;
    g.clearRect(0, 0, W, H);
    g.drawImage(sky, 0, 0);

    /* ---------- outside ---------- */
    g.save(); g.beginPath(); g.rect(v.x, v.y, v.w, v.h); g.clip();
    for (const s of o.stars) { const b = Math.sin(t * s.s + s.p); if (b > -.3) dot(g, s.x, s.y, b > .75 ? [255, 250, 236] : mix(SKY[1], CREAM, .45)); }
    for (const cl of o.clouds) {   // long flat clouds drifting right, their ends dithered away
      if (!still) { cl.x += dt * cl.v; if (cl.x > v.x + v.w + 4) cl.x = v.x - cl.len - 4; }
      for (let i = 0; i < cl.len; i++) { const e = Math.min(i, cl.len - 1 - i) / 4, X = Math.round(cl.x + i); if (dith(X, cl.y, Math.min(1, e))) dot(g, X, cl.y, cl.c); if (i > 3 && i < cl.len - 5 && dith(X, cl.y + 1, Math.min(1, e * .7))) dot(g, X + 1, cl.y + 1, mix(cl.c, SKY[2], .35)); }
    }
    if (!o.scared || t > o.scared) {   // a few birds going home
      if (!still) { o.birdX += dt * 6; if (o.birdX > v.x + v.w + 30) { o.birdX = v.x - 30; o.birdY = v.y + Math.round(v.h * (.18 + Math.random() * .2)); } }
      const flap = Math.sin(t * 6) > 0, col = mix(ACC, [8, 6, 14], .8);
      for (const b of o.birds) { const x = Math.round(o.birdX + b.dx), y = Math.round(o.birdY + b.dy + Math.sin(t + b.dx) * .6);
        dot(g, x - 1, y - (flap ? 1 : 0), col); dot(g, x, y, col); dot(g, x + 1, y - (flap ? 1 : 0), col); }
    } else { o.birdX += dt * 40; o.birdY -= dt * 14; const col = mix(ACC, [8, 6, 14], .8); for (const b of o.birds) { const x = Math.round(o.birdX + b.dx * 1.6), y = Math.round(o.birdY + b.dy * 2 - b.dx * .3), f = Math.sin(t * 14 + b.dx) > 0; dot(g, x - 1, y - (f ? 1 : 0), col); dot(g, x, y, col); dot(g, x + 1, y - (f ? 1 : 0), col); } }
    if (!still && !o.plane && Math.random() < dt * .03) o.plane = { k: 0, y: v.y + 3 + Math.random() * v.h * .2 };
    if (o.plane) { o.plane.k += dt * 6; const x = v.x + v.w - o.plane.k; dot(g, x, o.plane.y, mix(SKY[1], CREAM, .3)); if (Math.sin(t * 9) > 0) dot(g, x + 1, o.plane.y, [255, 90, 80]); if (o.plane.k > v.w + 4) o.plane = null; }
    if (!still && !o.vs && Math.random() < dt * .025) o.vs = { x: v.x + 10 + Math.random() * (v.w - 10), y: v.y + 2 + Math.random() * v.h * .2, k: 0 };
    if (o.vs) { const q = o.vs; q.k += still ? 6 : dt * 34; for (let i = 0; i < 7; i++) dot(g, q.x - q.k + i, q.y + (q.k - i) * .45, i < 2 ? SUN : mix(SKY[1], CREAM, .5)); if (q.k > 26) o.vs = null; }
    if (DAY.xmas) for (let i = 0; i < 22; i++) { const sx2 = v.x + ((i * 37 + Math.sin(t * .7 + i) * 3) % v.w + v.w) % v.w, sy2 = v.y + ((t * (4 + i % 4) + i * 11) % v.h); dot(g, sx2, sy2, CREAM); }
    if (DAY.autumn) for (let i = 0; i < 5; i++) { const ky = (t * 4 + i * 9) % (v.h + 6), kx = v.x + ((i * 23 + Math.sin(t + i) * 4 + ky * .6) % v.w); dot(g, kx, v.y + ky - 3, mix(ACC, [200, 90, 40], .5)); }
    if (DAY.halloween) { const bx2 = v.x + ((t * 9) % (v.w + 20)) - 10, by2 = v.y + 8 + Math.sin(t * 3) * 3, fl = Math.sin(t * 20) > 0; for (const [a, b] of [[0, 0], [-1, fl ? -1 : 0], [1, fl ? -1 : 0], [-2, fl ? -2 : 0], [2, fl ? -2 : 0]]) dot(g, bx2 + a, by2 + b, DARK); }
    if (DAY.newyear && !still) { o.fw = o.fw || []; if (Math.random() < dt * 1.2) o.fw.push({ x: v.x + 6 + Math.random() * (v.w - 12), y: v.y + 4 + Math.random() * 8, k: 0, c: [...SEC, ACC][Math.floor(Math.random() * 7)] }); o.fw = o.fw.filter(f => (f.k += dt * 10) < 9); for (const f of o.fw) for (let a = 0; a < 8; a++) dot(g, f.x + Math.cos(a * .785) * f.k * .6, f.y + Math.sin(a * .785) * f.k * .6 + f.k * .1, f.k > 6 ? mix(f.c, [0, 0, 0], .5) : f.c); }
    g.restore();

    /* ---------- the room ---------- */
    g.drawImage(room, 0, 0);
    // the plant hanging in the corner: a cord, a pot, trails of leaves that sway
    { const p = o.vine, shake = o.shake > t ? 1 + (o.shake - t) * 2 : 1, sw = still ? 0 : Math.sin(t * .9) * .8 * shake;
      for (let y = 0; y < 8; y++) dot(g, p.x + Math.round(sw * y / 8), y, NEAR);
      const pxx = p.x + Math.round(sw); rect(g, pxx - 3, 8, 7, 4, NEAR); rect(g, pxx - 3, 8, 7, 1, RIM);
      for (const [dx, len, ph] of [[-3, 14, 0], [-1, 9, 1.3], [2, 17, 2.1], [4, 11, .7]]) for (let k = 0; k < len; k++) {
        const x = pxx + dx + Math.round(Math.sin(k * .45 + ph + t * (still ? 0 : .8)) * .8 + sw * k / len), y = 12 + k;
        dot(g, x, y, k % 3 === 0 ? RIM : NEAR); if (k % 3 === 1) dot(g, x + (dx < 0 ? -1 : 1), y, NEAR);
      } }
    // the clock: your own time
    { const spin = o.spin > t ? (1.6 - (o.spin - t)) ** 2 * 12 : 0, d = new Date(), c = o.clock;
      const hA = ((d.getHours() % 12) + d.getMinutes() / 60) / 12 * 6.283 - 1.571 + spin / 12, mA = (d.getMinutes() + d.getSeconds() / 60) / 60 * 6.283 - 1.571 + spin;
      for (let k = 0; k <= 4; k++) dot(g, c.x + Math.round(Math.cos(mA) * k), c.y + Math.round(Math.sin(mA) * k), GLOW);
      for (let k = 0; k <= 2; k++) dot(g, c.x + Math.round(Math.cos(hA) * k), c.y + Math.round(Math.sin(hA) * k), ACC); }
    // the rocket on the shelf; once you light it, it leaves for a while
    { const r = o.rocket, up = r.t0 != null ? Math.max(0, t - r.t0 - .8) ** 2 * 14 : 0, by = r.y - up, shk = r.t0 != null && up === 0 && !still ? Math.round(Math.sin(t * 60)) : 0;
      if (r.t0 != null && t - r.t0 > 22) r.t0 = null;
      if (by > -14) {
        shape(g, r.x + shk, by - 11, ["..#..", ".###.", ".#o#.", ".###.", ".###.", ".###.", "##.##", "#...#"], NEAR, RIM);
        if (r.t0 != null) for (let k = 0; k < 4; k++) if (Math.random() < .8) dot(g, r.x + 2 + Math.round((Math.random() - .5) * 2), by - 3 + k, k < 2 ? SUN : ACC);
      } }
    // the screen: it types; left alone long enough, a screensaver
    { const s2 = o.scr;
      if (!still && !o.userMode) { o.auto = (o.auto || 0) + dt; if (!o.mode && o.auto > 150) { o.auto = 0; o.mode = 1 + Math.floor(Math.random() * 3); } else if (o.mode && o.auto > 35) { o.auto = 0; o.mode = 0; } }
      const glass = mix(DARK, ACC, .1), ink = GLOW;
      rect(g, s2.x, s2.y, s2.w, s2.h, o.mode === 4 ? DARK : glass);
      if (!o.mode) {
        if (!still) o.typed += dt * (o.fast > t ? 60 : 14);
        const rows = Math.floor((s2.h - 2) / 2), total = o.lines.reduce((a, b) => a + b, 0), n = Math.floor(o.typed) % (total + 20);
        let left = n;
        for (let i = 0; i < rows && left > 0; i++) { const L = Math.min(o.lines[i % o.lines.length], left); for (let k = 0; k < L; k++) if ((k * 7 + i * 3) % 5) dot(g, s2.x + 2 + k, s2.y + 2 + i * 2, i === 0 ? ACC : ink); left -= o.lines[i % o.lines.length]; if (left <= 0 && Math.sin(t * 8) > 0) dot(g, s2.x + 3 + L, s2.y + 2 + i * 2, SUN); }
        if (DAY.btc) [".###.", "#.#.#", "#.#..", ".###.", "..#.#", "#.#.#", ".###."].forEach((r, j) => [...r].forEach((ch, i) => { if (ch === "#") dot(g, s2.x + s2.w - 8 + i, s2.y + 4 + j, [247, 147, 26]); }));
      } else if (o.mode === 1) {   // stars flying at you
        o.sf = o.sf || [...Array(18)].map(() => ({ a: Math.random() * 6.28, d: Math.random() }));
        for (const p of o.sf) { if (!still) p.d += dt * (.25 + p.d); if (p.d > 1) { p.d = 0; p.a = Math.random() * 6.28; } dot(g, s2.x + s2.w / 2 + Math.cos(p.a) * p.d * s2.w / 2, s2.y + s2.h / 2 + Math.sin(p.a) * p.d * s2.h / 2, p.d > .6 ? SUN : ink); }
      } else if (o.mode === 2) {   // rain of letters
        for (let i = 0; i < s2.w; i += 2) { const y0 = (t * (6 + (i * 7) % 5) + i * 13) % (s2.h + 6) - 3; for (let k = 0; k < 4; k++) { const y = Math.floor(y0 - k); if (y >= 0 && y < s2.h) dot(g, s2.x + i, s2.y + y, k ? mix(glass, ink, .6 - k * .15) : SUN); } }
      } else if (o.mode === 3) {   // the Hrot star
        const S = ["...#...", "...#...", "..###..", "#######", "..###..", "...#...", "...#..."], k = Math.sin(t * 2) > -.6;
        S.forEach((r, j) => [...r].forEach((ch, i) => { if (ch === "#") dot(g, s2.x + (s2.w >> 1) - 3 + i, s2.y + (s2.h >> 1) - 3 + j, k ? ink : ACC); }));
      }
      // the screen lights the desk in front of it a little
      if (o.mode !== 4) for (let y = dy + 1; y < dy + 4; y++) for (let x = s2.x - 2; x < s2.x + s2.w + 2; x++) if (dith(x, y, .22 - (y - dy) * .05)) dot(g, x, y, mix(NEAR, GLOW, .35)); }
    // the phone: now and then a message lights it up
    if (o.phone) { const p = o.phone; if (!still) o.ping -= dt; if (o.ping < 0 && o.ping > -2.5) { rect(g, p.x + 1, p.y + 1, 5, 10, mix(DARK, GLOW, .5)); rect(g, p.x + 2, p.y + 3, 3, 1, SUN); rect(g, p.x + 2, p.y + 5, 2, 1, GLOW); } if (o.ping <= -2.5) o.ping = 20 + Math.random() * 40; }
    // steam from the mug
    { if (!still && Math.random() < dt * (o.brew > t ? 9 : 3)) o.steam.push({ x: o.mug.x, y: o.mug.y, a: 0 });
      if (still && !o.steam.length) for (let k = 0; k < 6; k++) o.steam.push({ x: o.mug.x + k * .5, y: o.mug.y - k * 1.6, a: k * .5 });
      o.steam = o.steam.filter(p => (p.a += still ? 0 : dt) < 3.5);
      for (const p of o.steam) { if (!still) { p.y -= dt * 3; p.x += dt * Math.sin(p.a * 2.4) * 1.6; } if (dith(Math.round(p.x), Math.round(p.y), 1 - p.a / 3.5)) dot(g, p.x, p.y, DAY.valentine ? [255, 120, 160] : mix(RIM, CREAM, .5)); } }
    // the ring catches the light
    { const r = o.ring, gl = Math.sin(t * 1.3) > .85; rect(g, r.x + 1, r.y, 2, 1, ACC); dot(g, r.x, r.y + 1, ACC); dot(g, r.x + 3, r.y + 1, ACC); rect(g, r.x + 1, r.y + 2, 2, 1, mix(ACC, NEAR, .4)); if (gl) dot(g, r.x + 2, r.y - 1, SUN); }
    // the cactus in bloom
    if (o.bloom || DAY.spring) { const c2 = o.cactus; for (const [a2, b2] of [[0, -23], [-5, -19], [5, -16]]) { dot(g, c2.x + a2, c2.y + b2, [255, 150, 190]); dot(g, c2.x + a2, c2.y + b2 - 1, [255, 205, 222]); } }
    // a pumpkin on the desk at Halloween, Tux at the end of August
    if (DAY.halloween) { const jx = o.cx + 12, jy = dy + 5, fl = .6 + .4 * Math.sin(t * 13) * Math.sin(t * 7); shape(g, jx, jy - 7, ["...#...", ".#####.", "#######", "#######", "#######", ".#####."]); const lt = mix(NEAR, SUN, fl); dot(g, jx + 2, jy - 4, lt); dot(g, jx + 4, jy - 4, lt); rect(g, jx + 2, jy - 2, 3, 1, lt); }
    if (DAY.linux) shape(g, o.rocket.x - 7, o.rocket.y - 8, [".##.", "#oo#", "#oo#", "#oo#", "####", ".#.#"]);
    // the fairy lights: each bulb breathes on its own
    if (DAY.xmas) { for (const [x, y] of o.wire) dot(g, x, y, mix(NEAR, RIM, .25));
      o.bulbs.forEach((b, i) => { const v2 = o.lights === 2 ? 0 : o.lights === 1 ? ((Math.floor(t * 8) - i) % 7 + 7) % 7 < 2 ? 1 : .15 : still ? .9 : .7 + .3 * Math.sin(t * 1.6 + b.p);
        const c3 = mix(NEAR, b.c, v2);
        if (v2 > .5) for (const [a2, c2] of [[-1, 1], [1, 1], [-1, 2], [1, 2], [0, 3], [-2, 2], [2, 2], [0, 4]]) if (dith(b.x + a2, b.y + c2, .5 - (Math.abs(a2) + c2) * .06)) dot(g, b.x + a2, b.y + c2, b.c);
        dot(g, b.x, b.y, NEAR); dot(g, b.x, b.y + 1, c3); dot(g, b.x, b.y + 2, c3); if (v2 > .6) dot(g, b.x, b.y + 1, mix(b.c, [255, 255, 255], .5)); }); }
    // the lamp's light, and a moth that found it
    if (lampOn) {
      // a small pool of light on the desk under the shade, and the bulb showing under its rim
      const L = o.lamp, cx2 = L.x + 2;
      for (let y = dy + 1; y < dy + 6; y++) for (let x = cx2 - 9; x <= cx2 + 9; x++) { const d = Math.hypot((x - cx2) / 9.5, (y - dy - 2.5) / 3); if (d < 1 && dith(x, y, (1 - d) * .55)) dot(g, x, y, mix(NEAR, GLOW, .5)); }
      for (let x = L.x - 2; x <= L.x + 2; x++) if (dith(x, L.y + 1, .5)) dot(g, x, L.y + 1, mix(FAR, GLOW, .5));
      for (let x = L.x - 3; x <= L.x + 3; x++) dot(g, x, L.y, SUN);
      if (!still) o.moth += dt;
      const mx = L.x - 1 + Math.round(Math.cos(o.moth * 2.1) * 7 + Math.sin(o.moth * 5.3) * 2), my = L.y + 3 + Math.round(Math.sin(o.moth * 1.7) * 4 + Math.cos(o.moth * 4.1)), flap = Math.sin(o.moth * 30) > 0;
      dot(g, mx, my, CREAM); dot(g, mx - 1, my - (flap ? 1 : 0), RIM); dot(g, mx + 1, my - (flap ? 1 : 0), RIM);
    }
    if (!still) spider(dt);
    g.globalCompositeOperation = "destination-out"; g.drawImage(mask, 0, 0); g.globalCompositeOperation = "source-over";
    if (!still && visible) raf = requestAnimationFrame(frame);
  }
  const go = () => { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } };

  /* ---------- the spider ----------
     Now and then it lets itself down from the ceiling on a thread: hangs and goes back up, swings, just peeks,
     or lands on the desk and walks off. A minute or two at first, then every few minutes. A silhouette like the rest, two light eyes. */
  const SPIDER = [["...hhh...", "#.hbbbh.#", ".#bbbbb#.", "#.bwbwb.#", ".#.bbb.#.", "#.......#"],
                  [".#.hhh.#.", "#.hbbbh.#", ".#bbbbb#.", "..bwbwb..", "##.bbb.##", "........."]];
  function spider(dt) {
    const s = o.spider || (o.spider = { ph: "off", next: 50 + Math.random() * 70 });
    if (s.ph === "off") {
      if (t <= s.next) return;
      const r = Math.random(); s.kind = r < .3 ? "bob" : r < .5 ? "swing" : r < .7 ? "peek" : "land";
      s.ph = "down"; s.y = -6; s.t0 = 0; s.fast = false;
      s.x = s.kind === "land" ? Math.round(o.cx + 10 + Math.random() * 18) : Math.round(W * .14 + Math.random() * 6);
      s.ax = s.x;
      s.to = s.kind === "peek" ? 3 + Math.round(Math.random() * 4) : s.kind === "land" ? o.dy + 1 : Math.round(H * .25 + Math.random() * 8);
    }
    const spd = s.kind === "land" ? 9 : 7;
    if (s.ph === "down") { s.y += dt * spd; if (s.y >= s.to) { s.y = s.to; s.ph = s.kind === "land" ? "walk" : "hang"; s.t0 = t; } }
    else if (s.ph === "hang") { if (t - s.t0 > (s.kind === "peek" ? 2.5 : 6)) s.ph = "up"; }
    else if (s.ph === "up") { s.y -= dt * (s.fast || s.kind === "peek" ? 26 : 9); if (s.y < -8) { s.ph = "off"; s.next = t + 170 + Math.random() * 190; return; } }
    else if (s.ph === "walk") { s.x += dt * (s.fast ? 22 : 6); if (s.x > W + 4) { s.ph = "off"; s.next = t + 170 + Math.random() * 190; return; } }
    let x = s.x;
    if (s.ph === "hang" && s.kind === "swing") x = s.ax + Math.round(Math.sin((t - s.t0) * 2.2) * 4);
    else if (s.ph === "hang") x = s.x + Math.round(Math.sin((t - s.t0) * 1.6) * .6);
    const y = Math.round(s.y);
    if (s.ph !== "walk") for (let yy = 0; yy < y; yy++) { const k = y > 0 ? yy / y : 0, tx = Math.round(s.ax + 4 + (x - s.ax) * k); if ((yy + Math.floor(t * 2)) % 3) dot(g, tx, yy, mix(NEAR, RIM, .6)); }
    const fr = s.ph === "walk" ? Math.floor(t * 10) % 2 : s.ph === "hang" ? Math.floor(t * 3) % 2 : Math.floor(t * 8) % 2;
    const C = { h: RIM, b: mix(NEAR, DARK, .3), "#": NEAR, w: SUN };
    SPIDER[fr].forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== ".") dot(g, x + i, y + j, C[ch]); }));
    s.box = [x - 2, y - 2, x + 11, y + 8];
  }

  /* ---------- things you can click ---------- */
  const T = s => (window.qrT ? qrT(s) : s), toast = h => window.qrToast && qrToast(h), ach = k => window.qrAch && qrAch.unlock(k);
  const ACTS = {
    lamp() { lampOn = !lampOn; if (!lampOn) ach("lamp"); },
    ring() {
      const h = document.documentElement; if (h.classList.contains("wraith")) return;
      h.classList.add("wraith"); setTimeout(() => h.classList.remove("wraith"), 5200); ach("ring");
      toast(`<b>${T("You put on the ring.")}</b> ${T("For a moment, nobody can see you. For longer, there is")} <a href="digital-autonomy.html#g-tor">Tor</a>.`);
    },
    rocket() { if (o.rocket.t0 == null) o.rocket.t0 = t; },
    cactus() { o.bloom = !o.bloom; },
    kb() { o.fast = t + 2.5; },
    games() { if (window.qrHunt) qrHunt.letter(1); },   // something was tucked between the game cases
    spider() { const sp = o.spider; sp.fast = true; if (sp.ph !== "walk") sp.ph = "up"; toast(`<b>${T("Eek.")}</b> ${T("It was more scared of you.")}`); },
    birds() { o.scared = t + 4; ach("spider"); },
    screen() { o.mode = ((o.mode || 0) + 1) % 5; o.userMode = true; },   // typing, stars, rain, the star, off
    clock() { o.spin = t + 1.6; },
    lights() { o.lights = ((o.lights || 0) + 1) % 3; },
    mug() { o.brew = t + 4; },
    phone() { o.ping = -0.01; },
    vine() { o.shake = t + 2; },
    sky(x, y) { o.vs = { x: x + 6, y: Math.max(o.win.y + 1, y - 2), k: 0 }; ach("rocket"); },
  };
  const inside = ([a, b, c2, d2], x, y) => x >= a && x <= c2 && y >= b && y <= d2;
  let hitAt = [0, 0];
  const hit = e => {
    const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H; hitAt = [x, y];
    if (o.spider && o.spider.ph !== "off" && o.spider.ph !== "up" && o.spider.box && inside(o.spider.box, x, y)) return "spider";
    for (const k of ["ring", "lamp", "rocket", "cactus", "kb", "games"]) if (o[k] && inside(o[k].hit, x, y)) return k;
    const s2 = o.scr, ph = o.phone, st = o.mug, c3 = o.clock, v4 = o.win;
    if (inside([s2.x - 1, s2.y - 1, s2.x + s2.w, s2.y + s2.h], x, y)) return "screen";
    if (Math.hypot(x - c3.x, y - c3.y) < 8) return "clock";
    if (ph && inside([ph.x - 1, ph.y - 1, ph.x + 8, ph.y + 13], x, y)) return "phone";
    if (inside([st.x - 5, st.y - 6, st.x + 6, st.y + 9], x, y)) return "mug";
    if (inside([o.vine.x - 6, 0, o.vine.x + 7, 30], x, y)) return "vine";
    if (DAY.xmas && o.wire.some(([wx, wy]) => Math.abs(wx - x) < 2 && Math.abs(wy - y) < 3)) return "lights";
    if ((!o.scared || t > o.scared) && Math.abs(o.birdX + 10 - x) < 14 && Math.abs(o.birdY + 2 - y) < 6) return "birds";
    if (inside([v4.x + 6, v4.y, v4.x + v4.w - 6, v4.y + v4.h * .5], x, y)) return "sky";
    return null;
  };
  cv.addEventListener("click", e => { const k = hit(e); if (k) { ACTS[k](...hitAt); if (still) requestAnimationFrame(frame); else go(); } });
  cv.addEventListener("mousemove", e => { cv.style.cursor = hit(e) ? "pointer" : ""; });

  build(); requestAnimationFrame(frame);
  if (/[?&]desktest/.test(location.search)) window.__desk = () => ({ o, W, H, t });   // only for automated tests
  new IntersectionObserver(e => { visible = e[0].isIntersecting; if (visible) go(); }, { rootMargin: "100px" }).observe(cv);
  let rw = innerWidth;
  addEventListener("resize", () => { if (innerWidth === rw) return; rw = innerWidth; build(); requestAnimationFrame(frame); go(); });
  addEventListener("qr:refit", () => { build(); requestAnimationFrame(frame); go(); });   // the intro asked for a lower picture
  document.addEventListener("visibilitychange", () => { if (!document.hidden && visible) go(); });
  setInterval(() => { if (still) requestAnimationFrame(frame); }, 30000);   // the clock moves on even when everything else stands still
})();
