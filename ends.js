/* ends.js: one small pixel world, drawn the same way everywhere on the site.
   At the bottom of every page it is night: the home page and Digital Autonomy get the northern lights,
   Web Development a little town of lit windows, Research a low harvest moon with birds, the Lab fireflies,
   Contact paper planes, and the pages about this site a quiet sky. At the top of each section's main page
   it is the same place at dusk, the sky in that section's colour. So a page starts in the evening and ends at night.
   Drawn on a tiny canvas and scaled up, so every pixel is a real pixel. It stops when it's off screen,
   and stands still if you prefer less motion. */
(function () {
  const sec = document.body.dataset.sec || "home";
  const V = { home: "home", da: "aurora", web: "town", res: "harvest", lab: "fireflies", con: "planes", site: "quiet" }[sec] || "quiet";
  const ACC = { home: [242, 196, 155], da: [127, 224, 168], web: [124, 196, 232], res: [240, 160, 80], lab: [230, 122, 169], con: [180, 156, 240], site: [169, 187, 160] }[sec] || [242, 196, 155];
  const LAND = { home: [150, 135, 210], da: [127, 224, 168] }[sec] || ACC;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const foot = document.querySelector(".site-footer");
  if (foot) { const box = document.createElement("div"); box.className = "px-end"; foot.before(box); scene(box, false); }
  const art = document.querySelector(".sec-art");
  if (art) { const box = document.createElement("div"); box.className = "px-top"; art.prepend(box); art.classList.add("has-scene"); scene(box, true); }

function scene(box, dusk) {
  box.dataset.v = V; box.setAttribute("aria-hidden", "true");
  const cv = document.createElement("canvas"); box.appendChild(cv);
  const g = cv.getContext("2d");

  // a seeded random, so the same page always gets the same hills
    let seed = dusk ? 7 : 0; for (const ch of V + location.pathname) seed = (seed * 31 + ch.charCodeAt(0)) | 0;
    const rng = s => () => { s |= 0; s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    const dith = (x, y, v) => v * 16 > BAYER[(y & 3) * 4 + (x & 3)];   // 1-bit dither, like the rest of the site
    const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
    const css = c => `rgb(${c[0]},${c[1]},${c[2]})`;

    let W = 0, H = 0, P = 4, sky, land, stars, wins, extras, ridgeY, groundY;
    function build() {
      P = innerWidth < 600 ? 3 : 4;
      W = Math.ceil(box.clientWidth / P); H = dusk ? Math.max(44, Math.min(84, Math.round(W / 3.9))) : V === "town" ? 56 : (V === "home" || V === "aurora") ? 62 : 52;
      cv.width = W; cv.height = H; cv.style.height = H * P + "px";
      const R = rng(seed);
      const S = (k, a, f, p) => a * Math.sin(k * f + p);
      // the far ridge and the near hills, as height profiles
      const fp = [R() * 6, R() * 6, R() * 6], np_ = [R() * 6, R() * 6];
      ridgeY = []; groundY = [];
      const peakX = W * (.62 + R() * .1), peakW = Math.min(46, W * .16);
      for (let x = 0; x < W; x++) {
        let r = H * .62 + S(x, 3.2, .045, fp[0]) + S(x, 1.6, .11, fp[1]) + S(x, .8, .23, fp[2]);
        if (V === "home" || V === "aurora") {           // a lopsided peak, like Kirkjufell out of my window
          const d = (x - peakX) / peakW;
          if (d > -1 && d < 1.4) r -= (d < 0 ? (1 + d) : Math.max(0, 1 - d / 1.4)) ** 1.15 * H * .4;
        }
        ridgeY.push(Math.round(r));
        groundY.push(Math.round(H * .8 + S(x, 2.2, .06, np_[0]) + S(x, 1, .17, np_[1])));
      }
      // sky: a soft glow above the horizon in the colour of this part of the site
      sky = document.createElement("canvas"); sky.width = W; sky.height = H;
      const s = sky.getContext("2d"), glow = V === "harvest" ? ACC : mix(ACC, [40, 30, 70], .35);
      if (dusk) {
        // dusk: bands of colour from night at the top to the section's colour at the horizon, dithered where they meet
        const B = [[10, 9, 22], mix(ACC, [28, 20, 58], .72), mix(ACC, [40, 26, 60], .3), ACC, mix(ACC, [255, 238, 205], .55)];
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
          const f = Math.min(B.length - 1.001, Math.max(0, (y / (H * .66)) ** 1.15 * (B.length - 1)));
          const i = Math.floor(f);
          s.fillStyle = css(dith(x, y, f - i) ? B[i + 1] : B[i]); s.fillRect(x, y, 1, 1);
        }
        // the sun, half set behind the far hills
        const sx = Math.round(W * (V === "town" ? .7 : .28)), sy = Math.round(H * .6), r = Math.round(H * .17);
        for (let y = -r - 3; y <= r + 3; y++) for (let x = -r - 3; x <= r + 3; x++) {
          const d = Math.hypot(x, y) / r;
          if (d <= 1) { s.fillStyle = css(dith(sx + x, sy + y, Math.max(0, (y / r + .2))) ? mix(ACC, [255, 240, 215], .75) : [255, 246, 228]); s.fillRect(sx + x, sy + y, 1, 1); }
        }
      } else for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const v = Math.max(0, (y - H * .35) / (H * .45)) ** 2 * .32;
        if (dith(x, y, v)) { s.fillStyle = css(mix([0, 0, 0], glow, .38)); s.fillRect(x, y, 1, 1); }
      }
      // land: ridge, near hills, trees and little houses
      land = document.createElement("canvas"); land.width = W; land.height = H;
      const l = land.getContext("2d");
      const far = dusk ? mix(ACC, [26, 18, 44], .7) : mix(LAND, [8, 8, 14], .8), near = dusk ? mix(ACC, [10, 8, 18], .88) : mix(LAND, [5, 5, 9], .9);
      for (let x = 0; x < W; x++) {
        l.fillStyle = css(far); l.fillRect(x, ridgeY[x], 1, H - ridgeY[x]);
        // a lit rim on the ridge, dithered, as if the sky is catching it
        l.fillStyle = css(dusk ? mix(far, [255, 230, 200], .25) : mix(far, LAND, .3)); l.fillRect(x, ridgeY[x], 1, 1);
        l.fillStyle = css(near); l.fillRect(x, groundY[x], 1, H - groundY[x]);
      }
      wins = []; extras = { trees: [] };
      const tree = (x, h) => { const y = groundY[Math.min(W - 1, x)]; l.fillStyle = css(mix(near, [0, 0, 0], .35));
        for (let k = 0; k < h; k++) { const w = Math.max(0, Math.floor((k + 1) / 2)); l.fillRect(x - w, y - h + k, w * 2 + 1, 1); } l.fillRect(x, y, 1, 1); };
      if (V === "town") {
        // a skyline: blocks of different heights with a grid of windows
        let x = 2;
        while (x < W - 6) {
          const bw = 6 + Math.floor(R() * 9), bh = 10 + Math.floor(R() * (H * (dusk ? .36 : .55))), top = groundY[x] - bh;
          l.fillStyle = css(mix(near, ACC, .08)); l.fillRect(x, top, bw, bh + 6);
          for (let wy = top + 2; wy < groundY[x] - 2; wy += 3) for (let wx = x + 1; wx < x + bw - 1; wx += 2) wins.push({ x: wx, y: wy, on: R() < (dusk ? .18 : .35), warm: R() < .75 });
          if (bh > H * .48 && !extras.mast) extras.mast = { x: x + (bw >> 1), y: top - 4 };
          if (extras.mast && extras.mast.x === x + (bw >> 1)) { l.fillRect(extras.mast.x, top - 3, 1, 3); }
          x += bw + 1 + Math.floor(R() * 4);
        }
      } else {
        // pines here and there, a few houses with windows that come on and off
        for (let x = 3; x < W - 3; x += 4 + Math.floor(R() * 10)) if (R() < .55) tree(x, 4 + Math.floor(R() * 5));
        const n = Math.max(2, Math.round(W / 70));
        for (let i = 0; i < n; i++) {
          const hx = Math.floor((i + .3 + R() * .4) * W / n), y = groundY[hx];
          l.fillStyle = css(mix(near, [0, 0, 0], .3)); l.fillRect(hx, y - 5, 7, 6);
          for (let k = 0; k < 4; k++) l.fillRect(hx - 1 + k, y - 6 - k, 9 - 2 * k, 1);
          wins.push({ x: hx + 1, y: y - 4, on: R() < (dusk ? .4 : .7), warm: true, w: 2 }, { x: hx + 4, y: y - 4, on: R() < (dusk ? .25 : .5), warm: true, w: 2 });
        }
      }
      // stars, only where the sky is
      stars = [];
      const ns = Math.round(W * H / (dusk ? 900 : 90));
      for (let i = 0; i < ns; i++) { const x = Math.floor(R() * W), y = Math.floor(R() * (dusk ? H * .22 : ridgeY[x] - 3)); if (y > 0) stars.push({ x, y, p: R() * 6.28, s: .6 + R() * 1.6, b: R() < .12 }); }
      const nf = dusk ? 0 : V === "fireflies" ? 22 : V === "home" ? 12 : 0;
      extras.flies = [...Array(nf)].map(() => ({ x: R() * W, y: H * (.6 + R() * .35), p: R() * 6.28, s: .2 + R() * .5, c: V === "fireflies" && R() < .4 ? [255, 150, 200] : [225, 255, 140] }));
      extras.planes = V === "planes" ? [...Array(Math.max(2, Math.round(W / 140)))].map((_, i) => ({ x: R() * W, y: 6 + R() * (H * .35), s: .25 + R() * .25, p: R() * 6.28 })) : [];
      extras.birds = V === "harvest" || (dusk && V !== "planes") ? [...Array(5)].map((_, i) => ({ dx: i * 5 - (i % 2) * 2, dy: Math.abs(i - 2) * 2 })) : [];
      extras.birdX = R() * W; extras.moon = { x: Math.round(W * (.18 + R() * .15)), y: Math.round(H * .62), r: Math.min(12, Math.round(H * .26)) };
      extras.shoot = null; extras.nextShoot = 2 + R() * 6;
    }

    function drawPlane(x, y) { // a 6×3 paper plane
      const px = [[0, 0], [1, 0], [2, 0], [3, 1], [4, 1], [5, 1], [1, 1], [2, 1], [0, 2], [1, 2], [2, 2]];
      g.fillStyle = "#fff"; for (const [a, b] of px) g.fillRect(Math.round(x) + a, Math.round(y) + b, 1, 1);
      g.fillStyle = css(mix(ACC, [255, 255, 255], .3)); g.fillRect(Math.round(x) + 2, Math.round(y) + 1, 1, 1);
    }

    let t = 0, last = 0, raf = 0, visible = false;
    function frame(now) {
      raf = 0;
      if (!still && now - last < 80) { raf = requestAnimationFrame(frame); return; }   // ~12 frames a second is plenty for pixels
      const dt = last ? Math.min(.2, (now - last) / 1000) : 0; last = now; t += dt;
      g.clearRect(0, 0, W, H);
      g.drawImage(sky, 0, 0);
      for (const s of stars) {
        const v = .5 + .5 * Math.sin(t * s.s + s.p);
        if (v > .35) { g.fillStyle = s.b ? css(mix(ACC, [255, 255, 255], .5)) : v > .8 ? "#fff" : "#8a8a96"; g.fillRect(s.x, s.y, 1, 1); }
      }
      if (!dusk && (V === "home" || V === "aurora")) {   // the northern lights: dithered curtains that sway
        for (let x = 0; x < W; x++) {
          const y0 = Math.round(H * .14 + 3 * Math.sin(x * .045 + t * .3) + 1.5 * Math.sin(x * .12 - t * .55));
          const len = 9 + Math.round(5 * Math.sin(x * .07 + t * .45));
          const a = Math.max(0, .1 + .55 * Math.sin(x * .025 - t * .22) * Math.sin(x * .011 + t * .07));
          for (let k = 0; k < len; k++) {
            if (!dith(x, y0 + k, a * (1 - k / len) ** 1.4)) continue;
            g.fillStyle = css(k < len * .4 ? [190, 255, 215] : mix([127, 224, 168], [180, 156, 240], Math.max(0, Math.sin(x * .02 + t * .2)))); g.fillRect(x, y0 + k, 1, 1);
          }
        }
      }
      if (!dusk && V === "harvest") {   // a big low moon, half behind the hills
        const m = extras.moon;
        for (let y = -m.r; y <= m.r; y++) for (let x = -m.r; x <= m.r; x++) {
          const d = Math.hypot(x, y) / m.r;
          if (d <= 1) { g.fillStyle = css(mix([255, 226, 160], [240, 160, 80], d * .6)); g.fillRect(m.x + x, m.y + y, 1, 1); }
          else if (d < 1.35 && dith(m.x + x, m.y + y, (1.35 - d) * 1.4)) { g.fillStyle = css(mix([0, 0, 0], [240, 160, 80], .55)); g.fillRect(m.x + x, m.y + y, 1, 1); }
        }
      }
      // a shooting star now and then
      if (!still && !dusk) {
        extras.nextShoot -= dt;
        if (!extras.shoot && extras.nextShoot <= 0) extras.shoot = { x: W * (.3 + Math.random() * .65), y: 2 + Math.random() * H * .2, k: 0 };
        if (extras.shoot) {
          const s = extras.shoot; s.k += dt * 38;
          for (let i = 0; i < 7; i++) { const x = Math.round(s.x - s.k + i), y = Math.round(s.y + (s.k - i) * .45); if (y < ridgeY[Math.max(0, Math.min(W - 1, x))]) { g.fillStyle = i < 2 ? "#fff" : i < 4 ? "#c8c8d8" : "#55556a"; g.fillRect(x, y, 1, 1); } }
          if (s.k > 26) { extras.shoot = null; extras.nextShoot = 6 + Math.random() * 10; }
        }
      }
      g.drawImage(land, 0, 0);
      // windows: warm light, and now and then someone turns one on or off
      if (!still && Math.random() < dt * (V === "town" ? 3 : .5) && wins.length) { const w = wins[(Math.random() * wins.length) | 0]; w.on = !w.on; }
      for (const w of wins) if (w.on) { g.fillStyle = w.warm ? "#ffd27a" : css(mix(ACC, [255, 255, 255], .4)); g.fillRect(w.x, w.y, w.w || 1, 1); }
      if (extras.mast) { g.fillStyle = Math.sin(t * 3) > 0 ? "#ff5a5a" : "#5a1e1e"; g.fillRect(extras.mast.x, extras.mast.y, 1, 1); }
      for (const f of extras.flies) {
        const x = Math.round(f.x + 6 * Math.sin(t * f.s + f.p)), y = Math.round(f.y + 3 * Math.sin(t * f.s * 1.7 + f.p));
        if (Math.sin(t * 2 * f.s + f.p * 3) > -.2) { g.fillStyle = css(f.c); g.fillRect(((x % W) + W) % W, y, 1, 1); }
      }
      for (const p of extras.planes) { p.x += dt * 14 * p.s; if (p.x > W + 8) p.x = -8; drawPlane(p.x, p.y + 2 * Math.sin(t * .8 + p.p)); }
      if (extras.birds.length) {
        extras.birdX += dt * 6; if (extras.birdX > W + 30) extras.birdX = -30;
        const flap = Math.sin(t * 6) > 0; g.fillStyle = css(dusk ? mix(ACC, [8, 6, 14], .8) : mix(ACC, [255, 255, 255], .25));
        for (const b of extras.birds) { const x = Math.round(extras.birdX + b.dx), y = Math.round(H * .3 + b.dy + Math.sin(t + b.dx) * .6);
          g.fillRect(x - 1, y - (flap ? 1 : 0), 1, 1); g.fillRect(x, y, 1, 1); g.fillRect(x + 1, y - (flap ? 1 : 0), 1, 1); }
      }
      if (!still && visible) raf = requestAnimationFrame(frame);
    }
    const go = () => { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } };
    build(); requestAnimationFrame(frame);
    new IntersectionObserver(e => { visible = e[0].isIntersecting; if (visible) go(); }, { rootMargin: "100px" }).observe(box);
    let rw = innerWidth;
    addEventListener("resize", () => { if (innerWidth === rw) return; rw = innerWidth; build(); go(); if (still) requestAnimationFrame(frame); });
    document.addEventListener("visibilitychange", () => { if (!document.hidden && visible) go(); });
}
})();
