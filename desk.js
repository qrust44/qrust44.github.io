/* desk.js: my desk at night, on the home page, drawn the same way as the little world in ends.js:
   a tiny canvas, scaled up so every pixel is a real pixel, 1-bit dither, about twelve frames a second.
   Through the window, the mountain from home under the northern lights. On the wall, a shelf, a clock that
   shows your own time and six sticky notes in the colours of the six sections. On the desk, an old computer
   typing away, a cactus, books and pencils, a phone that lights up now and then, a mug that steams,
   a candle that flickers and a lamp with a moth. Click the lamp to switch it off and on.
   It stops when it's off screen and stands still if you prefer less motion. */
(function () {
  const fig = document.querySelector(".hx-art");
  if (!fig || !document.createElement("canvas").getContext) return;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ACC = [196, 232, 92];   // the home page's own colour
  const SEC = [[127, 224, 168], [247, 147, 26], [124, 196, 232], [240, 160, 80], [230, 122, 169], [180, 156, 240]];
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const dith = (x, y, v) => v * 16 > BAYER[(y & 3) * 4 + (x & 3)];
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  const css = c => `rgb(${c[0]},${c[1]},${c[2]})`;
  const rng = s => () => { s |= 0; s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };

  const img = fig.querySelector("img");
  const cv = canvas(1, 1), g = cv.getContext("2d");
  cv.className = "hx-cv"; cv.setAttribute("role", "img");
  cv.setAttribute("aria-label", img ? img.alt : "My desk at night");
  const box = document.createElement("div"); box.className = "px-top"; box.appendChild(cv);
  fig.prepend(box); fig.classList.add("has-cv", "has-scene");

  const dot = (c, x, y, col) => { c.fillStyle = css(col); c.fillRect(Math.round(x), Math.round(y), 1, 1); };
  const rect = (c, x, y, w, h, col) => { c.fillStyle = css(col); c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };

  let W, H, P, room, lit, o, mask, lampOn = true;

  function build() {
    const cw = fig.clientWidth || 800;
    P = Math.max(1, Math.floor(cw / 290));
    W = Math.ceil(cw / P); H = Math.round(W / 3.1);
    cv.width = W; cv.height = H; cv.style.height = H * P + "px";
    // the edges dissolve into the page in dithered pixels, like the pictures at the top of the sections
    mask = canvas(W, H); const m = mask.getContext("2d"); m.fillStyle = "#000";
    const fw = Math.max(10, W * .08), ft = H * .09, fb = H * .16;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!dith(x, y, Math.min(1, x / fw, (W - 1 - x) / fw, y / ft, (H - 1 - y) / fb))) m.fillRect(x, y, 1, 1);
    const R = rng(44), cx = W >> 1, dy = Math.round(H * .64);
    o = { cx, dy };

    // two versions of the room, drawn once: with the lamp on and with only the screen and the candle
    room = canvas(W, H); lit = canvas(W, H);
    for (const [c, on] of [[room.getContext("2d"), false], [lit.getContext("2d"), true]]) {
      const wall = mix(ACC, [6, 6, 10], .93), wall2 = mix(ACC, [10, 9, 16], .86);
      rect(c, 0, 0, W, H, [5, 5, 8]); rect(c, 0, 0, W, dy, [7, 7, 11]);
      for (let y = 0; y < dy; y++) for (let x = 0; x < W; x++) if (dith(x, y, .35 + .25 * (y / dy))) dot(c, x, y, wall);
      // the lamp's light on the wall, and the screen's
      const lx = W * .8, ly = dy - 14;
      for (let y = 0; y < dy; y++) for (let x = 0; x < W; x++) {
        const d = Math.hypot((x - lx) / 1.6, y - ly) / 40;
        if (on && d < 1 && dith(x, y, (1 - d) * .55)) dot(c, x, y, mix([255, 214, 150], [30, 22, 18], .72));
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
          if (on) { const d = Math.hypot((x - W * .78) / 2.2, (y - (dy + (H - dy) * .62))) / 26; if (d < 1 && dith(x, y, (1 - d) * 1.1)) col = mix(col, [255, 210, 150], .35 * (1 - d) + .12); }
          const dc = Math.hypot((x - (cx + 20)) / 1.8, y - (dy + 13)) / 12;
          if (dc < 1 && dith(x, y, (1 - dc) * .7)) col = mix(col, [255, 170, 80], .25);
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
        if (i === 5) { for (let k = 0; k < 9; k++) dot(c, bx + k * .35, sy - 1 - k, col); bx += 5; continue; }   // one leaning
        rect(c, bx, sy - bh, bw, bh, col); dot(c, bx, sy - bh + 2, mix(col, [255, 255, 255], .3)); bx += bw + 1;
      }
      // a toy rocket, red and white checks, ready for the moon
      { const rx = bx + 2, red = on ? [210, 52, 48] : [140, 40, 40], wht = on ? [236, 232, 222] : [150, 148, 144];
        dot(c, rx + 1, sy - 12, red); dot(c, rx + 1, sy - 11, red);
        for (let y = sy - 10; y < sy - 2; y++) for (let x = 0; x < 3; x++) dot(c, rx + x, y, (x + (y >> 1)) % 2 ? red : wht);
        for (let y = sy - 4; y < sy; y++) { dot(c, rx - 1, y, red); dot(c, rx + 3, y, red); }
        dot(c, rx + 1, sy - 2, [60, 60, 70]); dot(c, rx + 1, sy - 1, [60, 60, 70]); }
      rect(c, sx + sw - 12, sy - 5, 7, 5, [120, 70, 50]); rect(c, sx + sw - 13, sy - 6, 9, 1, [140, 84, 60]);
      o.vine = { x: sx + sw - 9, y: sy - 6 };
      // the clock (hands are live)
      o.clock = { x: Math.round(W * .1), y: 17, r: 6 };
      for (let k = 0; k < 28; k++) { const a = k / 28 * 6.283; dot(c, o.clock.x + Math.round(Math.cos(a) * o.clock.r), o.clock.y + Math.round(Math.sin(a) * o.clock.r), [150, 146, 136]); }
      for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) if (Math.hypot(x, y) < 5.2) dot(c, o.clock.x + x, o.clock.y + y, on ? [36, 34, 40] : [22, 22, 28]);
      for (let k = 0; k < 4; k++) { const a = k * 1.571; dot(c, o.clock.x + Math.round(Math.cos(a) * 4), o.clock.y + Math.round(Math.sin(a) * 4), [110, 106, 98]); }
      // sticky notes: one for each section
      SEC.forEach((col, i) => { const nx = wx + ww + 6 + (i % 2) * 8 + (i === 3 ? 1 : 0), ny = 10 + Math.floor(i / 2) * 8 + (i % 2) * 2; rect(c, nx, ny, 6, 6, mix(col, [0, 0, 0], on ? .25 : .45)); rect(c, nx, ny, 6, 1, mix(col, [255, 255, 255], on ? .2 : 0)); });
      // the monitor: an old beige box with a deep screen
      const mx = cx - 62, my = dy - 30;
      o.scr = { x: mx + 5, y: my + 4, w: 30, h: 19 };
      const beige = on ? [160, 152, 134] : [98, 94, 86], shade = mix(beige, [0, 0, 0], .35);
      rect(c, mx, my, 40, 28, beige); rect(c, mx + 1, my + 27, 38, 1, shade); rect(c, mx + 39, my, 1, 28, shade);
      rect(c, mx + 4, my + 3, 32, 21, [14, 16, 12]);
      rect(c, mx + 13, my + 28, 14, 3, shade); rect(c, mx + 8, my + 31, 24, 2, beige);
      dot(c, mx + 34, my + 25, [255, 120, 60]);   // the power light
      rect(c, mx + 6, dy + 8, 30, 5, beige); rect(c, mx + 6, dy + 12, 30, 1, shade);   // the keyboard
      for (let y = 0; y < 2; y++) for (let x = 0; x < 13; x++) dot(c, mx + 8 + x * 2, dy + 9 + y * 2, shade);
      // the cactus
      const px = cx - 84, py = dy + 4;
      rect(c, px - 4, py - 5, 9, 6, [150, 80, 54]); rect(c, px - 5, py - 6, 11, 1, [170, 96, 66]);
      const cac = on ? [70, 150, 90] : [44, 96, 62];
      rect(c, px - 1, py - 18, 4, 12, cac); rect(c, px - 4, py - 13, 2, 4, cac); rect(c, px - 4, py - 15, 1, 2, cac); rect(c, px + 4, py - 15, 2, 5, cac); rect(c, px + 5, py - 17, 1, 2, cac);
      for (let k = 0; k < 6; k++) dot(c, px + (k % 2) * 2, py - 17 + k * 2, mix(cac, [255, 255, 255], .3));
      dot(c, px + 1, py - 19, [240, 110, 150]); dot(c, px, py - 19, [240, 110, 150]); dot(c, px + 2, py - 19, [240, 110, 150]); dot(c, px + 1, py - 20, [255, 170, 200]);
      // books lying down, and a cup of pencils
      const kx = cx - 118;
      [[18, 3, SEC[5]], [16, 3, SEC[2]], [19, 2, SEC[0]]].forEach(([w, h, col], i) => { rect(c, kx + i, dy + 6 - i * 3, w, h, mix(col, [8, 8, 12], on ? .5 : .68)); rect(c, kx + i + w - 1, dy + 6 - i * 3, 1, h, [200, 196, 180]); });
      rect(c, kx + 22, dy + 1, 6, 8, [60, 70, 96]);
      [[1, [240, 200, 80]], [3, [230, 90, 80]], [4, [120, 180, 230]]].forEach(([dx, col], i) => { rect(c, kx + 22 + dx, dy - 4 - i, 1, 5 + i, col); dot(c, kx + 22 + dx, dy - 5 - i, [40, 30, 30]); });
      // the phone on its stand (its screen is live)
      // an orange lambda, painted on the wall: something is hidden nearby
      { const lx = cx - 70, ly = dy - 9, or = on ? [230, 130, 40] : [150, 86, 30];
        [[0, 0], [1, 1], [1, 2], [2, 3], [0, 3], [2, 2]].forEach(([a, b]) => { if (dith(lx + a, ly + b, .8)) dot(c, lx + a, ly + b, or); }); }
      // a ring someone left by the keyboard
      o.ring = { x: mx + 40, y: dy + 10, hit: [mx + 37, dy + 7, mx + 45, dy + 15] };
      { const gd = on ? [244, 204, 90] : [160, 134, 60]; rect(c, o.ring.x + 1, o.ring.y, 2, 1, gd); dot(c, o.ring.x, o.ring.y + 1, gd); dot(c, o.ring.x + 3, o.ring.y + 1, gd); rect(c, o.ring.x + 1, o.ring.y + 2, 2, 1, mix(gd, [0, 0, 0], .3)); }
      // a little star on the floor in front of the desk (it twinkles, live)
      o.star = { x: Math.round(W * .17), y: Math.min(H - 6, dy + 22), hit: [Math.round(W * .17) - 4, Math.min(H - 6, dy + 22) - 4, Math.round(W * .17) + 4, Math.min(H - 6, dy + 22) + 4] };
      o.phone = { x: cx - 14, y: dy - 6 };
      rect(c, cx - 15, dy + 5, 7, 2, [50, 50, 58]); rect(c, cx - 15, dy - 7, 7, 12, [26, 26, 32]);
      // the mug and the candle in a glass
      const ux = cx + 2, uy = dy + 4;
      const mug = on ? [196, 232, 92] : [118, 140, 60];
      rect(c, ux, uy - 9, 8, 10, mug); rect(c, ux + 8, uy - 7, 2, 1, mug); rect(c, ux + 9, uy - 7, 1, 5, mug); rect(c, ux + 8, uy - 3, 2, 1, mug);
      rect(c, ux, uy - 9, 8, 1, [60, 36, 26]); rect(c, ux + 1, uy - 9, 6, 1, [86, 52, 34]); rect(c, ux + 1, uy, 7, 1, mix(mug, [0, 0, 0], .3));
      dot(c, ux + 3, uy - 5, [230, 90, 110]); dot(c, ux + 5, uy - 5, [230, 90, 110]); dot(c, ux + 4, uy - 4, [230, 90, 110]); rect(c, ux + 3, uy - 6, 1, 1, [230, 90, 110]); dot(c, ux + 5, uy - 6, [230, 90, 110]);
      o.steam = { x: ux + 4, y: uy - 10 };
      const gx = cx + 18, gy = dy + 6;
      rect(c, gx - 3, gy - 6, 7, 7, [60, 70, 80]); rect(c, gx - 2, gy - 4, 5, 4, [230, 222, 200]); rect(c, gx - 3, gy - 6, 1, 7, [120, 140, 160]);
      o.flame = { x: gx, y: gy - 6 };
      // the lamp: a heavy base, two arms, a shade pointing at the desk
      const lb = { x: Math.round(W * .9), y: dy + 16 }, j = { x: Math.round(W * .925), y: dy - 22 }, sh = { x: Math.round(W * .8), y: dy - 13 };
      const lampC = on ? [210, 190, 110] : [110, 100, 64];
      rect(c, lb.x - 6, lb.y, 13, 3, mix(lampC, [0, 0, 0], .3)); rect(c, lb.x - 4, lb.y - 1, 9, 1, lampC);
      const line = (a, b) => { const n = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y)); for (let k = 0; k <= n; k++) { dot(c, a.x + (b.x - a.x) * k / n, a.y + (b.y - a.y) * k / n, lampC); dot(c, a.x + 1 + (b.x - a.x) * k / n, a.y + (b.y - a.y) * k / n, lampC); } };
      line({ x: lb.x, y: lb.y - 1 }, j); line(j, { x: sh.x + 4, y: sh.y - 4 });
      for (let k = 0; k < 4; k++) dot(c, j.x, j.y, [90, 80, 50]);
      for (let k = 0; k < 7; k++) rect(c, sh.x - 4 - k * .6, sh.y - 5 + k, 7 + k * 1.2, 1, k === 6 && on ? [255, 240, 200] : lampC);
      o.lamp = { x: sh.x, y: sh.y, hit: [sh.x - 10, sh.y - 8, lb.x + 8, lb.y + 4] };
    }

    // the view: sky, the mountain from home, a village, a lake of light (aurora and stars are live)
    const v = o.win, vc = canvas(v.w, v.h), vg = vc.getContext("2d");
    const SK = [[6, 6, 18], [14, 12, 34], [30, 24, 62], [58, 44, 96]];
    for (let y = 0; y < v.h; y++) for (let x = 0; x < v.w; x++) { const f = Math.min(2.999, (y / (v.h * .66)) * 3), i = Math.floor(f); dot(vg, x, y, dith(x, y, f - i) ? SK[Math.min(3, i + 1)] : SK[i]); }
    o.moon = { x: v.w - 14, y: 10, r: 5 };
    for (let y = -7; y <= 7; y++) for (let x = -7; x <= 7; x++) { const d = Math.hypot(x, y) / o.moon.r; if (d <= 1) dot(vg, o.moon.x + x, o.moon.y + y, d > .7 && x < 0 ? [236, 226, 200] : [255, 248, 226]); else if (d < 1.4 && dith(x, y, .4)) dot(vg, o.moon.x + x, o.moon.y + y, [60, 58, 72]); }
    const peak = v.w * .38, base = Math.round(v.h * .7);
    const far = [...Array(v.w)].map((_, x) => Math.round(v.h * .6 + 2 * Math.sin(x * .2) + 1.5 * Math.sin(x * .07 + 1)));
    for (let x = 0; x < v.w; x++) { rect(vg, x, far[x], 1, v.h, [36, 30, 60]); dot(vg, x, far[x], [86, 76, 124]); }
    o.skyTop = far.slice();
    for (let x = 0; x < v.w; x++) { const d = (x - peak) / 18, top = d > -1 && d < 1.5 ? Math.round(base - (d < 0 ? 1 + d : Math.max(0, 1 - d / 1.5)) ** 1.1 * v.h * .5) : base; rect(vg, x, top, 1, v.h, [16, 14, 26]); o.skyTop[x] = Math.min(o.skyTop[x], top); if (top < base - 3) { dot(vg, x, top, [214, 218, 240]); if (top < base - 10 && dith(x, top + 1, .5)) dot(vg, x, top + 1, [150, 154, 186]); if (top < base - 16 && dith(x, top + 2, .3)) dot(vg, x, top + 2, [110, 112, 146]); } }
    for (let x = 1; x < v.w; x += 3 + (x % 5)) { const h = 2 + (x * 7) % 4; for (let k = 0; k < h; k++) rect(vg, x - (k >> 1), base + 2 - h + k, (k >> 1) * 2 + 1, 1, [10, 9, 18]); }
    o.village = [...Array(7)].map((_, i) => ({ x: Math.round(v.w * (.5 + i * .07)), y: base + 1 + (i % 2), on: i % 3 !== 1 }));
    rect(vg, 0, base + 4, v.w, v.h, [12, 12, 26]);
    o.view = vc; o.water = base + 5;
    o.stars = [...Array(26)].map(() => ({ x: Math.floor(R() * v.w), y: Math.floor(R() * v.h * .45), p: R() * 6.28, s: .6 + R() * 1.5 }));
    // a string of fairy lights across the wall, sagging between hooks, from the corner to the window
    o.bulbs = []; o.wire = [];
    const hooks = [2, Math.round(W * .17), Math.round(W * .33), v.x - 3].map((x, i) => [x, i % 2 ? 4 : 2]);
    for (let i = 0; i < hooks.length - 1; i++) {
      const [x0, y0] = hooks[i], [x1, y1] = hooks[i + 1], sag = (x1 - x0) * .14;
      for (let x = x0; x <= x1; x++) { const k = (x - x0) / (x1 - x0), y = Math.round(y0 + (y1 - y0) * k + sag * 4 * k * (1 - k)); o.wire.push([x, y]); if ((x - x0) % 7 === 3) o.bulbs.push({ x, y: y + 1, c: [...SEC, ACC][o.bulbs.length % 7], p: R() * 6.28 }); }
    }
    o.typed = 0; o.lines = [...Array(9)].map(() => 3 + Math.floor(R() * 22)); o.moth = 0; o.ping = 6;
  }

  let t = 0, last = 0, raf = 0, visible = false;
  function frame(now) {
    raf = 0;
    if (!still && now - last < 80) { raf = requestAnimationFrame(frame); return; }
    const dt = last ? Math.min(.2, (now - last) / 1000) : 0; last = now; t += dt;
    const { cx, dy, win: v } = o;
    g.drawImage(lampOn ? lit : room, 0, 0);

    // the view, with stars, the northern lights, lit windows in the village and their light on the water
    g.save(); g.beginPath(); g.rect(v.x, v.y, v.w, v.h); g.clip();
    g.drawImage(o.view, v.x, v.y);
    for (const s of o.stars) if (s.y < o.skyTop[s.x] - 1 && .5 + .5 * Math.sin(t * s.s + s.p) > .35 && Math.hypot(s.x - o.moon.x, s.y - o.moon.y) > 8) dot(g, v.x + s.x, v.y + s.y, Math.sin(t * s.s + s.p) > .7 ? [255, 255, 255] : [140, 140, 160]);
    for (let x = 0; x < v.w; x++) {
      const y0 = Math.round(v.h * .1 + 2.5 * Math.sin(x * .09 + t * .3) + 1.2 * Math.sin(x * .2 - t * .55));
      const len = 8 + Math.round(4 * Math.sin(x * .12 + t * .45)), a = Math.max(0, .15 + .6 * Math.sin(x * .05 - t * .22) * Math.sin(x * .021 + t * .07));
      for (let k = 0; k < len; k++) if (y0 + k < o.skyTop[x] - 1 && dith(v.x + x, v.y + y0 + k, a * (1 - k / len) ** 1.4) && Math.hypot(x - o.moon.x, y0 + k - o.moon.y) > 7) dot(g, v.x + x, v.y + y0 + k, k < len * .4 ? [190, 255, 215] : mix([127, 224, 168], [180, 156, 240], Math.max(0, Math.sin(x * .04 + t * .2))));
    }
    for (const h of o.village) if (h.on) { dot(g, v.x + h.x, v.y + h.y, [255, 210, 120]); for (let y = o.water + 1; y < v.h; y += 2) if (Math.sin(t * 2 + y + h.x) > 0) dot(g, v.x + h.x + (y % 3 === 0 ? 1 : 0), v.y + y, [150, 120, 70]); }
    for (let y = o.water + 1; y < v.h; y += 2) if (Math.sin(t * 2.2 + y * 1.7) > -.2) { const half = 1 + (y - o.water) * .4; rect(g, v.x + o.moon.x - half, v.y + y, Math.max(1, Math.round(half * 2)), 1, [200, 196, 190]); }
    if (!still && Math.random() < dt * .4) { const h = o.village[(Math.random() * o.village.length) | 0]; h.on = !h.on; }
    g.restore();
    // the window bars over the view
    const bar = lampOn ? [70, 66, 80] : [44, 42, 54];
    rect(g, v.x + (v.w >> 1) - 1, v.y, 2, v.h, bar); rect(g, v.x, v.y + Math.round(v.h * .48), v.w, 2, bar);

    // the fairy lights: each bulb breathes on its own
    for (const [x, y] of o.wire) dot(g, x, y, [30, 30, 34]);
    for (const b of o.bulbs) {
      const v2 = still ? .8 : .55 + .45 * Math.sin(t * 1.6 + b.p);
      dot(g, b.x, b.y, mix([20, 20, 24], b.c, v2)); dot(g, b.x, b.y + 1, mix([20, 20, 24], b.c, v2 * .8));
      if (v2 > .7) for (const [a2, c2] of [[-1, 0], [1, 0], [0, 2], [-1, 1], [1, 1]]) if (dith(b.x + a2, b.y + c2, .5)) dot(g, b.x + a2, b.y + c2, mix([10, 10, 14], b.c, .35));
    }
    // on the sill: a grey cube with a pink heart on its side
    { const q = o.cube, gr = lampOn ? [150, 152, 158] : [96, 98, 104], dk = mix(gr, [0, 0, 0], .35);
      rect(g, q.x, q.y, 6, 6, gr); rect(g, q.x, q.y, 6, 1, dk); rect(g, q.x, q.y + 5, 6, 1, dk); rect(g, q.x, q.y, 1, 6, dk); rect(g, q.x + 5, q.y, 1, 6, dk);
      rect(g, q.x + 2, q.y + 2, 2, 2, [236, 110, 170]); }
    // the clock: your own time
    const d = new Date(), c = o.clock, hA = ((d.getHours() % 12) + d.getMinutes() / 60) / 12 * 6.283 - 1.571, mA = (d.getMinutes() + d.getSeconds() / 60) / 60 * 6.283 - 1.571;
    for (let k = 0; k <= 3; k++) dot(g, c.x + Math.round(Math.cos(mA) * k), c.y + Math.round(Math.sin(mA) * k), [230, 226, 214]);
    for (let k = 0; k <= 2; k++) dot(g, c.x + Math.round(Math.cos(hA) * k), c.y + Math.round(Math.sin(hA) * k), ACC);

    // the plant on the shelf: leaves on a vine, swaying a little
    for (let k = 0; k < 14; k++) { const sw = Math.round(Math.sin(t * .8 + k * .4) * (k / 14) * 1.5), x = o.vine.x + 2 + sw + (k > 7 ? 1 : 0), y = o.vine.y + 7 + k; dot(g, x, y, [60, 120, 70]); if (k % 3 === 1) { dot(g, x - 1, y, [90, 170, 96]); dot(g, x - 2, y + 1, [70, 140, 80]); } if (k % 3 === 2) dot(g, x + 1, y, [90, 170, 96]); }
    for (let k = 0; k < 6; k++) { const x = o.vine.x - 1 - Math.round(Math.sin(t * .7 + k) * .6), y = o.vine.y + 2 + k; if (k % 2) dot(g, x, y, [80, 160, 90]); }

    // the computer: lines of text type themselves out, then scroll; a cursor blinks
    const s = o.scr;
    for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) if (dith(s.x + x, s.y + y, .14)) dot(g, s.x + x, s.y + y, mix(ACC, [10, 12, 8], .8));
    if (!still) { o.typed += dt * 26; if (o.typed > o.lines[o.lines.length - 1] + 30) { o.lines.shift(); o.lines.push(3 + Math.floor(Math.random() * 22)); o.typed = 0; } }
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
    for (let y = s.y; y < s.y + s.h; y += 2) for (let x = s.x; x < s.x + s.w; x++) if (dith(x, y, .12)) dot(g, x, y, [0, 0, 0]);   // scanlines

    // the phone: now and then a message lights it up
    if (!still) o.ping -= dt;
    if (o.ping < 0) { if (o.ping < -3) o.ping = 9 + Math.random() * 10; }
    const ph = o.phone, onP = o.ping < 0;
    rect(g, ph.x, ph.y, 5, 10, onP ? mix(ACC, [10, 10, 14], .55) : [14, 14, 20]);
    if (onP) { rect(g, ph.x + 1, ph.y + 3, 3, 1, [240, 240, 230]); rect(g, ph.x + 1, ph.y + 5, 2, 1, [180, 190, 170]); }

    // steam from the mug
    for (let k = 0; k < 2; k++) for (let i = 0; i < 9; i++) {
      const y = o.steam.y - i, x = o.steam.x - 1 + k * 3 + Math.round(Math.sin(t * 2.4 + i * .7 + k * 2) * 1.2), a = 1 - i / 9;
      if (dith(x, y, a * (.85 + .15 * Math.sin(t * 3 + i + k)))) dot(g, x, y, lampOn ? [226, 222, 216] : [170, 168, 170]);
    }

    // the star: a small yellow twinkle, the kind you save at
    { const st = o.star, big = still || Math.sin(t * 2.6) > 0, yl = [255, 226, 90];
      dot(g, st.x, st.y, [255, 250, 210]); for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) dot(g, st.x + a, st.y + b, yl);
      if (big) for (const [a, b] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) dot(g, st.x + a, st.y + b, [200, 160, 50]); }
    // the candle: a flame that won't sit still
    const fl = o.flame, f = still ? 0 : Math.sin(t * 13) + Math.sin(t * 7.3), fx = f > 1.2 ? 1 : f < -1.4 ? -1 : 0;
    dot(g, fl.x, fl.y, [255, 150, 40]); dot(g, fl.x + fx, fl.y - 1, [255, 214, 90]); if (f > -.8) dot(g, fl.x + fx, fl.y - 2, [255, 244, 190]);
    dot(g, fl.x, fl.y + 1, [40, 30, 20]);

    // a moth that found the lamp
    if (lampOn) {
      if (!still) o.moth += dt;
      const L = o.lamp, mx = L.x - 2 + Math.round(Math.cos(o.moth * 2.1) * 7 + Math.sin(o.moth * 5.3) * 2), my = L.y + 4 + Math.round(Math.sin(o.moth * 1.7) * 4 + Math.cos(o.moth * 4.1));
      const flap = Math.sin(o.moth * 30) > 0;
      dot(g, mx, my, [230, 220, 200]); dot(g, mx - 1, my - (flap ? 1 : 0), [190, 180, 170]); dot(g, mx + 1, my - (flap ? 1 : 0), [190, 180, 170]);
      // the light falling from the shade
      for (let y = L.y + 2; y < dy + 20; y++) { const k = (y - L.y) / 30, w = 3 + k * 26; for (let x = Math.round(L.x - w / 2); x < L.x + w / 2; x++) if (dith(x, y, .1 * (1 - k * .6))) dot(g, x, y, [255, 236, 190]); }
    }
    g.globalCompositeOperation = "destination-out"; g.drawImage(mask, 0, 0); g.globalCompositeOperation = "source-over";
    if (!still && visible) raf = requestAnimationFrame(frame);
  }
  const go = () => { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } };

  // things you can click: the lamp, the ring, the star
  const T = s => (window.qrT ? qrT(s) : s), toast = h => window.qrToast && qrToast(h);
  const ACTS = {
    lamp() { lampOn = !lampOn; requestAnimationFrame(frame); go(); },
    ring() {
      const h = document.documentElement; if (h.classList.contains("wraith")) return;
      h.classList.add("wraith"); setTimeout(() => h.classList.remove("wraith"), 5200);
      toast(`<b>${T("You put on the ring.")}</b> ${T("For a moment, nobody can see you. For longer, there is")} <a href="digital-autonomy.html#g-tor">Tor</a>.`);
    },
    star() { toast(`${T("* The hum of an old computer at night fills you with determination.")} <b>${T("File saved.")}</b>`); if (window.qrAch) qrAch.unlock("cheat"); },
  };
  const hit = e => {
    const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H;
    for (const k of ["star", "ring", "lamp"]) { const [a, b, c2, d2] = o[k].hit; if (x >= a && x <= c2 && y >= b && y <= d2) return k; }
    return null;
  };
  cv.addEventListener("click", e => { const k = hit(e); if (k) ACTS[k](); });
  cv.addEventListener("mousemove", e => { cv.style.cursor = hit(e) ? "pointer" : ""; });

  build(); requestAnimationFrame(frame);
  new IntersectionObserver(e => { visible = e[0].isIntersecting; if (visible) go(); }, { rootMargin: "100px" }).observe(cv);
  let rw = innerWidth;
  addEventListener("resize", () => { if (innerWidth === rw) return; rw = innerWidth; build(); requestAnimationFrame(frame); go(); });
  document.addEventListener("visibilitychange", () => { if (!document.hidden && visible) go(); });
  setInterval(() => { if (still) requestAnimationFrame(frame); }, 30000);   // the clock moves on even when everything else stands still
})();
