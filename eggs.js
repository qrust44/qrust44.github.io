/* Easter eggs. Type a secret word anywhere on the page (not in a text field): monero, bitcoin, anarchy.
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
  };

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
    buf = (buf + e.key.toLowerCase()).slice(-12);
    for (const w of Object.keys(EGGS)) if (buf.endsWith(w)) { buf = ""; egg(w); break; }
  });
})();
