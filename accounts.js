/* accounts.js: Account cleanup. A list of services and how to close an account with each,
   plus your own entries. What you mark is remembered in this browser only. Nothing is sent anywhere. */
(() => {
  const root = document.getElementById("ac-app"); if (!root) return;
  const cs = () => document.documentElement.lang === "cs";
  const L = (en, c) => (cs() ? c : en);
  const KEY = "qr:accounts";
  // [id, name, category, difficulty 1 easy · 2 a few steps · 3 you have to ask, link or "", steps EN, steps CS]
  const S = [
    ["google", "Google", "big", 2, "https://myaccount.google.com/deleteaccount", "Download your data first in Google Takeout. Deleting the account also deletes Gmail, Drive and Photos.", "Nejdřív si stáhni data přes Google Takeout. Smazáním účtu zmizí i Gmail, Disk a Fotky."],
    ["apple", "Apple ID", "big", 2, "https://privacy.apple.com", "Sign in, choose \"Request to delete your account\". Apple checks it and deletes it within about a week.", "Přihlas se a zvol žádost o smazání účtu. Apple ji ověří a účet smaže zhruba do týdne."],
    ["microsoft", "Microsoft", "big", 2, "https://account.live.com/closeaccount.aspx", "Includes Outlook, OneDrive and Xbox. The account is closed for 30 or 60 days before it's gone for good.", "Patří k tomu Outlook, OneDrive i Xbox. Účet je 30 nebo 60 dní uzavřený, než definitivně zmizí."],
    ["amazon", "Amazon", "shop", 2, "https://www.amazon.com/privacy/data-deletion", "Cancel subscriptions first. Amazon sends an email you have to confirm.", "Nejdřív zruš předplatná. Amazon pošle e-mail, který musíš potvrdit."],
    ["facebook", "Facebook", "social", 2, "https://www.facebook.com/help/delete_account", "In Accounts Center choose delete, not deactivate. You have 30 days to change your mind.", "V Centru účtů zvol smazání, ne deaktivaci. Máš 30 dní na rozmyšlenou."],
    ["instagram", "Instagram", "social", 2, "https://www.instagram.com/accounts/remove/request/permanent/", "Download your photos first if you want them. Choose delete, not deactivate.", "Pokud fotky chceš, nejdřív si je stáhni. Zvol smazání, ne deaktivaci."],
    ["x", "X (Twitter)", "social", 1, "https://x.com/settings/deactivate", "Deactivate, then don't sign in for 30 days. After that the account is deleted.", "Deaktivuj a 30 dní se nepřihlašuj. Potom se účet smaže."],
    ["tiktok", "TikTok", "social", 2, "", "In the app: Profile → ☰ → Settings and privacy → Account → Deactivate or delete account.", "V aplikaci: Profil → ☰ → Nastavení a soukromí → Účet → Deaktivovat nebo smazat účet."],
    ["snapchat", "Snapchat", "social", 1, "https://accounts.snapchat.com/accounts/delete_account", "Deactivated for 30 days, then deleted.", "30 dní je deaktivovaný, pak se smaže."],
    ["reddit", "Reddit", "social", 1, "https://www.reddit.com/settings/account", "At the bottom of the account settings: Delete account. Your posts stay, only without your name.", "Dole v nastavení účtu: smazat účet. Příspěvky zůstanou, jen bez tvého jména."],
    ["linkedin", "LinkedIn", "social", 2, "", "Me → Settings & Privacy → Account preferences → Close account.", "Já → Nastavení a soukromí → Předvolby účtu → Zavřít účet."],
    ["pinterest", "Pinterest", "social", 2, "", "Settings → Account management → Delete your data and account.", "Nastavení → Správa účtu → Smazat data a účet."],
    ["discord", "Discord", "chat", 2, "", "User settings → My Account → Delete account. Hand over any servers you own first.", "Uživatelská nastavení → Můj účet → Smazat účet. Nejdřív předej servery, které vlastníš."],
    ["whatsapp", "WhatsApp", "chat", 1, "", "In the app: Settings → Account → Delete account.", "V aplikaci: Nastavení → Účet → Smazat účet."],
    ["telegram", "Telegram", "chat", 1, "https://my.telegram.org/delete", "Sign in with your number and confirm.", "Přihlas se číslem a potvrď."],
    ["spotify", "Spotify", "media", 2, "https://support.spotify.com/article/close-account/", "Cancel Premium first, then follow the steps to close the account.", "Nejdřív zruš Premium, pak postupuj podle kroků pro zrušení účtu."],
    ["twitch", "Twitch", "media", 1, "https://www.twitch.tv/user/delete-account", "Write a reason or leave it empty, confirm with your password.", "Napiš důvod nebo nech prázdné a potvrď heslem."],
    ["steam", "Steam", "games", 3, "", "Help → Steam Support → My Account → Data related to your account → Delete my account. Support has to confirm it, and your games are gone too.", "Nápověda → Podpora Steamu → Můj účet → Data související s účtem → Smazat účet. Musí to potvrdit podpora a hry zmizí taky."],
    ["dropbox", "Dropbox", "files", 1, "https://www.dropbox.com/account/delete", "Download your files first.", "Nejdřív si stáhni soubory."],
    ["paypal", "PayPal", "money", 2, "", "Settings → Account → Close your account. Withdraw your balance first.", "Nastavení → Účet → Zavřít účet. Nejdřív vyber zůstatek."],
  ];
  const CAT = { big: ["Big tech", "Velké firmy"], social: ["Social media", "Sociální sítě"], chat: ["Chat", "Chat"], media: ["Music & video", "Hudba a video"], games: ["Games", "Hry"], files: ["Files", "Soubory"], money: ["Money", "Peníze"], shop: ["Shops", "Obchody"], mine: ["Added by you", "Přidané tebou"] };
  const DIFF = { 1: ["easy", "snadné"], 2: ["a few steps", "pár kroků"], 3: ["you have to ask them", "musíš je požádat"] };
  const STATUS = [["", "—", "—"], ["have", "I have it", "Mám"], ["keep", "Keep", "Nechám"], ["alias", "Behind an alias", "Za aliasem"], ["gone", "Deleted", "Smazáno"]];
  let st = {};
  try { st = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) {}
  st.marks = st.marks || {}; st.mine = st.mine || [];
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  const sum = root.querySelector("#ac-sum"), list = root.querySelector("#ac-list"), q = root.querySelector("#ac-q");
  const all = () => S.map(s => ({ id: s[0], name: s[1], cat: s[2], diff: s[3], url: s[4], en: s[5], cs: s[6] }))
    .concat(st.mine.map((m, i) => ({ id: "mine-" + i, name: m.name, cat: "mine", diff: 0, url: m.url || "", en: m.note || "", cs: m.note || "", mine: i })));

  function render() {
    const f = (q.value || "").trim().toLowerCase();
    const items = all();
    const marked = items.filter(it => st.marks[it.id] && st.marks[it.id] !== "");
    const n = k => items.filter(it => st.marks[it.id] === k).length;
    sum.innerHTML = marked.length
      ? L(`<b>${marked.length}</b> marked · <b>${n("gone")}</b> deleted · <b>${n("alias")}</b> behind an alias · <b>${n("keep")}</b> kept · <b>${n("have")}</b> still to decide`,
          `<b>${marked.length}</b> označených · <b>${n("gone")}</b> smazaných · <b>${n("alias")}</b> za aliasem · <b>${n("keep")}</b> nechávám · <b>${n("have")}</b> ještě rozhodnout`)
      : L("Nothing marked yet. Go through the list and mark the services you have an account with.", "Zatím nic neoznačeno. Projdi seznam a označ služby, kde máš účet.");
    const groups = {};
    items.filter(it => !f || (it.name + " " + it.en + " " + it.cs).toLowerCase().includes(f)).forEach(it => (groups[it.cat] = groups[it.cat] || []).push(it));
    list.innerHTML = Object.keys(CAT).filter(c => groups[c]).map(c => `<h3 class="ac-cat">${L(...CAT[c])}</h3>` + groups[c].map(it => {
      const m = st.marks[it.id] || "";
      const how = cs() ? it.cs : it.en;
      const link = it.url ? `<a class="ac-go" href="${esc(it.url)}" rel="noopener noreferrer" target="_blank">${L("Open the delete page ↗", "Otevřít stránku pro smazání ↗")}</a>` : "";
      const diff = it.diff ? `<span class="ac-diff d${it.diff}">${L(...DIFF[it.diff])}</span>` : "";
      const del = it.mine !== undefined ? `<button type="button" class="btn small ghost" data-rm="${it.mine}">${L("Remove", "Odebrat")}</button>` : "";
      return `<div class="ac-row" data-m="${m}"><div class="ac-main"><span class="ac-name">${esc(it.name)}</span>${diff}<p class="ac-how">${esc(how)}</p>${link}${del}</div>
        <div class="seg ac-seg" role="group" aria-label="${esc(it.name)}">${STATUS.slice(1).map(s => `<button type="button" data-id="${it.id}" data-k="${s[0]}" aria-pressed="${m === s[0]}">${L(s[1], s[2])}</button>`).join("")}</div></div>`;
    }).join("")).join("") || `<p class="muted">${L("Nothing matches. Add it below.", "Nic tomu neodpovídá. Přidej si to níž.")}</p>`;
  }
  list.addEventListener("click", e => {
    const b = e.target.closest("button[data-id]");
    if (b) { const id = b.dataset.id, k = b.dataset.k; st.marks[id] = st.marks[id] === k ? "" : k; save(); render(); return; }
    const r = e.target.closest("button[data-rm]");
    if (r) { const i = +r.dataset.rm; st.mine.splice(i, 1); const nm = {}; Object.entries(st.marks).forEach(([k, v]) => { if (!k.startsWith("mine-")) nm[k] = v; else { const j = +k.slice(5); if (j < i) nm[k] = v; else if (j > i) nm["mine-" + (j - 1)] = v; } }); st.marks = nm; save(); render(); }
  });
  q.addEventListener("input", render);
  root.querySelector("#ac-add").addEventListener("submit", e => {
    e.preventDefault();
    const name = e.target.name.value.trim(); if (!name) return;
    st.mine.push({ name, url: e.target.url.value.trim(), note: e.target.note.value.trim() });
    st.marks["mine-" + (st.mine.length - 1)] = "have"; save(); e.target.reset(); render();
  });
  root.querySelector("#ac-export").addEventListener("click", () => {
    const lines = all().filter(it => st.marks[it.id]).map(it => `${it.name}: ${L(...(STATUS.find(s => s[0] === st.marks[it.id]) || STATUS[0]).slice(1))}`);
    const blob = new Blob([lines.join("\n") + "\n"], { type: "text/plain" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = L("my-accounts.txt", "moje-ucty.txt"); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  });
  root.querySelector("#ac-reset").addEventListener("click", () => { if (!confirm(L("Forget everything you marked on this device?", "Zapomenout vše, co jsi na tomhle zařízení označil?"))) return; st = { marks: {}, mine: [] }; save(); render(); });
  // copy the search words for your mailbox
  document.querySelectorAll(".ac-terms code").forEach(c => c.addEventListener("click", () => { navigator.clipboard && navigator.clipboard.writeText(c.textContent); c.classList.add("copied"); setTimeout(() => c.classList.remove("copied"), 900); }));
  render();
  addEventListener("qr:i18n", render);
})();
