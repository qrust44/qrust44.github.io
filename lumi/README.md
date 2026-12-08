# Lumi 🦉 – méně rozptylování, víc soustředění

Rozšíření do prohlížeče, které tě zpomalí před rozptylujícími weby, ohlídá denní limity, umí weby úplně zablokovat a odměňuje soustředění. Všechno je zdarma, bez předplatného a paywallu. Příspěvek je jen dobrovolný.

## Jak to funguje (verze 0.2)
Lumi spojuje „zpomalovač“ ve stylu OneSec a tvrdé blokování v jedné aplikaci. Každý seznam webů má jeden **stupeň ochrany**:

| Stupeň | Co se stane, když web otevřeš |
|---|---|
| 🌿 **Připomenutí** | Lumi se zeptá, jestli tam opravdu chceš. Pak zavřeš, nebo pokračuješ na 5/15/30 min. |
| 🌬️ **Nádech** | Nejdřív pár vteřin dýcháš (s každým dalším otevřením ten den déle), pak se rozhodneš a můžeš říct proč. |
| ⏳ **Denní limit** | Pustí tě jen na X minut (a případně X otevření) denně, pak je do půlnoci zavřeno. |
| 🧱 **Blok** | Web je zavřený úplně. |

Navíc:
- **Soustředění na čas** a **plány** dočasně přepnou vybrané seznamy na Blok. **Hluboké soustředění 🔒** nejde ukončit, dát pauzu ani nic měnit.
- Když vyprší čas, na který tě Lumi pustila, karta se vrátí na bránu („Čas vypršel“).
- **Úvodní průvodce**: vybereš, které funkce chceš (6 možností), weby a stupně. Co nepoužíváš, se schová.
- **Okno v liště**: soustředění, rychlé přidání webu, na kterém právě jsi, a změna jeho stupně.
- **Statistiky**: čas na rozptylujících webech vs. soustředění, kolikrát jsi odolal(a), limity podle seznamů.
- **Odměny (volitelné)**: ⭐ za minuty soustředění a +3 ⭐ za každé zavření na bráně (max. 10× denně). Sovička roste přes 7 úrovní a odemyká 12 souhvězdí.
- **Soukromí**: všechno zůstává v prohlížeči, nic se nikam neposílá.

## Jak si to vyzkoušet hned (bez obchodu)
1. Spusť `node build.mjs` (nebo použij hotové zipy ve složce `dist/`).
2. **Chrome / Edge / Brave:** otevři `chrome://extensions`, zapni *Režim pro vývojáře*, klikni na *Načíst rozbalené* a vyber složku `dist/chrome`. Ze zipu ji nejdřív rozbal.
3. **Firefox:** otevři `about:debugging#/runtime/this-firefox`, klikni na *Načíst dočasný doplněk…* a vyber `dist/firefox/manifest.json`. Doplněk vydrží jen do restartu prohlížeče. Natrvalo ho nainstaluješ přes AMO (viz níže).

## Zveřejnění
- **Chrome Web Store:** jednorázový poplatek 5 USD za vývojářský účet. Nahraješ `lumi-chrome-x.y.z.zip`. Při kontrole Google zdůvodníš oprávnění `<all_urls>` a `tabs` (potřebné k blokování stránek).
- **Firefox Add-ons (AMO):** zdarma. Na addons.mozilla.org nahraješ `lumi-firefox-x.y.z.zip`.
- **Microsoft Edge Add-ons:** zdarma, použije se stejný zip jako pro Chrome.

## Úpravy
- Odkaz na dobrovolný příspěvek: `LUMI.DONATE_URL` v `src/shared.js`.
- Verze: `version` v `manifest.base.json`.
- Ikony: `node make-icons.mjs` (potřebuje Playwright).
