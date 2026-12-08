# Lumi 🦉 – soustředění bez rozptylování

Rozšíření do prohlížeče, které během soustředění blokuje rozptylující weby. Za každou minutu soustředění sbíráš hvězdy, sovička Lumi z nich roste a skládá na obloze souhvězdí. Všechno je zdarma, bez předplatného a paywallu. Příspěvek je jen dobrovolný.

## Funkce (verze 0.1)
- **Soustředění na čas** (15 min – 2 h nebo vlastní délka) s odpočtem na ikonce v liště.
- **Seznamy blokovaných stránek** (sociální sítě, videa, zprávy, nákupy + vlastní). Blokují se i subdomény.
- **Režim „Jen povolené stránky“**: zablokuje celý web kromě povolených stránek.
- **Hluboké soustředění 🔒**: nejde ukončit, dát pauzu ani měnit seznamy. Dává dvojnásobek hvězd.
- **Pauzy**: nastavitelná délka i počet na jedno soustředění.
- **Plány**: automatické blokování podle dní a času, funguje i přes půlnoc.
- **Zablokuje i už otevřené karty** a po skončení tě vrátí na původní stránku.
- **Statistiky**: dnešní čas, denní cíl, série dní 🔥, týdenní graf, kolikrát tě Lumi zastavila.
- **Odměny**: 7 úrovní sovy a 12 souhvězdí k odemčení.
- **Záloha a obnova dat** (JSON). Nic se neposílá na internet.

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
