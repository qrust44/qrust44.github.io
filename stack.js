/* My stack: groups that open and close, a search box and a platform filter. */
(function () {
  const list = document.getElementById("stack-list");
  if (!list) return;
  const q = document.getElementById("stack-q"), countEl = document.getElementById("stack-count");
  const chips = [...document.querySelectorAll(".stack-plat button")];
  const groups = [...list.querySelectorAll(".sg")];
  const total = groups.reduce((n, g) => n + g.querySelectorAll(".tools > details").length, 0);
  let plat = "", wasOpen = null;

  function apply() {
    const term = q.value.trim().toLowerCase();
    const filtering = !!(term || plat);
    if (term && !wasOpen) wasOpen = groups.map(g => g.open);          // remember what was open before searching
    let n = 0;
    groups.forEach((g, gi) => {
      const head = g.querySelector("summary").textContent.toLowerCase();
      const rows = [...g.querySelectorAll(".tools > details")];
      let m = 0;
      rows.forEach(r => {
        const okText = !term || head.includes(term) || r.textContent.toLowerCase().includes(term);
        const okPlat = !plat || r.querySelector(".plat").textContent.includes(plat);
        r.hidden = !(okText && okPlat); if (!r.hidden) m++;
      });
      g.hidden = m === 0;
      g.querySelector(".sg-n").textContent = filtering ? `${m}/${rows.length}` : rows.length;
      if (term) g.open = m > 0;
      n += m;
    });
    if (!term && wasOpen) { groups.forEach((g, i) => (g.open = wasOpen[i])); wasOpen = null; }
    countEl.textContent = filtering ? (n ? `${n} of ${total} apps` : "Nothing found. Try another word.") : "";
  }
  q.addEventListener("input", apply);
  q.addEventListener("keydown", e => { if (e.key === "Escape") { q.value = ""; apply(); } });
  chips.forEach(b => b.addEventListener("click", () => {
    plat = b.dataset.plat;
    chips.forEach(c => c.setAttribute("aria-pressed", String(c === b)));
    apply();
  }));
})();

/* Guides: filter by topic. */
(function () {
  const btns = [...document.querySelectorAll(".gfilter button")];
  if (!btns.length) return;
  const guides = [...document.querySelectorAll("details[data-topic]")];
  btns.forEach(b => b.addEventListener("click", () => {
    const t = b.dataset.topic;
    btns.forEach(x => x.setAttribute("aria-pressed", String(x === b)));
    guides.forEach(g => { g.hidden = !!t && g.dataset.topic !== t; });
    document.querySelectorAll(".g-grp").forEach(p => { p.hidden = !!t && p.dataset.grp !== t; });
  }));
})();

/* Guides on paper: "Print all guides" (or only the ones the topic filter shows) and "Print this guide".
   Builds a clean black-on-white sheet just for printing; the page itself stays as it is. */
(function () {
  const all = document.querySelector("[data-print-guides]");
  const guides = [...document.querySelectorAll("details[data-topic]")];
  if (!all || !guides.length) return;
  const label = all.querySelector("span");
  const visible = () => guides.filter(g => !g.hidden);
  const relabel = () => { const n = visible().length; label.textContent = n === guides.length ? "Print all guides" : `Print ${n === 1 ? "this guide" : "these " + n + " guides"}`; };
  document.querySelectorAll(".gfilter button").forEach(b => b.addEventListener("click", () => setTimeout(relabel)));
  relabel();

  function sheet(list) {
    const old = document.getElementById("print-sheet"); if (old) old.remove();
    const s = document.createElement("div"); s.id = "print-sheet";
    const day = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
    s.innerHTML = `<header class="ps-head"><p class="ps-k">qRust44 · ${list.length === 1 ? "Guide" : "Guides"}</p><p class="ps-src">${esc(location.href.split("#")[0])} · printed ${day}</p></header>`;
    list.forEach(g => {
      const art = document.createElement("article"); art.className = "ps-guide";
      const name = g.querySelector(".gt-name"), tag = g.querySelector(".gtag");
      art.innerHTML = `<h2>${esc(name ? name.textContent : g.querySelector("summary").textContent)}</h2>${tag ? `<p class="ps-tag">${esc(tag.textContent)}</p>` : ""}`;
      const body = g.querySelector(".body").cloneNode(true);
      body.querySelectorAll("button, .gp-one, .gp-x, .xbar, script").forEach(x => x.remove());
      art.appendChild(body); s.appendChild(art);
    });
    s.insertAdjacentHTML("beforeend", `<p class="ps-foot">No rights reserved. Copy, print and share freely.</p>`);
    document.body.appendChild(s);
  }
  function print(list) {
    sheet(list);
    document.body.classList.add("print-guides");
    const done = () => { document.body.classList.remove("print-guides"); const s = document.getElementById("print-sheet"); if (s) s.remove(); removeEventListener("afterprint", done); };
    addEventListener("afterprint", done);
    setTimeout(() => { window.print(); }, 30);
  }
  const esc = s => String(s).trim().replace(/&/g, "&amp;").replace(/</g, "&lt;");
  all.addEventListener("click", () => print(visible()));
  // the same guides as a file: PDF, Word, LibreOffice, Markdown, text or HTML
  const asBlocks = list => {
    const cz = document.documentElement.lang === "cs", out = [];
    if (list.length > 1) out.push({ k: "h", lvl: 1, runs: [{ t: cz ? "Návody" : "Guides" }] }, { k: "p", small: true, runs: [{ t: "qRust44 · " + location.href.split("#")[0] }] });
    list.forEach(g => {
      const name = g.querySelector(".gt-name"), tag = g.querySelector(".gtag");
      out.push({ k: "h", lvl: list.length > 1 ? 2 : 1, runs: [{ t: (name ? name.textContent : g.querySelector("summary").textContent).trim() }] });
      if (tag) out.push({ k: "p", small: true, runs: [{ t: tag.textContent.trim() }] });
      QRX.fromDOM(g.querySelector(".body")).forEach(b => { if (b.k === "h" && list.length > 1) b.lvl = 3; out.push(b); });
    });
    return out;
  };
  const slug = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50);
  if (window.QRX) {
    const host = document.createElement("span"); host.className = "gp-dl";
    all.after(host);
    QRX.bar(host, { id: "guides", small: true, print: false, name: () => (visible().length === 1 ? slug(visible()[0].querySelector(".gt-name, summary").textContent) : "qrust44-guides"), title: () => "qRust44", blocks: () => asBlocks(visible()) });
  }
  guides.forEach(g => {
    const host = document.createElement("div"); host.className = "gp-x";
    g.querySelector(".body").appendChild(host);
    if (window.QRX) QRX.bar(host, { id: "guides", small: true, name: () => slug((g.querySelector(".gt-name") || g.querySelector("summary")).textContent), title: () => (g.querySelector(".gt-name") || g.querySelector("summary")).textContent.trim(), blocks: () => asBlocks([g]), print: () => print([g]) });
    else { host.innerHTML = `<button type="button" class="btn small ghost"><i aria-hidden="true">⎙</i> Print this guide</button>`; host.firstChild.addEventListener("click", () => print([g])); }
  });
})();
