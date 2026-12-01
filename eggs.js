/* Easter eggs. Type a secret word anywhere on the page (not in a text field): monero, bitcoin, anarchy, and one more.
   The terminal can trigger them too. */
(function () {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let busy = false;

  function toast(msg) {
    const t = document.createElement("div");
    t.className = "egg-toast";
    t.setAttribute("role", "status");
    t.innerHTML = msg;
    document.body.appendChild(t);
    requestAnimationFrame(() => t.classList.add("in"));
    setTimeout(() => { t.classList.remove("in"); setTimeout(() => t.remove(), 500); }, 3600);
  }

  const EGGS = {
    /* Monero: private by default. The page redacts itself. */
    monero() {
      toast('<b class="egg-xmr">Monero mode.</b> Everything here is private now. Nobody saw anything.');
      document.body.classList.add("egg-redact");
      return 4200;
    },
    /* Bitcoin: it rains coins. 21 of them, obviously. */
    bitcoin() {
      toast('<b class="egg-btc">21,000,000.</b> Not one more. Here are 21 of them.');
      if (reduced) return 3000;
      const layer = document.createElement("div");
      layer.className = "egg-rain";
      for (let i = 0; i < 21; i++) {
        const c = document.createElement("span");
        c.textContent = "₿";
        c.style.left = Math.random() * 100 + "vw";
        c.style.fontSize = 18 + Math.random() * 30 + "px";
        c.style.animationDelay = Math.random() * 1.6 + "s";
        c.style.animationDuration = 2.2 + Math.random() * 1.6 + "s";
        c.style.setProperty("--r", (Math.random() * 720 - 360) + "deg");
        layer.appendChild(c);
      }
      document.body.appendChild(layer);
      setTimeout(() => layer.remove(), 4600);
      return 4600;
    },
    /* Anarchy: no masters, not even the layout. */
    anarchy() {
      toast('<b class="egg-a">Ⓐ No masters.</b> Not even the layout.');
      if (window.qrLogo) qrLogo.show("anarchy");
      document.body.classList.add("egg-anarchy");
      if (!reduced) {
        document.querySelectorAll(".site-header nav li, main h1, main h2, main h3, .pillar, .tools details, .index a, .tree .tl").forEach(el => {
          el.style.setProperty("--ax", (Math.random() * 24 - 12).toFixed(1) + "px");
          el.style.setProperty("--ay", (Math.random() * 18 - 6).toFixed(1) + "px");
          el.style.setProperty("--ar", (Math.random() * 14 - 7).toFixed(1) + "deg");
        });
      }
      setTimeout(() => window.qrLogo && qrLogo.reset(), 4200);
      return 4200;
    },
    /* the big one: ten seconds of lasers, sparks and rings, and the rarest achievement there is */
    taxationistheft() {
      if (window.qrAch) qrAch.unlock("theft");
      return rave(reduced ? 3000 : 10000);
    },
  };

  function rave(MS) {
    const cv = document.createElement("canvas"), g = cv.getContext("2d");
    cv.className = "egg-rave"; cv.setAttribute("aria-hidden", "true");
    const word = document.createElement("div"); word.className = "egg-rave-t"; word.setAttribute("role", "status");
    word.innerHTML = "<span>Taxation</span><span>is</span><span>theft</span>";
    document.body.append(cv, word);
    if (reduced) { cv.classList.add("calm"); setTimeout(() => { cv.remove(); word.remove(); }, MS); return MS; }
    document.documentElement.classList.add("raving");
    let W, H; const dpr = Math.min(2, devicePixelRatio || 1);
    const size = () => { W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); };
    size(); addEventListener("resize", size);
    const R = Math.random, t0 = performance.now(), sparks = [], rings = [];
    const SRC = () => [[0, 0], [W, 0], [0, H], [W, H], [W * .25, H], [W * .75, H], [W / 2, 0], [0, H / 2], [W, H / 2]];
    const beams = []; for (let i = 0; i < 54; i++) beams.push({ s: i % 9, a: R() * 6.3, v: (R() * 2 + 1.2) * (R() < .5 ? -1 : 1), h: R() * 360, w: 1 + R() * 3 });
    function burst(x, y, n) {
      for (let i = 0; i < n; i++) { const a = R() * 6.283, v = 2 + R() * 11; sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 1, h: R() * 360 }); }
      rings.push({ x, y, r: 4, h: R() * 360 });
    }
    let last = 0;
    (function frame(now) {
      const t = (now - t0) / 1000, k = Math.max(0, Math.min(1, t / .6, (MS / 1000 - t) / .9));
      if (t * 1000 >= MS) { cv.remove(); word.remove(); document.documentElement.classList.remove("raving"); removeEventListener("resize", size); return; }
      g.globalCompositeOperation = "source-over";
      g.fillStyle = `rgba(4, 2, 10, ${.34 * k + .05})`; g.fillRect(0, 0, W, H);   // trails, never a full-screen flash
      g.globalCompositeOperation = "lighter";
      const hue = t * 220, src = SRC(), cx = W / 2, cy = H / 2;
      for (const b of beams) {                      // lasers sweeping from the corners and edges
        const [x, y] = src[b.s], a = b.a + Math.sin(t * b.v * 1.7 + b.h) * 1.4 + t * b.v * .6, L = Math.hypot(W, H);
        g.strokeStyle = `hsla(${(b.h + hue) % 360}, 100%, 60%, ${.55 * k})`; g.lineWidth = b.w;
        g.shadowBlur = 14; g.shadowColor = `hsl(${(b.h + hue) % 360}, 100%, 55%)`;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke();
      }
      g.shadowBlur = 0;
      for (let i = 0; i < 36; i++) {                // a spinning star of rays from the middle
        const a = i / 36 * 6.283 + t * (i % 2 ? 1.9 : -1.3), r0 = 40 + 30 * Math.sin(t * 9 + i), r1 = Math.max(W, H);
        g.strokeStyle = `hsla(${(hue * 1.5 + i * 10) % 360}, 100%, 62%, ${.22 * k})`; g.lineWidth = 2 + (i % 3) * 2;
        g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); g.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); g.stroke();
      }
      if (now - last > 220 - Math.min(160, t * 22)) { last = now; burst(R() * W, R() * H * .8, 70); if (R() < .5) burst(cx, cy, 50); }
      for (let i = sparks.length - 1; i >= 0; i--) {   // fireworks, ever more often
        const p = sparks[i]; p.x += p.vx; p.y += p.vy; p.vy += .18; p.vx *= .985; p.l -= .016;
        if (p.l <= 0) { sparks.splice(i, 1); continue; }
        g.fillStyle = `hsla(${(p.h + hue) % 360}, 100%, 65%, ${p.l * k})`; g.fillRect(p.x, p.y, 3, 3);
      }
      for (let i = rings.length - 1; i >= 0; i--) {
        const r = rings[i]; r.r += 9;
        if (r.r > Math.max(W, H)) { rings.splice(i, 1); continue; }
        g.strokeStyle = `hsla(${(r.h + hue) % 360}, 100%, 60%, ${Math.max(0, .7 - r.r / Math.max(W, H)) * k})`; g.lineWidth = 3;
        g.beginPath(); g.arc(r.x, r.y, r.r, 0, 6.283); g.stroke();
      }
      word.style.setProperty("--h", (hue % 360).toFixed(0));
      word.style.opacity = k;
      requestAnimationFrame(frame);
    })(t0);
    return MS;
  }

  function egg(name) {
    if (busy || !EGGS[name]) return;
    busy = true;
    const ms = EGGS[name]();
    setTimeout(() => {
      document.body.classList.remove("egg-redact", "egg-anarchy");
      busy = false;
    }, ms);
  }
  window.qrEgg = egg;

  /* listen for the words */
  let buf = "";
  document.addEventListener("keydown", e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return;
    const t = e.target;
    if (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)) return;
    buf = (buf + e.key.toLowerCase()).slice(-20);
    for (const w of Object.keys(EGGS)) if (buf.endsWith(w)) { buf = ""; egg(w); break; }
    if (buf.endsWith("agora") && window.qrHunt) { buf = ""; qrHunt.word(); }
  });
})();
