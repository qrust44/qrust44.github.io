/* Special days: a small note under the header on a few dates (by your own clock), and snow in winter.
   Each note shows once per day and can be closed. Try one: add ?day=05-22 to the address. */
(function () {
  const q = /[?&]day=(\d\d)-(\d\d)/.exec(location.search);
  const now = new Date(), Y = now.getFullYear();
  const md = q ? q[1] + "-" + q[2] : String(now.getMonth() + 1).padStart(2, "0") + "-" + String(now.getDate()).padStart(2, "0");
  const ago = y => Y - y;
  const DAYS = {
    "01-01": ["Public Domain Day", `Works by authors who died in ${Y - 71} are free to copy from today, in most of Europe. Seventy years too late, but welcome.`],
    "01-03": ["Genesis block", `Bitcoin's first block was mined ${ago(2009)} years ago today. Hidden inside: “Chancellor on brink of second bailout for banks.”`],
    "04-18": ["Monero's birthday", `Monero launched ${ago(2014)} years ago today. Private by default, from the first block.`],
    "05-22": ["Bitcoin Pizza Day", `On this day in 2010, Laszlo Hanyecz paid 10,000 bitcoin for two pizzas. The first real thing bought with it.`],
    "08-25": ["Linux turns " + ago(1991), `On this day in 1991, Linus Torvalds announced a “just a hobby, won't be big” operating system.`],
    "10-31": ["Bitcoin whitepaper", `“Bitcoin: A Peer-to-Peer Electronic Cash System” was published ${ago(2008)} years ago today. Nine pages that changed money.`],
  };
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const d = DAYS[md];
  if (d) {
    const key = "qr:day:" + Y + "-" + md;
    let closed = false; try { closed = !q && localStorage.getItem(key) === "1"; } catch (e) {}
    if (!closed) {
      const bar = document.createElement("div");
      bar.className = "dayline"; bar.setAttribute("role", "note");
      bar.innerHTML = `<div class="wrap"><span class="dl-k">${d[0]}</span><span class="dl-t">${d[1]}</span><button type="button" class="dl-x" aria-label="Close">✕</button></div>`;
      const header = document.querySelector(".site-header");
      if (header) header.insertAdjacentElement("afterend", bar); else document.body.prepend(bar);
      bar.querySelector(".dl-x").addEventListener("click", () => { bar.remove(); try { localStorage.setItem(key, "1"); } catch (e) {} });
    }
  }

  const [m, day] = md.split("-").map(Number);

  /* New Year's Eve and New Year's Day: one quiet pixel rocket, once per visit, a few seconds in */
  let rocketDone = false; try { rocketDone = !q && sessionStorage.getItem("qr:rocket") === "1"; } catch (e) {}
  if ((md === "12-31" || md === "01-01") && !reduced && !rocketDone) setTimeout(() => {
    try { sessionStorage.setItem("qr:rocket", "1"); } catch (e) {}
    const R = 3, c = document.createElement("canvas"); c.className = "rocket"; c.setAttribute("aria-hidden", "true");
    const W = c.width = Math.ceil(innerWidth / R), H = c.height = Math.ceil(innerHeight / R); document.body.appendChild(c);
    const g = c.getContext("2d"), cols = ["#ffd23f", "#ff5fa2", "#3cd7ff", "#00ff41", "#c79bff"];
    const x0 = W * (.55 + Math.random() * .3), top = H * (.22 + Math.random() * .12), col = cols[Math.floor(Math.random() * cols.length)];
    const UP = 1500, BOOM = 1900, t0 = performance.now(); let sparks = null;
    function frame(t) {
      const e = t - t0; g.clearRect(0, 0, W, H);
      if (e < UP) { /* rising, slowing down near the top, with a short trail */
        const k = 1 - Math.pow(1 - e / UP, 2), y = H - (H - top) * k, x = x0 + Math.sin(e / 300) * 1.5;
        g.fillStyle = "rgba(241, 239, 232, .9)"; g.fillRect(Math.round(x), Math.round(y), 1, 2);
        for (let i = 1; i < 6; i++) { g.fillStyle = `rgba(255, 210, 63, ${.5 - i * .08})`; g.fillRect(Math.round(x), Math.round(y) + 2 + i, 1, 1); }
      } else if (e < UP + BOOM) { /* one burst, falling and fading */
        if (!sparks) sparks = Array.from({ length: 28 }, (_, i) => { const a = i / 28 * 6.283, v = .9 + Math.random() * .5; return { x: x0, y: top, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c: Math.random() < .7 ? col : "#f1efe8" }; });
        const f = (e - UP) / BOOM; g.globalAlpha = 1 - f * f;
        sparks.forEach(s => { s.x += s.vx * .5; s.y += s.vy * .5; s.vy += .025; s.vx *= .985; g.fillStyle = s.c; g.fillRect(Math.round(s.x), Math.round(s.y), 1, 1); });
        g.globalAlpha = 1;
      } else { c.remove(); return; }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }, 2500 + Math.random() * 2500);

  /* winter: soft pixel snow, 1 December to 6 January */
  if (reduced || !((m === 12) || (m === 1 && day <= 6))) return;
  // weak devices and data-saver mode skip the snow
  if ((navigator.hardwareConcurrency || 4) <= 2 || (navigator.deviceMemory || 4) <= 2 || (navigator.connection && navigator.connection.saveData)) return;
  /* Cheap on purpose: the canvas is drawn at a quarter of the pixels (the flakes are pixel art anyway),
     only ~24 times a second, it pauses when the tab is hidden, and after a minute it stops snowing. */
  const R = 2, FPS = 24, RUN = 60000;
  const c = document.createElement("canvas");
  c.className = "snow"; c.setAttribute("aria-hidden", "true");
  document.body.appendChild(c);
  const x = c.getContext("2d");
  let W, H, flakes = [], start = performance.now(), last = start, raf = 0;
  const make = top => ({ x: Math.random() * W, y: top ? Math.random() * H : -2, s: Math.random() < .3 ? 2 : 1, v: .12 + Math.random() * .28, w: Math.random() * 6.28 });
  const size = () => { W = c.width = Math.ceil(innerWidth / R); H = c.height = Math.ceil(innerHeight / R); const n = Math.round(W * H / 2600); while (flakes.length < n) flakes.push(make(true)); flakes.length = n; };
  size(); addEventListener("resize", size);
  function tick(t) {
    raf = 0;
    if (t - last < 1000 / FPS - 2) { raf = requestAnimationFrame(tick); return; }
    const dt = Math.min(100, t - last) / 16.7; last = t;
    const ending = t - start > RUN;
    x.clearRect(0, 0, W, H); x.fillStyle = "rgba(241, 239, 232, .75)";
    flakes.forEach((f, i) => {
      f.y += f.v * dt; f.w += .02 * dt; f.x += Math.sin(f.w) * .15 * dt;
      if (f.y > H + 2) { if (ending) { flakes[i] = null; return; } flakes[i] = make(false); }
      x.fillRect(Math.round(f.x), Math.round(f.y), f.s, f.s);
    });
    flakes = flakes.filter(Boolean);
    if (!flakes.length) { c.remove(); return; }
    if (!document.hidden) raf = requestAnimationFrame(tick);
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden && !raf && c.isConnected) { last = performance.now(); raf = requestAnimationFrame(tick); } });
  raf = requestAnimationFrame(tick);
})();
