/* ==========================================================
   CONFIG – edit these in one place
   ========================================================== */
const SITE = {
  nick: "qRust44",                  // <- your pseudonym; replaces every <span data-nick>
  email: "qrust44@proton.me",         // <- shown on the contact page
  source: "https://codeberg.org/",  // <- link to your repository, e.g. https://codeberg.org/qRust44/site
};

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const hasHover = window.matchMedia("(hover: hover)").matches;

/* ---------- Nickname + email injection ---------- */
document.querySelectorAll("[data-nick]").forEach(el => (el.textContent = SITE.nick));
document.querySelectorAll("[data-email]").forEach(el => {
  el.textContent = SITE.email;
  if (el.tagName === "A") el.href = "mailto:" + SITE.email;
});
document.querySelectorAll("[data-source]").forEach(el => (el.href = SITE.source));
document.title = document.title.replace("qRust44", SITE.nick);

/* ==========================================================
   Atmosphere & micro-interactions
   ========================================================== */

/* Nickname in the main heading: letters rise in one by one */
if (!reducedMotion) {
  document.querySelectorAll("h1 [data-nick]").forEach(el => {
    const text = el.textContent;
    el.textContent = "";
    const sr = document.createElement("span");          // the real text, for screen readers
    sr.className = "sr-only"; sr.textContent = text; el.appendChild(sr);
    [...text].forEach((c, i) => {
      const s = document.createElement("span");
      s.className = "ch";
      s.setAttribute("aria-hidden", "true");
      s.style.setProperty("--i", i);
      s.textContent = c;
      el.appendChild(s);
    });
  });
}

/* Home greeting must stay on ONE line: shrink the font until it fits (any nickname length) */
function fitHero() {
  const h = document.querySelector(".hero h1");
  if (!h) return;
  h.style.fontSize = "";
  let size = parseFloat(getComputedStyle(h).fontSize);
  while (h.scrollWidth > h.clientWidth + 1 && size > 18) {
    size -= 1;
    h.style.fontSize = size + "px";
  }
}
fitHero();
window.addEventListener("resize", fitHero);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitHero);

/* Thin scroll-progress line at the top */
if (!reducedMotion) {
  const bar = document.createElement("div");
  bar.className = "progress";
  document.body.appendChild(bar);
  let ticking = false;
  const update = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? Math.min(window.scrollY / max, 1) : 0})`;
    ticking = false;
  };
  window.addEventListener("scroll", () => {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }, { passive: true });
  update();
}

/* Left-hand section list: highlight the part of the page you are reading */
const toc = document.querySelector(".toc");
if (toc) {
  const links = [...toc.querySelectorAll('a[href^="#"]')];
  const targets = links.map(a => document.getElementById(a.getAttribute("href").slice(1)));
  const ul = toc.querySelector("ul");
  let spyTick = false, lockUntil = 0;
  const setActive = cur => {
    links.forEach((a, i) => a.classList.toggle("active", i === cur));
    // narrow screens: the list is a sideways strip, keep the active entry in view (without scrolling the page)
    if (ul.scrollWidth > ul.clientWidth) {
      const a = links[cur];
      ul.scrollTo({ left: a.getBoundingClientRect().left - ul.getBoundingClientRect().left + ul.scrollLeft - 24, behavior: "smooth" });
    }
  };
  const spy = () => {
    spyTick = false;
    if (document.body.classList.contains("tabbed")) return;   // chapters are tabs: nav.js marks the active one
    if (Date.now() < lockUntil) return;     // just clicked an entry: let the page finish scrolling to it
    let cur = 0;
    targets.forEach((t, i) => { if (t && t.getBoundingClientRect().top <= 150) cur = i; });
    // at the very bottom of a long page, the last entry wins
    if (window.scrollY > 0 && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
      cur = targets.length - 1;
    }
    setActive(cur);
  };
  window.addEventListener("scroll", () => { if (!spyTick) { spyTick = true; requestAnimationFrame(spy); } }, { passive: true });
  window.addEventListener("resize", spy);
  links.forEach((a, i) => a.addEventListener("click", () => { lockUntil = Date.now() + 1100; setActive(i); }));
  spy();
}

/* Typewriter: types random lines from lines.js, never the same one twice in a row.
   Lines come from a shuffled deck, so every line shows once before any repeats.
   Click a line to skip to the next one, double-click to copy it.
   Every line you have seen is remembered in this browser (type "lines" in the terminal). */
const qrLines = (function () {
  const KEY = "qr:seen";
  let seen = []; try { seen = JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) {}
  function mark(l) {
    if (!l || seen.includes(l)) return;
    seen.push(l); try { localStorage.setItem(KEY, JSON.stringify(seen)); } catch (e) {}
    const t = window.qrTierOf ? qrTierOf(l) : null;
    if (t && window.qrToast && ["epic", "legendary", "mythic"].includes(t.id))
      qrToast(`<b class="tier-${t.id}">${l === window.QR_RARE ? "☮ ♥ Ⓐ Mythic" : "★ " + t.name} line found.</b> “${l}” shows up about once in ${qrOdds(l).toLocaleString("en-US")} lines. <a href="collection.html">See your collection</a>.`);
  }
  return { mark, seen: () => seen.slice() };
})();
window.qrLines = qrLines;
window.qrToast = function (html) {
  const t = document.createElement("div");
  t.className = "egg-toast"; t.setAttribute("role", "status"); t.innerHTML = html;
  document.body.appendChild(t);
  requestAnimationFrame(() => t.classList.add("in"));
  setTimeout(() => { t.classList.remove("in"); setTimeout(() => t.remove(), 500); }, 5200);
};
const rot = document.getElementById("rot");
if (rot) qrLines.mark(rot.textContent.trim());
if (rot && reducedMotion && window.qrT) rot.textContent = qrT(rot.textContent.trim());   // no typing animation: still show the line in your language
if (rot && !reducedMotion) {
  if (window.qrDraw) {
    let last = rot.textContent;
    const next = () => (last = qrDraw(last));
    // the mythic line gets its three symbols, and every line wears its tier's colour
    const trio = document.createElement("img");
    trio.src = "assets/ui/trio.png"; trio.alt = "peace, love, anarchy"; trio.className = "rot-trio"; trio.hidden = true;
    rot.after(trio);
    const dress = w => { const t = qrTierOf(w); rot.dataset.tier = t ? t.id : "common"; };
    const Q = w => (window.qrT ? qrT(w) : w);   // lines are collected in English, shown in your language
    /* each line is decrypted into place: it starts as cipher text and resolves letter by letter,
       stays for a while (the thin line underneath shows how long), then scrambles away */
    const GL = "ABCDEFabcdef0123456789+/=#%&@$*";
    const rnd = () => GL[(Math.random() * GL.length) | 0];
    const bar = document.createElement("span"); bar.className = "rot-bar"; bar.setAttribute("aria-hidden", "true");
    rot.parentNode.appendChild(bar);
    let word = rot.textContent; rot.textContent = Q(word);
    let timer = 0, anim = 0;
    const later = (f, ms) => { clearTimeout(timer); timer = setTimeout(f, ms); };
    const hold = ms => { bar.style.width = rot.offsetWidth + "px"; bar.style.transition = "none"; bar.style.transform = "scaleX(0)"; void bar.offsetWidth; bar.style.transition = `transform ${ms}ms linear`; bar.style.transform = "scaleX(1)"; };
    function morph(from, to, ms, done) {
      cancelAnimationFrame(anim);
      const n = Math.max(from.length, to.length), t0 = performance.now();
      const when = [...Array(n)].map((_, k) => .15 + .7 * (k / n) + Math.random() * .15);
      const step = now => {
        const p = Math.min(1, (now - t0) / ms);
        let out = "";
        for (let k = 0; k < n; k++) {
          const c = to[k] || "";
          if (p >= when[k]) out += c;
          else if (p > when[k] - .35) out += (c === " " ? " " : rnd());
          else out += from[k] || "";
        }
        rot.textContent = out.replace(/\s+$/, "");
        if (p < 1) anim = requestAnimationFrame(step); else { rot.textContent = to; done && done(); }
      };
      anim = requestAnimationFrame(step);
    }
    const show = w => {
      const ms = w === window.QR_RARE ? 6000 : 2600;
      qrLines.mark(w); if (w === window.QR_RARE) trio.hidden = false;
      hold(ms); later(tick, ms);
    };
    const tick = () => {
      trio.hidden = true;
      const from = rot.textContent; word = next(); dress(word);
      bar.style.transition = "none"; bar.style.transform = "scaleX(0)";
      morph(from, Q(word), 1100, () => show(word));
    };
    hold(2600); later(tick, 2600);

    rot.title = "Click for the next line, double-click to copy it";
    let single = 0;
    rot.addEventListener("click", () => {
      clearTimeout(single);
      single = setTimeout(() => { later(tick, 0); }, 260);      // wait: it may be a double-click
    });
    rot.addEventListener("dblclick", e => {
      e.preventDefault(); clearTimeout(single);
      const full = Q(word);
      window.getSelection && window.getSelection().removeAllRanges();
      copyText(full);
      clearTimeout(timer); cancelAnimationFrame(anim);
      rot.classList.add("copied"); rot.textContent = "Copied ✓";
      setTimeout(() => { rot.textContent = full; rot.classList.remove("copied"); later(tick, 2000); }, 900);
    });
  }
}

/* Boxes: a faint spotlight follows the pointer */
document.querySelectorAll(".card").forEach(card => {
  card.addEventListener("pointermove", e => {
    const r = card.getBoundingClientRect();
    card.style.setProperty("--x", e.clientX - r.left + "px");
    card.style.setProperty("--y", e.clientY - r.top + "px");
  });
});

/* Fade-up reveal for page blocks (on load and while scrolling) */
if (!reducedMotion && "IntersectionObserver" in window) {
  // skip hidden blocks (e.g. the PromptCraft result): they animate in by themselves
  const blocks = [...document.querySelectorAll("main .wrap:not(.page) > *:not(.hidden), main .content > *:not(.hidden)")];
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
    });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });
  blocks.forEach((el, i) => {
    el.classList.add("reveal");
    el.style.transitionDelay = Math.min(i * 70, 420) + "ms";
    io.observe(el);
  });
}

/* Soft page transition between internal pages */
if (!reducedMotion) {
  document.addEventListener("click", e => {
    const a = e.target.closest("a[href]");
    if (!a || e.defaultPrevented || e.button !== 0) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (a.target === "_blank" || a.hasAttribute("download")) return;
    if (!/^(https?:|file:)$/.test(a.protocol) || a.origin !== location.origin) return;
    if (a.pathname === location.pathname && a.hash) return;   // in-page anchor
    e.preventDefault();
    document.body.classList.add("leaving");
    setTimeout(() => { location.href = a.href; }, 240);
  });
  // coming back with the browser's back button: undo the fade-out
  window.addEventListener("pageshow", e => {
    if (e.persisted) document.body.classList.remove("leaving");
  });
}

/* ---------- Copy helper ---------- */
async function copyText(text, btn) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text; document.body.appendChild(ta); ta.select();
    document.execCommand("copy"); ta.remove();
  }
  if (btn) {
    const old = btn.textContent;
    btn.textContent = "Copied ✓";
    setTimeout(() => (btn.textContent = old), 1600);
  }
}

/* ---------- Support dialog ---------- */
const dlg = document.getElementById("support-dialog");
document.querySelectorAll("[data-open-support]").forEach(b =>
  b.addEventListener("click", () => dlg && dlg.showModal())
);
if (dlg) {
  dlg.querySelector("[data-close]").addEventListener("click", () => dlg.close());
  dlg.addEventListener("click", e => { if (e.target === dlg) dlg.close(); });
}
// Footer "Support" links from other pages arrive as contact.html#support
if (dlg && location.hash === "#support") dlg.showModal();
document.querySelectorAll('.site-footer a[href="#support"]').forEach(a =>
  a.addEventListener("click", e => { if (dlg) { e.preventDefault(); dlg.showModal(); } })
);
document.querySelectorAll("[data-copy]").forEach(b =>
  b.addEventListener("click", () => {
    const src = document.getElementById(b.dataset.copy);
    if (src) copyText(src.textContent.trim(), b);
  })
);

/* ==========================================================
   PromptCraft – study master-prompt builder
   ========================================================== */
const form = document.getElementById("promptcraft");
if (form) {
  const out = document.getElementById("pc-output");
  const outBox = document.getElementById("pc-result");
  const copyBtn = document.getElementById("pc-copy");
  const emptyNote = document.getElementById("pc-empty");

  form.addEventListener("submit", e => {
    e.preventDefault();
    const v = n => form.elements[n].value.trim();
    const parts = [...form.querySelectorAll('input[name="structure"]:checked')].map(c => c.value);

    const lines = [];
    lines.push(`You are an expert tutor in ${v("subjectType")}${v("subject") ? ` (specifically: ${v("subject")})` : ""}.`);
    lines.push(`Audience level: ${v("level")}.`);
    lines.push("");
    lines.push(`GOAL`);
    lines.push(v("goal") + (v("goalDetail") ? ` — ${v("goalDetail")}` : "") + ".");
    const attached = window.pcAttachments || [];      // files read by filereader.js
    if (v("materials") || attached.length) {
      lines.push("");
      lines.push("SOURCE MATERIAL");
      lines.push("Base your answer only on the material below. If something is missing or unclear, say so instead of guessing.");
      if (v("materials")) {
        lines.push("");
        lines.push("[Pasted notes]");
        lines.push('"""');
        lines.push(v("materials"));
        lines.push('"""');
      }
      attached.forEach(f => {
        lines.push("");
        lines.push("[File: " + f.name + "]");
        lines.push('"""');
        lines.push(f.text);
        lines.push('"""');
      });
    }
    if (parts.length) {
      lines.push("");
      lines.push("REQUIRED STRUCTURE");
      parts.forEach((p, i) => lines.push(`${i + 1}. ${p}`));
    }
    lines.push("");
    lines.push("STYLE");
    lines.push(`- Respond in ${v("language")}.`);
    lines.push(`- Tone: ${v("tone")}.`);
    lines.push("- Be precise; flag uncertainty and avoid inventing facts or sources.");
    if (v("extra")) lines.push(`- Extra instructions: ${v("extra")}`);

    out.textContent = lines.join("\n");
    if (emptyNote) emptyNote.classList.add("hidden");
    outBox.classList.remove("hidden");
    if (window.qrChapters && document.body.classList.contains("tabbed")) qrChapters.go("result");
    else outBox.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });

  copyBtn.addEventListener("click", () => copyText(out.textContent, copyBtn));
  form.addEventListener("reset", () => { outBox.classList.add("hidden"); if (emptyNote) emptyNote.classList.remove("hidden"); });
}

/* Screenshot galleries: small thumbnails, click to enlarge, \u2715 / Esc / click outside to close.
   Tall page screenshots (data-tall) open in a scrollable lightbox. */
(function () {
  const btns = document.querySelectorAll(".shot-btn, .frame-zoom");
  const frames = document.querySelectorAll(".frame img");
  if (!btns.length && !frames.length) return;
  const dlg = document.createElement("dialog");
  dlg.className = "lightbox";
  dlg.setAttribute("aria-label", "Screenshot");
  dlg.innerHTML = '<button type="button" class="lb-close" aria-label="Close">\u2715</button><img alt="">';
  document.body.appendChild(dlg);
  const img = dlg.querySelector("img");
  const open = (src, alt, tall) => {
    img.src = src;
    img.alt = alt || "";
    dlg.classList.toggle("tall", !!tall);
    dlg.scrollTop = 0;
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
  };
  btns.forEach(b => b.addEventListener("click", () => open(b.dataset.full, b.dataset.alt, "tall" in b.dataset)));
  frames.forEach(f => f.addEventListener("click", () => open(f.currentSrc || f.src, f.alt, true)));
  dlg.querySelector(".lb-close").addEventListener("click", () => dlg.close());
  dlg.addEventListener("click", e => { if (e.target !== img && !e.target.closest(".lb-close")) dlg.close(); });
})();

/* Before / after switch (small screens): show one frame at a time */
(function () {
  const cmp = document.querySelector(".cmp");
  if (!cmp) return;
  const btns = cmp.querySelectorAll("[data-cmp-view]");
  btns.forEach(b => b.addEventListener("click", () => {
    cmp.dataset.view = b.dataset.cmpView;
    btns.forEach(x => x.setAttribute("aria-pressed", String(x === b)));
  }));
})();


/* Links to a stack row or guide (#t-… / #g-…): open it and scroll to it */
(function () {
  function openTarget(hash) {
    const el = hash && hash.length > 1 && document.getElementById(decodeURIComponent(hash.slice(1)));
    if (!el || el.tagName !== "DETAILS") return false;
    if (window.qrChapters) qrChapters.reveal(el);           // open the chapter that holds it
    for (let p = el.parentElement; p; p = p.parentElement) if (p.tagName === "DETAILS") p.open = true;   // and the group around it
    el.open = true;
    el.scrollIntoView({ behavior: "smooth", block: "start" });
    el.classList.add("ep-flash");
    setTimeout(() => el.classList.remove("ep-flash"), 1600);
    return true;
  }
  document.addEventListener("click", e => {
    const a = e.target.closest && e.target.closest('a[href^="#"]');
    if (a && openTarget(a.getAttribute("href"))) { e.preventDefault(); history.replaceState(null, "", a.getAttribute("href")); }
  });
  if (location.hash) setTimeout(() => openTarget(location.hash), 350);
  window.qrOpenTarget = openTarget;
})();

/* Home: the site-map tree prints itself line by line when it scrolls into view */
(function () {
  const tree = document.querySelector(".tree");
  if (!tree || reducedMotion || !("IntersectionObserver" in window)) return;
  tree.classList.add("ready");
  const io = new IntersectionObserver(es => {
    if (es.some(e => e.isIntersecting)) { tree.classList.add("play"); io.disconnect(); }
  }, { threshold: 0.15 });
  io.observe(tree);
})();

/* The cat: tap it and it says something. */
(function () {
  const AWAKE = ["mrrp?", "mrow", "prrr…", "meow", "mrrrow!", "…", "purr"];
  const ASLEEP = ["zzz…", "five more minutes", "mrrm…"];
  document.addEventListener("click", e => {
    const k = e.target.closest && e.target.closest(".kitty");
    if (!k) return;
    const lines = k.classList.contains("k-sleep") ? ASLEEP : AWAKE;
    let s = k.querySelector(".k-say");
    if (!s) { s = document.createElement("span"); s.className = "k-say"; k.appendChild(s); }
    let w; do { w = lines[Math.floor(Math.random() * lines.length)]; } while (lines.length > 1 && w === s.textContent);
    s.textContent = w;
    k.classList.remove("pet"); void k.offsetWidth; k.classList.add("pet");
    s.classList.add("in");
    clearTimeout(s._t); s._t = setTimeout(() => s.classList.remove("in"), 1600);
  });
})();

/* The head cats (footer, pseudonym pass) watch the pointer: pupils look left, ahead or right. */
(function () {
  const heads = [...document.querySelectorAll(".kitty.k-head img:first-child")];
  if (!heads.length || reducedMotion) return;
  const src = { l: "assets/cat/head-l.png", c: "assets/cat/head.png", r: "assets/cat/head-r.png" };
  Object.values(src).forEach(s => { const i = new Image(); i.src = s; });
  const cur = new Map(); let tick = false, lx = 0;
  const upd = () => {
    tick = false;
    heads.forEach(k => {
      const r = k.getBoundingClientRect(); if (!r.width || r.bottom < 0 || r.top > innerHeight) return;
      const dx = lx - (r.left + r.width / 2), d = dx < -r.width * .6 ? "l" : dx > r.width * .6 ? "r" : "c";
      if (d !== cur.get(k)) { cur.set(k, d); k.src = src[d]; }
    });
  };
  addEventListener("pointermove", e => { lx = e.clientX; if (!tick) { tick = true; requestAnimationFrame(upd); } }, { passive: true });
  addEventListener("pointerdown", e => { lx = e.clientX; upd(); }, { passive: true });
})();

/* A very rare visitor: now and then a cat strolls along the bottom of the screen, sits for a moment and walks on.
   At most once per visit, and only on a small share of page views. (In the terminal, "kitty" calls it.) */
(function () {
  if (window.QR_CATS === false) return;
  const FR = [0, 1, 2, 3].map(i => "assets/cat/walk-" + i + ".png"), SIT = "assets/cat/sit.png";
  function stroll() {
    if (document.querySelector(".walker")) return;
    FR.concat(SIT).forEach(s => { const i = new Image(); i.src = s; });
    const px = innerWidth < 760 ? 2 : 3, w = 31 * px;
    const el = document.createElement("div");
    el.className = "walker"; el.setAttribute("aria-hidden", "true");
    el.innerHTML = `<img src="${FR[0]}" alt="" width="${w}" height="${32 * px}">`;
    document.body.appendChild(el);
    const img = el.firstChild;
    let x = -w, t0 = performance.now(), last = t0, f = 0, ft = 0, speed = 18 * px, state = "walk", sitAt = innerWidth * (.45 + Math.random() * .25), sitUntil = 0, fled = false;
    el.addEventListener("click", () => {
      if (fled) return; fled = true; state = "walk"; speed *= 3.2;
      const s = document.createElement("span"); s.className = "k-say in"; s.textContent = "you found me!"; el.appendChild(s);
      setTimeout(() => s.classList.remove("in"), 1400);
    });
    function step(now) {
      const dt = Math.min(64, now - last); last = now;
      if (state === "walk") {
        x += speed * dt / 1000 * (fled ? 1.6 : 1);
        ft += dt; if (ft > (fled ? 70 : 150)) { ft = 0; f = (f + 1) % 4; img.src = FR[f]; }
        if (!fled && sitAt && x >= sitAt) { state = "sit"; img.src = SIT; sitUntil = now + 2600 + Math.random() * 1800; sitAt = 0; }
      } else if (now > sitUntil) state = "walk";
      el.style.transform = `translateX(${Math.round(x)}px)`;
      if (x < innerWidth + 10) requestAnimationFrame(step); else el.remove();
    }
    requestAnimationFrame(step);
  }
  window.qrStroll = stroll;
  if (reducedMotion) return;
  let seen = false; try { seen = sessionStorage.getItem("qr:stroll") === "1"; } catch (e) {}
  if (seen || Math.random() > 1 / 500) return;        // very rare: about 1 page view in 500
  try { sessionStorage.setItem("qr:stroll", "1"); } catch (e) {}
  setTimeout(stroll, 15000 + Math.random() * 45000);
})();

/* Idle: after a minute without any movement the cats doze off (eyes shut, z z z). Any move wakes them. */
(function () {
  if (window.QR_CATS === false) return;
  const cats = [...document.querySelectorAll(".kitty:not(.k-sleep)")];
  if (!cats.length) return;
  cats.forEach(k => k.insertAdjacentHTML("beforeend", '<span class="zz doze" aria-hidden="true"><i>z</i><i>z</i><i>z</i></span>'));
  const IDLE = 60000, body = document.body;
  let t = 0, lastReset = 0;
  const doze = () => body.classList.add("dozing");
  const wake = () => {
    const now = Date.now();
    if (body.classList.contains("dozing")) body.classList.remove("dozing");
    else if (now - lastReset < 800) return;            // moving the mouse resets the clock, cheaply
    lastReset = now; clearTimeout(t); t = setTimeout(doze, IDLE);
  };
  ["pointermove", "pointerdown", "keydown", "scroll", "wheel", "touchstart"].forEach(ev => addEventListener(ev, wake, { passive: true }));
  document.addEventListener("visibilitychange", () => { if (!document.hidden) wake(); });
  wake();
})();

/* Bitcoin: when is the next halving? Estimated right here from the last halving and the
   ~10-minute block target. Nothing is fetched, so it is an estimate, not a live block height. */
window.qrHalving = function () {
  const H4 = Date.UTC(2024, 3, 20, 0, 9, 27), B4 = 840000, BLOCK = 600000, NEXT = 1050000;
  const now = Date.now(), height = Math.floor(B4 + (now - H4) / BLOCK);
  const when = new Date(H4 + (NEXT - B4) * BLOCK);
  return { height, when, days: Math.max(0, Math.round((when - now) / 864e5)), left: Math.max(0, NEXT - height), next: NEXT };
};
document.querySelectorAll("[data-halving]").forEach(el => {
  const h = qrHalving(), cs = window.qrLang === "cs", loc = cs ? "cs-CZ" : "en-US", month = h.when.toLocaleDateString(cs ? "cs-CZ" : "en-GB", { month: "long", year: "numeric" });
  el.dataset.no18n = "1"; el.setAttribute("data-no-i18n", "");
  el.innerHTML = cs
    ? `<span class="hv-k">Další halving</span><span>≈ <b>${month}</b>, zhruba za ${h.days.toLocaleString(loc)} dní</span><span class="hv-n">blok ${h.next.toLocaleString(loc)} · zbývá ~${h.left.toLocaleString(loc)} bloků · odhad z tvého prohlížeče, nic se nestahuje</span>`
    : `<span class="hv-k">Next halving</span><span>≈ <b>${month}</b>, in about ${h.days.toLocaleString("en-US")} days</span><span class="hv-n">block ${h.next.toLocaleString("en-US")} · ~${h.left.toLocaleString("en-US")} blocks to go · estimated in your browser, nothing fetched</span>`;
});

/* --- cypherpunk bits: block height in the header, signature line in the footer, h1 "decrypt" on hover --- */
(function () {
  const hw = document.querySelector(".site-header .wrap");
  if (hw && window.qrHalving) {
    const s = document.createElement("span"); s.className = "hdr-blk";
    s.title = "Estimated Bitcoin block height, worked out from the clock in your browser. Nothing is fetched.";
    const put = () => { s.innerHTML = (window.qrLang === "cs" ? "≈ blok <b>" : "≈ block <b>") + qrHalving().height.toLocaleString(window.qrLang === "cs" ? "cs-CZ" : "en-US") + "</b>"; };
    put(); setInterval(put, 60000);
    const nav = hw.querySelector("nav"); nav ? nav.after(s) : hw.append(s);
  }
  const fw = document.querySelector(".site-footer .wrap");
  if (fw) {
    const p = document.createElement("p"); p.className = "pgp-end";
    p.innerHTML = '<a href="contact.html#verify" title="My PGP key fingerprint. Check it on the contact page.">-----END qRust44 SIGNATURE · EFBB B165 E2D0 9BF0 A0CE 702F 5F9E 69B0 55BB AC9F-----</a>';
    fw.append(p);
  }
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const h = document.querySelector(".content h1"); if (!h) return;
  const tn = [...h.childNodes].find(n => n.nodeType === 3 && n.textContent.trim()); if (!tn) return;
  const plain = tn.textContent, glyph = "0123456789abcdef#$%&*<>/\\=+";
  let busy = false;
  h.addEventListener("mouseenter", () => {
    if (busy) return; busy = true;
    const t0 = performance.now(), dur = 520;
    (function step(t) {
      const k = Math.min(1, (t - t0) / dur), n = Math.floor(plain.length * k);
      tn.textContent = plain.slice(0, n) + plain.slice(n).replace(/\S/g, () => glyph[Math.random() * glyph.length | 0]);
      if (k < 1) requestAnimationFrame(step); else { tn.textContent = plain; busy = false; }
    })(t0);
  });
})();


/* --- paw prints: a quiet trail across the end of each page (behind the last lines), as if a cat walked off towards the footer,
       and now and then a paw stamped on a card. Nothing here ever moves. --- */
(function () {
  if (window.QR_CATS === false) return;
  const content = document.querySelector("main .content, main .hero"); if (!content) return;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const trail = document.createElement("div"); trail.className = "paw-trail"; trail.setAttribute("aria-hidden", "true");
  const n = innerWidth < 600 ? 5 : 8, rtl = Math.random() < .5, sx = rtl ? rnd(70, 92) : rnd(8, 30), ex = rtl ? rnd(4, 20) : rnd(70, 94);
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), x = sx + (ex - sx) * t, y = 4 + 34 * t + Math.sin(t * 3) * 3;
    const ang = Math.atan2(34, (ex - sx) / 100 * (content.clientWidth || 800)) * 180 / Math.PI + 90, side = i % 2 ? 1 : -1;
    const p = document.createElement("i"); p.className = "paw";
    p.style.left = `calc(${x}% + ${side * 7}px)`; p.style.top = (y + side * 3) + "px";
    p.style.transform = `rotate(${ang.toFixed(0)}deg)`; p.style.opacity = (.05 + .08 * (1 - Math.abs(t - .5) * 2)).toFixed(2);
    trail.appendChild(p);
  }
  content.appendChild(trail);
  if (Math.random() < .5) {
    const cards = [...document.querySelectorAll("main .tcard, main .start, main .proj, main .co-card.got")];
    const c = cards[Math.floor(Math.random() * cards.length)];
    if (c) {
      if (getComputedStyle(c).position === "static") c.style.position = "relative";
      const s = document.createElement("i"); s.className = "paw paw-stamp"; s.setAttribute("aria-hidden", "true");
      s.style.transform = `rotate(${rnd(-35, 35).toFixed(0)}deg)`; c.appendChild(s);
    }
  }
})();

/* --- offline copy: see sw.js. Only on a real website (https, or localhost while testing). --- */
(function () {
  if (!("serviceWorker" in navigator)) return;
  if (location.protocol !== "https:" && !/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return;
  addEventListener("load", () => { try { navigator.serviceWorker.register("sw.js").catch(() => {}); } catch (e) {} });
  /* a quiet note when the connection drops, so the saved copy doesn't come as a surprise */
  addEventListener("offline", () => { if (window.qrToast) qrToast(`<b>${(window.qrT || (s => s))("You're offline.")}</b> ${(window.qrT || (s => s))("Pages you've opened before still work.")}`); });
})();
