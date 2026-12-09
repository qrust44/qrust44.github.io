/* Terminal mode: press ` or ~ (or "Terminal" in the footer) and walk the site like a file system.
   Everything is local; history and the current folder live in sessionStorage for this tab only. */
(function () {
  const NICK = (typeof SITE !== "undefined" && SITE.nick) || "Hrot", USER = "hrot";   // Hrot is the only name I go by

  /* ---------- the site as a file system ---------- */
  // [name, href, description, children]
  const ROOT = ["~", "index.html", "Home.", [
    ["digital-autonomy", "digital-autonomy.html", "Open source and owning your data: my apps, guides and tools.", [
      ["why-leave-windows", "digital-autonomy.html#why", "Why Windows got harder to live with, and what Linux or a Mac give you instead."],
      ["my-stack", "digital-autonomy.html#stack", "The software I actually use, 44 apps in 12 groups."],
      ["guides", "digital-autonomy.html#guides", "Sixteen how-tos: backups, signatures, email aliases, iPhone, Signal, Linux from a USB stick, Tor, a home server, music…"],
      ["tools", "digital-autonomy.html#tools", "Little tools I made. They all run in your browser.", [
        ["clean-up-what-you-share", "digital-autonomy.html#clean", "See what a photo, document or link says about you.", [
          ["photo-check", "photo-check.html", "See what your photos give away, like where you took them."],
          ["document-check", "doc-check.html", "See what your documents give away, and get a clean copy."],
          ["link-cleaner", "link-cleaner.html", "Removes tracking tags from links before you share them."],
          ["qr-code-maker", "qr.html", "A QR code for a link, Wi-Fi, Bitcoin, Monero or a contact. Nothing hidden inside."],
          ["account-cleanup", "accounts.html", "Find forgotten accounts and close the ones you don't need."],
          ["what-sites-see", "what-sites-see.html", "What your browser tells every website, and how to hide it."]]],
        ["lock-and-verify", "digital-autonomy.html#lock", "Strong secrets, private messages, files you can trust.", [
          ["password-generator", "password.html", "Strong passphrases from random words."],
          ["secret-note", "secret-note.html", "Lock a message or a file with a passphrase."],
          ["checksum-checker", "checksum.html", "Checks that a download is really the file its makers put out."]]],
        ["find-your-way", "digital-autonomy.html#interactive", "A plan, a check and a quiz.", [
          ["exit-plan", "exit-plan.html", "Leaving Windows and the apps that track you, as a step-by-step checklist."],
          ["what-google-knows", "google.html", "Tick the Google things you use and see how much it knows."],
          ["google-photos-fixed", "takeout.html", "Puts the dates back into photos from Google Takeout."],
          ["which-linux", "linux-quiz.html", "A quiz in three levels: 8, 14 or 16 questions, 35 distros."]]],
        ["keep-your-own-copy", "digital-autonomy.html#copy", "Save what you watch and listen to.", [
          ["save-media", "save-media.html", "Makes the exact yt-dlp command to save a video, or just the sound."]]]]]]],
    ["bitcoin-and-monero", "bitcoin-monero.html", "Why Bitcoin and Monero, how to keep your own coins, and Czech tax rules.", [
      ["why", "bitcoin-monero.html#why", "Money nobody can print or freeze, and money nobody can watch."],
      ["self-custody", "bitcoin-monero.html#custody", "Not your keys, not your coins: how to keep them yourself.", [
        ["your-own-keys", "bitcoin-monero.html#btc-keys", "Exchange, hardware wallet, seed, passphrase, test, step by step."],
        ["monero-wallet", "bitcoin-monero.html#monero", "Private by default, and how to start."],
        ["lightning", "bitcoin-monero.html#btc-lightning", "Fast, cheap everyday payments."],
        ["privacy", "bitcoin-monero.html#btc-privacy", "Bitcoin is public. How to be careful."],
        ["spend-it", "bitcoin-monero.html#btc-spend", "Living on it a bit."],
        ["mistakes-to-avoid", "bitcoin-monero.html#btc-mistakes", "How people lose their coins."]]],
      ["czech-tax-rules", "bitcoin-monero.html#tax", "The time test and the value test, as of November 2026."],
      ["time-test-planner", "planner.html", "Which of your coins are tax-free, and when."],
      ["letter-for-heirs", "inheritance.html", "So your family can get to your coins if something happens to you."],
      ["seed-from-dice", "seed-dice.html", "How recovery words come from dice rolls. For learning."]]],
    ["development", "web-development.html", "Websites made to your brief, a phone app and browser extensions. I design and test, AI writes the code.", [
      ["approach", "web-development.html#approach", "What it's for first, then the design, the code and a lot of testing."],
      ["websites", "web-development.html#websites", "Sites I've made so far.", [
        ["vytahy-kvadro", "web-development.html#websites", "Concept redesign of a Czech lift manufacturer's website (before / after). Not live yet."]]],
      ["apps", "web-development.html#apps", "Phone apps.", [
        ["sousto", "https://sousto.hrot.org/", "A calorie tracker for your phone with meal ideas that fit how you eat. Free forever, no account, works offline."]]],
      ["extensions", "web-development.html#extensions", "Browser extensions.", [
        ["hraz", "https://hraz.hrot.org/", "A dam against distraction: nudges, breathing, limits and blocks, plus a pixel dam that grows while you focus."]]]]],
    ["research-and-writing", "research.html", "Practical guides, books, and my bachelor's thesis on the way.", [
      ["texts", "research.html#texts", "Guides and longer pieces, and my thesis.", [
        ["fialova-vlada", "fialova-vlada.html", "Fialova vláda 2021–2025: kritika z pohledu svobody. In Czech."],
        ["silnicni-kontrola", "silnicni-kontrola.html", "Jak jednat s policií při silniční kontrole. In Czech."],
        ["thesis", "research.html#thesis", "Animal rights without a state. Coming in June 2027.", [
          ["rough-draft", "bakalarka-navrh.html", "The structure of the thesis, in Czech."]]]]],
      ["bookshelf", "research.html#bookshelf", "Books I've read and keep coming back to."]]],
    ["lab", "lab.html", "Makers, toys, free downloads and sites I use.", [
      ["makers", "lab.html#makers", "Make a study prompt, an avatar, a banner, a wallpaper, a button or ASCII art.", [
        ["promptcraft", "promptcraft.html", "Turns your notes into a good study prompt for any AI."],
        ["avatar-maker", "avatar-maker.html", "My 16-pixel cat with your colours, spots and background."],
        ["banner-maker", "banner-maker.html", "A header for X, Nostr or YouTube, with your own text."],
        ["wallpaper-maker", "wallpaper.html", "A pixel wallpaper for your phone or computer, or a lock + home screen pair."],
        ["badge-maker", "badge-maker.html", "The classic 88 × 31 website button."],
        ["ascii-art", "ascii.html", "Turns any picture into text."]]],
      ["toys", "lab.html#toys", "Little things that are just fun.", [
        ["music", "music.html", "Make your own 8-bit beat, or let the radio play."],
        ["game-of-life", "life.html", "Four rules, nobody in charge, and order shows up on its own."],
        ["achievements", "achievements.html", "Little things to find on this site. Some are secret."]]],
      ["free-downloads", "lab.html#downloads", "My avatars, landscapes, banners and logos, free to use.", [
        ["avatars", "lab.html#avatars", "45 profile pictures: the cross with the eye, and the old cat."],
        ["landscapes", "lab.html#landscapes", "The little world from the top of these pages, at dusk and at night."],
        ["banners", "lab.html#banners", "31 headers for X, Nostr and YouTube."],
        ["logos", "lab.html#logos", "Peace, love, anarchy."]]],
      ["sites", "lab.html#sites", "Other people's sites I keep going back to: Jellykit, cobalt and Cheat Sheets."]]],
    ["contact", "contact.html", "How to reach me.", [
      ["email-and-profiles", "contact.html#email", "Email me, or find me somewhere else."],
      ["verify", "contact.html#verify", "My PGP key and Nostr npub: check that a message really comes from me."],
      ["support", "contact.html#support", "Bitcoin, Lightning, Monero or a card via Buy Me a Coffee or Liberapay, if you want to."]]],
    ["this-site", "site.html", "How the site is built, what changed, and how to keep a copy.", [
      ["how-its-built", "colophon.html", "What this site is made of, and what it doesn't do."],
      ["changelog", "changelog.html", "What changed, newest first."],
      ["mirrors", "mirrors.html", "Where this site lives, and how to keep a copy in case it goes down."],
      ["glossary", "glossary.html", "The words used on this site, one line each."]]]
  ]];
  // the folders come from the same tree as the map and the side index, so they always match
  if (window.QR_SITE) {
    const slug = l => l.toLowerCase().replace(/&/g, "and").replace(/[’']/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const conv = n => n.c && n.c.length ? [slug(n.l), n.h, n.d || "", n.c.map(conv)] : [slug(n.l), n.h, n.d || ""];
    ROOT[3] = QR_SITE[0].c.map(conv).concat(QR_SITE.slice(1).map(conv));
  }
  const isDir = n => Array.isArray(n[3]);

  /* ---------- state ---------- */
  const SS = { get(k, d) { try { const v = sessionStorage.getItem("term:" + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
               set(k, v) { try { sessionStorage.setItem("term:" + k, JSON.stringify(v)); } catch (e) {} } };
  let cwd = SS.get("cwd", []);          // list of names from root
  let hist = SS.get("hist", []), hi = hist.length;

  function nodeAt(path) {
    let n = ROOT;
    for (const p of path) { if (!isDir(n)) return null; n = n[3].find(c => c[0] === p); if (!n) return null; }
    return n;
  }
  if (!nodeAt(cwd)) cwd = [];
  function resolve(arg) {
    if (!arg || arg === "~" || arg === "/") return [];
    let parts = arg.startsWith("~/") || arg.startsWith("/") ? [] : cwd.slice();
    for (const p of arg.replace(/^~?\//, "").split("/")) {
      if (!p || p === ".") continue;
      if (p === "..") parts.pop(); else parts.push(p.replace(/\.html$/, ""));
    }
    return nodeAt(parts) ? parts : null;
  }
  // open and cat also find a name anywhere in the tree, so "cat thesis" works from any folder
  function lookup(arg) {
    const p = resolve(arg); if (p || !arg || arg.includes("/")) return p;
    const want = arg.replace(/\.html$/, ""), queue = [[ROOT, []]];
    while (queue.length) {
      const [n, path] = queue.shift();
      for (const c of n[3] || []) { const cp = path.concat(c[0]); if (c[0] === want) return cp; if (isDir(c)) queue.push([c, cp]); }
    }
    return null;
  }
  const pathStr = p => "~" + (p.length ? "/" + p.join("/") : "");

  /* ---------- UI ---------- */
  let box, out, inp, ps;
  function build() {
    box = document.createElement("div");
    box.className = "term";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-label", "Terminal");
    box.innerHTML = `<div class="term-bar"><span>${USER}@site: terminal</span><button type="button" class="term-x" aria-label="Close terminal">✕</button></div>
      <div class="term-out" aria-live="polite"></div>
      <form class="term-line"><label class="term-ps"></label><input class="term-in" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Command"></form>`;
    document.body.appendChild(box);
    out = box.querySelector(".term-out"); inp = box.querySelector(".term-in"); ps = box.querySelector(".term-ps");
    box.querySelector(".term-x").addEventListener("click", close);
    box.querySelector("form").addEventListener("submit", e => { e.preventDefault(); run(inp.value); inp.value = ""; });
    box.addEventListener("click", e => { if (!e.target.closest("a, button") && !window.getSelection().toString()) inp.focus(); });
    inp.addEventListener("keydown", key);
    prompt();
    print(`<span class="t-g">${esc(NICK)}'s terminal</span>. Type <b>help</b> to see what you can do, <b>exit</b> or Esc to leave.`);
  }
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  function prompt() { ps.innerHTML = `<span class="t-g">${USER}</span>:<span class="t-b">${esc(pathStr(cwd))}</span>$`; }
  function print(html, cls) { const d = document.createElement("div"); d.className = "t-row" + (cls ? " " + cls : ""); d.innerHTML = html; out.appendChild(d); out.scrollTop = out.scrollHeight; }
  function echo(cmd) { print(`<span class="t-dim">${ps.innerHTML}</span> ${esc(cmd)}`); }
  const link = n => `<a href="${n[1]}" class="${isDir(n) ? "t-dir" : "t-file"}">${esc(n[0])}${isDir(n) ? "/" : ""}</a>`;

  function open() {
    if (!box) build();
    box.classList.add("on");
    document.documentElement.classList.add("term-open");
    SS.set("open", true);
    setTimeout(() => inp.focus(), 30);
  }
  function close() {
    if (!box) return;
    box.classList.remove("on");
    document.documentElement.classList.remove("term-open");
    SS.set("open", false);
  }
  function go(href, label) {
    print(`opening <span class="t-g">${esc(label || href)}</span>…`);
    SS.set("open", true); SS.set("cwd", cwd);
    const [page, hash] = href.split("#");
    const here = location.pathname.split("/").pop() || "index.html";
    setTimeout(() => {
      if (page === here && hash) { location.hash = hash; const el = document.getElementById(hash); if (el) { if (el.tagName === "DETAILS") el.open = true; el.scrollIntoView({ behavior: "smooth" }); } }
      else location.href = href;
    }, 250);
  }

  /* ---------- commands ---------- */
  const HELP = [
    ["ls [folder]", "list what is here"],
    ["cd <folder>", "move around (cd .., cd ~)"],
    ["open <name>", "go to that page or section (also: just type its name)"],
    ["cat <name>", "what is it about?"],
    ["tree", "the whole site at once"],
    ["pwd", "where am I?"],
    ["whoami", "who runs this site"],
    ["halving", "when is the next bitcoin halving?"],
    ["nostr", "my Nostr public key"],
    ["pgp", "my PGP key fingerprint"],
    ["neofetch", "system information, sort of"],
    ["donate", "support this site"],
    ["history · clear · exit", ""],
  ];
  const C = {
    help() {
      print(HELP.map(([c, d]) => `<span class="t-g t-cmd">${esc(c)}</span>${d ? `<span class="t-dim">${esc(d)}</span>` : ""}`).join("<br>"));
      print(`<span class="t-dim">Tab completes names, ↑ ↓ browse history. There may be a few secret words, too.</span>`);
    },
    ls(a) {
      const p = a[0] ? resolve(a[0]) : cwd;
      if (!p) return print(`ls: cannot access '${esc(a[0])}': No such file or directory`, "t-err");
      const n = nodeAt(p);
      if (!isDir(n)) return print(link(n));
      print(n[3].map(link).join("   "));
    },
    cd(a) {
      const p = resolve(a[0]);
      if (!p) return print(`cd: ${esc(a[0])}: No such file or directory`, "t-err");
      if (!isDir(nodeAt(p))) return print(`cd: ${esc(a[0])}: Not a directory. Try <b>open ${esc(a[0])}</b>`, "t-err");
      cwd = p; SS.set("cwd", cwd); prompt();
    },
    pwd() { print(esc(pathStr(cwd))); },
    open(a) {
      const p = lookup(a[0] || ".");
      if (!p) return print(`open: ${esc(a[0])}: No such file or directory`, "t-err");
      const n = nodeAt(p); go(n[1], n[0]);
    },
    cat(a) {
      if (!a[0]) return print(`<pre class="t-pre t-g"> /\\_/\\
( •.• )   meow?
 > ^ <</pre><span class="t-dim">cat: missing operand. Try <b>cat thesis</b></span>`);
      const p = lookup(a[0]);
      if (!p) return print(`cat: ${esc(a[0])}: No such file or directory`, "t-err");
      const n = nodeAt(p);
      print(`${esc(n[2])} <span class="t-dim">→</span> ${link(n)}`);
    },
    tree() {
      const lines = [`<span class="t-b">~</span>`]; let d = 0, f = 0;
      (function walk(n, pre) {
        n[3].forEach((c, i) => {
          const last = i === n[3].length - 1;
          lines.push(`<span class="t-dim">${pre}${last ? "└── " : "├── "}</span>${link(c)}`);
          if (isDir(c)) { d++; walk(c, pre + (last ? "    " : "│   ")); } else f++;
        });
      })(ROOT, "");
      lines.push(`<br><span class="t-dim">${d} directories, ${f} files</span>`);
      print(`<pre class="t-pre">${lines.join("\n")}</pre>`);
    },
    whoami() { print(`${USER} <span class="t-dim">(the only name I go by; qRust44 is just a handle for email and sign-ups)</span>. Linux, privacy, bitcoin, anarchy. I don't trust, I verify.`); },
    neofetch() {
      const logo = [
        "   ▄▄████▄▄   ", "  ██▀    ▀██  ", " ██   ▄▄   ██ ", " ██  ████  ██ ", " ██   ▀▀   ██ ", "  ██▄    ▄██  ", "   ▀▀████▀▀▄▄ ", "            ▀▀"];
      const info = [
        `<span class="t-g">${esc(NICK.toLowerCase())}</span>@<span class="t-g">site</span>`,
        "-------------",
        `<span class="t-g">OS</span>: plain HTML, CSS, a little JS`,
        `<span class="t-g">Host</span>: your browser`,
        `<span class="t-g">Pages</span>: ${new Set((function all(n) { return (n[3] || []).flatMap(c => [c[1], ...all(c)]); })(ROOT).filter(h => /\.html/.test(h || "")).map(h => h.split("#")[0])).size}`,
        `<span class="t-g">Trackers</span>: 0`,
        `<span class="t-g">Cookies</span>: 0`,
        `<span class="t-g">License</span>: no rights reserved`,
      ];
      print(`<pre class="t-pre">${logo.map((l, i) => `<span class="t-g">${l}</span>  ${info[i] || ""}`).join("\n")}</pre>`);
    },
    donate() { go("contact.html#support", "support"); },
    history() { print(hist.map((h, i) => `<span class="t-dim">${String(i + 1).padStart(3)}</span>  ${esc(h)}`).join("<br>") || "(empty)"); },
    clear() { out.innerHTML = ""; },
    exit() { close(); },
    date() { print(esc(new Date().toString())); },
    echo(a) { print(esc(a.join(" "))); },
    uname() { print("HrotOS 1.0 (definitely not Windows)"); },
    man(a) { const h = HELP.find(x => x[0].split(" ")[0] === a[0]); print(h ? `<b>${esc(h[0])}</b>: ${esc(h[1])}` : `No manual entry for ${esc(a[0] || "nothing")}. Try <b>help</b>.`); },
    sudo() { print("Nice try. There is no root here, and authority has to justify itself anyway.", "t-err"); },
    rm(a) { print(a.join(" ").includes("-rf") ? "I'm sorry, Dave. I'm afraid I can't do that. This site is copied in too many places to delete it anyway." : "rm: permission denied. Copy it instead.", "t-err"); },
    ytaudio(a) { print(`Downloading the best audio from ${esc(a[0] || "nowhere")}… just kidding. Set this up in your own terminal:`); setTimeout(() => go("digital-autonomy.html#g-ytdlp", "the yt-dlp guide"), 600); },
    ping(a) { print(a[0] && !/tom/i.test(a[0]) ? "ping: this terminal never goes online. Nothing leaves this page." : "PING major-tom (Ground Control): Can you hear me, Major Tom? Can you hear me, Major Tom? Can you…", a[0] && !/tom/i.test(a[0]) ? "t-err" : ""); },
    vim() { print("You are now stuck in vim. Just kidding: type <b>exit</b>."); },
    emacs() { C.vim(); },
    windows() { print("command not found. On purpose.", "t-err"); },
    monero() { window.qrEgg && qrEgg("monero"); },
    bitcoin() { window.qrEgg && qrEgg("bitcoin"); },
    anarchy() { window.qrEgg && qrEgg("anarchy"); },
  };
  C.kitty = () => { if (window.qrStroll) { print("psst… look at the bottom of the screen."); setTimeout(() => { close(); qrStroll(); }, 900); } else print("the cat is asleep."); };
  C.meow = () => print("meow? <span class=\"t-dim\">(she is somewhere on this site)</span>");
  C.halving = () => {
    if (!window.qrHalving) return print("halving: not available here", "t-err");
    const h = qrHalving();
    print(`Next halving: block <span class="t-g">${h.next.toLocaleString("en-US")}</span>, ≈ <span class="t-g">${h.when.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</span>, in about ${h.days} days.`);
    print(`<span class="t-dim">Estimated height now ~${h.height.toLocaleString("en-US")} (~${h.left.toLocaleString("en-US")} blocks to go). Worked out from the 2024 halving and the 10-minute target; nothing fetched.</span>`);
  };
  C.pgp = () => {
    print(`<span class="t-g">PGP</span>: EFBB B165 E2D0 9BF0 A0CE  702F 5F9E 69B0 55BB AC9F <span class="t-dim">(qrust44@proton.me)</span>`);
    print(`<a href="assets/qrust44.asc" download>Download the public key</a> <span class="t-dim">· then: gpg --import qrust44.asc</span>`);
  };
  C.nostr = () => {
    const npub = "npub1f6ztfnp5f8c6qgrk39r4l4uh6dd0wnntpgklt3t2nmx0r9pd2tfsft9wxq";
    print(`<span class="t-g">Nostr</span>: ${npub}`);
    print(`<a href="https://primal.net/p/${npub}" target="_blank" rel="noopener">Open the profile</a> <span class="t-dim">· a profile with this key is me; anything else is not. Also: hrot@hrot.org</span>`);
  };
  /* a few more secret words */
  const FORTUNES = ["Not your keys, not your coins.", "Don't trust, verify.", "A backup you've never opened is a hope, not a backup.",
    "Logging in gives you away. Tor hides where you are, not who you are.", "Syncthing isn't a backup. Delete it here and it's gone everywhere.",
    "Anyone who says you must act now is selling something.", "The best password is one you don't have to remember at all.",
    "Accounts and data first, the operating system last.", "What isn't stored can't leak."];
  C.fortune = () => print(esc(FORTUNES[Math.floor(Math.random() * FORTUNES.length)]));
  C.catsay = a => {
    const t = a.join(" ") || "meow", line = "-".repeat(Math.min(40, t.length) + 2);
    print(`<pre class="t-pre"> ${line}\n< ${esc(t.slice(0, 40))} >\n ${line}\n    \\\n     \\  /\\_/\\\n       ( o.o )\n        > ^ <</pre>`);
  };
  C.sl = () => window.qrAch && qrAch.unlock("train") || print(`<pre class="t-pre">      ====        ________\n  _D _|  |_______/        \\__I_I_____\n   |(_)---  |   H\\________/ |   |\n   /     |  |   H  |  |     |   |\n  |      |  |   H  |__-----------|\n  | ________|___H__/__|_____/[][]~\\_\n  |/ |   |-----------I_____I [][] []\n__/ =| o |=-~~\\  /~~\\  /~~\\  /~~\\ ____Y\n |/-=|___|=    ||    ||    ||    |_____/~\\\n  \\_/      \\O=====O=====O=====O_/      \\_/</pre><span class="t-dim">you meant ls. the train left anyway.</span>`);
  C.hodl = () => { print(`HODL. <span class="t-dim">When does it get tax-free in Czechia?</span> <a href="planner.html">time-test planner</a>`); };
  C.xyzzy = () => print("Nothing happens.");
  C.crt = () => { if (window.qrRetro) { qrRetro(); print(document.documentElement.classList.contains("crt") ? "Warming up the tube…" : "Back to flat screens."); } };
  C.retro = C.crt;
  /* the treasure hunt: a hidden file in the home folder */
  const lsPlain = C.ls, catPlain = C.cat;
  C.ls = a => { if (a && (a.includes("-a") || a.includes("-la")) && !cwd.length) print('<span class="t-dim">.letter</span>'); return lsPlain((a || []).filter(x => x !== "-a" && x !== "-la")); };
  C.cat = a => { if (a && a[0] === ".letter") { print("G"); if (window.qrHunt) qrHunt.letter(2); return; } return catPlain(a); };
  C["42"] = () => print("Yes. But what was the question?");
  C.taxationistheft = () => { close(); setTimeout(() => window.qrEgg && qrEgg("taxationistheft"), 300); };
  C.dir = C.ls; C.ll = C.ls; C.quit = C.exit; C["?"] = C.help; C.cls = C.clear;

  function run(line) {
    line = line.trim();
    echo(line);
    if (!line) return;
    hist.push(line); if (hist.length > 100) hist.shift(); hi = hist.length; SS.set("hist", hist);
    const [cmd, ...args] = line.split(/\s+/);
    const c = cmd.toLowerCase();
    if (C[c]) return C[c](args);
    const p = lookup(cmd);                        // typing a name opens it
    if (p) { const n = nodeAt(p); return isDir(n) ? C.cd([cmd]) : go(n[1], n[0]); }
    print(`${esc(cmd)}: command not found. Type <b>help</b>.`, "t-err");
  }

  function key(e) {
    if (e.key === "Escape") { e.preventDefault(); close(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); if (hi > 0) inp.value = hist[--hi]; }
    else if (e.key === "ArrowDown") { e.preventDefault(); hi = Math.min(hist.length, hi + 1); inp.value = hist[hi] || ""; }
    else if (e.key === "Tab") {
      e.preventDefault();
      const parts = inp.value.split(/\s+/), last = parts.pop() || "";
      const base = last.includes("/") ? last.slice(0, last.lastIndexOf("/") + 1) : "";
      const dir = nodeAt(resolve(base || ".") || cwd);
      const pool = parts.length ? (dir && isDir(dir) ? dir[3].map(n => base + n[0] + (isDir(n) ? "/" : "")) : []) : Object.keys(C).concat(dir[3].map(n => n[0]));
      const hits = pool.filter(x => x.startsWith(last));
      if (hits.length === 1) inp.value = [...parts, hits[0]].join(" ");
      else if (hits.length > 1) print(hits.map(esc).join("   "), "t-dim");
    }
  }

  /* ---------- open / close ---------- */
  document.addEventListener("keydown", e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key !== "`" && e.key !== "~") return;
    const t = e.target;
    if (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable) && !(box && box.contains(t))) return;
    e.preventDefault();
    box && box.classList.contains("on") ? close() : open();
  });
  document.querySelectorAll("[data-terminal]").forEach(a => a.addEventListener("click", e => { e.preventDefault(); open(); }));
  window.qrTerminal = { open, close };
  if (SS.get("open", false)) open();
})();
