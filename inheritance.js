/* inheritance.js: writes a letter for the people who would inherit your bitcoin or Monero.
   It never asks for seed words, PINs or passphrases, and it warns you if something you typed looks like them.
   Nothing is saved or sent: the letter exists only on this page until you print it or download it. */
(() => {
  const form = document.getElementById("ih-form"); if (!form) return;
  const cs = () => document.documentElement.lang === "cs";
  const L = (en, c) => (cs() ? c : en);
  const out = document.getElementById("ih-letter"), warn = document.getElementById("ih-warn");
  const v = n => (form.elements[n] && form.elements[n].value || "").trim();
  const on = n => form.elements[n] && form.elements[n].checked;
  const esc = s => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const para = s => esc(s).replace(/\n/g, "<br>");
  // twelve or more short lowercase words in a row look like a recovery phrase
  const seedish = s => /(?:\b[a-z]{3,8}\b[\s,.;-]+){11,}\b[a-z]{3,8}\b/.test(s.toLowerCase());

  function build() {
    const bad = [...form.querySelectorAll("textarea, input[type=text]")].filter(el => seedish(el.value));
    form.querySelectorAll(".ih-bad").forEach(el => el.classList.remove("ih-bad"));
    bad.forEach(el => el.classList.add("ih-bad"));
    warn.hidden = !bad.length;
    form.querySelector(".ih-xmr").hidden = !on("xmr");
    const coins = [on("btc") && "bitcoin", on("ln") && L("bitcoin on Lightning", "bitcoin na Lightningu"), on("xmr") && "Monero", v("other")].filter(Boolean);
    const name = v("name"), date = new Date().toLocaleDateString(cs() ? "cs-CZ" : "en-GB", { year: "numeric", month: "long", day: "numeric" });
    const S = [];
    const h = t => S.push(`<h3>${t}</h3>`), p = t => t && S.push(`<p>${t}</p>`), li = a => S.push(`<ol>${a.filter(Boolean).map(x => `<li>${x}</li>`).join("")}</ol>`);
    S.push(`<p class="ih-date">${esc(date)}</p>`);
    h(L("What this letter is", "Co je tenhle dopis"));
    p(L(`I ${name ? "(" + esc(name) + ") " : ""}own ${esc(coins.join(", ") || "cryptocurrency")}. Nobody else holds it for me: not a bank, not an exchange. If you're reading this because I can't take care of it anymore, it's now up to you, and this letter tells you how to get to it safely.`,
        `Vlastním ${esc(coins.join(", ") || "kryptoměny")}${name ? " (" + esc(name) + ")" : ""}. Nikdo jiný je za mě nedrží: žádná banka ani burza. Jestli tohle čteš, protože se o ně už nemůžu postarat, je to teď na tobě a tenhle dopis ti řekne, jak se k nim bezpečně dostat.`));
    p(L("<b>Take your time.</b> The coins don't expire and nothing has to happen this week. Anyone who rushes you is a red flag.", "<b>Nespěchej.</b> Mince nevyprší a nic se nemusí stát tento týden. Kdo tě bude tlačit do spěchu, je varovný signál."));
    h(L("Where things are", "Kde co je"));
    li([
      v("device") && L(`<b>Hardware wallet:</b> ${para(v("device"))}`, `<b>Hardwarová peněženka:</b> ${para(v("device"))}`),
      v("backup") && L(`<b>Backup of the recovery words:</b> ${para(v("backup"))}`, `<b>Záloha slov pro obnovu:</b> ${para(v("backup"))}`),
      v("pass") && L(`<b>Passphrase / PIN hint:</b> ${para(v("pass"))}`, `<b>Nápověda k heslu / PINu:</b> ${para(v("pass"))}`),
      on("xmr") && v("xmrinfo") && L(`<b>Monero wallet:</b> ${para(v("xmrinfo"))}`, `<b>Monero peněženka:</b> ${para(v("xmrinfo"))}`),
      v("apps") && L(`<b>Apps I use:</b> ${para(v("apps"))}`, `<b>Aplikace, které používám:</b> ${para(v("apps"))}`),
      v("exch") && L(`<b>Exchange accounts (these work like a bank, ask them about inheritance):</b> ${para(v("exch"))}`, `<b>Účty na burzách (fungují jako banka, zeptej se jich na dědictví):</b> ${para(v("exch"))}`),
      v("amount") && L(`<b>Roughly how much:</b> ${para(v("amount"))}`, `<b>Přibližně kolik:</b> ${para(v("amount"))}`),
    ]);
    h(L("Who can help", "Kdo může pomoct"));
    p(v("helper") ? L(`I trust this person to help you with the technical part: ${para(v("helper"))}. They don't get anything, they only help.`, `Téhle osobě věřím, že ti pomůže s technickou částí: ${para(v("helper"))}. Nic nedostane, jen pomáhá.`)
      : L("If you're not sure about the technical part, find someone you know personally and trust, not someone from the internet.", "Pokud si technickou částí nejsi jistý, najdi někoho, koho osobně znáš a komu věříš, ne někoho z internetu."));
    h(L("How to get to it, step by step", "Jak se k tomu dostat, krok za krokem"));
    li([
      L("Find the hardware wallet and the backup. Don't take a photo of the backup and don't type it anywhere yet.", "Najdi hardwarovou peněženku a zálohu. Zálohu nefoť a zatím ji nikam nepiš."),
      on("btc") || on("ln") ? L("For bitcoin: install the wallet's official app (for a Trezor that's Trezor Suite, from trezor.io) or Sparrow Wallet (sparrowwallet.com) on a computer, and connect the device.", "Pro bitcoin: nainstaluj na počítač oficiální aplikaci peněženky (u Trezoru je to Trezor Suite z trezor.io) nebo Sparrow Wallet (sparrowwallet.com) a připoj zařízení.") : "",
      on("xmr") ? L("For Monero: install Feather Wallet (featherwallet.org) on a computer, or Cake Wallet on a phone, and choose to restore a wallet. Monero has its own recovery words, usually 25 of them (16 in newer Feather wallets). The app asks when the wallet was made (the \u201crestore height\u201d): if you don't know, pick a date safely before, it only takes longer. If the Monero is on a Trezor, Trezor Suite won't show it: connect the Trezor in Feather instead.",
        "Pro Monero: nainstaluj na počítač Feather Wallet (featherwallet.org) nebo do telefonu Cake Wallet a zvol obnovení peněženky. Monero má vlastní slova pro obnovu, obvykle 25 (v novějších peněženkách Feather 16). Aplikace se zeptá, kdy byla peněženka vytvořená (\u201erestore height\u201c): když to nevíš, zadej datum s rezervou dřív, obnova jen potrvá déle. Pokud je Monero na Trezoru, Trezor Suite ho neukáže: připoj Trezor ve Featheru.") : "",
      L("If the device doesn't work or the PIN is unknown, the recovery words restore everything in a new wallet. Type them only into the hardware wallet itself or into one of the apps above, never into a website.", "Pokud zařízení nefunguje nebo neznáš PIN, slova pro obnovu vrátí všechno do nové peněženky. Zadávej je jen do samotné hardwarové peněženky nebo do jedné z aplikací výš, nikdy na web."),
      L("Send a small amount first and check it arrived, then move the rest.", "Nejdřív pošli malou částku a ověř, že dorazila, teprve pak zbytek."),
    ]);
    h(L("Never", "Nikdy"));
    li([
      L("Never give the recovery words to anyone, and never type them into a website, an email or a chat. Nobody legitimate will ever ask for them.", "Nikdy nikomu nedávej slova pro obnovu a nikdy je nepiš na web, do e-mailu ani do chatu. Nikdo poctivý o ně nikdy nepožádá."),
      L("Don't trust \"recovery services\" that contact you, or anyone who wants a share for their help.", "Nevěř „službám pro obnovu“, které se ti samy ozvou, ani nikomu, kdo za pomoc chce podíl."),
      L("Inheritance and tax rules depend on the country. Ask a notary or a tax advisor how to handle it properly.", "Pravidla dědictví a daní závisí na zemi. Zeptej se notáře nebo daňového poradce, jak to správně vyřídit."),
    ]);
    if (v("note")) { h(L("From me", "Ode mě")); p(para(v("note"))); }
    out.innerHTML = S.join("");
  }
  form.addEventListener("input", build);
  document.getElementById("ih-print").addEventListener("click", () => { document.body.classList.add("print-letter"); print(); setTimeout(() => document.body.classList.remove("print-letter"), 500); });
  document.getElementById("ih-save").addEventListener("click", () => {
    const txt = out.innerText.replace(/\n{3,}/g, "\n\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([txt + "\n"], { type: "text/plain" }));
    a.download = L("letter-for-my-heirs.txt", "dopis-pro-dedice.txt"); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    // saved, the old way: a typewriter, no ink ribbon needed
    const btn = document.getElementById("ih-save"), was = btn.textContent;
    btn.textContent = L("Saved. No ink ribbon needed.", "Uloženo. Inkoustová páska nebyla potřeba."); btn.disabled = true;
    setTimeout(() => { btn.textContent = was; btn.disabled = false; }, 2600);
  });
  build();
  addEventListener("qr:i18n", build);
})();
