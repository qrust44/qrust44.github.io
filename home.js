/* Home page: the three pillars (an accordion on phones). */
(function () {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- pillars: open on wide screens, tap-to-open (one at a time) on phones ---------- */
  const pillars = [...document.querySelectorAll(".pillar")];
  const narrow = matchMedia("(max-width: 760px)");
  function mode() {
    pillars.forEach(p => { p.open = !narrow.matches; });
    document.documentElement.classList.toggle("pl-acc", narrow.matches);
  }
  pillars.forEach(p => {
    p.querySelector("summary").addEventListener("click", e => {
      if (!narrow.matches) { e.preventDefault(); return; }          // wide screens: always open
      if (!p.open) pillars.forEach(o => { if (o !== p) o.open = false; });
    });
  });
  mode();
  narrow.addEventListener ? narrow.addEventListener("change", mode) : narrow.addListener(mode);

})();

/* the lounging cat moves out of the way when a long line is being typed above it */
(function () {
  const cat = document.querySelector(".k-lounge"), rot = document.getElementById("rot");
  if (!cat || !rot) return;
  let tick = false;
  const check = () => {
    tick = false;
    const c = cat.getBoundingClientRect(); if (!c.width) return;
    const range = document.createRange(); range.selectNodeContents(rot);
    const hit = [...range.getClientRects()].some(r => r.right > c.left - 10 && r.bottom > c.top + 4);
    cat.classList.toggle("shy", hit);
  };
  new MutationObserver(() => { if (!tick) { tick = true; requestAnimationFrame(check); } }).observe(rot, { childList: true, characterData: true, subtree: true });
  addEventListener("resize", check); check();
})();

/* "Not sure where to start?": four suggestions out of a bigger pool. Every visit shows the next
   four, so you see all of them before any comes back (the order is remembered in this browser). */
(function () {
  const box = document.querySelector(".starts"); if (!box) return;
  const POOL = [
    ["da", "digital-autonomy.html#g-start", "New to all this?", "Start with three steps", "Browser, passwords, chat. Ten minutes each."],
    ["da", "exit-plan.html", "Fed up with Windows or Google tracking you?", "Make an exit plan", "Tick what you use, get a step-by-step checklist."],
    ["da", "what-sites-see.html", "Wondering what websites know about you?", "See it for yourself", "Your browser fingerprint, and how to hide it."],
    ["web", "web-development.html", "Need a website?", "See how I build things", "My approach, a before / after redesign and a browser extension."],
    ["res", "research.html#bookshelf", "Looking for something to read?", "Browse my bookshelf", "Fourteen books that changed how I think."],
    ["da", "password.html", "Same password everywhere?", "Make a strong one", "Random words, easy to type, hard to guess."],
    ["da", "photo-check.html", "About to post a photo?", "Check what it gives away", "Photos can show where you took them. Remove it."],
    ["da", "link-cleaner.html", "Sharing a link?", "Strip the tracking out", "Paste it in, get it back clean."],
    ["da", "linux-quiz.html", "Curious about Linux?", "Find your distro", "A short quiz that picks one for you."],
    ["da", "digital-autonomy.html#stack", "Looking for better apps?", "See what I use", "Every app I use, with notes on each."],
    ["da", "digital-autonomy.html#guides", "Rather do it yourself?", "Follow a guide", "Short how-tos, step by step."],
    ["da", "secret-note.html", "Need to send something private?", "Lock it with a passphrase", "Only someone with the passphrase can read it."],
    ["da", "doc-check.html", "Sending a document?", "See what's hidden in it", "Author, company, comments, deleted text."],
    ["da", "checksum.html", "Just downloaded an ISO?", "Check it's the real one", "Make sure nobody tampered with it."],
    ["res", "research.html#texts", "Into political philosophy?", "See what I think about", "Freedom, the state, animals and my thesis."],
    ["web", "web-development.html#projects", "Want to see my work?", "Look at a redesign", "Before and after, side by side."],
    ["con", "contact.html#verify", "Got a message from me?", "Check it's really me", "My PGP and Nostr keys."],
    ["con", "contact.html#support", "Found something useful?", "Send a tip", "Bitcoin, Lightning, Monero or a card."],
  ];
  const KEY = "qr:starts";
  let st = null; try { st = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) {}
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  if (!st || !Array.isArray(st.q) || st.n !== POOL.length) st = { q: shuffle([...POOL.keys()]), last: [], n: POOL.length };
  let pick = [];
  while (pick.length < 4) {
    if (!st.q.length) st.q = shuffle([...POOL.keys()].filter(i => !st.last.includes(i) && !pick.includes(i))).concat(st.last.filter(i => !pick.includes(i)));
    const i = st.q.shift(); if (!pick.includes(i)) pick.push(i);
  }
  st.last = pick; try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {}
  const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  box.innerHTML = pick.map(i => { const [sec, h, k, t, d] = POOL[i];
    return `<a class="start sec-${sec}" href="${h}"><span class="start-k">${esc(k)}</span><span class="start-t">${esc(t)}</span><span class="start-d">${esc(d)}</span></a>`; }).join("");
})();

/* the dotted line from the note under the greeting runs left into the tree */
(function () {
  const note = document.querySelector(".map-note"), line = note && note.querySelector(".mn-line"), main = document.querySelector("main");
  if (!line || !main) return;
  const fit = () => { const w = note.getBoundingClientRect().left - main.getBoundingClientRect().left - 10; note.style.setProperty("--mn-w", Math.max(0, Math.round(w)) + "px"); };
  fit(); addEventListener("resize", fit);
  note.addEventListener("mouseenter", () => document.body.classList.add("qt-point"));
  note.addEventListener("mouseleave", () => document.body.classList.remove("qt-point"));
})();

/* The picture behind the greeting: a market nobody runs. Every dot is someone; the yellow one is me.
   They drift on their own and now and then two neighbours trade (a line appears, both light up),
   but only if both want to, so not every meeting ends in a trade. Nobody plans it, yet over time
   the lines settle into a loose network, because people who traded once tend to stay near each other.
   It's drawn at a third of the size and blown up, it moves very slowly (about one pixel a second),
   runs at 8 frames a second, and stops when you can't see it. With reduced motion it's one still frame. */
(function () {
  const cv = document.querySelector("canvas.hero-bg"); if (!cv || !cv.getContext) return;
  const g = cv.getContext("2d");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const rnd = (a, b) => a + Math.random() * (b - a);
  // one canvas pixel = 3 screen pixels; about one person per 390 canvas pixels
  let W = cv.width = Math.max(40, Math.round(cv.getBoundingClientRect().width / 3)), H = cv.height = Math.max(40, Math.round(cv.getBoundingClientRect().height / 3));
  const N = Math.min(140, Math.round(W * H / 390)), P = [];
  for (let i = 0; i < N; i++) P.push({ x: rnd(4, W - 4), y: rnd(4, H - 4), a: rnd(0, 6.28), glow: 0, ties: new Map(), me: i === 0 });
  P[0].x = W * .72; P[0].y = H * .42;
  addEventListener("resize", () => {
    const r = cv.getBoundingClientRect(); if (!r.width) return;
    const w = Math.max(40, Math.round(r.width / 3)), h = Math.max(40, Math.round(r.height / 3));
    if (w === W && h === H) return;
    P.forEach(p => { p.x *= w / W; p.y *= h / H; }); W = cv.width = w; H = cv.height = h; draw();
  });
  const lines = [];                       // { a, b, life } fading trade lines
  const step = dt => {                    // dt in seconds
    for (const p of P) {
      p.a += rnd(-.6, .6) * dt;          // wander
      let vx = Math.cos(p.a) * 1.1, vy = Math.sin(p.a) * 1.1;
      for (const [q, w] of p.ties) {      // a gentle pull towards people you've traded with
        const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1;
        if (d > 9) { vx += dx / d * .25 * w; vy += dy / d * .25 * w; }
      }
      p.x += vx * dt; p.y += vy * dt;
      if (p.me) { p.x = Math.max(W * .62, Math.min(W * .8, p.x)); p.y = Math.max(H * .32, Math.min(H * .52, p.y)); }   // I stay where you can see me
      if (p.x < 3 || p.x > W - 3) { p.a = Math.PI - p.a; p.x = Math.max(3, Math.min(W - 3, p.x)); }
      if (p.y < 3 || p.y > H - 3) { p.a = -p.a; p.y = Math.max(3, Math.min(H - 3, p.y)); }
      p.glow = Math.max(0, p.glow - dt / 2.5);
      for (const [q, w] of p.ties) { const nw = w - dt / 90; nw <= 0 ? p.ties.delete(q) : p.ties.set(q, nw); }
    }
    for (const l of lines) l.life -= dt / 30;
    while (lines.length && lines[0].life <= 0) lines.shift();
  };
  const trade = () => {                    // someone looks for a neighbour; both have to want it
    const p = Math.random() < .25 ? P[0] : P[Math.floor(Math.random() * N)];
    let best = null, bd = 26;
    for (const q of P) if (q !== p) { const d = Math.hypot(q.x - p.x, q.y - p.y); if (d < bd) { bd = d; best = q; } }
    if (!best || Math.random() < .35) return;
    p.glow = best.glow = 1;
    p.ties.set(best, Math.min(1, (p.ties.get(best) || 0) + .5)); best.ties.set(p, Math.min(1, (best.ties.get(p) || 0) + .5));
    lines.push({ a: p, b: best, life: 1 });
  };
  const line = (x0, y0, x1, y1) => {       // pixel line (Bresenham)
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let e = dx + dy, i = 0;
    for (;;) { g.fillRect(x0, y0, 1, 1); i++; if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
  };
  const draw = () => {
    g.clearRect(0, 0, W, H);
    for (const l of lines) {   // the line fades with time, and faster once the two have drifted apart
      const d = Math.hypot(l.a.x - l.b.x, l.a.y - l.b.y); if (d > 34) continue;
      g.fillStyle = `rgba(232, 229, 220, ${(.6 * Math.min(1, l.life * 1.6) * Math.min(1, (34 - d) / 12)).toFixed(3)})`; line(l.a.x, l.a.y, l.b.x, l.b.y); }
    for (const p of P) {
      if (p.me) continue;
      g.fillStyle = `rgba(232, 229, 220, ${(.7 + .3 * p.glow).toFixed(3)})`;
      g.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
      if (p.glow > .3) g.fillRect(Math.round(p.x) + 1, Math.round(p.y), 1, 1);
    }
    const m = P[0]; g.fillStyle = "#f2cc5c"; g.fillRect(Math.round(m.x) - 1, Math.round(m.y) - 1, 3, 3);
  };
  // start with a market that has already been going for a while
  let clock = 0; for (let t = 0; t < 240; t++) { step(.5); clock += .5; if (clock >= 2.2 * 34 / N) { clock = 0; trade(); } }
  draw();
  if (reduced) return;
  let last = performance.now(), acc = 0, raf = 0, seen = true;
  const tick = t => {
    raf = 0; const dt = Math.min(.5, (t - last) / 1000);
    if (dt >= .125) { last = t; step(dt); acc += dt; if (acc >= 2.2 * 34 / N) { acc = 0; trade(); } draw(); }
    if (seen && !document.hidden) raf = requestAnimationFrame(tick);
  };
  const go = () => { if (!raf && seen && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  if ("IntersectionObserver" in window) new IntersectionObserver(es => { seen = es[0].isIntersecting; go(); }).observe(cv);
  document.addEventListener("visibilitychange", go);
  go();
})();

/* The sparkle next to the changing line: it pops with every new line.
   And the eye on the avatar in the About me card blinks and looks around; click it to see it big. */
(function () {
  const rotator = document.querySelector(".rotator"), bar = rotator && rotator.querySelector(".rot-bar");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (rotator) {
    const mark = document.createElement("span"); mark.className = "rot-mark"; mark.setAttribute("aria-hidden", "true");
    rotator.prepend(mark);
    const C = ["#f0c848"];   // one colour: the home page's own
    let i = Math.floor(Math.random() * C.length);
    const next = () => { i = (i + 1) % C.length; document.documentElement.style.setProperty("--mk", C[i]); if (!still) { mark.classList.remove("pop"); void mark.offsetWidth; mark.classList.add("pop"); } };
    next();
    // a new line starts when the timer bar is reset to zero
    if (bar) new MutationObserver(() => { if (bar.style.transition === "none") next(); }).observe(bar, { attributes: true, attributeFilter: ["style"] });
  }
  const av = document.querySelector(".me-av");
  if (av) {
    // click the avatar: it opens big, with a way to the rest of them
    const dlg = document.createElement("dialog"); dlg.className = "av-pop"; dlg.setAttribute("aria-label", "My avatar");
    dlg.innerHTML = '<button type="button" class="lb-close" aria-label="Close">\u2715</button>' +
      '<img src="' + av.getAttribute("src") + '" alt="My avatar, big">' +
      '<p class="av-pop-t">Like it? There\'s more where that came from: <b>26 versions of it</b>, banners and the old cat, all free.</p>' +
      '<a class="tool-btn" href="lab.html#avatars">Avatars &amp; banners in the Lab</a>';
    document.body.appendChild(dlg);
    const big = dlg.querySelector("img");
    av.setAttribute("role", "button"); av.setAttribute("tabindex", "0"); av.title = "Open it big";
    const show = () => dlg.showModal ? dlg.showModal() : dlg.setAttribute("open", "");
    av.addEventListener("click", show);
    av.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); show(); } });
    dlg.querySelector(".lb-close").addEventListener("click", () => dlg.close());
    dlg.addEventListener("click", e => { if (e.target === dlg) dlg.close(); });
    // the eye: it blinks, and now and then looks to the side
    if (!still) {
      const open = av.getAttribute("src"), f = k => open.replace(/\.png$/, "-" + k + ".png");
      const shut = f("blink"), halfway = f("half"), left = f("left"), right = f("right");
      [shut, halfway, left, right].forEach(u => { new Image().src = u; });
      const set = u => { av.src = u; big.src = u; };
      const blink = () => { set(halfway); setTimeout(() => set(shut), 70); setTimeout(() => set(halfway), 230); setTimeout(() => set(open), 300); };
      const step = () => {
        const r = Math.random();
        if (r < .6) { blink(); if (Math.random() < .25) setTimeout(blink, 420); }   // sometimes twice in a row
        else { const side = r < .78 ? left : right; set(side); setTimeout(() => set(open), 900 + Math.random() * 900); }
        setTimeout(step, 2200 + Math.random() * 3800);
      };
      setTimeout(step, 1800);
    }
  }
})();

/* Little pixel pictures of the places, next to the parts of the site: the same places as in the landscapes. */
(function () {
  const ICO = {
    cabin:      ["....#......", "...###.##..", "..#####.#..", ".#######...", "#########..", ".#.....#...", ".#.##..#...", ".#.##..#...", ".#######..."],
    town:       ["....###....", "....#.#..##", ".##.###..##", ".##.#.#..##", ".##.###.###", "###.#.#.#.#", "#.#.###.###", "###.#.#.#.#", "#.#.###.###"],
    tree:       ["..#####..", ".#######.", "#########", "#########", ".#######.", "..#####..", "....#....", "....#....", "...###..."],
    dome:       ["........#", ".......#.", "...####..", "..######.", ".########", ".########", "#########", "#.#.#.#.#", "#########"],
    coin:       ["..#####..", ".#.#.#.#.", "#.####..#", "#..#..#.#", "#..###..#", "#..#..#.#", "#.####..#", ".#.#.#.#.", "..#####.."],
    lighthouse: ["...#...", "..###..", "..#.#..", "..###..", "..###..", "..#.#..", ".#####.", ".#.#.#.", "#######"],
  };
  document.querySelectorAll(".places li[data-ico]").forEach(li => {
    const rows = ICO[li.dataset.ico]; if (!rows) return;
    const c = document.createElement("canvas"); c.width = rows[0].length; c.height = rows.length; c.className = "me-ico"; c.setAttribute("aria-hidden", "true");
    const g = c.getContext("2d"); g.fillStyle = `rgb(${getComputedStyle(li).getPropertyValue("--grp").trim() || "240, 200, 72"})`;
    rows.forEach((r, y) => [...r].forEach((ch, x) => ch === "#" && g.fillRect(x, y, 1, 1)));
    li.querySelector("a").prepend(c);
  });
})();
