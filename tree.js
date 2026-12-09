/* The site map: one file tree, on every page.
   On wide screens it sits on the left; on phones it slides in from the "Map" button.
   Folders are sections (they open on click), pages open in place, and the parts of
   the page you are on are listed under it. Nothing here is stored except a per-browser
   note that you have seen the first-visit hint. */
(function () {
  /* ---------- the whole site, in one place ---------- */
  // label, slug (shown faintly, like a file name), href, description, children, section
  const T = (l, s, h, d, c, sec) => ({ l, s, h, d, c, sec });
  const X = (n, extra) => Object.assign(n, extra);
  const SITE = [
    T("Home", "~", "index.html", "Start here: who I am and what this site is.", [
      T("Who I am", "me", "index.html#me", "Freedom, Linux, my own keys, and too many games."),
      T("Most useful", "useful", "index.html#useful", "The most useful tools and pages."),
      T("What's new", "new", "index.html#new", "The latest changes on the site."),
    ], "home"),
    T("Digital Autonomy", "digital-autonomy/", "digital-autonomy.html", "Open source, privacy and owning my data.", [
      T("Why leave Windows", "why", "digital-autonomy.html#why", "Why Windows got harder to live with, and what Linux or a Mac give you instead."),
      T("My stack", "stack/", "digital-autonomy.html#stack", "Every app I actually use, grouped and searchable.", [
        ["Operating systems", "sg-os", "▣"], ["Browsers", "sg-browsers", "◎"], ["Communication", "sg-comms", "✉"], ["Privacy & security", "sg-security", "⛨"],
        ["Bitcoin & money", "bitcoin", "₿"], ["Phone", "sg-phone", "☎"], ["Notes, office & books", "sg-work", "✎"], ["Images & code", "sg-create", "‹›"],
        ["Files & sharing", "sg-files", "⇄"], ["Music & podcasts", "sg-music", "♪"], ["Video", "sg-video", "▶"], ["Games", "sg-games", "♠"],
      ].map(([l, id, ic]) => X(T(l, id, "digital-autonomy.html#" + id, ""), { ic, kd: id }))),
      T("Guides", "guides/", "digital-autonomy.html#guides", "Short how-tos: backups, signatures, iPhone, Linux, a home server, music.", [
        ["Three first steps", "g-start", "start"], ["Back up passwords and 2FA", "g-backup", "keys"], ["Check a signature", "g-gpg", "keys"], ["A Nostr key", "g-nostrkey", "keys"], ["Email aliases", "g-aliases", "keys"],
        ["iPhone privacy settings", "g-iphone", "phone"], ["Signal settings", "g-signal", "phone"], ["Try Linux from a USB stick", "g-linux-usb", "system"], ["Tor Browser", "g-tor", "system"], ["Wine on Mac and Linux", "g-wine", "system"], ["Your own home server", "g-homeserver", "system"],
        ["Sync without the cloud", "g-syncthing", "files"], ["E-book library", "g-calibre", "books"], ["FLAC and ALAC", "g-flac", "audio"], ["Music from YouTube", "g-ytdlp", "audio"], ["[untitled]", "g-stream", "audio"],
      ].map(([l, id, tp]) => X(T(l, id, "digital-autonomy.html#" + id, ""), { tp }))),
      T("Tools", "tools/", "digital-autonomy.html#tools", "Little tools I made. They all run in your browser.", [
        T("Clean up what you share", "clean/", "digital-autonomy.html#clean", "See what a photo, document or link says about you.", [
          T("Photo check", "photo-check", "photo-check.html", "See what your photos give away, like where you took them."),
          T("Document check", "doc-check", "doc-check.html", "See what your documents give away, and get a clean copy."),
          T("Link cleaner", "link-cleaner", "link-cleaner.html", "Removes tracking tags from links before you share them."),
          T("QR code maker", "qr", "qr.html", "A QR code for a link, Wi-Fi, Bitcoin, Monero or a contact. Nothing hidden inside."),
          T("Account cleanup", "accounts", "accounts.html", "Find forgotten accounts and close the ones you don't need."),
          T("What sites see", "what-sites-see", "what-sites-see.html", "What your browser tells every website, and how to hide it."),
        ]),
        T("Lock and verify", "lock/", "digital-autonomy.html#lock", "Strong secrets, private messages, files you can trust.", [
          T("Password generator", "password", "password.html", "Strong passphrases from random words."),
          T("Secret note", "secret-note", "secret-note.html", "Lock a message or a file with a passphrase."),
          T("Checksum checker", "checksum", "checksum.html", "Checks that a download is really the file its makers put out."),
        ]),
        T("Find your way", "interactive/", "digital-autonomy.html#interactive", "A plan, a check and a quiz.", [
          T("Exit plan", "exit-plan", "exit-plan.html", "A step-by-step checklist for leaving Windows and the apps that track you."),
          T("What Google knows", "google", "google.html", "Tick the Google things you use and see how much it knows."),
          T("Google Photos, fixed", "takeout", "takeout.html", "Puts the dates back into photos from Google Takeout."),
          T("Which Linux?", "linux-quiz", "linux-quiz.html", "A quiz that picks a Linux distribution for you."),
        ]),
        T("Keep your own copy", "copy/", "digital-autonomy.html#copy", "Save what you watch and listen to.", [
          T("Save video & audio", "save-media", "save-media.html", "Makes the exact yt-dlp command to save a video, or just the sound."),
        ]),
      ]),
    ], "da"),
    T("Development", "development/", "web-development.html", "Websites made to your brief, a phone app and browser extensions. I design and test, AI writes the code.", [
      T("Approach", "approach", "web-development.html#approach", "How I work: what it's for first, then the design, the code and a lot of testing."),
      T("Websites", "websites", "web-development.html#websites", "Sites I've made: a before / after redesign."),
      T("Apps", "apps", "web-development.html#apps", "Sousto, a calorie tracker for your phone with meal ideas. No account."),
      T("Browser extensions", "extensions", "web-development.html#extensions", "Hraz, a dam against distracting sites, for Chrome and Firefox."),
    ], "web"),
    T("Bitcoin & Monero", "bitcoin-monero/", "bitcoin-monero.html", "Why Bitcoin and Monero, how to keep your own coins, and Czech tax rules.", [
      T("Why Bitcoin and Monero", "why-btc", "bitcoin-monero.html#why", "Money nobody can print or freeze, and money nobody can watch."),
      T("Self-custody", "custody/", "bitcoin-monero.html#custody", "Not your keys, not your coins: how to keep them yourself.", [
        T("Your own keys", "btc-keys", "bitcoin-monero.html#btc-keys", "Exchange, hardware wallet, seed, passphrase, test, step by step."),
        T("Monero wallet", "monero", "bitcoin-monero.html#monero", "Private by default, and how to start."),
        T("Lightning", "btc-lightning", "bitcoin-monero.html#btc-lightning", "Fast, cheap everyday payments."),
        T("Privacy", "btc-privacy", "bitcoin-monero.html#btc-privacy", "Bitcoin is public. How to be careful."),
        T("Spend it", "btc-spend", "bitcoin-monero.html#btc-spend", "Living on it a bit."),
        T("Mistakes to avoid", "btc-mistakes", "bitcoin-monero.html#btc-mistakes", "How people lose their coins."),
      ]),
      T("Czech tax rules", "tax", "bitcoin-monero.html#tax", "The time test and the value test, as of November 2026."),
      T("Tools", "tools/", "bitcoin-monero.html#tools", "Tools for your own coins.", [
        T("Time-test planner", "planner", "planner.html", "Which of your coins are tax-free, and when."),
        T("A letter for my heirs", "inheritance", "inheritance.html", "So your family can get to your coins if something happens to you."),
        T("Seed from dice", "seed-dice", "seed-dice.html", "How recovery words come from dice rolls. For learning."),
      ]),
    ], "btc"),
    T("Research & Writing", "research/", "research.html", "Practical guides, books, and my bachelor's thesis on the way.", [
      T("Texts", "texts/", "research.html#texts", "Guides and longer pieces, and my thesis.", [
        X(T("Fialova vláda", "fialova-vlada", "fialova-vlada.html", "Fialova vláda 2021–2025: kritika z pohledu svobody. In Czech."), { lang: "cs" }),
        X(T("Silniční kontrola", "silnicni-kontrola", "silnicni-kontrola.html", "Jak jednat s policií při silniční kontrole. In Czech."), { lang: "cs" }),
        T("Thesis", "thesis/", "research.html#thesis", "Animal rights without a state. Coming in June 2027.", [
          X(T("Rough draft", "bakalarka-navrh", "bakalarka-navrh.html", "The structure of the thesis, in Czech."), { lang: "cs" }),
        ]),
      ]),
      T("Bookshelf", "bookshelf", "research.html#bookshelf", "Books I've read and keep coming back to."),
    ], "res"),
    T("Lab", "lab/", "lab.html", "Makers, toys, free downloads and sites I use.", [
      T("Makers", "makers/", "lab.html#makers", "Make a study prompt, an avatar, a banner, a wallpaper, a button or ASCII art.", [
        T("PromptCraft", "promptcraft", "promptcraft.html", "Turns your notes into a good study prompt for any AI."),
        T("Avatar maker", "avatar-maker", "avatar-maker.html", "My 16-pixel cat with your colours, spots and background."),
        T("Banner maker", "banner-maker", "banner-maker.html", "A header for X, Nostr or YouTube, with your own text."),
        T("Wallpaper maker", "wallpaper", "wallpaper.html", "A pixel wallpaper for your phone or computer, or a lock + home screen pair."),
        T("Badge maker", "badge-maker", "badge-maker.html", "The classic 88 × 31 website button."),
        T("ASCII art", "ascii", "ascii.html", "Turns any picture into text."),
      ]),
      T("Toys", "toys/", "lab.html#toys", "Little things that are just fun.", [
        T("Music", "music", "music.html", "Make your own 8-bit beat, or let the radio play."),
        T("Game of Life", "life", "life.html", "Four rules, nobody in charge, and order shows up on its own."),
        X(T("Achievements", "achievements", "achievements.html", "Little things to find on this site. Some are secret.")),
        X(T("Terminal", "terminal", "#", "Walk the site like a file system. Type help to start."), { act: "terminal" }),
      ]),
      T("Free downloads", "downloads/", "lab.html#downloads", "My avatars, landscapes, banners and logos, free to use.", [
        T("Avatars", "avatars", "lab.html#avatars", "45 profile pictures: the cross with the eye, and the old cat."),
        T("Landscapes", "landscapes", "lab.html#landscapes", "The eight places at dusk and at night, still and animated."),
        T("Banners", "banners", "lab.html#banners", "31 headers for X, Nostr and YouTube."),
        T("Logos", "logos", "lab.html#logos", "Peace, love, anarchy, on black or see-through."),
      ]),
      T("Sites I use", "sites", "lab.html#sites", "Other people's sites I keep going back to: Jellykit, cobalt and Cheat Sheets."),
    ], "lab"),
    T("Contact", "contact/", "contact.html", "How to reach me, check it's me, or send a tip.", [
      T("Email & profiles", "email", "contact.html#email", "Email, X, Mastodon and Nostr."),
      T("Verify it's me", "verify", "contact.html#verify", "My PGP key and Nostr key."),
      T("Support", "support", "contact.html#support", "Bitcoin, Lightning, Monero or a card.", [
        T("Link to me", "link-me", "contact.html#link-me", "My 88×31 button for your website."),
      ]),
    ], "con"),
    T("This site", "this-site/", "site.html", "How the site is built, what changed, and how to keep a copy.", [
      X(T("How it's built", "how-its-built", "colophon.html", "What this site is made of, and what it doesn't do.")),
      X(T("Changelog", "changelog", "changelog.html", "What changed, newest first.")),
      X(T("Mirrors", "mirrors", "mirrors.html", "Where this site lives, and how to keep a copy in case it goes down.")),
      T("Glossary", "glossary", "glossary.html", "The words used on this site, one line each."),
      X(T("Download this site", "download", "#", "The whole site as one file. Copy it, host it, change it."), { act: "download" }),
      X(T("Source code", "source", "https://github.com/qrust44/qrust44.github.io", "Every line of this site, public."), { ext: true }),
    ], "site"),
  ];
  /* tool groups: every tool in a group gets the group's mark, in its colour (the colours are in mono.css, next to the guide topics) */
  const KIND = { "digital-autonomy/tools/clean/": ["✧", "tl-clean"], "digital-autonomy/tools/lock/": ["◆", "tl-lock"], "digital-autonomy/tools/interactive/": ["⚑", "tl-find"], "digital-autonomy/tools/copy/": ["↓", "tl-copy"], "bitcoin-monero/tools/": ["₿", "tl-coins"], "lab/makers/": ["✎", "tl-make"], "lab/toys/": ["✦", "tl-toys"] };
  // single lines that get their own mark: the chapters of self-custody, and the kinds of free downloads
  const ITEM = { "btc-keys": ["◆", "ck-keys"], monero: ["ɱ", "ck-xmr"], "btc-lightning": ["ϟ", "ck-ln"], "btc-privacy": ["◐", "ck-priv"], "btc-spend": ["¤", "ck-spend"], "btc-mistakes": ["✕", "ck-oops"],
    avatars: ["☺", "dl-av"], landscapes: ["▲", "dl-land"], banners: ["▬", "dl-ban"], logos: ["✶", "dl-logo"] };
  (function mark(list, path) {
    for (const n of list) {
      const p = path + n.s, kind = KIND[p];
      if (ITEM[n.s] && !n.c) Object.assign(n, { ic: ITEM[n.s][0], kd: ITEM[n.s][1] });
      if (kind && n.c) { Object.assign(n, { ic: kind[0], kd: kind[1] }); n.c.forEach(k => { if (!k.c) Object.assign(k, { ic: kind[0], kd: kind[1] }); }); }
      if (n.c) mark(n.c, n.s.endsWith("/") ? p : path);
    }
  })(SITE, "");
  // extra words for "Find a page…", so people can search for what they want, not for my labels
  const KW = {
    "stack": "apps software programs linux mac iphone android browser brave tor vpn signal email proton tuta calendar nostr mastodon bitcoin wallet monero lightning music flac video games passwords",
    "guides": "how to tutorial help backup 2fa recovery codes export gpg gnupg signature verify iphone ios privacy settings tracking usb live boot rufus etcher syncthing calibre ebook wine windows programs nostr key flac alac youtube download music yt-dlp server raspberry pi home nextcloud navidrome immich drive self-hosted",
    "tools/": "tool privacy password photo pdf word document link tracking checksum iso encrypt quiz",
    "password": "password passphrase generator strong secure",
    "link-cleaner": "link url tracking utm share clean",
    "fialova-vlada": "fiala vlada politika dane svoboda kritika libertarian volny trh 2021 2025",
    "silnicni-kontrola": "policie police kontrola silnicni auto ridic pokuta prestupek spravni rizeni",
    "bakalarka-navrh": "bakalarka thesis animal rights zvirata prava rothbard libertarian",
    "save-media": "download video audio youtube yt-dlp mp3 music save instagram twitter x tiktok",
    "doc-check": "pdf word excel docx metadata author document",
    "photo-check": "photo picture image gps location exif metadata",
    "promptcraft": "ai chatgpt claude study prompt school university",
    "checksum": "checksum hash sha256 iso download verify",
    "accounts": "accounts delete close account cleanup footprint email alias",
    "planner": "planner time test tax czech dane danovy casovy test bitcoin monero sell sale exempt",
    "inheritance": "inheritance heirs bitcoin monero death family letter seed backup",
    "takeout": "google takeout photos dates exif json fix",
    "secret-note": "encrypt message secret password note",
    "exit-plan": "windows google big tech leave switch checklist",
    "google": "google gmail chrome android youtube privacy score data",
    "what-sites-see": "fingerprint tracking browser privacy",
    "linux-quiz": "linux distro distribution quiz which ubuntu fedora",
    "projects": "portfolio website redesign client",
    "approach": "website build client hire",
    "bitcoin-monero": "monero xmr private payments bitcoin btc wallet trezor sparrow lightning phoenix zeus monero coinjoin self-custody keys seed",
    "texts": "anarchy anarchism ancap freedom state property animal rights ethics vegetarian political science philosophy essay libertarian",
    "thesis": "thesis bachelor animal rights non-aggression principle nap rothbard ancap",
    "bookshelf": "books reading rothbard bastiat orwell",
    "email": "email mail x twitter mastodon nostr social",
    "verify": "pgp gpg key signature nostr npub",
    "support": "donate tip bitcoin lightning monero buy me a coffee bmc liberapay card stripe",
    "mirrors": "mirror backup github copy",
    "terminal": "terminal command line shell cli game",
    "avatar-maker": "avatar profile picture pfp cat make create pixel draw editor",
    "banner-maker": "banner header twitter x youtube nostr make create cover",
    "wallpaper": "wallpaper background phone desktop lock screen 4k",
    "achievements": "achievements badges trophies secrets game unlock",
    "badge-maker": "badge button 88x31 web retro link make",
    "ascii": "ascii art text picture image convert",
    "music": "music song chiptune 8-bit radio sound play",
    "logos": "logo peace love anarchy png",
    "avatars": "avatar profile picture pfp cat download free",
    "banners": "banner header background x twitter youtube nostr download free",
    "download": "zip offline copy",
    "source": "code git github",
    "how-its-built": "colophon html css javascript cookies tracking fonts",
    "changelog": "news updates changes new",
  };

  /* ---------- where are we ---------- */
  const file = (location.pathname.split("/").pop() || "index.html").toLowerCase();
  window.QR_SITE = SITE; window.QR_KW = KW;   // shared with the address line in the header (go.js)
  const here = n => !n.act && !n.ext && n.h && n.h !== "#" && n.h.split("#")[0] === file;
  const sameChapter = (n, id) => n.h && n.h.includes("#") && here(n) && n.h.split("#")[1] === id;
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  // the chapters of the page you're on, from its own table of contents (for pages the map doesn't list in detail)
  // the sections of the page you're on, shown under it in the map
  const tocLinks = [...document.querySelectorAll("main .content > h2[id]")].map(h => ({ l: h.firstChild ? h.firstChild.textContent.trim() : h.textContent.trim(), s: h.id, h: file + "#" + h.id, d: "" }));

  /* a small mark in front of a line, only where it tells lines apart: the topic of a guide (in its colour,
     the same as on the page) or the kind of apps in a stack group */
  const TOPIC = { start: ["★", "Start here"], keys: ["◆", "Keys"], phone: ["☎", "Phone"], system: ["⚙", "System"], files: ["⇄", "Files"], books: ["▤", "Books"], audio: ["♪", "Music & audio"] };
  function kindIcon(n, kids, top) {
    if (top || (kids && !n.kd)) return "";
    if (n.tp && TOPIC[n.tp]) return `<i class="qt-k gt-${n.tp}" data-topic="${n.tp}" title="${TOPIC[n.tp][1]}" aria-hidden="true">${TOPIC[n.tp][0]}</i>`;
    if (n.ic) return `<i class="qt-k"${n.kd ? ` data-kd="${n.kd}"` : ""} aria-hidden="true">${n.ic}</i>`;
    return "";
  }

  /* ---------- build: drawn like the output of the `tree` command ---------- */
  let uid = 0, nDirs = 0, nFiles = 0, prevTp = null;
  // guides: the lines on the left that show which folder a line belongs to ("│   " or "    " per level)
  function node(n, sec, guides, last) {
    sec = n.sec || sec;
    const kids = n.c || (here(n) && !n.h.includes("#") && n !== SITE[0] && tocLinks.length > 1 ? tocLinks : null);
    const isChapter = n.h && n.h.includes("#");
    const id = "qt" + (++uid);
    if (guides !== null) { if (kids) nDirs++; else nFiles++; }
    const li = document.createElement("li");
    li.className = "qt-li" + (sec ? " sec-" + sec : "") + (kids ? " qt-has" : "") + (isChapter ? " qt-hash" : "");
    if (n.tp && prevTp && n.tp !== prevTp) li.classList.add("qt-newtp");
    prevTp = n.tp || null;
    const cur = here(n) && !isChapter && !(n.c && containsHere(n));
    const open = kids && (cur || containsHere(n));
    const top = guides === null;   // the sections at the top level have no branch lines
    // the branch lines, one cell per level: | (more below), blank, ├── or └──; drawn with CSS so they join on every font
    const cells = top ? "" : guides + (last ? "L" : "T");
    const pre = [...cells].map(c => `<i class="g g-${c}"></i>`).join("");
    const href = n.act === "terminal" ? 'href="#" data-terminal' : n.act === "download" ? 'href="#" data-download' : n.ext ? `href="${n.h}" rel="noopener" data-source` : `href="${n.h}"`;
    li.innerHTML =
      `<div class="qt-row${cur ? " qt-cur" : ""}" data-k="${esc(KW[n.s] || "")}">` +
        (kids
          ? `<button type="button" class="qt-tw" aria-expanded="${open}" aria-controls="${id}" aria-label="${open ? "Close" : "Open"} ${esc(n.l)}"><span class="qt-pre" aria-hidden="true">${pre}</span><span class="qt-ar" aria-hidden="true">${open ? "▾" : "▸"}</span></button>`
          : `<span class="qt-tw qt-tw-0" aria-hidden="true"><span class="qt-pre">${pre}</span><span class="qt-ar">${top ? "" : " "}</span></span>`) +
        `<a class="qt-a" ${href}${n.d ? ` title="${esc(n.d)}"` : ""}${cur ? ' aria-current="page"' : ""}>${kindIcon(n, kids, top)}<span class="qt-l">${esc(n.l)}</span>${n.lang ? `<span class="lang-badge" data-l="${n.lang}">${n.lang === "cs" ? "CZ" : "EN"}</span>` : ""}${n.ext ? '<span class="qt-x" aria-hidden="true">↗</span>' : ""}` +
        (cur ? `<span class="qt-here">← here</span>` : "") + `</a>` +
      `</div>`;
    if (kids) {
      const ul = document.createElement("ul");
      ul.className = "qt-ul"; ul.id = id; ul.hidden = !open;
      const g = top ? "" : guides + (last ? "S" : "V");
      kids.forEach((k, i) => ul.appendChild(node(k, sec, g, i === kids.length - 1)));
      li.appendChild(ul);
    }
    li._n = n;
    return li;
  }
  function containsHere(n) { return (n.c || []).some(k => (here(k) && !(k.h || "").includes("#")) || containsHere(k)); }

  const aside = document.createElement("aside");
  aside.className = "qt"; aside.id = "site-map"; aside.setAttribute("aria-label", "Site map");
  aside.innerHTML = `
    <div class="qt-top">
      <p class="qt-cmd">Map</p>
      <button type="button" class="qt-close" aria-label="Close the map">✕</button>
    </div>
    <label class="qt-find"><span class="sr-only">Find a page</span><input type="search" placeholder="Find a page…" autocomplete="off" spellcheck="false"></label>
    <nav class="qt-nav" aria-label="All pages"><ul class="qt-ul qt-root"></ul>
      <p class="qt-none" hidden>Nothing found. Try another word, or open the <a href="#" data-terminal>terminal</a> and type <code>help</code>.</p>
      <p class="qt-sum"></p>
    </nav>`;
  const root = aside.querySelector(".qt-root");
  // Home is the first line (the folder `tree` was run in); the sections hang under it
  SITE.forEach((n, i) => root.appendChild(node(n, null, i ? "" : null, i === SITE.length - 1)));
  aside.querySelector(".qt-sum").textContent = `${nFiles} pages and places`;
  document.body.appendChild(aside);
  document.body.classList.add("has-map");

  /* ---------- open / close folders ---------- */
  aside.addEventListener("click", e => {
    const tw = e.target.closest(".qt-tw[aria-controls]");
    if (!tw) return;
    e.preventDefault();
    const ul = tw.closest(".qt-li").querySelector(":scope > .qt-ul"); if (!ul) return;
    const open = ul.hidden;
    ul.hidden = !open; tw.setAttribute("aria-expanded", String(open));
    tw.querySelector(".qt-ar").textContent = open ? "▾" : "▸";
  });

  /* ---------- the current chapter, kept in sync with the page ---------- */
  function markChapter(id) {
    aside.querySelectorAll(".qt-row.qt-chap").forEach(r => r.classList.remove("qt-chap"));
    if (!id) return;
    aside.querySelectorAll(".qt-a").forEach(a => {
      const h = a.getAttribute("href") || "";
      if (h.split("#")[0] === file && h.split("#")[1] === id) a.parentNode.classList.add("qt-chap");
    });
  }
  addEventListener("qr:chapter", e => markChapter(e.detail));
  addEventListener("hashchange", () => markChapter(location.hash.slice(1)));
  markChapter(location.hash.slice(1) || (document.querySelector(".chap:not([hidden])") || {}).dataset?.chap);
  // links in the map that point into this same page: stay here, just switch chapter
  aside.addEventListener("click", e => {
    const a = e.target.closest(".qt-a"); if (!a) return;
    const h = a.getAttribute("href") || "";
    if (h.split("#")[0] === file && h.includes("#")) {
      e.preventDefault();
      const id = h.split("#")[1];
      if (window.qrOpenTarget && qrOpenTarget("#" + id)) { /* a stack group or guide: opened and scrolled to */ }
      else if (window.qrChapters && document.body.classList.contains("tabbed")) qrChapters.go(id);
      else { const t = document.getElementById(id); if (t) { window.scrollTo({ top: t.getBoundingClientRect().top + scrollY - 80, behavior: "smooth" }); try { history.replaceState(null, "", "#" + id); } catch (e) {} } }
      markChapter(id); close();
    }
  });

  const curRow = aside.querySelector(".qt-cur");

  /* ---------- find a page ---------- */
  const q = aside.querySelector(".qt-find input"), none = aside.querySelector(".qt-none");
  const allLi = [...aside.querySelectorAll(".qt-root .qt-li")];
  const memo = new Map();
  q.addEventListener("input", () => {
    const v = q.value.trim().toLowerCase();
    if (!v) {
      allLi.forEach(li => { li.hidden = false; });
      memo.forEach((was, ul) => { ul.hidden = was; }); memo.clear();
      none.hidden = true; aside.classList.remove("qt-searching"); return;
    }
    aside.classList.add("qt-searching");
    let any = false;
    allLi.forEach(li => {
      const row = li.querySelector(".qt-row");
      const a = row.querySelector(".qt-a"), hay = (a.textContent + " " + (a.title || "") + " " + (row.dataset.k || "")).toLowerCase();
      const hit = v.split(/\s+/).every(w => hay.includes(w));
      li.dataset.hit = hit ? "1" : "";
    });
    allLi.forEach(li => {
      const show = li.dataset.hit === "1" || [...li.querySelectorAll(".qt-li")].some(k => k.dataset.hit === "1");
      li.hidden = !show; if (show) any = true;
      const ul = li.querySelector(":scope > .qt-ul");
      if (ul) { if (!memo.has(ul)) memo.set(ul, ul.hidden); ul.hidden = !show; }
    });
    none.hidden = any;
  });
  q.addEventListener("keydown", e => {
    if (e.key === "Enter") { const first = [...aside.querySelectorAll(".qt-root .qt-li")].find(li => !li.hidden && li.dataset.hit === "1"); if (first) first.querySelector(".qt-a").click(); }
    if (e.key === "Escape") { q.value = ""; q.dispatchEvent(new Event("input")); }
  });

  /* ---------- phones: the map is a drawer behind a "Map" button ---------- */
  const header = document.querySelector(".site-header .wrap");
  const btn = document.createElement("button");
  btn.type = "button"; btn.className = "map-btn"; btn.setAttribute("aria-controls", "site-map"); btn.setAttribute("aria-expanded", "false");
  btn.innerHTML = `<span class="map-ic" aria-hidden="true">├─</span><span>Map</span>`;
  if (header) header.appendChild(btn);
  const shade = document.createElement("div"); shade.className = "qt-shade"; document.body.appendChild(shade);
  function openMap() { document.body.classList.add("map-open"); btn.setAttribute("aria-expanded", "true"); setTimeout(() => q.focus({ preventScroll: true }), 250); }
  function close() { if (!document.body.classList.contains("map-open")) return; document.body.classList.remove("map-open"); btn.setAttribute("aria-expanded", "false"); }
  btn.addEventListener("click", () => document.body.classList.contains("map-open") ? close() : openMap());
  shade.addEventListener("click", close);
  aside.querySelector(".qt-close").addEventListener("click", close);
  addEventListener("keydown", e => { if (e.key === "Escape") close(); });
  aside.addEventListener("click", e => { if (e.target.closest("[data-terminal],[data-download]")) close(); });

  /* the path of the page you're on, in the header: a breadcrumb that looks like a prompt */
  (function () {
    const trail = [];
    (function walk(list, acc) {
      for (const n of list) {
        const next = acc.concat(n);
        if (n.c && walk(n.c, next)) return true;
        if (here(n) && !(n.h || "").includes("#")) { trail.push(...next); return true; }
      }
      return false;
    })(SITE, []);
    if (!header) return;
    const crumbs = !trail.length || trail[0] === SITE[0] ? [] : trail;
    const el = document.createElement("p");
    el.className = "hdr-path"; el.setAttribute("aria-label", "You are here");
    el.innerHTML = `<a href="index.html">~</a>` + crumbs.map((n, i) => `<span class="hp-sep">/</span>` +
      (i === crumbs.length - 1 ? `<span class="hp-cur">${esc(n.s.replace(/\/$/, ""))}</span>` : `<a href="${n.h}">${esc(n.s.replace(/\/$/, ""))}</a>`)).join("") + `<span class="hp-caret" aria-hidden="true"></span>`;
    // phones have no room for it in the header, so the same path (as links) goes above the page title
    const content = document.querySelector("main .content"), h1 = content && content.querySelector("h1");
    if (h1 && crumbs.length) { const c = el.cloneNode(true); c.className = "hdr-path crumbs"; c.removeAttribute("aria-label"); c.querySelector(".hp-caret").remove(); h1.insertAdjacentElement("beforebegin", c); }

    /* In the header the path is a prompt you can type into: "da/ms/browsers" (or "digital-autonomy/stack/browsers")
       and Enter takes you there. Each part can be the name, the file name, or the first letters of the words. */
    const now = crumbs.map(n => n.s.replace(/\/$/, "")).join("/");
    const form = document.createElement("form");
    form.className = "hdr-path hp-form"; form.setAttribute("role", "search");
    form.innerHTML = `<label><span class="hp-ps" aria-hidden="true">~/</span><span class="sr-only">Go to a place on this site</span><input class="hp-in" type="text" value="${esc(now)}" placeholder="where to? e.g. da/ms/browsers" autocomplete="off" spellcheck="false" autocapitalize="off"></label><span class="hp-msg" aria-live="polite"></span>`;
    const inp = form.querySelector("input"), msg = form.querySelector(".hp-msg");
    const fit = () => { inp.style.width = Math.max(inp.value.length || 0, inp.value ? 4 : inp.placeholder.length) + 2 + "ch"; };
    fit(); inp.addEventListener("input", () => { msg.textContent = ""; fit(); });
    // a click puts the cursor at the end, after a "/", so you can just keep typing deeper
    inp.addEventListener("focus", () => {
      if (inp.value && !inp.value.endsWith("/")) { inp.value += "/"; fit(); }
      setTimeout(() => { const n = inp.value.length; try { inp.setSelectionRange(n, n); } catch (e) {} }, 0);
    });
    inp.addEventListener("blur", () => { if (inp.value === now + "/") { inp.value = now; fit(); } });
    inp.addEventListener("keydown", e => { if (e.key === "Escape") { inp.value = now; fit(); inp.blur(); } });
    inp.addEventListener("blur", () => { if (!inp.value.trim()) { inp.value = now; fit(); } });
    const brand = header.querySelector(".brand"); brand ? brand.insertAdjacentElement("afterend", form) : header.prepend(form);

    const low = x => String(x || "").toLowerCase().replace(/&amp;|&/g, "").trim();
    const initials = l => low(l).split(/[\s-]+/).filter(Boolean).map(w => w[0]).join("");
    const keysOf = n => [low(n.l), low((n.s || "").replace(/\/$/, "")), initials(n.l), low((n.h || "").split("#")[1])];
    function pick(list, q) {
      const k = list.map(n => ({ n, ks: keysOf(n) }));
      return (k.find(x => x.ks.includes(q)) || k.find(x => x.ks[0].startsWith(q) || x.ks[1].startsWith(q)) || {}).n;
    }
    function deep(list, q) { for (const n of list) { const hit = pick([n], q); if (hit) return hit; if (n.c) { const d = deep(n.c, q); if (d) return d; } } return null; }
    function resolve(path) {
      const parts = path.replace(/^~?\/?/, "").split("/").map(low).filter(Boolean);
      if (!parts.length) return SITE[0];
      let list = SITE, n = null;
      for (const q of parts) { n = pick(list, q) || deep(list, q); if (!n) return null; list = n.c || []; }
      return n;
    }
    form.addEventListener("submit", e => {
      e.preventDefault();
      const n = resolve(inp.value.trim());
      if (!n) { msg.textContent = "not found"; const f = aside.querySelector(".qt-find input"); if (f) { f.value = inp.value.split("/").pop(); f.dispatchEvent(new Event("input")); } return; }
      if (n.act === "terminal") { const t = document.querySelector("[data-terminal]"); if (t) t.click(); return; }
      if (n.act === "download") { const t = document.querySelector("[data-download]"); if (t) t.click(); return; }
      const [f, id] = n.h.split("#");
      if (f === file && id) { history.replaceState(null, "", "#" + id); if (!(window.qrOpenTarget && qrOpenTarget("#" + id))) { const t = document.getElementById(id); if (t) t.scrollIntoView({ behavior: "smooth", block: "start" }); } inp.blur(); return; }
      location.href = n.h;
    });
  })();

  // keep the current page in view inside the map
  if (curRow) requestAnimationFrame(() => { const r = curRow.getBoundingClientRect(), b = aside.getBoundingClientRect(); if (r.bottom > b.bottom - 60) curRow.scrollIntoView({ block: "center" }); });
  window.qrMap = { open: openMap, close };
})();
