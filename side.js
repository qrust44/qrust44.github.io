/* side.js: on a wide screen, the map turns into a side index for the section you are in.
   It shows only that section, stays in place while you scroll, and marks where you are. */
(() => {
  /* a new page always starts at its top, unless the link asked for a place on it */
  try { if (!location.hash) { history.scrollRestoration = "manual"; scrollTo(0, 0); } } catch (e) {}
  /* a section opens on its overview: the first chapter starts just below the fold */
  const content = document.querySelector(".page > .content");
  /* on a section's own page its chapters sit right under the intro, in the empty space above the fold;
     the index on the side only comes in once you go into a chapter (and leaves again when you're back up here) */
  let menu = null, intro = null;
  const map = document.getElementById("site-map"), here = map && map.querySelector(".qt-cur");
  const art0 = content && content.querySelector(":scope > .sec-art");
  if (art0 && here) {
    const li = here.closest(".qt-li"), ul = li && li.querySelector(":scope > .qt-ul");
    const items = ul ? [...ul.children].map(x => x.querySelector(":scope > .qt-row .qt-a")).filter(Boolean) : [];
    const h2 = content.querySelector("h2");
    let first = h2; while (first && first.parentElement !== content) first = first.parentElement;
    const places = content.querySelector(":scope > .places");
    if (first && places) menu = places;   // the home page: the six sections are its menu
    else if (items.length && first) {
      menu = document.createElement("nav"); menu.className = "ch-menu"; menu.setAttribute("aria-label", "Chapters");
      items.forEach((it, i) => {
        const a = document.createElement("a"); a.href = it.getAttribute("href");
        const n = document.createElement("i"); n.textContent = String(i + 1).padStart(2, "0");
        const b = document.createElement("b"); b.textContent = (it.querySelector(".qt-l") || it).textContent.trim();
        const d = document.createElement("span"); d.textContent = it.title || "";
        a.append(n, b, d); menu.appendChild(a);
      });
      content.insertBefore(menu, first);
    }
    if (menu) {
      // everything before the first chapter becomes one screen: the picture, the title, the intro and the menu
      intro = document.createElement("div"); intro.className = "sec-intro";
      content.insertBefore(intro, content.firstElementChild);
      while (intro.nextElementSibling && intro.nextElementSibling !== first) intro.appendChild(intro.nextElementSibling);
      if (menu.parentElement !== intro) intro.appendChild(menu);
      const wide = matchMedia("(min-width: 1100px)");
      // on a wide screen the side index is away at first, so the intro takes the whole width, the left column too
      const spread = () => {
        art0.dataset.maxh = Math.round(innerHeight * (document.body.dataset.sec === "home" ? .27 : .3));
        if (!wide.matches || !map) { intro.style.removeProperty("--shift"); document.body.classList.remove("intro-wide"); return; }
        const pg = content.parentElement, left = pg.getBoundingClientRect().left + (parseFloat(getComputedStyle(pg).paddingLeft) || 0), c = content.getBoundingClientRect();
        intro.style.setProperty("--shift", Math.max(0, c.left - left) + "px");
        document.body.classList.add("intro-wide");
      };
      spread(); addEventListener("resize", spread);
      if (!location.hash) document.body.classList.add("side-away");
      const io = new IntersectionObserver(es => document.body.classList.toggle("side-away", es[0].isIntersecting && wide.matches), { rootMargin: "-80px 0px 0px 0px" });
      io.observe(menu);
    }
  }
  if (content && content.querySelector(":scope > .sec-art")) {
    const h2 = content.querySelector("h2");
    let first = h2; while (first && first.parentElement !== content) first = first.parentElement;
    if (first && first.previousElementSibling) {
      const cue = first.previousElementSibling;
      const base = parseFloat(getComputedStyle(first).marginTop) || 0;
      const pad = () => {
        first.style.removeProperty("margin-top");
        const end = cue.getBoundingClientRect().bottom + scrollY;
        const want = innerHeight - end + 10;
        first.style.setProperty("margin-top", Math.max(base, want) + "px", "important");
      };
      pad(); addEventListener("resize", pad); addEventListener("qr:i18n", pad);
      if (document.fonts) document.fonts.ready.then(pad);
      addEventListener("load", pad);
    }
  }
  const aside = document.getElementById("site-map");
  const sec = document.body.dataset.sec;
  if (!aside || !sec) return;
  const cur = aside.querySelector(".qt-cur");
  if (!cur) return;
  // the top-level folder this page lives in
  let top = cur.closest(".qt-li");
  while (top && !top.parentElement.classList.contains("qt-root")) top = top.parentElement.closest(".qt-li");
  if (!top) return;
  aside.classList.add("qt-solo"); top.classList.add("qt-this");
  document.body.classList.add("has-side");
  const foot = document.querySelector(".site-footer");
  const guard = () => {
    if (!foot || !matchMedia("(min-width: 1100px)").matches) { aside.style.removeProperty("bottom"); return; }
    aside.style.setProperty("bottom", Math.max(24, innerHeight - foot.getBoundingClientRect().top + 24) + "px", "important");
  };
  addEventListener("scroll", guard, { passive: true }); addEventListener("resize", guard); guard();

  const setOpen = (li, open) => {
    const ul = li.querySelector(":scope > .qt-ul"); if (!ul) return;
    ul.hidden = !open;
    const tw = li.querySelector(":scope > .qt-row .qt-tw[aria-controls]");
    if (tw) { tw.setAttribute("aria-expanded", String(open)); const ar = tw.querySelector(".qt-ar"); if (ar) ar.textContent = open ? "▾" : "▸"; }
  };
  setOpen(top, true);
  for (let li = cur.closest(".qt-li"); li && li !== top; li = li.parentElement.closest(".qt-li")) setOpen(li, true);

  /* where am I: the last heading above the top of the window */
  const file = (location.pathname.split("/").pop() || "index.html");
  const rows = new Map();
  top.querySelectorAll(".qt-a").forEach(a => {
    const [f, id] = (a.getAttribute("href") || "").split("#");
    if (id && f === file) { const el = document.getElementById(id); if (el) rows.set(el, a); }
  });
  if (!rows.size) return;
  const els = [...rows.keys()];
  const nav = aside.querySelector(".qt-nav");
  let last = null, ticking = false;
  function spy() {
    ticking = false;
    if (!matchMedia("(min-width: 1100px)").matches) return;
    let hit = null;
    for (const el of els) {
      if (el.offsetParent === null && !el.closest("details")) continue;
      const box = (el.closest("details:not([open])") || el).getBoundingClientRect();
      if (box.top - 140 <= 0) { if (!hit || box.top >= hit.top) hit = { el, top: box.top }; }
    }
    const a = hit ? rows.get(hit.el) : null;
    if (a === last) return;
    last = a;
    aside.querySelectorAll(".qt-row.qt-here-now").forEach(r => r.classList.remove("qt-here-now"));
    if (!a) return;
    const row = a.closest(".qt-row"); row.classList.add("qt-here-now");
    // open the folder it sits in, and keep it in view inside the index
    for (let li = row.closest(".qt-li").parentElement.closest(".qt-li"); li && li !== top; li = li.parentElement.closest(".qt-li")) setOpen(li, true);
    const r = row.getBoundingClientRect(), n = nav.getBoundingClientRect();
    if (r.top < n.top + 30 || r.bottom > n.bottom - 30) nav.scrollTo({ top: nav.scrollTop + (r.top - n.top) - n.height / 3, behavior: "smooth" });
  }
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(spy); } }, { passive: true });
  addEventListener("resize", spy);
  spy();
})();
