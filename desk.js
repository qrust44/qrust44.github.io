/* desk.js: my desk at night, on the home page, drawn the same way as the little world in ends.js:
   a tiny canvas, scaled up so every pixel is a real pixel, 1-bit dither, about twelve frames a second.
   Through the window, the mountain from home under the northern lights. On the wall, a shelf, a clock that
   shows your own time and six sticky notes in the colours of the six sections. On the desk, an old computer
   typing away, a cactus, books and pencils, a phone that lights up now and then, a mug that steams,
   a lamp with a moth. Click the lamp to switch it off and on.
   It stops when it's off screen and stands still if you prefer less motion. */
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

  /* special days and seasons, by your own clock (?day=MM-DD tries one) */
  const qd = /[?&]day=(\d\d)-(\d\d)/.exec(location.search), now0 = new Date();
  const M = qd ? +qd[1] : now0.getMonth() + 1, D = qd ? +qd[2] : now0.getDate(), MD = M * 100 + D;
  const DAY = {
    xmas: MD >= 1201 || MD <= 106, newyear: MD === 1231 || MD === 101, halloween: MD >= 1024 && MD <= 1102,
    pizza: MD === 522 || MD === 209, valentine: MD === 214, linux: MD === 825, btc: MD === 103 || MD === 1031,
    spring: MD >= 320 && MD <= 620, autumn: MD >= 923 && MD <= 1130,
  };
  const img = fig.querySelector("img");
  const cv = canvas(1, 1), g = cv.getContext("2d");
  cv.className = "hx-cv"; cv.setAttribute("role", "img");
  cv.setAttribute("aria-label", img ? img.alt : "My desk at night");
  const box = document.createElement("div"); box.className = "px-top"; box.appendChild(cv);
  fig.prepend(box); fig.classList.add("has-cv", "has-scene");

  const dot = (c, x, y, col) => { c.fillStyle = css(col); c.fillRect(Math.round(x), Math.round(y), 1, 1); };
  const rect = (c, x, y, w, h, col) => { c.fillStyle = css(col); c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };

  let W, H, P, room, lit, lampRoom, lampLit, o, mask, lampOn = true;

  function build() {
    const cw = fig.clientWidth || 800;
    P = Math.max(1, Math.floor(cw / 290));
    W = Math.ceil(cw / P); H = Math.round(W / 3.1);
    if (+fig.dataset.maxh) H = Math.max(innerHeight < 820 ? 60 : 70, Math.min(Math.round(W / 2.3), Math.floor(+fig.dataset.maxh / P)));   // a wide picture stays low enough for the intro to fit
    cv.width = W; cv.height = H; cv.style.height = H * P + "px";
    // the edges dissolve into the page in dithered pixels, like the pictures at the top of the sections
    mask = canvas(W, H); const m = mask.getContext("2d"); m.fillStyle = "#000";
    const fw = Math.max(10, W * .08), ft = H * .09, fb = H * .16;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!dith(x, y, Math.min(1, x / fw, (W - 1 - x) / fw, y / ft, (H - 1 - y) / fb))) m.fillRect(x, y, 1, 1);
    const R = rng(44), cx = W >> 1, dy = Math.round(H * .64);
    o = { cx, dy };
    // depth on the desk: how much wider things get towards you (the desk itself goes from 80% to 108% of the width)
    const persp = y => 1 + (y - dy) / (H - dy) * .35, onDesk = (x, y) => Math.round(cx + (x - cx) * persp(y));
    // the cutting mat (back edge, front edge) and the lamp shade right above its middle
    const mat = { x0: cx + 14, x1: cx + 70, t0: dy + 3, t1: dy + Math.min(17, Math.round((H - dy) * .56)) };
    // the lamp stands just right of the mat, its short arm leans the shade over the mat's right half
    const lampX = onDesk(cx + 80, dy + 3), shadeX = lampX - 13, poolY = Math.round(mat.t0 + (mat.t1 - mat.t0) * .4);

    // two versions of the room, drawn once: with the lamp on and with only the screen
    room = canvas(W, H); lit = canvas(W, H); lampRoom = canvas(W, H); lampLit = canvas(W, H);
    for (const [c, on] of [[room.getContext("2d"), false], [lit.getContext("2d"), true]]) {
      const wall = mix(ACC, [6, 6, 10], .93), wall2 = mix(ACC, [10, 9, 16], .86);
      rect(c, 0, 0, W, H, [5, 5, 8]); rect(c, 0, 0, W, dy, [7, 7, 11]);
      for (let y = 0; y < dy; y++) for (let x = 0; x < W; x++) if (dith(x, y, .35 + .25 * (y / dy))) dot(c, x, y, wall);
      // the lamp's light on the wall, and the screen's
      const lx = shadeX, ly = dy - 14;
      for (let y = 0; y < dy; y++) for (let x = 0; x < W; x++) {
        const d = Math.hypot((x - lx) / 1.6, y - ly) / 40;
        if (on && d < 1) dot(c, x, y, mix(dith(x, y, .35 + .25 * (y / dy)) ? wall : [7, 7, 11], [255, 214, 150], .1 * (1 - d) * (1 - d)));
        const ds = Math.hypot((x - (cx - 42)) / 1.5, y - (dy - 12)) / 26;
        if (ds < 1 && dith(x + 1, y, (1 - ds) * (on ? .3 : .55))) dot(c, x, y, mix(ACC, [8, 10, 6], .78));
      }
      // the desk: dark wood in perspective, wider towards you
      const top = mix([92, 62, 40], [8, 6, 8], on ? .55 : .75), edge = mix(top, [255, 230, 190], .18);
      for (let y = dy; y < H; y++) {
        const k = (y - dy) / (H - dy), x0 = Math.round(W * .1 - k * W * .14), x1 = Math.round(W * .9 + k * W * .14);
        for (let x = Math.max(0, x0); x < Math.min(W, x1); x++) {
          let col = top;
          if ((y * 7 + (x >> 3)) % 11 === 0 && dith(x, y, .5)) col = mix(top, [0, 0, 0], .25);   // the grain
          if (on) { const d = Math.hypot((x - onDesk(shadeX, y)) / 2.2, (y - poolY)) / 24; if (d < 1) col = mix(col, [255, 210, 150], .22 * (1 - d) * (1 - d)); }
          dot(c, x, y, col);
        }
        if (y === dy) rect(c, Math.round(W * .1), y, Math.round(W * .8), 1, edge);
      }
      // the window: frame and sill (the view itself is drawn live)
      const wx = Math.round(cx + 4), ww = 76, wy = 3, wh = dy - 10;
      o.win = { x: wx + 2, y: wy + 2, w: ww - 4, h: wh - 4 };
      const frame = on ? [70, 66, 80] : [44, 42, 54];
      rect(c, wx, wy, ww, wh, frame); rect(c, wx - 3, wy + wh, ww + 6, 2, mix(frame, [255, 255, 255], .15)); rect(c, wx - 2, wy + wh + 2, ww + 4, 1, [20, 18, 24]);
      // on the sill: a grey cube with a pink heart on its side
      o.cube = { x: wx + 5, y: wy + wh - 6 };
      // a little yellow triangle someone drew on the wall, with one eye
      { const tx = Math.round(W * .1) + 13, ty = 31, yl = on ? [226, 200, 80] : [150, 134, 60];
        for (let k = 0; k < 4; k++) rect(c, tx - k, ty + k, 1 + k * 2, 1, yl);
        dot(c, tx, ty + 2, [20, 18, 14]); rect(c, tx - 1, ty - 2, 3, 1, [30, 28, 26]); dot(c, tx, ty - 3, [30, 28, 26]); }
      // a shelf with books and a trailing plant
      const sx = Math.round(W * .16), sw = 50, sy = 27;
      rect(c, sx, sy, sw, 2, [78, 54, 36]); rect(c, sx + 3, sy + 2, 1, 3, [50, 36, 26]); rect(c, sx + sw - 4, sy + 2, 1, 3, [50, 36, 26]);
      let bx = sx + 2;
      for (let i = 0; i < 7; i++) {
        const bw = 2 + (i % 3 === 0 ? 1 : 0), bh = 7 + Math.floor(R() * 5), col = mix(SEC[(i * 4) % 6], [10, 10, 14], on ? .55 : .7);
        if (i === 5) { for (let k = 0; k < 9; k++) rect(c, bx + Math.round(k * .35), sy - 1 - k, 2, 1, col); dot(c, bx + 3, sy - 9, mix(col, [255, 255, 255], .3)); bx += 5; continue; }   // one leaning on its neighbour
        rect(c, bx, sy - bh, bw, bh, col); dot(c, bx, sy - bh + 2, mix(col, [255, 255, 255], .3)); bx += bw + 1;
      }
      // a toy rocket, red and white checks, ready for the moon
      o.rocket = { x: bx + 2, y: sy, hit: [bx - 1, sy - 11, bx + 6, sy] };   // drawn live: it can take off
      // a terracotta pot, a bit narrower at the bottom, with soil on top (the plant in it is drawn live)
      const ppx = sx + sw - 12;
      for (let k = 0; k < 5; k++) rect(c, ppx + (k > 2 ? 1 : 0), sy - 5 + k, k > 2 ? 5 : 7, 1, mix([156, 88, 58], [78, 42, 30], k / 5));
      rect(c, ppx - 1, sy - 6, 9, 1, [182, 108, 72]); rect(c, ppx, sy - 7, 7, 1, [48, 34, 26]);
      dot(c, ppx, sy - 4, [184, 110, 74]); dot(c, ppx, sy - 3, [166, 96, 64]);
      o.vine = { x: sx + sw - 9, y: sy - 6 };
      // a little framed poster of my mark between the shelf and the window
      o.poster = { x: sx + sw + 8, y: 7 };
      { const q = o.poster, fr = on ? [120, 110, 100] : [70, 66, 62];
        rect(c, q.x - 1, q.y - 1, 13, 17, fr); rect(c, q.x, q.y, 11, 15, [12, 8, 12]); }
      // the clock (hands are live)
      o.clock = { x: Math.round(W * .1), y: 19, r: 8 };
      for (let k = 0; k < 40; k++) { const a = k / 40 * 6.283; dot(c, o.clock.x + Math.round(Math.cos(a) * o.clock.r), o.clock.y + Math.round(Math.sin(a) * o.clock.r), [150, 146, 136]); }
      for (let y = -7; y <= 7; y++) for (let x = -7; x <= 7; x++) if (Math.hypot(x, y) < 7.2) dot(c, o.clock.x + x, o.clock.y + y, on ? [36, 34, 40] : [22, 22, 28]);
      for (let k = 0; k < 12; k++) { const a = k * .5236; dot(c, o.clock.x + Math.round(Math.cos(a) * 6), o.clock.y + Math.round(Math.sin(a) * 6), k % 3 ? [70, 68, 66] : [130, 126, 118]); }
      // a shelf right of the window with my games: two face out (PS5 with its white band on top, Switch with the red one), the rest as spines
      { const gx = wx + ww + 7, gy = 25, dim = on ? 0 : .38, k = col => mix(col, [0, 0, 0], dim);
        o.games = { hit: [gx - 2, gy - 14, gx + 36, gy + 2] };
        rect(c, gx - 2, gy, 38, 2, k([96, 66, 44])); rect(c, gx - 2, gy + 2, 38, 1, k([60, 42, 30])); rect(c, gx + 1, gy + 3, 1, 3, k([60, 42, 30])); rect(c, gx + 32, gy + 3, 1, 3, k([60, 42, 30]));
        // the PS5 case, front: blue edge, white band with "PS5", the cover art
        const ps = (x, art) => { rect(c, x, gy - 13, 9, 13, k([30, 60, 160])); rect(c, x + 1, gy - 12, 7, 3, k([240, 240, 244])); rect(c, x + 2, gy - 11, 3, 1, k([20, 20, 24]));
          rect(c, x + 1, gy - 9, 7, 8, k(art[0])); rect(c, x + 2, gy - 6, 4, 4, k(art[1])); dot(c, x + 6, gy - 8, k(art[2])); };
        // the Switch case, front: a bit smaller, red band on top with the white logo
        const ns = (x, art) => { rect(c, x, gy - 11, 8, 11, k([224, 34, 44])); rect(c, x + 1, gy - 10, 6, 7 + 2, k(art[0])); rect(c, x, gy - 11, 8, 2, k([224, 34, 44])); dot(c, x + 1, gy - 10, k([255, 255, 255])); dot(c, x + 2, gy - 10, k([255, 255, 255]));
          rect(c, x + 2, gy - 6, 3, 3, k(art[1])); };
        ps(gx, [[24, 28, 44], [200, 80, 40], [250, 210, 90]]);
        let x = gx + 10;
        // spines: PS5 white top, Switch red all the way
        [0, 0, 1, 0, 1, 0].forEach((sw, n) => {
          const h = sw ? 11 : 13;
          if (sw) { rect(c, x, gy - h, 2, h, k([210, 30, 40])); dot(c, x, gy - h + 1, k([255, 255, 255])); }
          else { rect(c, x, gy - h, 2, h, k([[50, 70, 140], [130, 40, 50], [40, 40, 46], [70, 120, 90]][n % 4])); rect(c, x, gy - h, 2, 3, k([236, 236, 240])); }
          x += 2 + (n % 2);
        });
        ns(x + 1, [[60, 150, 220], [250, 220, 80]]);
      }
      // the monitor: an old beige box with a deep screen
      const mx = cx - 62, my = dy - 30;
      o.scr = { x: mx + 5, y: my + 4, w: 30, h: 16 };
      const beige = on ? [160, 152, 134] : [98, 94, 86], shade = mix(beige, [0, 0, 0], .35);
      rect(c, mx, my, 40, 28, beige); rect(c, mx + 1, my + 27, 38, 1, shade); rect(c, mx + 39, my, 1, 28, shade);
      rect(c, mx + 4, my + 3, 32, 18, [14, 16, 12]);
      rect(c, mx + 13, my + 28, 14, 3, shade); rect(c, mx + 8, my + 31, 24, 2, beige);
      dot(c, mx + 35, my + 25, [255, 120, 60]);   // the power light
      // stickers on the chin of the monitor: a heart, an orange ₿ coin, Tux, a peace sign
      { const s = on ? 0 : .38, k = col => mix(col, [0, 0, 0], s), sy0 = my + 22;
        const pix = (x0, y0, rows, pal) => rows.forEach((r, b) => [...r].forEach((ch, a) => { if (pal[ch]) dot(c, x0 + a, y0 + b, k(pal[ch])); }));
        pix(mx + 3, sy0, [".#.#.", "#####", "#####", ".###.", "..#.."], { "#": [240, 70, 120] });
        // square stickers with something written on them, on the chin and on both sides
        const lab = (x0, y0, w, h, bg, ink, rows) => { rect(c, x0, y0, w, h, k(bg)); rect(c, x0, y0, w, 1, k(mix(bg, [255, 255, 255], .35)));
          rows.forEach((r, b) => [...r].forEach((ch, a) => { if (ch === "#") dot(c, x0 + 1 + a, y0 + 1 + b, k(ink)); })); };
        // an orange one with two lines of small print
        lab(mx + 28, sy0, 6, 5, [247, 147, 26], [90, 40, 0], ["####", "....", "##.#"]);
        // left side: a blue one, a word and a line under it
        lab(mx, my + 6, 4, 7, [70, 150, 230], [255, 255, 255], ["##", "..", "##", "..", "#."]);
        // right side: a purple one with writing, its corner peeling
        lab(mx + 36, my + 4, 4, 6, [180, 156, 240], [40, 20, 70], ["##", "..", "#."]); dot(c, mx + 39, my + 9, k([150, 144, 128]));
      }
      o.kb = { hit: [mx + 5, dy + 7, mx + 37, dy + 14] }; rect(c, mx + 6, dy + 8, 30, 5, beige); rect(c, mx + 6, dy + 12, 30, 1, shade);   // the keyboard
      for (let y = 0; y < 2; y++) for (let x = 0; x < 13; x++) dot(c, mx + 8 + x * 2, dy + 9 + y * 2, shade);
      // the cactus, at the right front corner of the desk
      const px = Math.round(onDesk(Math.round(W * .86), dy + 12)), py = dy + 12; o.cactus = { x: px, y: py, hit: [px - 8, py - 24, px + 9, py + 1] };
      { const pot = on ? [176, 96, 62] : [112, 62, 42], potD = mix(pot, [0, 0, 0], .3), cac = on ? [74, 156, 94] : [46, 100, 64], cacD = mix(cac, [0, 0, 0], .3), spk = mix(cac, [255, 255, 255], .45);
        rect(c, px - 5, py - 7, 11, 2, mix(pot, [255, 255, 255], .12)); for (let k = 0; k < 6; k++) rect(c, px - 4 + (k > 3 ? 1 : 0), py - 5 + k, k > 3 ? 7 : 9, 1, k > 3 ? potD : pot);
        rect(c, px - 4, py - 7, 9, 1, [52, 36, 26]);
        rect(c, px - 2, py - 22, 5, 15, cac); rect(c, px + 2, py - 21, 1, 14, cacD);                     // the trunk
        rect(c, px - 6, py - 15, 4, 2, cac); rect(c, px - 7, py - 19, 2, 5, cac); rect(c, px - 7, py - 20, 1, 1, cac);   // left arm
        rect(c, px + 3, py - 13, 3, 2, cac); rect(c, px + 5, py - 17, 2, 5, cac); rect(c, px + 6, py - 17, 1, 4, cacD);  // right arm
        for (const [a, b] of [[-1, -20], [1, -17], [-1, -14], [1, -11], [-7, -18], [6, -15], [0, -9]]) dot(c, px + a, py + b, spk);
        dot(c, px, py - 23, [240, 110, 150]); dot(c, px + 1, py - 23, [240, 110, 150]); dot(c, px, py - 24, [255, 170, 200]); }
      // books lying down, and a cup of pencils
      const kx = cx - 118;
      { let by = dy + 9;   // each book lies right on the one below
        [[18, 3, SEC[5]], [16, 3, SEC[2]], [19, 2, SEC[0]]].forEach(([w, h, col], i) => { by -= h; rect(c, kx + i, by, w, h, mix(col, [8, 8, 12], on ? .5 : .68)); rect(c, kx + i + w - 1, by, 1, h, [200, 196, 180]); }); }
      rect(c, kx + 26, dy + 1, 6, 8, [60, 70, 96]);
      [[1, [240, 200, 80]], [3, [230, 90, 80]], [4, [120, 180, 230]]].forEach(([dx, col], i) => { rect(c, kx + 26 + dx, dy - 4 - i, 1, 5 + i, col); dot(c, kx + 26 + dx, dy - 5 - i, [40, 30, 30]); });
      // the phone on its stand (its screen is live)
      // an orange lambda, painted on the wall: something is hidden nearby
      { const lx = cx - 76, ly = dy - 15, or = on ? [236, 132, 40] : [160, 90, 30];
        ["##....", ".##...", "..#...", "..##..", ".#.#..", ".#..#.", "#...##"].forEach((r, b) => [...r].forEach((ch, a) => { if (ch === "#" && dith(lx + a, ly + b, .92)) dot(c, lx + a, ly + b, or); })); }
      // a ring someone left by the keyboard
      // the mouse, right of the keyboard, its cable running back to the computer
      { const bg = on ? [160, 152, 134] : [98, 94, 86], sd = mix(bg, [0, 0, 0], .35), ox = mx + 40, oy = dy + 9;
        rect(c, ox + 1, oy, 3, 1, bg); rect(c, ox, oy + 1, 5, 4, bg); rect(c, ox + 1, oy + 5, 3, 1, sd); rect(c, ox, oy + 4, 5, 1, sd);
        dot(c, ox + 2, oy, sd); dot(c, ox + 2, oy + 1, sd);   // the line between the two buttons
        // the cable: back over the desk and down behind its far edge
        for (let y = oy - 1; y >= dy; y--) { const q = oy - y; dot(c, ox + 2 - Math.round(q * .45 + Math.sin(q * .7) * .6), y, [60, 58, 54]); } }
      o.ring = { x: mx - 9, y: dy + 10, hit: [mx - 12, dy + 7, mx - 4, dy + 15] };   // left of the monitor
      { const gd = on ? [244, 204, 90] : [160, 134, 60]; rect(c, o.ring.x + 1, o.ring.y, 2, 1, gd); dot(c, o.ring.x, o.ring.y + 1, gd); dot(c, o.ring.x + 3, o.ring.y + 1, gd); rect(c, o.ring.x + 1, o.ring.y + 2, 2, 1, mix(gd, [0, 0, 0], .3)); }
      o.phone = { x: cx - 15, y: dy - 9 };
      rect(c, cx - 16, dy + 5, 9, 2, [50, 50, 58]); rect(c, cx - 15, dy - 8, 7, 13, [26, 26, 32]); dot(c, cx - 12, dy - 7, [60, 60, 70]);
      // the mug and the candle in a glass
      const ux = cx + 2, uy = dy + 4;
      const mug = on ? [240, 200, 72] : [140, 116, 46];
      rect(c, ux, uy - 6, 6, 7, mug); rect(c, ux + 6, uy - 5, 2, 1, mug); rect(c, ux + 7, uy - 5, 1, 3, mug); rect(c, ux + 6, uy - 2, 2, 1, mug);
      rect(c, ux, uy - 6, 6, 1, [60, 36, 26]); rect(c, ux + 1, uy - 6, 4, 1, [86, 52, 34]); rect(c, ux + 1, uy, 5, 1, mix(mug, [0, 0, 0], .3));
      dot(c, ux + 2, uy - 3, [230, 90, 110]); dot(c, ux + 3, uy - 3, [230, 90, 110]); dot(c, ux + 2, uy - 2, [230, 90, 110]); dot(c, ux + 3, uy - 2, [230, 90, 110]);
      o.steam = { x: ux + 3, y: uy - 7 };
      // a blue cutting mat with rulers along two edges, and a repair going on: an opened iPod, screwdrivers, a spudger, screws
      { const { t0, t1 } = mat, s = on ? 0 : .4, k = col => mix(col, [0, 0, 0], s);
        const blue = k([32, 80, 150]), grid = k([96, 156, 220]), tick = k([235, 240, 245]);
        const L = y => onDesk(mat.x0, y), Rr = y => onDesk(mat.x1, y), N = 14;
        for (let y = t0; y <= t1; y++) for (let x = L(y); x <= Rr(y); x++) {
          const u = (x - L(y)) / (Rr(y) - L(y)), g = u * N;
          let col = blue;
          if ((y - t0) % 4 === 2 || Math.abs(g - Math.round(g)) * (Rr(y) - L(y)) / N < .5) col = grid;   // the grid, its lines heading to the back like the desk
          if (y === t0 && (x - L(y)) % 2 === 0) col = tick;                                            // the ruler along the far edge
          if (x === L(y) && (y - t0) % 2 === 0) col = tick;                                            // and the one on the left
          if (on) { const dl = Math.hypot((x - onDesk(shadeX, y)) / 2.2, y - poolY) / 24; if (dl < 1) col = mix(col, [255, 226, 170], .3 * (1 - dl) * (1 - dl)); }   // the lamp's light on it
          dot(c, x, y, col);
        }
        rect(c, L(t1) + 1, t1 + 1, Rr(t1) - L(t1), 1, mix([0, 0, 0], blue, .3));     // its shadow
        // the iPod: the front with its wheel and screen, the steel back beside it, a ribbon cable between
        const ix = onDesk(cx + 44, dy + 8), iy = dy + 6, wht = k([226, 224, 218]), stl = k([170, 176, 184]);
        rect(c, ix, iy, 6, 10, wht); rect(c, ix + 1, iy + 1, 4, 3, k([30, 40, 56])); dot(c, ix + 2, iy + 2, k([90, 130, 180]));
        for (const [a, b] of [[1, 5], [2, 5], [3, 5], [4, 6], [4, 7], [4, 8], [3, 9], [2, 9], [1, 9], [1, 6], [1, 7], [1, 8]]) dot(c, ix + a - (a === 4 ? 0 : 0), iy + b - 0, k([196, 194, 188]));
        rect(c, ix + 2, iy + 6, 2, 2, wht);
        rect(c, ix + 9, iy + 1, 6, 10, stl); rect(c, ix + 10, iy + 2, 1, 7, k([228, 232, 238])); rect(c, ix + 10, iy + 9, 4, 1, k([120, 124, 132]));
        rect(c, ix + 6, iy + 4, 3, 1, k([210, 130, 60]));
        for (const [a, b] of [[ix - 3, iy + 9], [ix - 2, iy + 11], [ix + 17, iy + 3], [ix + 16, iy + 12]]) dot(c, a, b, k([210, 214, 220]));
        // two screwdrivers (handle and shaft) and a spudger
        const sd = (x0, y0, n, hc) => { for (let q = 0; q < n; q++) { const xx = x0 + q, yy = y0 + Math.round(q * .3); if (q < 5) { dot(c, xx, yy, k(hc)); dot(c, xx, yy + 1, k(mix(hc, [0, 0, 0], .3))); } else dot(c, xx, yy, k([196, 200, 206])); } };
        sd(onDesk(cx + 20, dy + 7), dy + 6, 13, [220, 50, 50]); sd(onDesk(cx + 22, dy + 12), dy + 12, 12, [250, 200, 40]);
        for (let q = 0; q < 9; q++) dot(c, ix + 19 + q, iy + 10 - Math.round(q * .35), k([30, 30, 34]));
      }
      // the lamp: a heavy base, two arms, a shade right above the mat. On its own layer: it stands in front of the window
      const lc = (on ? lampLit : lampRoom).getContext("2d");
      const lb = { x: lampX, y: dy + 3 }, j = { x: lampX + 4, y: dy - 19 }, sh = { x: shadeX, y: dy - 9 };
      const lampC = on ? [210, 190, 110] : [110, 100, 64];
      rect(lc, lb.x - 6, lb.y, 13, 3, mix(lampC, [0, 0, 0], .3)); rect(lc, lb.x - 4, lb.y - 1, 9, 1, lampC);
      const line = (a, b) => { const n = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y)); for (let k = 0; k <= n; k++) { dot(lc, a.x + (b.x - a.x) * k / n, a.y + (b.y - a.y) * k / n, lampC); dot(lc, a.x + 1 + (b.x - a.x) * k / n, a.y + (b.y - a.y) * k / n, lampC); } };
      line({ x: lb.x, y: lb.y - 1 }, j); line(j, { x: sh.x + 4, y: sh.y - 4 });
      for (let k = 0; k < 4; k++) dot(lc, j.x, j.y, [90, 80, 50]);
      for (let k = 0; k < 7; k++) rect(lc, sh.x - 4 - k * .6, sh.y - 5 + k, 7 + k * 1.2, 1, k === 6 && on ? [255, 240, 200] : lampC);
      o.lamp = { x: sh.x, y: sh.y, pool: poolY, hit: [sh.x - 10, sh.y - 8, lb.x + 8, lb.y + 4] };
    }

    // the view: a calm night. Sky, the moon, two ridges with the lopsided peak from home, pines, a few lit windows
    const v = o.win, vc = canvas(v.w, v.h), vg = vc.getContext("2d");
    const SK = [[5, 6, 16], [10, 11, 30], [22, 22, 54], [40, 36, 82]];
    for (let y = 0; y < v.h; y++) for (let x = 0; x < v.w; x++) { const f = Math.min(2.999, (y / (v.h * .62)) * 3), i = Math.floor(f); dot(vg, x, y, dith(x, y, f - i) ? SK[Math.min(3, i + 1)] : SK[i]); }
    o.moon = { x: Math.round(v.w * .78), y: 9, r: 4 };
    for (let y = -9; y <= 9; y++) for (let x = -9; x <= 9; x++) {
      const d = Math.hypot(x, y) / o.moon.r, X = o.moon.x + x, Y = o.moon.y + y;
      if (d <= 1) dot(vg, X, Y, x + y > 2 ? [232, 226, 206] : [255, 250, 232]);
      else if (d < 2.2 && dith(X, Y, (2.2 - d) * .32)) dot(vg, X, Y, [70, 70, 104]);
    }
    const ridge = (base, amp, f, p) => [...Array(v.w)].map((_, x) => Math.round(base + amp * Math.sin(x * f + p) + amp * .5 * Math.sin(x * f * 2.3 + p * 2)));
    const far = ridge(v.h * .56, 1.6, .09, 1);
    for (let x = 0; x < v.w; x++) { rect(vg, x, far[x], 1, v.h, [26, 25, 50]); dot(vg, x, far[x], [64, 60, 104]); }
    // the peak: steep on the left, a long shoulder on the right, snow on the top third
    const px = Math.round(v.w * .34), top = Math.round(v.h * .3), foot = Math.round(v.h * .66);
    const near = [...Array(v.w)].map((_, x) => { const d = x - px; const y = d < 0 ? top + (-d) ** 1.18 * 1.05 : top + d ** 1.06 * .62; return Math.min(foot + Math.round(Math.sin(x * .3)), Math.round(y)); });
    for (let x = 0; x < v.w; x++) {
      rect(vg, x, near[x], 1, v.h, [38, 36, 64]);
      const snow = top + (foot - top) * .42 + Math.sin(x * .7) * 1.5;
      for (let y = near[x]; y < snow; y++) dot(vg, x, y, y === near[x] ? [236, 240, 252] : dith(x, y, 1 - (y - near[x]) / (snow - near[x] + 1) * .7) ? [176, 182, 214] : [38, 36, 64]);
      if (x > px && x % 9 === 3) for (let y = near[x] + 3; y < foot; y += 1) if (dith(x, y, .5)) dot(vg, x, y, [28, 26, 48]);   // ribs on the long shoulder
    }
    o.skyTop = far.map((f, x) => Math.min(f, near[x]));
    // pines along the bottom, and houses with warm windows between them
    const tl = Math.round(v.h * .8);
    rect(vg, 0, tl, v.w, v.h, [9, 9, 18]);
    for (let x = 0; x < v.w; x += 2 + (x * 7) % 3) { const h = 3 + (x * 13) % 4; for (let k = 0; k < h; k++) rect(vg, x - (k >> 1), tl - h + k + 1, (k >> 1) * 2 + 1, 1, [9, 9, 18]); }
    o.village = [Math.round(v.w * .18), Math.round(v.w * .55), Math.round(v.w * .84)].map((x, i) => { rect(vg, x - 2, tl - 3, 5, 4, [14, 13, 24]); rect(vg, x - 3, tl - 4, 7, 1, [14, 13, 24]); return { x, y: tl - 2, on: i !== 1 }; });
    o.view = vc;
    o.stars = [...Array(22)].map(() => ({ x: Math.floor(R() * v.w), y: Math.floor(R() * v.h * .45), p: R() * 6.28, s: .6 + R() * 1.5 }));
    // a string of fairy lights across the wall, sagging between hooks, from the corner to the window
    o.bulbs = []; o.wire = [];
    // hooked along the whole wall: over the window and on to the right edge
    const hooks = [2, Math.round(W * .17), Math.round(W * .33), v.x - 3, v.x + (v.w >> 1), v.x + v.w + 3, Math.round((v.x + v.w + W) / 2), W - 3].map((x, i) => [x, i % 2 ? 4 : 2]);
    for (let i = 0; i < hooks.length - 1; i++) {
      const [x0, y0] = hooks[i], [x1, y1] = hooks[i + 1], sag = (x1 - x0) * .14;
      for (let x = x0; x <= x1; x++) { const k = (x - x0) / (x1 - x0), y = Math.round(y0 + (y1 - y0) * k + sag * 4 * k * (1 - k)); o.wire.push([x, y]); if ((x - x0) % 7 === 3) o.bulbs.push({ x, y: y + 1, c: [...SEC, ACC][o.bulbs.length % 7], p: R() * 6.28 }); }
    }
    o.typed = 0; o.lines = [...Array(8)].map(() => 3 + Math.floor(R() * 22)); o.moth = 0; o.ping = 6;
  }

  let t = 0, last = 0, raf = 0, visible = false;
  function frame(now) {
    raf = 0;
    if (!still && now - last < 80) { raf = requestAnimationFrame(frame); return; }
    const dt = last ? Math.min(.2, (now - last) / 1000) : 0; last = now; t += dt;
    const { cx, dy, win: v } = o;
    g.drawImage(lampOn ? lit : room, 0, 0);

    // the view: stars, a slow ribbon of northern lights behind the peak, lit windows
    g.save(); g.beginPath(); g.rect(v.x, v.y, v.w, v.h); g.clip();
    g.drawImage(o.view, v.x, v.y);
    for (const s of o.stars) if (s.y < o.skyTop[s.x] - 1 && .5 + .5 * Math.sin(t * s.s + s.p) > .35 && Math.hypot(s.x - o.moon.x, s.y - o.moon.y) > 7) dot(g, v.x + s.x, v.y + s.y, Math.sin(t * s.s + s.p) > .7 ? [255, 255, 255] : [140, 140, 160]);
    for (let x = 0; x < v.w; x++) {
      const y0 = Math.round(v.h * .08 + 2 * Math.sin(x * .07 + t * .25) + Math.sin(x * .16 - t * .4)), a = Math.max(0, .35 + .4 * Math.sin(x * .045 - t * .18));
      for (let k = 0; k < 6; k++) { const y = y0 + k; if (y < o.skyTop[x] - 1 && Math.hypot(x - o.moon.x, y - o.moon.y) > 6 && dith(v.x + x, v.y + y, a * (1 - k / 6) * (k ? .7 : 1))) dot(g, v.x + x, v.y + y, k < 2 ? [170, 250, 200] : mix([110, 210, 160], [150, 130, 230], Math.max(0, Math.sin(x * .03 + t * .15)))); }
    }
    for (const h of o.village) if (h.on) { dot(g, v.x + h.x - 1, v.y + h.y, [255, 206, 120]); dot(g, v.x + h.x + 1, v.y + h.y, [255, 206, 120]); }
    if (!still && Math.random() < dt * .25) { const h = o.village[(Math.random() * o.village.length) | 0]; h.on = !h.on; }
    g.restore();
    // the window bars over the view
    const bar = lampOn ? [70, 66, 80] : [44, 42, 54];
    rect(g, v.x + (v.w >> 1) - 1, v.y, 2, v.h, bar); rect(g, v.x, v.y + Math.round(v.h * .48), v.w, 2, bar);

    // the fairy lights: each bulb breathes on its own
    if (DAY.xmas) for (const [x, y] of o.wire) dot(g, x, y, [30, 30, 34]);
    if (DAY.xmas) for (const b of o.bulbs) {
      const i = o.bulbs.indexOf(b), v2 = o.lights === 2 ? 0 : o.lights === 1 ? ((Math.floor(t * 8) - i) % 7 + 7) % 7 < 2 ? 1 : .15 : still ? .9 : .75 + .25 * Math.sin(t * 1.6 + b.p);   // brighter than before
      dot(g, b.x, b.y, mix([20, 20, 24], b.c, v2)); dot(g, b.x, b.y + 1, mix([20, 20, 24], b.c, v2 * .8));
      if (v2 > .6) for (const [a2, c2] of [[-1, 0], [1, 0], [0, 2], [-1, 1], [1, 1], [0, -1], [-2, 1], [2, 1], [0, 3]]) if (dith(b.x + a2, b.y + c2, .6)) dot(g, b.x + a2, b.y + c2, mix([10, 10, 14], b.c, .5));
    }
    // on the sill: a grey cube with a pink heart on its side
    { const q = o.cube, gr = lampOn ? [150, 152, 158] : [96, 98, 104], dk = mix(gr, [0, 0, 0], .35);
      rect(g, q.x, q.y, 6, 6, gr); rect(g, q.x, q.y, 6, 1, dk); rect(g, q.x, q.y + 5, 6, 1, dk); rect(g, q.x, q.y, 1, 6, dk); rect(g, q.x + 5, q.y, 1, 6, dk);
      rect(g, q.x + 2, q.y + 2, 2, 2, [236, 110, 170]); }
    // the clock: your own time
    const spin = o.spin > t ? (1.6 - (o.spin - t)) ** 2 * 12 : 0;
    const d = new Date(), c = o.clock, hA = ((d.getHours() % 12) + d.getMinutes() / 60) / 12 * 6.283 - 1.571 + spin / 12, mA = (d.getMinutes() + d.getSeconds() / 60) / 60 * 6.283 - 1.571 + spin;
    for (let k = 0; k <= 5; k++) dot(g, c.x + Math.round(Math.cos(mA) * k), c.y + Math.round(Math.sin(mA) * k), [230, 226, 214]);
    for (let k = 0; k <= 3; k++) dot(g, c.x + Math.round(Math.cos(hA) * k), c.y + Math.round(Math.sin(hA) * k), ACC);

    // the plant on the shelf: a pothos, a crown of leaves over the pot and two trails that sway a little
    const shake = o.shake > t ? 1 + (o.shake - t) * 2 : 1, sp = shake > 1 ? 4 : .8;
    const G = [[30, 74, 44], [52, 118, 64], [84, 160, 84], [140, 202, 112]];
    const leaf = (x, y, dir, big) => {   // dark underneath, lighter on top, a bright edge where the lamp catches it
      dot(g, x, y, G[1]); dot(g, x + dir, y, G[2]); dot(g, x, y + 1, G[0]);
      if (big) { dot(g, x + dir, y - 1, G[2]); dot(g, x + 2 * dir, y, G[3]); dot(g, x + dir, y + 1, G[1]); } else dot(g, x + dir, y - 1, G[3]);
    };
    const vx = o.vine.x, vy = o.vine.y;
    for (const [x0, len, side, ph] of [[vx - 4, 16, -1, 0], [vx + 3, 10, 1, 1.7]]) {   // the trails, behind the crown
      for (let k = 0; k <= len; k++) {
        const sw = Math.round(Math.sin(t * sp + k * .45 + ph) * (k / len) * 1.4 * shake), x = x0 + sw + (k > len * .6 ? side : 0), y = vy + 1 + k;
        dot(g, x, y, G[0]);
        if (k > 1 && k % 3 === 0) { const d = k % 6 ? 1 : -1; leaf(x + d, y, d, k < 6); }
        if (k === len) leaf(x, y + 1, side, false);
      }
    }
    for (const [dx, dy, dir, big] of [[-5, -1, -1, 0], [5, -1, 1, 0], [-3, -2, -1, 1], [3, -3, 1, 1], [1, -2, -1, 1], [-2, -4, 1, 0], [0, -5, 1, 1], [-1, -7, -1, 0], [2, -7, 1, 0]]) {
      const s2 = dy < -4 ? Math.round(Math.sin(t * sp * .7 + dx) * .5 * shake) : 0;
      leaf(vx + dx + s2, vy + dy, dir, big);
    }

    // the computer: lines of text type themselves out, then scroll; a cursor blinks
    const s = o.scr, M = o.mode || 0, bg = c => rect(g, s.x, s.y, s.w, s.h, c);
    if (o.lastMode !== M) { o.lastMode = M; o.ss = {}; }   // each screensaver starts fresh
    const ss = o.ss, green = mix(ACC, [10, 12, 8], .1), dim = mix(ACC, [10, 12, 8], .65);
    if (M === 7) { bg([8, 9, 8]); dot(g, s.x + 3, s.y + 2, [40, 44, 40]); dot(g, s.x + 4, s.y + 2, [30, 32, 30]); }   // switched off
    else if (M === 1) {   // stars flying out of the middle, slowly
      bg([4, 5, 6]);
      for (let i = 0; i < 26; i++) { const a = i * 2.39, z = ((t * .3 + i * .37) % 1), r = z * z * s.w * .7, x = s.x + s.w / 2 + Math.cos(a) * r, y = s.y + s.h / 2 + Math.sin(a) * r * .7; if (x > s.x && x < s.x + s.w - 1 && y > s.y && y < s.y + s.h - 1) dot(g, x, y, z > .6 ? [230, 230, 230] : [120, 120, 130]); }
    } else if (M === 2) {   // digital rain
      bg([3, 6, 3]);
      if (!ss.drops) ss.drops = [...Array(s.w)].map(() => ({ y: Math.random() * s.h * 2 - s.h, v: 2 + Math.random() * 4 }));
      ss.drops.forEach((dr, x) => { if (x % 2) return; dr.y += dt * dr.v; if (dr.y - 6 > s.h) { dr.y = -Math.random() * 8; dr.v = 2 + Math.random() * 4; }
        for (let k = 0; k < 6; k++) { const y = Math.floor(dr.y) - k; if (y >= 0 && y < s.h) dot(g, s.x + x, s.y + y, k ? mix([60, 230, 90], [3, 6, 3], k / 6) : [210, 255, 210]); } });
    } else if (M === 3) {   // pipes, growing one pixel at a time
      bg([4, 4, 8]);
      if (!ss.px || ss.px.length > s.w * s.h * .55) { ss.px = []; ss.p = { x: s.w >> 1, y: s.h >> 1, dx: 1, dy: 0, c: [[90, 170, 240], [240, 120, 90], [130, 220, 120], [230, 200, 90]][Math.floor(Math.random() * 4)] }; ss.acc = 0; }
      ss.acc += dt * 9;
      while (ss.acc > 1) { ss.acc--; const q = ss.p; if (Math.random() < .18) { const turn = Math.random() < .5; [q.dx, q.dy] = turn ? [q.dy, -q.dx] : [-q.dy, q.dx]; }
        q.x += q.dx; q.y += q.dy; if (q.x < 0 || q.y < 0 || q.x >= s.w || q.y >= s.h) { q.x = Math.floor(Math.random() * s.w); q.y = Math.floor(Math.random() * s.h); q.c = [[90, 170, 240], [240, 120, 90], [130, 220, 120], [230, 200, 90]][Math.floor(Math.random() * 4)]; }
        ss.px.push([q.x, q.y, q.c]); }
      ss.px.forEach(([x, y, c]) => dot(g, s.x + x, s.y + y, c));
    } else if (M === 4) {   // the mark bouncing from corner to corner, changing colour at every wall
      bg([4, 4, 6]);
      if (!ss.b) ss.b = { x: 3, y: 2, dx: 5, dy: 3.5, c: 0 };
      const b = ss.b, C = [[255, 61, 151], [124, 196, 232], [240, 200, 72], [127, 224, 168], [180, 156, 240]];
      b.x += b.dx * dt; b.y += b.dy * dt;
      if (b.x < 0 || b.x > s.w - 7) { b.dx *= -1; b.x = Math.max(0, Math.min(s.w - 7, b.x)); b.c++; }
      if (b.y < 0 || b.y > s.h - 7) { b.dy *= -1; b.y = Math.max(0, Math.min(s.h - 7, b.y)); b.c++; }
      ["...#...", "..###..", "#######", ".##o##.", "..###..", "...#...", "...#..."].forEach((r, j) => [...r].forEach((ch, k) => { if (ch !== ".") dot(g, s.x + b.x + k, s.y + b.y + j, ch === "o" ? [4, 4, 6] : C[b.c % C.length]); }));
    } else if (M === 5) {   // a clock: hours and minutes from your own computer
      bg([4, 6, 4]);
      const D = { 0: "###,#.#,#.#,#.#,###", 1: ".#.,##.,.#.,.#.,###", 2: "###,..#,###,#..,###", 3: "###,..#,.##,..#,###", 4: "#.#,#.#,###,..#,..#", 5: "###,#..,###,..#,###", 6: "###,#..,###,#.#,###", 7: "###,..#,.#.,.#.,.#.", 8: "###,#.#,###,#.#,###", 9: "###,#.#,###,..#,###" };
      const now = new Date(), str = String(now.getHours()).padStart(2, "0") + String(now.getMinutes()).padStart(2, "0");
      const ox = s.x + ((s.w - 19) >> 1), oy = s.y + ((s.h - 5) >> 1);
      [...str].forEach((ch, n) => D[ch].split(",").forEach((r, j) => [...r].forEach((c, k) => { if (c === "#") dot(g, ox + n * 4 + (n > 1 ? 3 : 0) + k, oy + j, green); })));
      if (Math.sin(t * 3.1) > 0) { dot(g, ox + 8, oy + 1, green); dot(g, ox + 8, oy + 3, green); }
    } else if (M === 6) {   // Game of Life, a slow generation at a time
      bg([4, 5, 4]);
      const w = s.w, h = s.h;
      if (!ss.c || ss.gen > 140) { ss.c = new Uint8Array(w * h).map(() => (Math.random() < .3 ? 1 : 0)); ss.gen = 0; ss.acc = 0; }
      ss.acc += dt * 3;
      while (ss.acc > 1) { ss.acc--; ss.gen++; const n = new Uint8Array(w * h);
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let k = 0; for (let a = -1; a <= 1; a++) for (let b2 = -1; b2 <= 1; b2++) if (a || b2) k += ss.c[((y + a + h) % h) * w + ((x + b2 + w) % w)];
          n[y * w + x] = k === 3 || (k === 2 && ss.c[y * w + x]) ? 1 : 0; }
        ss.c = n; }
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (ss.c[y * w + x]) dot(g, s.x + x, s.y + y, dim);
    } else {   // 0: a terminal, typing slowly
    for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) if (dith(s.x + x, s.y + y, .14)) dot(g, s.x + x, s.y + y, mix(ACC, [10, 12, 8], .8));
    if (!still) { o.typed += dt * (o.fast > t ? 140 : 11); if (o.typed > o.lines[o.lines.length - 1] + 40) { o.lines.shift(); o.lines.push(3 + Math.floor(Math.random() * 22)); o.typed = 0; } }
    let cur = null;
    o.lines.forEach((n, i) => {
      const y = s.y + 1 + i * 2, last = i === o.lines.length - 1, len = last ? Math.min(n, Math.floor(still ? n : o.typed)) : n;
      if (y >= s.y + s.h - 1) return;
      const prompt = i % 3 === 0;
      if (prompt) dot(g, s.x + 1, y, mix(ACC, [255, 255, 255], .3));
      for (let k = 0; k < len; k++) if ((k * 5 + i * 3) % 7 !== 0) dot(g, s.x + (prompt ? 3 : 1) + k, y, prompt ? mix(ACC, [255, 255, 255], .25) : mix(ACC, [20, 30, 10], .3));
      if (last) cur = { x: s.x + (prompt ? 3 : 1) + len + 1, y };
    });
    if (cur && (still || Math.sin(t * 8) > 0)) rect(g, cur.x, cur.y - 1, 2, 2, ACC);
    }
    for (let y = s.y; y < s.y + s.h; y += 2) for (let x = s.x; x < s.x + s.w; x++) if (dith(x, y, .12)) dot(g, x, y, [0, 0, 0]);   // scanlines

    // the phone: now and then a message lights it up
    if (!still) o.ping -= dt;
    if (o.ping < 0) { if (o.ping < -3) o.ping = 9 + Math.random() * 10; }
    const ph = o.phone, onP = o.ping < 0;
    rect(g, ph.x + 1, ph.y + 3, 5, 10, onP ? mix(ACC, [10, 10, 14], .55) : [14, 14, 20]);
    if (onP) { rect(g, ph.x + 2, ph.y + 6, 3, 1, [240, 240, 230]); rect(g, ph.x + 2, ph.y + 8, 2, 1, [180, 190, 170]); }

    // steam from the mug
    const brew = o.brew > t;
    for (let k = 0; k < (brew ? 3 : 2); k++) for (let i = 0; i < (brew ? 14 : 9); i++) {
      const y = o.steam.y - i, x = o.steam.x - 1 + k * 3 + Math.round(Math.sin(t * 2.4 + i * .7 + k * 2) * 1.2), a = 1 - i / 9;
      if (dith(x, y, a * (.85 + .15 * Math.sin(t * 3 + i + k)))) dot(g, x, y, lampOn ? [226, 222, 216] : [170, 168, 170]);
    }


    // the rocket on the shelf: click it and it goes to the moon, then comes back
    { const r = o.rocket, red = lampOn ? [210, 52, 48] : [140, 40, 40], wht = lampOn ? [236, 232, 222] : [150, 148, 144];
      let up = 0; if (r.t0 != null) { const k = t - r.t0; up = k < 0 ? 0 : k * k * 26; if (k > 5) { r.t0 = null; up = 0; } }
      const by = r.y - Math.round(up);
      if (by > -14) {
        dot(g, r.x + 1, by - 9, red);
        for (let y = by - 8; y < by - 2; y++) for (let x = 0; x < 3; x++) dot(g, r.x + x, y, (x + (y >> 1)) % 2 ? red : wht);
        for (let y = by - 3; y < by; y++) { dot(g, r.x - 1, y, red); dot(g, r.x + 3, y, red); }
        dot(g, r.x + 1, by - 2, [60, 60, 70]); dot(g, r.x + 1, by - 1, [60, 60, 70]);
        if (up > 0) for (let k = 0; k < 4; k++) if (Math.random() < .8) dot(g, r.x + 1 + Math.round((Math.random() - .5) * 2), by + k, k < 2 ? [255, 220, 120] : [255, 140, 50]);
      }
    }
    // the cactus in bloom
    if (o.bloom || DAY.spring) { const c2 = o.cactus; for (const [a2, b2] of [[-7, -21], [6, -18], [-2, -23], [3, -23]]) { dot(g, c2.x + a2, c2.y + b2, [255, 150, 190]); dot(g, c2.x + a2, c2.y + b2 - 1, [255, 200, 220]); } }
    // a shooting star in the window, where you clicked
    if (o.vs) { const v3 = o.win, q = o.vs; q.k += still ? 6 : dt * 34; g.save(); g.beginPath(); g.rect(v3.x, v3.y, v3.w, v3.h); g.clip();
      for (let i = 0; i < 6; i++) dot(g, q.x - q.k + i, q.y + (q.k - i) * .45, i < 2 ? [255, 255, 255] : [160, 160, 190]); g.restore(); if (q.k > 22) o.vs = null; }

    // the poster: my mark, and now and then its eye blinks
    { const q = o.poster, pk = lampOn ? [255, 61, 151] : [170, 40, 100], blink = o.wink > t || (!still && (t % 6.3) < .18);
      const MARK = ["....#....", "....#....", "...###...", "..#####..", "##.....##", "##.#.#.##", "..#####..", "...###...", "....#....", "....#....", "....#....", "....#...."];
      MARK.forEach((r, j) => [...r].forEach((ch, i) => { if (ch === "#") dot(g, q.x + 1 + i, q.y + 1 + j, pk); }));
      if (blink) { rect(g, q.x + 3, q.y + 5, 5, 1, pk); dot(g, q.x + 3, q.y + 6, [12, 8, 12]); } else dot(g, q.x + 5, q.y + 6, pk); }
    // outside: a plane blinking across now and then, and a shooting star of its own
    { const v5 = o.win; g.save(); g.beginPath(); g.rect(v5.x, v5.y, v5.w, v5.h); g.clip();
      if (!still && !o.plane && Math.random() < dt * .04) o.plane = { k: 0, y: v5.y + 3 + Math.random() * 8 };
      if (o.plane) { o.plane.k += dt * 6; const x = v5.x + v5.w - o.plane.k; dot(g, x, o.plane.y, [90, 90, 110]); if (Math.sin(t * 9) > 0) dot(g, x + 1, o.plane.y, [255, 70, 70]); if (Math.sin(t * 9 + 2) > .4) dot(g, x - 1, o.plane.y, [240, 240, 255]); if (o.plane.k > v5.w + 4) o.plane = null; }
      if (!still && !o.vs && Math.random() < dt * .03) o.vs = { x: v5.x + 10 + Math.random() * (v5.w - 10), y: v5.y + 2 + Math.random() * 6, k: 0 };
      if (DAY.xmas) for (let i = 0; i < 18; i++) { const sx2 = v5.x + ((i * 37 + Math.floor(t * 6 + i * 3) * (i % 3 ? 1 : -1) * .3) % v5.w + v5.w) % v5.w, sy2 = v5.y + ((t * (5 + i % 4) + i * 11) % v5.h); dot(g, sx2, sy2, [230, 234, 245]); }
      if (DAY.autumn) for (let i = 0; i < 5; i++) { const ky = (t * 4 + i * 9) % (v5.h + 6), kx = v5.x + ((i * 23 + Math.sin(t + i) * 4 + ky * .6) % v5.w); dot(g, kx, v5.y + ky - 3, [[200, 110, 40], [220, 160, 50], [170, 70, 40]][i % 3]); }
      if (DAY.halloween) { const bx2 = v5.x + ((t * 9) % (v5.w + 20)) - 10, by2 = v5.y + 8 + Math.sin(t * 3) * 3, fl = Math.sin(t * 20) > 0; dot(g, bx2, by2, [20, 16, 24]); dot(g, bx2 - 1, by2 - (fl ? 1 : 0), [20, 16, 24]); dot(g, bx2 + 1, by2 - (fl ? 1 : 0), [20, 16, 24]); dot(g, bx2 - 2, by2 - (fl ? 2 : 0), [20, 16, 24]); dot(g, bx2 + 2, by2 - (fl ? 2 : 0), [20, 16, 24]); }
      if (DAY.newyear && !still) { o.fw = o.fw || []; if (Math.random() < dt * 1.2) o.fw.push({ x: v5.x + 6 + Math.random() * (v5.w - 12), y: v5.y + 4 + Math.random() * 8, k: 0, c: [...SEC, ACC][Math.floor(Math.random() * 7)] }); o.fw = o.fw.filter(f => (f.k += dt * 10) < 9); for (const f of o.fw) for (let a = 0; a < 8; a++) dot(g, f.x + Math.cos(a * .785) * f.k * .6, f.y + Math.sin(a * .785) * f.k * .6 + f.k * .1, f.k > 6 ? mix(f.c, [0, 0, 0], .5) : f.c); }
      g.restore(); }
    g.drawImage(lampOn ? lampLit : lampRoom, 0, 0);
    // the computer decides on its own now and then: typing, or the screensaver
    // left alone, it types; once in a long while a screensaver takes over for half a minute
    if (!still && !o.userMode) { o.auto = (o.auto || 0) + dt; if (!o.mode && o.auto > 150) { o.auto = 0; o.mode = 1 + Math.floor(Math.random() * 6); } else if (o.mode && o.auto > 35) { o.auto = 0; o.mode = 0; } }
    // special days on the desk
    if (DAY.halloween) { const jx = cx + 22, jy = dy + 4, or2 = lampOn ? [236, 120, 30] : [170, 80, 20], fl = .6 + .4 * Math.sin(t * 13) * Math.sin(t * 7);
      rect(g, jx, jy - 5, 8, 6, or2); rect(g, jx + 1, jy - 6, 6, 1, or2); rect(g, jx + 3, jy - 8, 2, 2, [60, 110, 50]);
      const lit2 = mix([60, 30, 0], [255, 220, 90], fl); dot(g, jx + 2, jy - 4, lit2); dot(g, jx + 5, jy - 4, lit2); rect(g, jx + 2, jy - 2, 4, 1, lit2);
      const wx0 = o.win.x - 2, wy0 = o.win.y - 2; for (let k = 0; k < 6; k++) { dot(g, wx0 + k, wy0 + k, [150, 150, 160]); dot(g, wx0 + k, wy0, [150, 150, 160]); dot(g, wx0, wy0 + k, [150, 150, 160]); } dot(g, wx0 + 3, wy0 + 1, [150, 150, 160]); dot(g, wx0 + 1, wy0 + 3, [150, 150, 160]); dot(g, wx0 + 4, wy0 + 2, [150, 150, 160]); dot(g, wx0 + 2, wy0 + 4, [150, 150, 160]); }
    if (DAY.pizza) { const zx = cx + 20, zy = dy + 7; rect(g, zx, zy, 14, 2, [196, 160, 110]); rect(g, zx, zy - 1, 14, 1, [220, 186, 136]);
      for (let k = 0; k < 5; k++) rect(g, zx + 3 + k, zy - 3 - k * 0 + (k > 2 ? 1 : 0), 6 - k, 1, k ? [240, 196, 90] : [200, 120, 60]); dot(g, zx + 6, zy - 2, [200, 50, 40]); dot(g, zx + 8, zy - 3, [200, 50, 40]);
      if (MD === 522) { dot(g, zx + 11, zy - 1, [247, 147, 26]); dot(g, zx + 12, zy - 1, [247, 147, 26]); } }
    if (DAY.valentine && !still) for (let i = 0; i < 3; i++) { const k = (t * .4 + i / 3) % 1, x = o.steam.x + Math.sin(t + i * 2) * 2, y = o.steam.y - 2 - k * 16; if (k < .9) { dot(g, x - 1, y, [255, 90, 150]); dot(g, x + 1, y, [255, 90, 150]); dot(g, x, y + 1, [255, 90, 150]); } }
    if (DAY.linux) { const tx = o.rocket.x - 7, ty = o.rocket.y; rect(g, tx, ty - 7, 4, 6, [20, 20, 24]); rect(g, tx + 1, ty - 4, 2, 3, [240, 240, 236]); dot(g, tx + 1, ty - 6, [255, 255, 255]); dot(g, tx + 2, ty - 6, [255, 255, 255]); rect(g, tx, ty - 1, 4, 1, [240, 180, 40]); dot(g, tx + 1, ty - 5, [240, 180, 40]); }
    if (DAY.btc && !o.mode) { const s3 = o.scr, B = [".###.", "#.#.#", "#.#..", ".###.", "..#.#", "#.#.#", ".###."]; B.forEach((r, j) => [...r].forEach((ch, i) => { if (ch === "#") dot(g, s3.x + s3.w - 8 + i, s3.y + 3 + j, [247, 147, 26]); })); }
    // a moth that found the lamp
    if (lampOn) {
      if (!still) o.moth += dt;
      const L = o.lamp, mx = L.x - 2 + Math.round(Math.cos(o.moth * 2.1) * 7 + Math.sin(o.moth * 5.3) * 2), my = L.y + 4 + Math.round(Math.sin(o.moth * 1.7) * 4 + Math.cos(o.moth * 4.1));
      const flap = Math.sin(o.moth * 30) > 0;
      dot(g, mx, my, [230, 220, 200]); dot(g, mx - 1, my - (flap ? 1 : 0), [190, 180, 170]); dot(g, mx + 1, my - (flap ? 1 : 0), [190, 180, 170]);
      // the light falling from the shade
      { const y0 = L.y + 2, y1 = L.pool + 3, gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, "rgba(255, 230, 180, .16)"); gr.addColorStop(1, "rgba(255, 230, 180, .03)");
        g.fillStyle = gr; g.beginPath(); g.moveTo(L.x - 3, y0); g.lineTo(L.x + 4, y0); g.lineTo(L.x + 16, y1); g.lineTo(L.x - 15, y1); g.closePath(); g.fill(); }
    }
    // a tiny spider: now and then it lets itself down from the ceiling on a thread, hangs for a bit, and climbs back
    if (!still) spider(dt);
    grade();
    g.globalCompositeOperation = "destination-out"; g.drawImage(mask, 0, 0); g.globalCompositeOperation = "source-over";
    if (!still && visible) raf = requestAnimationFrame(frame);
  }
  const go = () => { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } };
  /* the same palette as the pictures at the top of the other sections: every pixel goes onto one ramp,
     from night through dusk to the home page's yellow and a pale cream, dithered where two steps meet */
  const RAMP = [[6, 6, 14], [18, 14, 34], mix(ACC, [28, 20, 58], .78), mix(ACC, [40, 26, 60], .45), mix(ACC, [60, 34, 50], .15), ACC, mix(ACC, [255, 238, 205], .6)];
  function grade() {
    const id = g.getImageData(0, 0, W, H), d = id.data, n = RAMP.length - 1;
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) {
      const L = (d[i] * .3 + d[i + 1] * .55 + d[i + 2] * .15) / 255, f = Math.min(n - .001, Math.pow(L, .72) * n * 1.08), k = Math.floor(f);
      const fr = f - k, c = fr < .3 ? RAMP[k] : fr > .7 ? RAMP[k + 1] : dith(x, y, (fr - .3) / .4) ? RAMP[k + 1] : RAMP[k];   // flat steps, dither only where they meet
      d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2];
    }
    g.putImageData(id, 0, 0);
  }

  /* ---------- the spider ----------
     A big house spider, about 9 cm with its legs, so 9 pixels here (the monitor is 40 cm, 40 pixels). It hangs in front of the wall,
     between the monitor and the window, so it stays on the wall's plane. Rare: the first visit comes after
     a minute or two, then every few minutes. */
  // h: the light top of the body, b: the body, w: the eyes, #: the legs (two frames, so they wiggle)
  const SPIDER = [["...hhh...", "#.hbbbh.#", ".#bbbbb#.", "#.bwbwb.#", ".#.bbb.#.", "#.......#"],
                  [".#.hhh.#.", "#.hbbbh.#", ".#bbbbb#.", "..bwbwb..", "##.bbb.##", "........."]];
  function spider(dt) {
    const s = o.spider || (o.spider = { ph: "off", next: 50 + Math.random() * 70 });
    if (s.ph === "off") {
      if (t <= s.next) return;
      // each visit is a little different: hang and go back up, swing, just peek, or land on the desk and walk away
      const r = Math.random(); s.kind = r < .3 ? "bob" : r < .5 ? "swing" : r < .7 ? "peek" : "land";
      s.ph = "down"; s.y = -6; s.t0 = 0; s.fast = false;
      s.x = s.kind === "land" ? Math.round(o.cx + 22 + Math.random() * 18) : Math.round(o.cx - 16 + Math.random() * 5);
      s.ax = s.x;   // where the thread hangs from
      s.to = s.kind === "peek" ? 3 + Math.round(Math.random() * 4) : s.kind === "land" ? o.dy + 1 : 20 + Math.round(Math.random() * 8);
    }
    const spd = s.kind === "land" ? 9 : 7;
    if (s.ph === "down") { s.y += dt * spd; if (s.y >= s.to) { s.y = s.to; s.ph = s.kind === "land" ? "walk" : "hang"; s.t0 = t; } }
    else if (s.ph === "hang") { if (t - s.t0 > (s.kind === "peek" ? 2.5 : 6)) s.ph = "up"; }
    else if (s.ph === "up") { s.y -= dt * (s.fast || s.kind === "peek" ? 26 : 9); if (s.y < -8) { s.ph = "off"; s.next = t + 170 + Math.random() * 190; return; } }
    else if (s.ph === "walk") { s.x += dt * (s.fast ? 22 : 6); if (s.x > W + 4) { s.ph = "off"; s.next = t + 170 + Math.random() * 190; return; } }
    let x = s.x;
    if (s.ph === "hang" && s.kind === "swing") x = s.ax + Math.round(Math.sin((t - s.t0) * 2.2) * 4);
    else if (s.ph === "hang") x = s.x + Math.round(Math.sin((t - s.t0) * 1.6) * .6);
    const y = Math.round(s.y), tc = lampOn ? [190, 190, 200] : [120, 120, 130];
    if (s.ph !== "walk") {   // the thread, from the ceiling to its back (slanted while it swings)
      for (let yy = 0; yy < y; yy++) { const k = y > 0 ? yy / y : 0, tx = Math.round(s.ax + 4 + (x - s.ax) * k); if ((yy + Math.floor(t * 2)) % 3) dot(g, tx, yy, tc); }
    }
    const fr = s.ph === "walk" ? Math.floor(t * 10) % 2 : s.ph === "hang" ? Math.floor(t * 3) % 2 : Math.floor(t * 8) % 2, k = lampOn ? 0 : .35;
    const C = { h: mix([196, 150, 104], [0, 0, 0], k), b: mix([132, 92, 62], [0, 0, 0], k), "#": mix([96, 66, 46], [0, 0, 0], k), w: [245, 245, 248] };
    SPIDER[fr].forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== ".") dot(g, x + i, y + j, C[ch]); }));
    s.box = [x - 2, y - 2, x + 11, y + 8];
  }



  // things you can click: the lamp, the ring, and most of what's on the desk
  const T = s => (window.qrT ? qrT(s) : s), toast = h => window.qrToast && qrToast(h);
  const ACTS = {
    lamp() { lampOn = !lampOn; requestAnimationFrame(frame); go(); if (!lampOn) window.qrAch && qrAch.unlock("lamp"); },
    ring() {
      const h = document.documentElement; if (h.classList.contains("wraith")) return;
      h.classList.add("wraith"); setTimeout(() => h.classList.remove("wraith"), 5200); window.qrAch && qrAch.unlock("ring");
      toast(`<b>${T("You put on the ring.")}</b> ${T("For a moment, nobody can see you. For longer, there is")} <a href="digital-autonomy.html#g-tor">Tor</a>.`);
    },
  };
  Object.assign(ACTS, {
    rocket() { if (o.rocket.t0 == null) o.rocket.t0 = t; window.qrAch && qrAch.unlock("rocket"); },
    cactus() { o.bloom = !o.bloom; },
    kb() { o.fast = t + 2.5; },
    games() { if (window.qrHunt) qrHunt.letter(1); },   // something was tucked between the game cases
    spider() { const sp = o.spider; sp.fast = true; if (sp.ph !== "walk") sp.ph = "up"; window.qrAch && qrAch.unlock("spider"); toast(`<b>${T("Eek.")}</b> ${T("It was more scared of you.")}`); },
    screen() { o.mode = ((o.mode || 0) + 1) % 8; o.userMode = true; },   // typing, stars, rain, pipes, the mark, a clock, life, off
    poster() { o.wink = t + .35; },
    clock() { o.spin = t + 1.6; },
    lights() { o.lights = ((o.lights || 0) + 1) % 3; },
    mug() { o.brew = t + 4; },
    phone() { o.ping = -0.01; },
    vine() { o.shake = t + 2; },
    sky(x, y) { o.vs = { x: x + 6, y: Math.max(o.win.y + 1, y - 2), k: 0 }; },
  });
  const inside = ([a, b, c2, d2], x, y) => x >= a && x <= c2 && y >= b && y <= d2;
  let hitAt = [0, 0];
  const hit = e => {
    const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H; hitAt = [x, y];
    if (o.spider && o.spider.ph !== "off" && o.spider.ph !== "up" && o.spider.box && inside(o.spider.box, x, y)) return "spider";
    for (const k of ["ring", "lamp", "rocket", "cactus", "kb", "games"]) if (o[k] && inside(o[k].hit, x, y)) return k;
    const s2 = o.scr, ph = o.phone, st = o.steam, c3 = o.clock, v4 = o.win;
    if (inside([s2.x - 1, s2.y - 1, s2.x + s2.w, s2.y + s2.h], x, y)) return "screen";
    if (Math.hypot(x - c3.x, y - c3.y) < 9.5) return "clock";
    if (inside([ph.x - 1, ph.y + 1, ph.x + 8, ph.y + 15], x, y)) return "phone";
    if (inside([st.x - 5, st.y - 2, st.x + 7, st.y + 12], x, y)) return "mug";
    if (inside([o.vine.x - 7, o.vine.y - 9, o.vine.x + 7, o.vine.y + 18], x, y)) return "vine";
    if (DAY.xmas && o.wire.some(([wx, wy]) => Math.abs(wx - x) < 2 && Math.abs(wy - y) < 3)) return "lights";
    if (o.poster && inside([o.poster.x - 1, o.poster.y - 1, o.poster.x + 12, o.poster.y + 16], x, y)) return "poster";
    if (inside([v4.x, v4.y, v4.x + v4.w, v4.y + v4.h * .45], x, y)) return "sky";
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
