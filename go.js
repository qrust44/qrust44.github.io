/* go.js: the address line in the header, right after my name.
   It shows where you are (qRust44 / digital-autonomy / tools / lock / password) and you can type into it
   to go anywhere: full names, short ones, abbreviations, Czech words, typos. A few examples:
     da/btc/monero · da/xmr · xmr · monero · pw · heslo · lab/avatars · bp · pgp · whoami · ..
   Enter goes, Tab completes, the arrows pick, Esc puts back where you are. Press / anywhere to start typing.
   It reads the site map from tree.js (window.QR_SITE), so a new page added there is found here too. */
(function () {
  const brand = document.querySelector(".site-header .brand");
  if (!brand || !window.QR_SITE) return;
  const T = s => (window.qrT ? qrT(s) : s);
  const norm = s => String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/&/g, " ").replace(/['’]/g, "").trim();
  const slug = s => norm(s).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

  /* extra names for things: abbreviations, symbols, Czech, the words people actually type */
  const EXTRA = {
    "~": "home domu doma start uvod index root",
    "digital-autonomy": "da dig digital autonomy autonomie digitalni-autonomie soukromi privacy opensource open-source",
    "why": "linux mac macos windows leave switch why-linux windows-10 windows-11",
    "bitcoin-monero": "btc-xmr btcxmr btcmonero bitcoinmonero bm crypto krypto kryptomeny coins penize money",
    "why-btc": "proc-bitcoin why-bitcoin",
    "custody": "self-custody selfcustody klice keys uschova cold-storage",
    "tax": "dane dan danove taxes casovy-test hodnotovy-test time-test 3-roky",
    "planner": "planovac time-test-planner app aplikace",
    "btc": "bitcoin bitcoiny sats",
    "btc-lightning": "ln lightning bolt blesk",
    "btc-privacy": "btcpriv coinjoin soukromi-btc",
    "monero": "xmr",
    "btc-spend": "spend utracet platit pay",
    "btc-mistakes": "mistakes chyby oops",
    "stack": "apps aplikace software programy appky",
    "guides": "navody howto how-to tutorials",
    "g-start": "start first-steps prvni-kroky",
    "g-backup": "backup zaloha 2fa",
    "g-gpg": "gpg signature podpis",
    "g-aliases": "alias aliasy",
    "g-linux-usb": "usb live",
    "g-tor": "torbrowser",
    "g-syncthing": "sync syncthing",
    "g-calibre": "calibre ebooks knihovna",
    "g-ytdlp": "ytdlp yt-dlp youtube",
    "tools": "nastroje tooly utils",
    "clean": "cleanup uklid",
    "photo-check": "photo foto fotka exif gps",
    "doc-check": "doc docs pdf dokument word",
    "link-cleaner": "link links odkaz odkazy utm",
    "save-media": "download stahnout video youtube mp3 hudba yt-dlp",
    "qr": "qrcode qr-code qr-kod kod wifi-qr",
    "accounts": "account ucty ucet",
    "what-sites-see": "wss fingerprint otisk browser prohlizec",
    "lock": "zamek verify overit",
    "password": "pw pass passwd heslo hesla generator",
    "secret-note": "note secret poznamka tajna-zprava sn",
    "inheritance": "heirs dedictvi zavet will",
    "seed-dice": "dice seed kostka bip39 entropy",
    "checksum": "hash sha sha256 kontrolni-soucet",
    "interactive": "find-your-way",
    "exit-plan": "exit plan ep odchod",
    "google": "what-google-knows wgk google-score co-vi-google",
    "takeout": "google-photos photos fotky",
    "linux-quiz": "quiz kviz distro lq",
    "development": "web wd webdev weby web-dev webovky web-development dev vyvoj",
    "approach": "postup jak-pracuji how-i-work",
    "websites": "projects projekty portfolio work prace-ukazky kvadro weby",
    "extensions": "extension rozsireni doplnek addon add-on plugin hraz focus soustredeni",
    "research": "res rw writing vyzkum psani texty-a-vyzkum",
    "texts": "texty essays clanky co-si-myslim",
    "thesis": "bp bakalarka bakalarska-prace prace",
    "bookshelf": "books knihy police knihovnicka",
    "writing": "texts texty writing essays clanky eseje psani articles",
    "lab": "laborator",
    "makers": "make tvorba generatory",
    "avatar-maker": "avatar am",
    "banner-maker": "banner bm",
    "wallpaper": "tapeta tapety wp",
    "badge-maker": "badge button 88x31 tlacitko",
    "ascii": "ascii-art aa",
    "toys": "hracky",
    "music": "hudba beat radio studio",
    "achievements": "ach trophies uspechy",
    "terminal": "term shell konzole",
    "promptcraft": "prompt ai pc",
    "downloads": "dl stahnout ke-stazeni free",
    "sites": "sites-i-use jellykit cobalt cheat-sheets oblibene favourites",
    "avatars": "avatary pfp profilovky",
    "banners": "bannery headers",
    "logos": "logo loga",
    "contact": "con kontakt kontakty napis write",
    "email": "mail e-mail profiles profily",
    "verify": "pgp gpg key klic nostr-key",
    "support": "donate tip podpora prispet podporit",
    "this-site": "site web-o-webu about-site o-webu",
    "how-its-built": "colophon built jak-je-postaveny tech",
    "changelog": "log zmeny novinky news",
    "mirrors": "mirror zrcadla backup github-pages",
    "download": "zip stahnout-web",
    "source": "src kod zdrojak github git",
  };

  /* flatten the map: every node with its path of slugs, its parents and all its names */
  const nodes = [];
  (function walk(list, parents) {
    for (const n of list) {
      const s = n.s === "~" ? "~" : n.s.replace(/\/$/, "");
      const chain = parents.concat(s === "~" ? [] : [s]);
      const node = { n, s, chain, parents: parents.slice(), path: chain.join("/"), names: new Set(), weak: new Set(), depth: chain.length };
      const add = w => { w = norm(w); if (!w) return; node.names.add(w); node.names.add(w.replace(/-/g, "")); };
      add(s); add(slug(n.l));
      const part = w => { w = norm(w); if (w && !node.names.has(w)) node.weak.add(w); };   // pieces of a name count, but less than the name
      s.split("-").forEach(p => p.length > 2 && !/^(sg|g|btc)$/.test(p) && part(p));         // btc-lightning → lightning, g-backup → backup
      const words = slug(n.l).split("-").filter(w => w.length > 1);
      if (words.length > 1) add(words.map(w => w[0]).join(""));                             // Digital Autonomy → da
      if (words[0] && words[0].length > 3) part(words[0]);
      (EXTRA[s] || "").split(" ").forEach(add);
      node.weak.forEach(w => node.names.has(w) && node.weak.delete(w));
      nodes.push(node);
      if (n.c) walk(n.c, chain);
    }
  })(QR_SITE, []);
  const ABOUT = { n: { l: "About me", h: "index.html#me", d: "Who I am, in one card on the home page." }, s: "whoami", chain: ["whoami"], parents: [], path: "whoami", depth: 1,
    weak: new Set(), names: new Set(["whoami", "about", "aboutme", "about-me", "me", "ja", "omne", "o-mne", "kdo", "kdojsem"]) };
  nodes.push(ABOUT);

  const file = location.pathname.split("/").pop() || "index.html";
  const hrefOf = x => x.n.h;
  const fileOf = x => (x.n.h || "").split("#")[0];
  // where am I: the node for this page (and, once you move around it, the chapter you're in)
  function current() {
    const hash = location.hash;
    return nodes.find(x => hash && x.n.h === file + hash) || nodes.find(x => x.n.h === file) || nodes[0];
  }

  /* how well does one typed word match one node */
  function lev1(a, b) {                       // at most one typo (a letter wrong, missing, extra or swapped)?
    if (Math.abs(a.length - b.length) > 1) return false;
    let i = 0; while (i < a.length && a[i] === b[i]) i++;
    if (i === a.length && i === b.length) return true;
    return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i) ||
      (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
  }
  function sub(q, w) { if (q[0] !== w[0]) return false; let j = 0; for (const c of w) if (c === q[j]) j++; return j === q.length; }
  function word(q, x) {
    let best = 0;
    for (const w of x.names) {
      let s = 0;
      if (w === q) s = 100;
      else if (q.length >= 2 && w.startsWith(q)) s = 72 - Math.min(20, w.length - q.length);
      else if (q.length >= 4 && lev1(q, w)) s = 55;
      else if (q.length >= 3 && w.includes(q)) s = 42;
      else if (q.length >= 3 && sub(q, w)) s = 28;
      if (s > best) best = s;
    }
    for (const w of x.weak) {
      const s = w === q ? 66 : q.length >= 3 && w.startsWith(q) ? 50 : q.length >= 4 && lev1(q, w) ? 40 : 0;
      if (s > best) best = s;
    }
    return best;
  }
  const byPath = new Map(nodes.map(x => [x.path, x]));
  /* a whole typed address: the last part names the place, the parts before it should name its parents */
  function score(segs, x) {
    const last = word(segs[segs.length - 1], x); if (!last) return 0;
    let s = last, k = 0;
    const anc = x.parents.map((_, i) => byPath.get(x.parents.slice(0, i + 1).join("/")));
    for (const q of segs.slice(0, -1)) {
      let hit = 0;
      for (let i = k; i < anc.length; i++) { const v = anc[i] ? word(q, anc[i]) : 0; if (v > hit) { hit = v; k = i + 1; } }
      s += hit ? hit / 3 : -25;
    }
    return s - x.depth * .5 - (x.n.act || x.n.ext ? 2 : 0);
  }
  function find(text) {
    let t = norm(text).replace(/^(cd|go|jdi|open)\s+/, "").replace(/^[~.]?\/+/, "").replace(/\/+$/, "");
    if (!t || t === "~") return [nodes[0]];
    if (t === ".." || t === "../") { const c = current(); const p = nodes.find(y => y.path === c.parents.join("/")) || nodes[0]; return [p]; }
    const segs = t.split(/\/+/).map(q => q.replace(/\s+/g, "-")).filter(Boolean);
    if (segs.length === 1 && /\s/.test(text.trim()) === false && byPath.has(segs[0])) return [byPath.get(segs[0])];
    const exact = byPath.get(segs.join("/"));
    const scored = nodes.map(x => [score(segs, x), x]).filter(([s]) => s > 20).sort((a, b) => b[0] - a[0]);
    const out = scored.map(([, x]) => x);
    if (exact) { out.splice(out.indexOf(exact), 1); out.unshift(exact); }
    return out.slice(0, 7);
  }

  function go(x) {
    if (!x) return;
    const n = x.n;
    if (n.act === "terminal") { const t = document.querySelector("[data-terminal]"); if (t) t.click(); else if (window.qrTerminal) qrTerminal.open(); return; }
    if (n.act === "download") { const t = document.querySelector("[data-download]"); if (t) t.click(); return; }
    if (n.ext) { location.href = n.h; return; }
    const [f, id] = n.h.split("#");
    if (f === file && id) {
      try { history.replaceState(null, "", "#" + id); } catch (e) {}
      if (!(window.qrOpenTarget && qrOpenTarget("#" + id))) {
        if (window.qrChapters && document.body.classList.contains("tabbed")) qrChapters.go(id);
        const el = document.getElementById(id); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
      inp.blur(); show(); return;
    }
    location.href = n.h;
  }

  /* the bar itself */
  const box = document.createElement("div");
  box.className = "go";
  box.innerHTML = '<span class="go-sl" aria-hidden="true">/</span><input type="text" spellcheck="false" autocomplete="off" autocapitalize="off" enterkeyhint="go" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="go-list"><ul class="go-list" id="go-list" role="listbox" hidden></ul>';
  brand.after(box);
  const inp = box.querySelector("input"), list = box.querySelector("ul");
  inp.setAttribute("aria-label", T("Go to a page: type its name or a short form"));
  let res = [], sel = 0;
  function show() {
    const c = current();
    inp.value = c === nodes[0] ? "" : c.path;
    inp.placeholder = T("where to?");
    fit();
  }
  function fit() { inp.style.width = "calc(" + (Math.min(Math.max((inp.value || inp.placeholder).length, 7), 46) + 1) + "ch + 20px)"; }
  const shortPath = p => { if (!p) return "~"; const a = p.split("/"); return a.length > 2 ? "…/" + a.slice(-2).join("/") : p; };
  function render() {
    list.innerHTML = res.length ? res.map((x, i) => `<li role="option" id="go-o${i}" aria-selected="${i === sel}" data-i="${i}"><b>${esc(T(x.n.l))}</b><span>${esc(shortPath(x.path))}</span>${x.n.d ? `<small>${esc(T(x.n.d))}</small>` : ""}</li>`).join("")
      : `<li class="go-none">${esc(T("* But nobody came. Try a shorter word, or open the map."))}</li>`;
    list.hidden = false; inp.setAttribute("aria-expanded", "true");
    if (res.length) inp.setAttribute("aria-activedescendant", "go-o" + sel); else inp.removeAttribute("aria-activedescendant");
  }
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  /* A few cheat codes, for whoever knows where they come from. Nothing here is announced anywhere. */
  const CS = () => document.documentElement.lang === "cs";
  const say = (en, cs) => window.qrToast && qrToast(CS() ? cs : en);
  const CHEATS = {
    "iddqd": () => { say("<b>Degreelessness mode on.</b>", "<b>Režim nesmrtelnosti zapnut.</b>"); document.documentElement.classList.add("god"); setTimeout(() => document.documentElement.classList.remove("god"), 2600); },
    "idkfa": () => say("<b>Very happy ammo added.</b>", "<b>Přidána velmi šťastná munice.</b>"),
    "the cake is a lie": () => say("<b>The cake is a lie.</b> But the tools here are real.", "<b>Dort je lež.</b> Nástroje tady jsou ale skutečné."),
    "monolith": () => { dispatchEvent(new CustomEvent("qr:scene", { detail: "monolith" })); say("<b>My God, it's full of stars.</b>", "<b>Můj bože, je to plné hvězd.</b>"); document.querySelector(".px-end")?.scrollIntoView({ behavior: "smooth", block: "center" }); },
    "starman": () => { dispatchEvent(new CustomEvent("qr:scene", { detail: "starman" })); say("<b>There's a starman waiting in the sky.</b>", "<b>Na nebi čeká hvězdný muž.</b>"); document.querySelector(".px-end")?.scrollIntoView({ behavior: "smooth", block: "center" }); },
    "box box": () => { const l = document.querySelector(".site-footer .lap"); if (l) { l.classList.add("purple"); l.scrollIntoView({ behavior: "smooth", block: "center" }); } say("<b>Box, box.</b> Fastest lap.", "<b>Box, box.</b> Nejrychlejší kolo."); },
    "onion": () => say('<b>Ogres are like onions. They have layers.</b> So does Tor. <a href="digital-autonomy.html#g-tor">Try it</a>', '<b>Zlobři jsou jako cibule. Mají vrstvy.</b> Tor taky. <a href="digital-autonomy.html#g-tor">Vyzkoušej ho</a>'),
    "trust no one": () => say('<b>Trust no one.</b> Check instead: <a href="checksum.html">checksums</a>, <a href="contact.html#verify">my key</a>.', '<b>Nevěř nikomu.</b> Radši ověřuj: <a href="checksum.html">kontrolní součty</a>, <a href="contact.html#verify">můj klíč</a>.'),
    "snake": () => { say("<b>!</b>", "<b>!</b>"); document.documentElement.classList.add("alert"); setTimeout(() => document.documentElement.classList.remove("alert"), 1400); },
  };
  CHEATS["iddqd!"] = CHEATS["iddqd"]; CHEATS["cake"] = CHEATS["the cake is a lie"]; CHEATS["2001"] = CHEATS["monolith"]; CHEATS["boxbox"] = CHEATS["box box"]; CHEATS["shrek"] = CHEATS["onion"];
  function cheat(v) {
    const f = CHEATS[norm(v).replace(/^[~./]+/, "").replace(/\s+/g, " ")]; if (!f) return false;
    f(); if (window.qrAch) qrAch.unlock("cheat"); return true;
  }
  function close() { list.hidden = true; inp.setAttribute("aria-expanded", "false"); inp.removeAttribute("aria-activedescendant"); }
  inp.addEventListener("focus", () => { box.classList.add("open"); const c = current(); if (c !== nodes[0]) inp.value = c.path; inp.select(); fit(); });
  inp.addEventListener("blur", () => setTimeout(() => { if (document.activeElement !== inp) { box.classList.remove("open"); close(); show(); } }, 150));
  inp.addEventListener("input", () => { fit(); sel = 0; res = inp.value.trim() ? find(inp.value) : []; if (inp.value.trim()) render(); else close(); });
  inp.addEventListener("keydown", e => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { if (!res.length) return; e.preventDefault(); sel = (sel + (e.key === "ArrowDown" ? 1 : -1) + res.length) % res.length; render(); }
    else if (e.key === "Tab" && !list.hidden && res.length) { e.preventDefault(); inp.value = res[sel].path || ""; fit(); res = find(inp.value); sel = 0; render(); }
    else if (e.key === "Enter" && cheat(inp.value)) { e.preventDefault(); inp.value = ""; close(); show(); inp.blur(); }
    else if (e.key === "Enter") { e.preventDefault(); const r = inp.value.trim() ? (res.length ? res : find(inp.value)) : [nodes[0]]; if (r.length) go(r[sel] || r[0]); else render(); }
    else if (e.key === "Escape") { e.preventDefault(); close(); show(); inp.blur(); }
  });
  list.addEventListener("mousedown", e => { const li = e.target.closest("li[data-i]"); if (li) { e.preventDefault(); go(res[+li.dataset.i]); } });
  document.addEventListener("keydown", e => {
    if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target; if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    if (document.documentElement.classList.contains("term-open")) return;
    e.preventDefault(); inp.focus();
  });
  addEventListener("hashchange", () => { if (document.activeElement !== inp) show(); });
  addEventListener("qr:i18n", () => { inp.setAttribute("aria-label", T("Go to a page: type its name or a short form")); show(); });
  show();
  window.qrGo = { find, go, nodes };   // handy for testing in the console
})();
