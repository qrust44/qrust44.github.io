# Hráz – stop rozptylování

Postav si hráz proti rozptýlení. Rozšíření do prohlížeče, které tě zpomalí před rozptylujícími weby, ohlídá denní limity, umí weby úplně zablokovat a odměňuje soustředění. Grafika je v pixel artu. Maskot je bobr: za každou minutu soustředění dostaneš kládu a bobr z nich staví hráz (7 stupňů od Klacíku po Vodní dílo) a sbírá 12 druhů dřeva. Všechno je zdarma, bez předplatného a paywallu. Příspěvek je jen dobrovolný.

## Jak to funguje (verze 0.4)
Hráz spojuje „zpomalovač“ ve stylu OneSec a tvrdé blokování v jedné aplikaci. Každý seznam webů má jeden **stupeň ochrany**:

| Stupeň | Co se stane, když web otevřeš |
|---|---|
| **Připomenutí** | Zeptá se, jestli tam opravdu chceš. Pak zavřeš, nebo pokračuješ na 5/15/30 min. |
| **Nádech** | Nejdřív pár vteřin dýcháš (s každým dalším otevřením ten den déle), pak se rozhodneš a můžeš říct proč. |
| **Denní limit** | Pustí tě jen na X minut (a případně X otevření) denně, pak je do půlnoci zavřeno. |
| **Blok** | Web je zavřený úplně. |

Navíc:
- **Soustředění na čas** a **plány** dočasně přepnou vybrané seznamy na Blok. **Hluboké soustředění** nejde ukončit, dát pauzu ani nic měnit.
- Když vyprší čas, na který tě Hráz pustila, karta se vrátí na bránu („Čas vypršel“).
- **Úvodní průvodce**: vybereš, které funkce chceš (6 možností), weby a stupně. Co nepoužíváš, se schová.
- **Okno v liště**: soustředění, rychlé přidání webu, na kterém právě jsi, a změna jeho stupně.
- **Statistiky**: čas na rozptylujících webech vs. soustředění, kolikrát jsi odolal(a), limity podle seznamů.
- **Stavba hráze (volitelné)**: kláda za každou minutu soustředění (v hlubokém dvě), bonus za dokončení a +3 klády za každé zavření na bráně (max. 10× denně).
- **Soukromí**: všechno zůstává v prohlížeči, nic se nikam neposílá.

## Jak si to vyzkoušet hned (bez obchodu)
1. Spusť `node build.mjs` (nebo použij hotové zipy ve složce `dist/`).
2. **Chrome / Edge / Brave:** otevři `chrome://extensions`, zapni *Režim pro vývojáře*, klikni na *Načíst rozbalené* a vyber složku `dist/chrome`. Ze zipu ji nejdřív rozbal.
3. **Firefox:** otevři `about:debugging#/runtime/this-firefox`, klikni na *Načíst dočasný doplněk…* a vyber `dist/firefox/manifest.json`. Doplněk vydrží jen do restartu prohlížeče. Natrvalo ho nainstaluješ přes AMO (viz níže).

## Zveřejnění
- **Chrome Web Store:** jednorázový poplatek 5 USD za vývojářský účet. Nahraješ `hraz-chrome-x.y.z.zip`. Při kontrole Google zdůvodníš oprávnění `<all_urls>` a `tabs` (potřebné k blokování stránek).
- **Firefox Add-ons (AMO):** zdarma. Na addons.mozilla.org nahraješ `hraz-firefox-x.y.z.zip`.
- **Microsoft Edge Add-ons:** zdarma, použije se stejný zip jako pro Chrome.

## Úpravy
- Odkaz na dobrovolný příspěvek: `APP.DONATE_URL` v `src/shared.js`.
- Písma: Redaction a IBM Plex (licence OFL, soubory v `src/fonts/`).
- Verze: `version` v `manifest.base.json`.
- Ikony: `node make-icons.mjs` (potřebuje Playwright).
