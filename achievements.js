/* Achievements and cat petting. Everything is kept in this browser only (localStorage). */
(function () {
  const get = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const T = window.qrT || (s => s);

  /* every page of the site, for "seen it all" */
  const PAGES = ["index", "digital-autonomy", "bitcoin-monero", "site", "password", "link-cleaner", "save-media", "qr", "doc-check", "photo-check", "promptcraft", "checksum", "secret-note", "exit-plan", "what-sites-see", "linux-quiz",
    "web-development", "research", "writing", "lab", "avatar-maker", "banner-maker", "wallpaper", "badge-maker", "ascii", "music", "achievements", "contact", "colophon", "changelog", "mirrors"];
  const MAIN = ["digital-autonomy", "bitcoin-monero", "web-development", "research", "lab", "contact"];
  const LIST = [
    { id: "hello", tier: "common", icon: "👋", name: "Hello", d: "Open the site." },
    { id: "tour", tier: "uncommon", icon: "🗺", name: "Grand tour", d: "Visit all six main sections." },
    { id: "all", tier: "legendary", icon: "📚", name: "Seen it all", d: "Visit every page of the site." },
    { id: "map", tier: "common", icon: "🔎", name: "Searcher", d: "Find a page by typing where you want to go." },
    { id: "term", tier: "uncommon", icon: ">_", name: "Hacker", d: "Open the terminal." },
    { id: "egg", tier: "epic", icon: "🥚", name: "Egg hunter", d: "Find an easter egg.", secret: true },
    { id: "pet1", tier: "common", cat: true, icon: "🐈", name: "Hi, cat", d: "Pet a cat." },
    { id: "pet10", tier: "uncommon", cat: true, icon: "😺", name: "Cat friend", d: "Pet the cats 10 times." },
    { id: "pet44", tier: "rare", cat: true, icon: "💗", name: "Cat person", d: "Pet the cats 44 times. Unlocks hearts." },
    { id: "pet100", tier: "legendary", cat: true, icon: "👑", name: "Cat whisperer", d: "Pet the cats 100 times. Unlocks something.", secret: true },
    { id: "make", tier: "uncommon", icon: "🎨", name: "Maker", d: "Download something you made in the Lab." },
    { id: "beat", tier: "uncommon", icon: "🎵", name: "Producer", d: "Play a beat you made in the studio." },
    { id: "share", tier: "rare", icon: "🔗", name: "On the radio", d: "Share a beat as a link." },
    { id: "verify", tier: "rare", icon: "🔐", name: "Don't trust, verify", d: "Open my PGP key." },
    { id: "copy", tier: "rare", icon: "📦", name: "No rights reserved", d: "Download the whole site." },
    { id: "print", tier: "uncommon", icon: "⎙", name: "Paper trail", d: "Print a page." },
    { id: "idle", tier: "epic", cat: true, icon: "💤", name: "Cat nap", d: "Stay still until the cats fall asleep.", secret: true },
    { id: "night", tier: "epic", icon: "🌙", name: "Night owl", d: "Visit between midnight and 5 am.", secret: true },
    { id: "cheat", tier: "mythic", icon: "⌨", name: "Cheater", d: "Type a cheat code into the address line.", secret: true },
    { id: "lamp", tier: "common", icon: "💡", name: "Lights out", d: "Switch off a light in the village on the home page." },
    { id: "rocket", tier: "uncommon", icon: "🌠", name: "Make a wish", d: "Send a shooting star across the sky on the home page." },
    { id: "ring", tier: "rare", icon: "💍", name: "Invisible", d: "Put on the ring someone lost in the grass on the home page.", secret: true },
    { id: "retro", tier: "uncommon", icon: "📺", name: "Old school", d: "Switch on retro mode." },
    { id: "detective", tier: "uncommon", icon: "🔍", name: "Detective", d: "Look at the site in detective mode." },
    { id: "quiz", tier: "uncommon", icon: "🐧", name: "Distro hopper", d: "Finish the Linux quiz." },
    { id: "quiz3", tier: "epic", icon: "🧠", name: "Connoisseur", d: "Finish the Linux quiz on all three levels." },
    { id: "google", tier: "uncommon", icon: "👁", name: "Know thyself", d: "Find out how much Google knows about you." },
    { id: "dice", tier: "rare", icon: "🎲", name: "Rolling", d: "Turn dice rolls into recovery words." },
    { id: "books", tier: "rare", icon: "📖", name: "Bookworm", d: "Open every book on the shelf." },
    { id: "words", tier: "common", icon: "🔤", name: "Look it up", d: "Search the glossary." },
    { id: "letter", tier: "rare", icon: "✉", name: "Something's hidden", d: "Find a letter hidden on the site.", secret: true },
    { id: "spider", tier: "uncommon", icon: "🐦", name: "Shoo", d: "Scare the birds over the home page.", secret: true },
    { id: "train", tier: "rare", icon: "🚂", name: "Wrong turn", d: "Type sl in the terminal.", secret: true },
    { id: "hunt", tier: "legendary", icon: "🗝", name: "Treasure hunter", d: "Find the five hidden letters and type the word they make.", secret: true },
    { id: "theft", tier: "mythic", icon: "🚨", name: "Say it louder", d: "Type the truth anywhere on the site. All one word.", secret: true },
  ].filter(a => window.QR_CATS !== false || !a.cat);   // no cats on the site, no cat achievements
  /* how rare each one is, from the easy ones everybody gets to the one almost nobody finds */
  window.QR_TIERS_ACH = [["common", "Common"], ["uncommon", "Uncommon"], ["rare", "Rare"], ["epic", "Epic"], ["legendary", "Legendary"], ["mythic", "Mythic"]];
  window.QR_ACH = LIST;
  let got = get("qr:ach", {});
  function unlock(id, quiet) {
    if (got[id]) return; const a = LIST.find(x => x.id === id); if (!a) return;
    got[id] = Date.now(); put("qr:ach", got);
    if (!quiet && window.qrToast) setTimeout(() => qrToast(`<b>${a.icon} ${T("Achievement")}: ${T(a.name)}</b> <span class="tier-${a.tier}">${(QR_TIERS_ACH.find(x => x[0] === a.tier) || [, ""])[1]}</span> ${T(a.d)} <a href="achievements.html">${T("See all")}</a>`), 400);
    dispatchEvent(new CustomEvent("qr:ach", { detail: id }));
    if (!quiet && window.qrToast && LIST.every(x => got[x.id])) setTimeout(() => qrToast(`<b>${T("Amaze, amaze, amaze!")}</b> ${T("Every achievement. Fist my bump.")}`), 4600);
  }
  window.qrAch = { unlock, got: () => Object.assign({}, got), PAGES };

  /* the treasure hunt: five letters hidden around the site. Found ones are kept in this browser. */
  const WORD = "AGORA";
  function letter(n) {
    n = +n; if (!(n >= 1 && n <= 5)) return;
    const found = get("qr:hunt", []);
    const isNew = !found.includes(n); if (isNew) { found.push(n); put("qr:hunt", found); }
    const k = found.length; unlock("letter");
    if (window.qrToast) qrToast(k === 5
      ? `<b>Letter ${n} of 5: ${WORD[n - 1]}</b> That's all five. Put them in order and type the word anywhere on the site.`
      : `<b>Letter ${n} of 5: ${WORD[n - 1]}</b> ${isNew ? `You have ${k}. The rest are hiding somewhere else.` : "You already had this one."}`);
  }
  function word() {
    const k = get("qr:hunt", []).length;
    if (k === 5) { unlock("hunt"); if (window.qrToast && got.hunt) setTimeout(() => qrToast("<b>Agora.</b> The free market, the square where people trade without asking anyone."), 2600); }
    else if (window.qrToast) qrToast(`Right word, but you've only found ${k} of the 5 letters. Keep looking.`);
  }
  window.qrHunt = { letter, word };
  document.addEventListener("click", e => { const t = e.target.closest && e.target.closest("[data-letter]"); if (t) { e.preventDefault(); letter(t.dataset.letter); } });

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
