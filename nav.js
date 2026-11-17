/* Scroll to the very top in a way that also works when the site is shown inside another page
   (an embedded preview): scrollIntoView moves every scrolling box around us, window.scrollTo only our own. */
window.qrTop = function (smooth) {
  let a = document.getElementById("qr-top");
  if (!a) {
    a = document.createElement("div"); a.id = "qr-top"; a.setAttribute("aria-hidden", "true");
    a.style.cssText = "position:absolute;top:0;left:0;width:1px;height:1px;pointer-events:none";
    document.body.prepend(a);
  }
  try { a.scrollIntoView({ block: "start", behavior: smooth ? "smooth" : "auto" }); } catch (e) { window.scrollTo(0, 0); }
  if (!smooth) window.scrollTo(0, 0);
};
/* Navigation
   - Pages with several chapters work like tabs: one chapter at a time, with the list of all chapters
     right under the page title (on phones) or in the side list (on wide screens), and
     "previous / next" at the end of each chapter.
   - On small screens a "Menu" button opens a full-screen menu, and a small floating bar at the
     bottom shows the current chapter and switches to any other one. */
(function () {
  const header = document.querySelector(".site-header .wrap");
  const navList = document.querySelector(".site-header nav ul");
  const toc = document.querySelector(".toc");
  const content = document.querySelector("main .content");
  if (!header || !navList) return;
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const pad = i => String(i + 1).padStart(2, "0");
  const chapters = toc ? [...toc.querySelectorAll('a[href^="#"]')].map(a => ({ id: a.getAttribute("href").slice(1), text: a.textContent.trim(), link: a, el: document.getElementById(a.getAttribute("href").slice(1)) })).filter(c => c.el) : [];

  /* ==========================================================
     Chapters as tabs
     ========================================================== */
  let cur = 0, tabbed = false, tabsNav = null;
  let bar, sheet, label, count;          // floating chapter bar (set up further down)
  if (content && chapters.length > 1) {
    const kids = [...content.children];
    const starts = chapters.map(c => kids.findIndex(k => k === c.el || k.contains(c.el)));
    if (starts.every((s, i) => s >= 0 && (i === 0 || s > starts[i - 1]))) {
      tabbed = true;
      document.body.classList.add("tabbed");
      chapters.forEach((c, i) => {
        const sec = document.createElement("section");
        sec.className = "chap"; sec.dataset.chap = c.id; sec.setAttribute("aria-label", c.text);
        content.insertBefore(sec, kids[starts[i]]);
        const end = i + 1 < chapters.length ? starts[i + 1] : kids.length;
        for (let k = starts[i]; k < end; k++) sec.appendChild(kids[k]);
        const prev = chapters[i - 1], next = chapters[i + 1];
        const pager = document.createElement("nav");
        pager.className = "chap-pager"; pager.setAttribute("aria-label", "Chapters");
        pager.innerHTML = (prev ? `<a href="#${prev.id}" class="prev"><span>← Previous</span>${esc(prev.text)}</a>` : "<span></span>") +
                          (next ? `<a href="#${next.id}" class="next"><span>Next →</span>${esc(next.text)}</a>` : "<span></span>");
        if (!document.body.hasAttribute("data-no-pager")) sec.appendChild(pager);
        c.sec = sec;
      });
      tabsNav = document.createElement("nav");
      tabsNav.className = "chap-tabs"; tabsNav.setAttribute("aria-label", "Chapters on this page");
      tabsNav.innerHTML = `<p class="chap-tabs-k">/ ${chapters.length} chapters on this page</p><ol>${chapters.map((c, i) =>
        `<li><a href="#${c.id}"><span class="n">${pad(i)}</span>${esc(c.text)}</a></li>`).join("")}</ol>`;
      content.insertBefore(tabsNav, chapters[0].sec);
    }
  }

  function headerH() { const h = document.querySelector(".site-header"); return h ? h.getBoundingClientRect().height : 70; }
  function show(i, opts = {}) {
    if (!tabbed) return;
    cur = Math.max(0, Math.min(chapters.length - 1, i));
    chapters.forEach((c, k) => { c.sec.hidden = k !== cur; c.link.classList.toggle("active", k === cur); });
    if (tabsNav) tabsNav.querySelectorAll("a").forEach((a, k) => { a.classList.toggle("on", k === cur); if (k === cur) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
    // reveal-on-scroll may still hold some blocks back: let them show
    chapters[cur].sec.querySelectorAll(".reveal:not(.in)").forEach(el => requestAnimationFrame(() => el.classList.add("in")));
    if (opts.hash !== false) history.replaceState(null, "", "#" + chapters[cur].id);
    try { dispatchEvent(new CustomEvent("qr:chapter", { detail: chapters[cur].id })); } catch (e) {}
    if (opts.scroll) {
      const anchor = window.innerWidth < 860 && tabsNav ? tabsNav : chapters[cur].sec;
      const y = anchor.getBoundingClientRect().top + scrollY - headerH() - 12;
      if (scrollY > y || opts.force) { anchor.style.scrollMarginTop = headerH() + 12 + "px"; anchor.scrollIntoView({ behavior: "smooth", block: "start" }); }
    }
    updateBar();
  }
  /* find the chapter that holds an element and open it; returns true if it did anything */
  function reveal(el) {
    if (!tabbed || !el) return false;
    const i = chapters.findIndex(c => c.sec.contains(el));
    if (i < 0) return false;
    if (i !== cur) show(i, { hash: false });
    return true;
  }
  window.qrChapters = { reveal, go: id => { const i = chapters.findIndex(c => c.id === id); if (i >= 0) show(i, { scroll: true, force: true }); } };

  if (tabbed) {
    // in-page links: chapters switch, anything inside a hidden chapter opens it first
    document.addEventListener("click", e => {
      const a = e.target.closest && e.target.closest('a[href^="#"]');
      if (!a) return;
      const id = decodeURIComponent(a.getAttribute("href").slice(1));
      const i = chapters.findIndex(c => c.id === id);
      if (i >= 0) { e.preventDefault(); show(i, { scroll: true, force: true }); return; }
      const el = id && document.getElementById(id);
      if (el && reveal(el) && el.tagName !== "DETAILS") {
        e.preventDefault();
        requestAnimationFrame(() => { el.scrollIntoView({ behavior: "smooth", block: "start" }); history.replaceState(null, "", "#" + id); });
      }
    }, true);
    // the address changed without a reload (typed, or from the terminal)
    addEventListener("hashchange", () => {
      const id = decodeURIComponent(location.hash.slice(1)), i = chapters.findIndex(c => c.id === id), el = id && document.getElementById(id);
      if (i >= 0) show(i, { scroll: true, force: true, hash: false });
      else if (el && reveal(el)) requestAnimationFrame(() => { if (el.tagName === "DETAILS") el.open = true; el.scrollIntoView({ behavior: "smooth", block: "start" }); });
    });
    // first view: the chapter in the address, or the one that contains it, or the first
    const h = decodeURIComponent(location.hash.slice(1));
    const ci = chapters.findIndex(c => c.id === h);
    const target = h && document.getElementById(h);
    if (ci >= 0) {
      // arriving with a chapter in the address: open it, but start at the top so the intro is visible
      show(ci, { hash: false });
      try { history.scrollRestoration = "manual"; } catch (e) {}
      const top = () => qrTop(false);
      top(); requestAnimationFrame(top); setTimeout(top, 80); addEventListener("load", () => setTimeout(top, 0), { once: true });
    }
    else if (target && chapters.some(c => c.sec.contains(target))) {
      reveal(target) || show(0, { hash: false });
      if (target.tagName !== "DETAILS") setTimeout(() => target.scrollIntoView({ block: "start" }), 60);
    }
    else show(0, { hash: false });
  }


  /* ==========================================================
     Tiny animated pixel icons next to chapter headings
     ========================================================== */
  const SPR = {
    bulb: ["..###...", ".#...#..", ".#...#..", ".#...#..", "..#.#...", "..###...", "..###...", "........"],
    wrench: ["......##", ".....#.#", "....###.", "...###..", "..###...", ".###....", "###.....", "##......"],
    layers: ["..####..", ".#....#.", "..####..", ".#....#.", "..####..", ".#....#.", "..####..", "........"],
    sign: ["...#....", ".#####..", ".######.", ".#####..", "...#....", "..####..", "..#####.", "...#...."],
    gear: ["..#..#..", ".######.", "##....##", ".#.##.#.", ".#.##.#.", "##....##", ".######.", "..#..#.."],
    folder: ["###.....", "#..#####", "#......#", "#......#", "#......#", "########", "........", "........"],
    cap: ["...##...", ".######.", "########", ".######.", "..####.#", "..####.#", ".......#", "........"],
    ballot: ["..###...", "..#.#...", "########", "#......#", "#.####.#", "#......#", "########", "........"],
    anarchy: ["..####..", ".#.##.#.", "#..##..#", "#.#..#.#", "#.####.#", "##....##", ".#....#.", "..####.."],
    thought: ["..####..", ".######.", ".######.", "..####..", "........", ".##.....", ".##.....", "#......."],
    copy: ["#####...", "#...#...", "#.#####.", "#.#...#.", "###...#.", "..#...#.", "..#####.", "........"],
    bird: ["........", "#.....#.", "##...##.", ".##.##..", "..###...", "...#....", "........", "........"],
    star: ["...#....", "..###...", "#######.", "..###...", ".##.##..", "#.....#.", "........", "........"],
    mail: ["########", "##....##", "#.#..#.#", "#..##..#", "#......#", "########", "........", "........"],
    user: ["..###...", ".#####..", "..###...", "........", ".#####..", "#######.", "#######.", "........"],
    shield: [".######.", "#......#", "#.....##", "#.#..#.#", "#..##..#", ".#....#.", "..#..#..", "...##..."],
    heart: [".##.##..", "#######.", "#######.", ".#####..", "..###...", "...#....", "........", "........"],
    key: [".###....", "#...#...", "#...####", "#...#.#.", ".###..#.", "........", "........", "........"],
    eye: ["........", "..####..", ".#....#.", "#..##..#", ".#....#.", "..####..", "........", "........"],
    book: ["........", ".######.", "#.....##", "#.###.##", "#.....##", "#.###.##", ".######.", "........"],
    check: ["........", ".......#", "......##", "#....##.", "##..##..", ".####...", "..##....", "........"],
  };
  const MAP = {
    why: ["bulb", "pulse"], tools: ["wrench", "wiggle"], stack: ["layers", "bob"], guides: ["sign", "wiggle"],
    approach: ["gear", "spin"], projects: ["folder", "bob"],
    texts: ["thought", "pulse"], thesis: ["cap", "bob"], "political-science": ["ballot", "bob"], anarchy: ["anarchy", "spin"], philosophy: ["thought", "pulse"],
    ip: ["copy", "blink"], freedom: ["bird", "flap"], reflections: ["star", "twinkle"],
    email: ["mail", "bob"], profiles: ["user", "bob"], verify: ["shield", "pulse"], support: ["heart", "beat"],
    generate: ["key", "wiggle"], strength: ["shield", "pulse"], manager: ["key", "bob"],
    clean: ["star", "twinkle"], what: ["eye", "blink"], why2: ["bulb", "pulse"],
    check: ["check", "pulse"], where: ["eye", "blink"], how: ["gear", "spin"], source: ["eye", "blink"],
    build: ["wrench", "wiggle"], result: ["star", "twinkle"], seen: ["eye", "blink"], limit: ["shield", "pulse"], myths: ["thought", "pulse"],
    quiz: ["thought", "pulse"], toys: ["star", "twinkle"], makers: ["wrench", "wiggle"], logos: ["heart", "beat"], make: ["wrench", "wiggle"], tips: ["bulb", "pulse"], lines: ["thought", "pulse"], radio: ["star", "twinkle"], listening: ["heart", "beat"], studio: ["gear", "spin"], keys: ["key", "wiggle"], lightning: ["star", "twinkle"], privacy: ["eye", "blink"], spend: ["heart", "beat"], mistakes: ["shield", "pulse"], avatars: ["user", "bob"], banners: ["layers", "bob"], copy: ["copy", "blink"], not: ["shield", "pulse"], distros: ["layers", "bob"], exit: ["sign", "wiggle"], bookshelf: ["book", "bob"],
  };
  function sprite(rows) {
    let r = "";
    rows.forEach((row, y) => [...row].forEach((c, x) => { if (c === "#") r += `<rect x="${x}" y="${y}" width="1" height="1"/>`; }));
    return `<svg viewBox="-.5 -.5 9 9" shape-rendering="crispEdges">${r}</svg>`;
  }
  chapters.forEach(c => {
    if (c.el.tagName !== "H2" || c.el.querySelector(".h2ico")) return;
    const m = MAP[c.id] || ["star", "twinkle"];
    const s = document.createElement("span");
    s.className = "h2ico a-" + m[1]; s.setAttribute("aria-hidden", "true");
    s.innerHTML = sprite(SPR[m[0]]);
    c.el.appendChild(s);
  });

  /* ==========================================================
     Full-screen menu (small screens)
     ========================================================== */
  const btn = document.createElement("button");
  btn.type = "button"; btn.className = "menu-btn"; btn.setAttribute("aria-expanded", "false"); btn.setAttribute("aria-controls", "site-menu");
  btn.innerHTML = '<span class="menu-ico" aria-hidden="true"><i></i><i></i><i></i></span><span>Menu</span>';
  header.appendChild(btn);

  const pages = [...navList.querySelectorAll("a")];
  const menu = document.createElement("div");
  menu.id = "site-menu"; menu.className = "menu"; menu.hidden = true;
  menu.setAttribute("role", "dialog"); menu.setAttribute("aria-modal", "true"); menu.setAttribute("aria-label", "Menu");
  menu.innerHTML = `
    <div class="menu-top wrap"><span class="menu-path">~ / menu</span><button type="button" class="menu-close">Close <span aria-hidden="true">✕</span></button></div>
    <div class="menu-body wrap">
      <p class="menu-label">/ Pages</p>
      <ul class="menu-pages">${pages.map((a, i) => `
        <li><a href="${a.getAttribute("href")}"${a.hasAttribute("aria-current") ? ' aria-current="page"' : ""}>
          <span class="menu-n">${String(i).padStart(2, "0")}</span><span class="menu-t">${esc(a.textContent)}</span>${a.hasAttribute("aria-current") ? '<span class="menu-here">you are here</span>' : '<span class="menu-arr" aria-hidden="true">→</span>'}
        </a></li>`).join("")}
      </ul>
      ${chapters.length > 1 ? `<p class="menu-label">/ On this page</p>
      <ul class="menu-chapters">${chapters.map(c => `<li><a href="#${c.id}">${esc(c.text)}</a></li>`).join("")}</ul>` : ""}
      <p class="menu-extra"><a href="#" data-terminal>&gt;_ Terminal</a><a href="contact.html#support">Support</a></p>
    </div>`;
  document.body.appendChild(menu);
  const lock = on => document.documentElement.classList.toggle("nav-lock", on);
  const openMenu = () => { menu.hidden = false; requestAnimationFrame(() => menu.classList.add("on")); btn.setAttribute("aria-expanded", "true"); lock(true); menu.querySelector(".menu-close").focus(); };
  const closeMenu = () => { menu.classList.remove("on"); btn.setAttribute("aria-expanded", "false"); lock(false); setTimeout(() => { if (!menu.classList.contains("on")) menu.hidden = true; }, 300); };
  btn.addEventListener("click", openMenu);
  menu.querySelector(".menu-close").addEventListener("click", closeMenu);
  menu.querySelectorAll(".menu-chapters a").forEach((a, i) => a.addEventListener("click", e => {
    e.preventDefault(); e.stopPropagation(); closeMenu();
    setTimeout(() => { if (tabbed) { show(i); qrTop(true); } else document.getElementById(chapters[i].id).scrollIntoView({ behavior: "smooth" }); }, 200);
  }));
  menu.querySelectorAll("[data-terminal]").forEach(a => a.addEventListener("click", e => { e.preventDefault(); closeMenu(); if (window.qrTerminal) qrTerminal.open(); }));
  menu.querySelectorAll(".menu-pages a, .menu-extra a:not([data-terminal])").forEach(a => a.addEventListener("click", () => setTimeout(closeMenu, 400)));
  document.addEventListener("keydown", e => { if (e.key === "Escape" && menu.classList.contains("on")) closeMenu(); });

  /* ==========================================================
     Floating chapter bar + sheet (small screens)
     ========================================================== */
  function updateBar() {
    if (!bar) return;
    label.textContent = chapters[cur].text;
    count.textContent = `${cur + 1}/${chapters.length}`;
    sheet.querySelectorAll("ol a").forEach((a, k) => a.classList.toggle("on", k === cur));
  }
  if (chapters.length > 1 && !tabbed) {   // only for pages that are not split into tabs
    document.body.classList.add("has-chapters");
    bar = document.createElement("button");
    bar.type = "button"; bar.className = "chap-bar"; bar.setAttribute("aria-expanded", "false"); bar.setAttribute("aria-controls", "chap-sheet");
    bar.innerHTML = `<span class="chap-k">Chapter</span><span class="chap-t"></span><span class="chap-c"></span><span class="chap-ar" aria-hidden="true">▴</span>`;
    label = bar.querySelector(".chap-t"); count = bar.querySelector(".chap-c");
    document.body.appendChild(bar);

    sheet = document.createElement("div");
    sheet.id = "chap-sheet"; sheet.className = "chap-sheet"; sheet.hidden = true;
    sheet.setAttribute("role", "dialog"); sheet.setAttribute("aria-label", "Chapters");
    sheet.innerHTML = `<div class="chap-panel">
        <div class="chap-head"><span>/ On this page</span><button type="button" class="chap-x" aria-label="Close">✕</button></div>
        <ol>${chapters.map((c, i) => `<li><a href="#${c.id}"><span class="menu-n">${pad(i)}</span>${esc(c.text)}</a></li>`).join("")}</ol>
        <button type="button" class="chap-top">↑ Back to top</button>
      </div>`;
    document.body.appendChild(sheet);
    const openSheet = () => { sheet.hidden = false; requestAnimationFrame(() => sheet.classList.add("on")); bar.setAttribute("aria-expanded", "true"); };
    const closeSheet = () => { sheet.classList.remove("on"); bar.setAttribute("aria-expanded", "false"); setTimeout(() => { if (!sheet.classList.contains("on")) sheet.hidden = true; }, 300); };
    bar.addEventListener("click", () => sheet.classList.contains("on") ? closeSheet() : openSheet());
    sheet.addEventListener("click", e => { if (e.target === sheet) closeSheet(); });
    sheet.querySelector(".chap-x").addEventListener("click", closeSheet);
    sheet.querySelector(".chap-top").addEventListener("click", () => { closeSheet(); qrTop(true); });
    sheet.querySelectorAll("ol a").forEach((a, i) => a.addEventListener("click", e => {
      e.preventDefault(); e.stopPropagation(); closeSheet();
      setTimeout(() => tabbed ? show(i, { scroll: true, force: true }) : document.getElementById(chapters[i].id).scrollIntoView({ behavior: "smooth" }), 150);
    }));
    document.addEventListener("keydown", e => { if (e.key === "Escape") closeSheet(); });

    let tick = false;
    const spy = () => {
      tick = false;
      if (!tabbed) {
        let c = 0;
        chapters.forEach((ch, i) => { if (ch.el.getBoundingClientRect().top <= 160) c = i; });
        cur = c;
      }
      updateBar();
      // show the bar once the chapter list at the top has scrolled away
      const ref = tabsNav ? tabsNav.getBoundingClientRect().bottom : 120 - scrollY;
      bar.classList.toggle("show", ref < 0);
    };
    addEventListener("scroll", () => { if (!tick) { tick = true; requestAnimationFrame(spy); } }, { passive: true });
    spy();
  }
})();

/* A fresh visit to a page (not a reload, not back/forward) without a target in the address always starts at the top. */
(function () {
  if (location.hash) return;
  let nav = "navigate";
  try { nav = (performance.getEntriesByType("navigation")[0] || {}).type || "navigate"; } catch (e) {}
  if (nav !== "navigate") return;
  qrTop(false);
  addEventListener("load", () => qrTop(false), { once: true });
})();
