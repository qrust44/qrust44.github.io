/* Hard cases: short dilemmas. Pick a side and you get the strongest argument against it, then you can change your mind.
   No score and no right answers. Your picks are remembered in this browser only. */
(() => {
  const root = document.getElementById("case-list"); if (!root) return;
  const cs = () => document.documentElement.lang === "cs", L = (en, c) => (cs() ? c : en);
  const KEY = "qr:cases";
  // [id, title, the case, choices: [label, the best argument against it]] — each in English and Czech
  const C = [
    { id: "well",
      t: ["The only well", "Jediná studna"],
      q: ["A long drought. One man owns the only well in the valley and asks a price nobody can pay. People are getting sick. May the village take the water?",
          "Dlouhé sucho. Jeden člověk vlastní jedinou studnu v údolí a chce cenu, kterou nikdo nezaplatí. Lidé začínají být nemocní. Smí si vesnice vodu vzít?"],
      c: [[["Yes, take it", "Ano, vzít si ji"], ["If need is enough to take, every shortage becomes a licence to take. And next time nobody digs a well, because nobody digs what others may take.", "Pokud k braní stačí potřeba, každý nedostatek se stane povolením brát. A příště nikdo studnu nevykope, protože nikdo nekope to, co si ostatní smějí vzít."]],
          [["No, it's his", "Ne, je jeho"], ["Property exists so that people can live together in peace. A rule that lets a valley die of thirst to protect one deed has forgotten what it was for. Even Locke said you may only take as much as leaves enough for others.", "Vlastnictví existuje, aby lidé mohli žít spolu v míru. Pravidlo, které nechá údolí umřít žízní kvůli jedné listině, zapomnělo, k čemu bylo. I Locke říkal, že si smíš vzít jen tolik, kolik nechá dost i ostatním."]],
          [["Vote on a fair price", "Odhlasovat férovou cenu"], ["A majority setting someone else's price is still taking, only with more hands raised. And who protects him from the next vote, or you from yours?", "Když většina určí cenu za někoho jiného, je to pořád braní, jen s víc zvednutými rukami. A kdo ho ochrání před dalším hlasováním, nebo tebe před tím tvým?"]]] },
    { id: "hospital",
      t: ["The hospital", "Nemocnice"],
      q: ["Everyone in town may one day need the hospital. Can the town make you pay for it through taxes, even if you never agreed?",
          "Každý ve městě může jednou potřebovat nemocnici. Smí tě město nutit, abys na ni platil přes daně, i když jsi nikdy nesouhlasil?"],
      c: [[["Yes", "Ano"], ["Nobody asked you. If “you benefit from it” were enough, a stranger could wash your car without asking and send you the bill.", "Nikdo se tě nezeptal. Kdyby stačilo „máš z toho užitek“, mohl by ti cizí člověk bez ptaní umýt auto a poslat účet."]],
          [["No", "Ne"], ["If nobody can be made to pay, some things that protect everyone, like vaccination or an ambulance that comes to anyone, get underfunded. Then you are worse off too.", "Když nikoho nejde donutit platit, věci, které chrání všechny, jako očkování nebo sanitka, která přijede ke komukoli, budou mít málo peněz. A pak jsi na tom hůř i ty."]],
          [["Only if I can opt out", "Jen když se můžu odhlásit"], ["Emergencies don't check membership cards. Will the hospital leave an unconscious man outside because he opted out? If not, opting out is free riding with paperwork.", "Pohotovost se neptá na průkazku. Nechá nemocnice venku člověka v bezvědomí, protože se odhlásil? Pokud ne, odhlášení je jen černé pasažérství s papíry."]]] },
    { id: "mice",
      t: ["A hundred mice", "Sto myší"],
      q: ["A new drug, tested on a hundred mice, could save thousands of people. Is the test all right?",
          "Nový lék, otestovaný na stovce myší, by mohl zachránit tisíce lidí. Je ten pokus v pořádku?"],
      c: [[["Yes", "Ano"], ["If what counts is that a being can suffer, then “it saves more of us” is the same argument once used for testing on people who couldn't say no.", "Pokud se počítá to, že bytost může trpět, pak „zachrání to víc z nás“ je stejný argument, jaký se kdysi používal pro pokusy na lidech, kteří nemohli říct ne."]],
          [["No", "Ne"], ["Saying no means real people die who could have lived. Can a principle be right if thousands of people pay for it with their lives?", "Říct ne znamená, že umřou skuteční lidé, kteří mohli žít. Může být princip správný, když za něj tisíce lidí zaplatí životem?"]],
          [["Only if there's no other way", "Jen když to jinak nejde"], ["“No other way” is decided by the people who profit from the cheapest way. Who checks them?", "O tom, že „to jinak nejde“, rozhodují ti, kdo vydělávají na nejlevnější cestě. Kdo kontroluje je?"]]] },
    { id: "key",
      t: ["The spare key", "Náhradní klíč"],
      q: ["The police want a key that opens every encrypted message, to catch criminals. Should messaging apps have to build it in?",
          "Policie chce klíč, který otevře každou šifrovanou zprávu, aby mohla chytat zločince. Měly by ho aplikace na zprávy povinně mít?"],
      c: [[["Yes", "Ano"], ["A key that opens everyone's messages will one day be stolen or abused. Criminals will move to apps without one, and the rest of us will stay open.", "Klíč, který otevře zprávy všech, jednou někdo ukradne nebo zneužije. Zločinci přejdou na aplikace bez něj a otevření zůstaneme my ostatní."]],
          [["No", "Ne"], ["Some crimes really are planned in encrypted chats. Are you saying no court should ever be able to read them, not even to save a child?", "Některé zločiny se opravdu plánují v šifrovaných chatech. Říkáš, že by je žádný soud nikdy neměl smět přečíst, ani kdyby šlo o záchranu dítěte?"]],
          [["Only with a judge's warrant", "Jen se soudním příkazem"], ["Mathematics can't tell a judge from a thief. A door that opens for warrants opens for whoever holds the key.", "Matematika nepozná soudce od zloděje. Dveře, které se otevřou na soudní příkaz, se otevřou každému, kdo má klíč."]]] },
    { id: "money",
      t: ["The perfect copy", "Dokonalá kopie"],
      q: ["You find a way to print banknotes nobody can tell from real ones, and you print a million. Is that different from a central bank creating new money?",
          "Přijdeš na to, jak tisknout bankovky, které nikdo nerozezná od pravých, a vytiskneš milion. Liší se to od toho, když centrální banka vytvoří nové peníze?"],
      c: [[["It's theft", "Je to krádež"], ["If making new money steals from everyone who holds the old, then so does every central bank that prints. Are you ready to say that too?", "Pokud nové peníze kradou všem, kdo drží ty staré, pak krade každá centrální banka, která tiskne. Jsi připravený říct i tohle?"]],
          [["It's what banks do anyway", "Banky to dělají taky"], ["A central bank acts under the law, publishes what it does and can lose its mandate. A counterfeiter answers to nobody, and keeps the money.", "Centrální banka jedná podle zákona, zveřejňuje, co dělá, a může přijít o mandát. Padělatel se nikomu nezodpovídá a peníze si nechá."]],
          [["It's different: banks answer to someone", "Je to jiné: banky se někomu zodpovídají"], ["Answering to someone doesn't change the arithmetic. New money still waters down the savings of people who never agreed to it.", "To, že se někomu zodpovídají, nemění počty. Nové peníze pořád ředí úspory lidí, kteří s tím nikdy nesouhlasili."]]] },
  ];
  let st = {}; try { st = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const T = p => L(p[0], p[1]);
  function render() {
    root.innerHTML = C.map((k, n) => {
      const s = st[k.id] || {}, pick = s.pick;
      const choices = k.c.map((c, i) => `<button type="button" data-case="${k.id}" data-i="${i}" aria-pressed="${pick === i}">${esc(T(c[0]))}</button>`).join("");
      const against = pick != null ? `<div class="hc-against"><p class="hc-k">${L("The best argument against that", "Nejsilnější argument proti")}</p><p>${esc(T(k.c[pick][1]))}</p>
        <p class="hc-change">${s.changed ? L("You changed your mind on this one.", "Tady jsi změnil názor.") : L("Still sure? You can pick another answer.", "Pořád si jistý? Můžeš zvolit jinou odpověď.")}</p></div>` : "";
      return `<article class="hc${pick != null ? " done" : ""}"><p class="hc-n">${n + 1} / ${C.length}</p><h3>${esc(T(k.t))}</h3><p class="hc-q">${esc(T(k.q))}</p><div class="seg hc-c" role="group" aria-label="${esc(T(k.t))}">${choices}</div>${against}</article>`;
    }).join("");
    const done = C.filter(k => st[k.id] && st[k.id].pick != null).length, changed = C.filter(k => st[k.id] && st[k.id].changed).length;
    const sum = document.getElementById("cases-sum");
    if (sum) sum.textContent = done ? L(`${done} of ${C.length} answered, ${changed} changed. `, `Odpovězeno ${done} z ${C.length}, změněno ${changed}. `) : "";
    if (sum && done) { const b = document.createElement("button"); b.type = "button"; b.className = "btn small ghost"; b.textContent = L("Start again", "Začít znovu"); b.onclick = () => { st = {}; save(); render(); }; sum.append(b); }
  }
  root.addEventListener("click", e => {
    const b = e.target.closest("[data-case]"); if (!b) return;
    const id = b.dataset.case, i = +b.dataset.i, s = st[id] || {};
    if (s.pick === i) return;
    if (s.pick != null) s.changed = true;
    s.pick = i; st[id] = s; save(); render();
    const card = root.querySelector(`[data-case="${id}"]`).closest(".hc");
    if (card.getBoundingClientRect().bottom > innerHeight) card.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });
  render();
  addEventListener("qr:i18n", render);
})();
