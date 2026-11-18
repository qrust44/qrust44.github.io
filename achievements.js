/* Achievements and cat petting. Everything is kept in this browser only (localStorage). */
(function () {
  const get = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const T = window.qrT || (s => s);

  /* every page of the site, for "seen it all" */
  const PAGES = ["index", "digital-autonomy", "bitcoin-monero", "site", "password", "link-cleaner", "qr", "doc-check", "photo-check", "promptcraft", "checksum", "secret-note", "exit-plan", "what-sites-see", "linux-quiz",
    "web-development", "research", "hard-cases", "lab", "avatar-maker", "banner-maker", "wallpaper", "badge-maker", "ascii", "music", "collection", "achievements", "contact", "colophon", "changelog", "mirrors"];
  const MAIN = ["digital-autonomy", "bitcoin-monero", "web-development", "research", "lab", "contact"];
  const LIST = [
    { id: "hello", icon: "👋", name: "Hello", d: "Open the site." },
    { id: "tour", icon: "🗺", name: "Grand tour", d: "Visit all six main sections." },
    { id: "all", icon: "📚", name: "Seen it all", d: "Visit every page of the site." },
    { id: "map", icon: "🔎", name: "Searcher", d: "Find a page by typing where you want to go." },
    { id: "term", icon: ">_", name: "Hacker", d: "Open the terminal." },
    { id: "egg", icon: "🥚", name: "Egg hunter", d: "Find an easter egg.", secret: true },
    { id: "pet1", cat: true, icon: "🐈", name: "Hi, cat", d: "Pet a cat." },
    { id: "pet10", cat: true, icon: "😺", name: "Cat friend", d: "Pet the cats 10 times." },
    { id: "pet44", cat: true, icon: "💗", name: "Cat person", d: "Pet the cats 44 times. Unlocks hearts." },
    { id: "pet100", cat: true, icon: "👑", name: "Cat whisperer", d: "Pet the cats 100 times. Unlocks something.", secret: true },
    { id: "rare", icon: "★", name: "Lucky", d: "See a rare line on the home page." },
    { id: "legend", icon: "✦", name: "Legend", d: "See a legendary line." },
    { id: "mythic", icon: "☮", name: "Peace, love, anarchy", d: "See the rarest line of all.", secret: true },
    { id: "half", icon: "½", name: "Collector", d: "Collect half of all the lines." },
    { id: "make", icon: "🎨", name: "Maker", d: "Download something you made in the Lab." },
    { id: "beat", icon: "🎵", name: "Producer", d: "Play a beat you made in the studio." },
    { id: "share", icon: "🔗", name: "On the radio", d: "Share a beat as a link." },
    { id: "verify", icon: "🔐", name: "Don't trust, verify", d: "Open my PGP key." },
    { id: "copy", icon: "📦", name: "No rights reserved", d: "Download the whole site." },
    { id: "lang", icon: "🌍", name: "Polyglot", d: "Switch the language." },
    { id: "print", icon: "⎙", name: "Paper trail", d: "Print a page." },
    { id: "idle", cat: true, icon: "💤", name: "Cat nap", d: "Stay still until the cats fall asleep.", secret: true },
    { id: "night", icon: "🌙", name: "Night owl", d: "Visit between midnight and 5 am.", secret: true },
    { id: "cheat", icon: "⌨", name: "Cheater", d: "Type a cheat code into the address line.", secret: true },
  ].filter(a => window.QR_CATS !== false || !a.cat);   // no cats on the site, no cat achievements
  window.QR_ACH = LIST;
  let got = get("qr:ach", {});
  function unlock(id, quiet) {
    if (got[id]) return; const a = LIST.find(x => x.id === id); if (!a) return;
    got[id] = Date.now(); put("qr:ach", got);
    if (!quiet && window.qrToast) setTimeout(() => qrToast(`<b>${a.icon} ${T("Achievement")}: ${T(a.name)}</b> ${T(a.d)} <a href="achievements.html">${T("See all")}</a>`), 400);
    dispatchEvent(new CustomEvent("qr:ach", { detail: id }));
    if (!quiet && window.qrToast && LIST.every(x => got[x.id])) setTimeout(() => qrToast(`<b>${T("Amaze, amaze, amaze!")}</b> ${T("Every achievement. Fist my bump.")}`), 4600);
  }
  window.qrAch = { unlock, got: () => Object.assign({}, got), PAGES };

  /* pages */
  const page = (location.pathname.split("/").pop() || "index.html").replace(/\.html$/, "") || "index";
  const seen = get("qr:pages", []); if (!seen.includes(page)) { seen.push(page); put("qr:pages", seen); }
  unlock("hello", true);   // the first one is quiet: no pop-up the moment you arrive
  if (MAIN.every(p => seen.includes(p))) unlock("tour");
  if (PAGES.every(p => seen.includes(p))) unlock("all");
  const h = new Date().getHours(); if (h < 5) unlock("night");
  /* back after a long time away: someone wakes you up and points at what changed */
  const lastV = get("qr:last", 0); put("qr:last", Date.now());
  if (lastV && Date.now() - lastV > 30 * 864e5 && page !== "changelog" && window.qrToast) setTimeout(() => qrToast(`<b>${T("Rise and… shine.")}</b> ${T("Much has changed since you were last here.")} <a href="changelog.html">${T("See what")}</a>`), 1800);

  /* lines from the home page */
  function lines() {
    if (!window.QR_TIERS || !window.qrLines) return;
    const s = qrLines.seen(), tier = id => QR_TIERS.find(t => t.id === id).lines;
    if (s.some(l => ["rare", "epic", "legendary", "mythic"].some(t => tier(t).includes(l)))) unlock("rare");
    if (s.some(l => ["legendary", "mythic"].some(t => tier(t).includes(l)))) unlock("legend");
    if (window.QR_RARE && s.includes(QR_RARE)) unlock("mythic");
    const all = QR_TIERS.flatMap(t => t.lines); if (all.filter(l => s.includes(l)).length >= all.length / 2) unlock("half");
  }
  lines(); setInterval(lines, 3000);

  /* clicks */
  document.addEventListener("click", e => {
    const t = e.target.closest && e.target.closest("a, button, .kitty"); if (!t) return;
    if (t.matches("[data-terminal]")) unlock("term");
    if (t.matches("[data-download]")) unlock("copy");
    if (t.matches('a[href$=".asc"]')) unlock("verify");
    if (t.id === "st-play" && t.getAttribute("aria-pressed") !== "true") unlock("beat");
    if (t.id === "st-share") unlock("share");
    if (t.matches("button") && /^\s*↓/.test(t.textContent) && document.body.dataset.sec === "lab") unlock("make");
    if (t.matches(".kitty")) pet(t, e);
  }, true);
  new MutationObserver(() => { if (document.documentElement.classList.contains("term-open")) unlock("term"); }).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  addEventListener("beforeprint", () => unlock("print"));
  const q = document.querySelector(".go input"); if (q) q.addEventListener("keydown", e => { if (e.key === "Enter" && q.value.trim()) unlock("map"); });
  if (window.qrEgg) { const orig = window.qrEgg; window.qrEgg = function () { unlock("egg"); return orig.apply(this, arguments); }; }
  new MutationObserver(() => { if (document.body.classList.contains("dozing")) unlock("idle"); }).observe(document.body, { attributes: true, attributeFilter: ["class"] });

  /* petting: a counter, hearts after 44, and after 100 a cat sometimes walks across the screen */
  function pet(k, e) {
    const n = get("qr:pets", 0) + 1; put("qr:pets", n);
    unlock("pet1"); if (n >= 10) unlock("pet10"); if (n >= 44) unlock("pet44"); if (n >= 100) unlock("pet100");
    if (n >= 44 && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const r = k.getBoundingClientRect(), hrt = document.createElement("span");
      hrt.className = "pet-heart"; hrt.textContent = "♥"; hrt.style.left = (r.left + r.width / 2 + (Math.random() * 20 - 10)) + "px"; hrt.style.top = (r.top + 4) + "px";
      document.body.appendChild(hrt); setTimeout(() => hrt.remove(), 1100);
    }
    if (n >= 100 && window.qrStroll && Math.random() < .2) setTimeout(qrStroll, 600);
  }
})();
