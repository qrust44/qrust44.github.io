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
  // a mark per service: "have" (picked, not decided), "close" (to close), "gone" (closed), "keep", "alias"
  let st = {};
  try { st = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) {}
  st.marks = st.marks || {}; st.mine = st.mine || []; st.step = st.step || 1;
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const all = () => S.map(s => ({ id: s[0], name: s[1], cat: s[2], diff: s[3], url: s[4], en: s[5], cs: s[6] }))
    .concat(st.mine.map((m, i) => ({ id: "mine-" + i, name: m.name, cat: "mine", diff: 0, url: m.url || "", en: m.note || "", cs: m.note || "" })));
  const picked = () => all().filter(it => st.marks[it.id]);
  const $ = s => root.querySelector(s);

  /* steps */
  function go(n) {
    st.step = n; save();
    root.querySelectorAll("[data-step]").forEach(b => { const on = +b.dataset.step === n; b.setAttribute("aria-selected", on); b.classList.toggle("on", on); });
    root.querySelectorAll("[data-panel]").forEach(p => p.hidden = +p.dataset.panel !== n);
    render();
  }
  root.addEventListener("click", e => { const b = e.target.closest("[data-step], [data-go]"); if (b) { go(+(b.dataset.step || b.dataset.go)); if (b.dataset.go) root.scrollIntoView({ behavior: "smooth", block: "start" }); } });

  function render() {
    const items = all(), f = ($("#ac-q").value || "").trim().toLowerCase();
    const n = picked().length, close = items.filter(it => ["close", "gone"].includes(st.marks[it.id])), done = items.filter(it => st.marks[it.id] === "gone").length;
    const tabs = root.querySelectorAll("[data-step]");
    tabs[0].textContent = L(`1 · Where do you have one?${n ? ` (${n})` : ""}`, `1 · Kde máš účet?${n ? ` (${n})` : ""}`);
    tabs[1].textContent = L("2 · Keep or close?", "2 · Nechat, nebo zrušit?");
    tabs[2].textContent = L(`3 · Close them${close.length ? ` (${done}/${close.length})` : ""}`, `3 · Zrušit je${close.length ? ` (${done}/${close.length})` : ""}`);

    // 1: tiles to tap
    const groups = {};
    items.filter(it => !f || (it.name + " " + it.en + " " + it.cs).toLowerCase().includes(f)).forEach(it => (groups[it.cat] = groups[it.cat] || []).push(it));
    $("#ac-tiles").innerHTML = Object.keys(CAT).filter(c => groups[c]).map(c => `<h3 class="ac-cat">${L(...CAT[c])}</h3><div class="acw-tiles">` +
      groups[c].map(it => `<button type="button" class="acw-tile" data-pick="${it.id}" aria-pressed="${!!st.marks[it.id]}">${esc(it.name)}</button>`).join("") + "</div>").join("")
      || `<p class="muted">${L("Nothing matches. Add it below.", "Nic tomu neodpovídá. Přidej si to níž.")}</p>`;

    // 2: keep, close or alias
    const P = picked();
    $("#ac-decide").innerHTML = P.length ? P.map(it => {
      const m = st.marks[it.id], ch = (k, en, c) => `<button type="button" data-id="${it.id}" data-k="${k}" aria-pressed="${m === k || (k === "close" && m === "gone")}">${L(en, c)}</button>`;
      return `<div class="acw-row"><span class="ac-name">${esc(it.name)}</span><div class="seg">${ch("close", "Close it", "Zrušit")}${ch("alias", "Hide it behind an alias", "Schovat za alias")}${ch("keep", "Keep it", "Nechat")}</div></div>`;
    }).join("") : `<p class="muted">${L("Pick some services in step 1 first.", "Nejdřív v prvním kroku vyber nějaké služby.")}</p>`;

    // 3: how to close each, a tick when it's done
    const pct = close.length ? Math.round(done / close.length * 100) : 0;
    $(".acw-bar i").style.width = pct + "%";
    $("#ac-sum").innerHTML = close.length
      ? L(`<b>${done}</b> of <b>${close.length}</b> closed.${done === close.length ? " That's all of them. Nice." : ""}`, `Zrušeno <b>${done}</b> z <b>${close.length}</b>.${done === close.length ? " To jsou všechny. Paráda." : ""}`)
      : L("Nothing to close yet. In step 2, mark what you want to get rid of.", "Zatím nic ke zrušení. Ve druhém kroku označ, čeho se chceš zbavit.");
    $("#ac-close").innerHTML = close.map(it => {
      const gone = st.marks[it.id] === "gone", how = cs() ? it.cs : it.en;
      const link = it.url ? `<a class="btn small" href="${esc(it.url)}" rel="noopener noreferrer" target="_blank">${L("Open the delete page ↗", "Otevřít stránku pro smazání ↗")}</a>` : "";
      const ask = !it.url || it.diff === 3 ? `<button type="button" class="btn small ghost" data-gdpr="${esc(it.name)}">${L("Write a GDPR request", "Napsat žádost podle GDPR")}</button>` : "";
      const diff = it.diff ? `<span class="ac-diff d${it.diff}">${L(...DIFF[it.diff])}</span>` : "";
      return `<div class="acw-close${gone ? " gone" : ""}"><label class="acw-done"><input type="checkbox" data-done="${it.id}"${gone ? " checked" : ""}> <span class="ac-name">${esc(it.name)}</span></label>${diff}
        ${how ? `<p class="ac-how">${esc(how)}</p>` : ""}<p class="btn-row">${link} ${ask}</p></div>`;
    }).join("");
    const al = picked().filter(it => st.marks[it.id] === "alias");
    if (al.length) $("#ac-close").innerHTML += `<div class="acw-close"><span class="ac-name">${L("Behind an alias", "Za aliasem")}: ${al.map(it => esc(it.name)).join(", ")}</span>
      <p class="ac-how">${L("Change the email in each one to a new alias, and the password to a random one. If they ever leak or spam you, switch the alias off.", "V každé změň e-mail na nový alias a heslo na náhodné. Kdyby někdy unikly nebo spamovaly, alias vypneš.")} <a href="digital-autonomy.html#g-aliases">${L("How aliases work", "Jak fungují aliasy")}</a></p></div>`;
  }

  root.addEventListener("click", e => {
    const t = e.target.closest("[data-pick]");
    if (t) { const id = t.dataset.pick; if (st.marks[id]) delete st.marks[id]; else st.marks[id] = "have"; save(); render(); return; }
    const b = e.target.closest("button[data-k]");
    if (b) { const id = b.dataset.id, k = b.dataset.k; st.marks[id] = (st.marks[id] === k || (k === "close" && st.marks[id] === "gone")) ? "have" : k; save(); render(); return; }
    const g = e.target.closest("[data-gdpr]");
    if (g) { const f = document.getElementById("gd"); if (f) { f.co.value = g.dataset.gdpr; f.querySelector('[value="erase"]').checked = true; f.dispatchEvent(new Event("input")); document.getElementById("gdpr").scrollIntoView({ behavior: "smooth" }); } }
  });
  root.addEventListener("change", e => { const c = e.target.closest("[data-done]"); if (c) { st.marks[c.dataset.done] = c.checked ? "gone" : "close"; save(); render(); } });
  $("#ac-q").addEventListener("input", render);
  $("#ac-add").addEventListener("submit", e => {
    e.preventDefault();
    const name = e.target.name.value.trim(); if (!name) return;
    st.mine.push({ name, url: e.target.url.value.trim(), note: e.target.note.value.trim() });
    st.marks["mine-" + (st.mine.length - 1)] = "have"; save(); e.target.reset(); render();
  });
  const word = { have: ["not decided", "nerozhodnuto"], close: ["to close", "zrušit"], gone: ["closed", "zrušeno"], keep: ["keep", "nechat"], alias: ["behind an alias", "za aliasem"] };
  window.QRX && QRX.bar($("#ac-x"), {
    id: "accounts", small: true, formats: ["xlsx", "ods", "csv", "pdf", "docx", "odt", "md", "txt"],
    name: () => L("my-accounts", "moje-ucty"), title: () => L("My accounts", "Moje účty"),
    blocks: () => [{ k: "h", lvl: 1, runs: [{ t: L("My accounts", "Moje účty") }] },
      { k: "table", title: L("Accounts", "Účty"), head: [L("Account", "Účet"), L("What to do", "Co s ním"), L("Delete page", "Stránka pro smazání"), L("Note", "Poznámka")],
        rows: picked().map(it => [it.name, L(...word[st.marks[it.id]]), it.url || "", it.cat === "mine" ? it.en : ""]) }],
  });
  $("#ac-reset").addEventListener("click", () => { if (!confirm(L("Forget everything you marked on this device?", "Zapomenout vše, co jsi na tomhle zařízení označil?"))) return; st = { marks: {}, mine: [], step: 1 }; save(); go(1); });
  // copy the search words for your mailbox
  document.querySelectorAll(".ac-terms code").forEach(c => c.addEventListener("click", () => { navigator.clipboard && navigator.clipboard.writeText(c.textContent); c.classList.add("copied"); setTimeout(() => c.classList.remove("copied"), 900); }));
  go(st.step);
  addEventListener("qr:i18n", render);
})();

/* The GDPR letter: Article 15 (a copy of your data), Article 17 (delete it), or both. Written here, sent by you. */
(() => {
  const f = document.getElementById("gd"); if (!f) return;
  const out = document.getElementById("gd-text"), mail = document.getElementById("gd-mail");
  const T = {
    en: {
      subj: { erase: "Request to erase my personal data (Article 17 GDPR)", access: "Request for a copy of my personal data (Article 15 GDPR)", both: "Request for a copy of my personal data and its erasure (Articles 15 and 17 GDPR)" },
      hi: co => `Hello${co ? ` ${co} team` : ""},`,
      body: {
        erase: "under Article 17 of the General Data Protection Regulation (GDPR), I ask you to erase all personal data you hold about me, and to close my account if I have one. Please also tell anyone you have shared my data with (Article 19).",
        access: "under Article 15 of the General Data Protection Regulation (GDPR), I ask for a copy of all personal data you hold about me, together with: why you process it, who you have shared it with, how long you will keep it, where you got it from if not from me, and whether you use it for automated decisions or profiling.",
        both: "under Article 15 of the General Data Protection Regulation (GDPR), I ask for a copy of all personal data you hold about me, together with why you process it, who you have shared it with, how long you keep it and where you got it from. Once you have sent it, I ask you under Article 17 to erase all of it and close my account, and to tell anyone you have shared it with (Article 19)."
      },
      id: v => `The email address or username I used with you: ${v}`,
      end: "Under Article 12(3) you have one month from receiving this request to answer. If you need to confirm it's really me, please only ask for what is necessary for that. Please confirm in writing once it's done.",
      bye: "Kind regards,"
    },
    cs: {
      subj: { erase: "Žádost o výmaz osobních údajů (čl. 17 GDPR)", access: "Žádost o kopii osobních údajů (čl. 15 GDPR)", both: "Žádost o kopii osobních údajů a jejich výmaz (čl. 15 a 17 GDPR)" },
      hi: () => "Dobrý den,",
      body: {
        erase: "podle článku 17 obecného nařízení o ochraně osobních údajů (GDPR) vás žádám o výmaz všech osobních údajů, které o mně zpracováváte, a o zrušení mého účtu, pokud nějaký mám. Prosím také informujte všechny, komu jste mé údaje předali (čl. 19).",
        access: "podle článku 15 obecného nařízení o ochraně osobních údajů (GDPR) vás žádám o kopii všech osobních údajů, které o mně zpracováváte, spolu s informací, proč je zpracováváte, komu jste je předali, jak dlouho je budete uchovávat, odkud je máte, pokud ne ode mě, a zda je používáte k automatizovanému rozhodování nebo profilování.",
        both: "podle článku 15 obecného nařízení o ochraně osobních údajů (GDPR) vás žádám o kopii všech osobních údajů, které o mně zpracováváte, spolu s informací, proč je zpracováváte, komu jste je předali, jak dlouho je uchováváte a odkud je máte. Jakmile mi je pošlete, žádám vás podle článku 17 o jejich výmaz a zrušení mého účtu a o informování všech, komu jste je předali (čl. 19)."
      },
      id: v => `E-mail nebo uživatelské jméno, které jsem u vás používal(a): ${v}`,
      end: "Podle článku 12 odst. 3 máte na odpověď jeden měsíc od obdržení žádosti. Pokud potřebujete ověřit mou totožnost, žádejte prosím jen to, co je k tomu nezbytné. Prosím potvrďte mi písemně, až bude žádost vyřízena.",
      bye: "S pozdravem"
    }
  };
  let subject = "", text = "";
  function build() {
    const v = Object.fromEntries(new FormData(f)), t = T[v.lang] || T.en;
    subject = t.subj[v.kind];
    const body = v.lang === "cs" ? t.body[v.kind] : t.body[v.kind][0].toUpperCase() + t.body[v.kind].slice(1);
    text = [t.hi(v.co.trim()), "", body, "", v.id.trim() ? t.id(v.id.trim()) : "", v.id.trim() ? "" : null, t.end, "", t.bye, v.me.trim() || ""].filter(x => x !== null).join("\n").replace(/\n{3,}/g, "\n\n");
    out.textContent = (v.lang === "cs" ? "Předmět: " : "Subject: ") + subject + "\n\n" + text;
    mail.href = `mailto:${encodeURIComponent(v.to.trim())}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
  }
  f.addEventListener("input", build); f.addEventListener("change", build);
  if (document.documentElement.lang === "cs") f.querySelector('[name="lang"][value="cs"]').checked = true;
  document.getElementById("gd-copy").addEventListener("click", e => { navigator.clipboard && navigator.clipboard.writeText(out.textContent); const b = e.currentTarget, o = b.textContent; b.textContent = document.documentElement.lang === "cs" ? "Zkopírováno" : "Copied"; setTimeout(() => b.textContent = o, 1200); });
  window.QRX && QRX.bar(document.getElementById("gd-x"), {
    id: "gdpr", name: "gdpr-request", title: () => "GDPR",
    blocks: () => out.textContent.trim().split(/\n{2,}/).map(par => ({ k: "p", runs: [{ t: par }] })),
  });
  build();
})();
