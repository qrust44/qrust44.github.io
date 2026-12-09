# Sousto – počítání kalorií v telefonu

**Sousto** je webová aplikace (PWA) na počítání kalorií. Je primárně pro anglický trh, čeština je plnohodnotná. Jazyk se vybere podle telefonu a jde přepnout na první obrazovce nebo v Nastavení. Adresa: https://hrot.org/sousto/

Bez účtu a bez serveru: všechno zůstává v prohlížeči v telefonu (IndexedDB). Ven jde jen číslo čárového kódu do Open Food Facts.

## Co umí (fáze 1)
- **Úvodní průvodce:** jazyk, co sledovat (jen kalorie / + bílkoviny / makra / všechno), cíl (zhubnout / udržet / nabrat), údaje o těle → odhad denních kalorií (Mifflin–St Jeor) a cílů, které jde upravit. Nakonec animovaný návod „Přidat na plochu“ zvlášť pro iPhone a Android (na Androidu i tlačítko Instalovat, když to prohlížeč nabídne).
- **Na počítači** se místo aplikace ukáže QR kód „otevři v telefonu“ (jde to přeskočit).
- **Hlavní obrazovka:** kruh „zbývá X kcal“ s ukousnutím, které se posouvá s tím, kolik je snědeno; přes limit zčervená. Pod ním bílkoviny / makra / vláknina, cukr, sůl podle nastavení. Přepínač klidový / tréninkový den (jiný limit kcal, víc sacharidů). Listování dny dozadu.
- **4 tlačítka:** Skenovat (čárový kód kamerou: nativní BarcodeDetector, jinak ZXing; dvě stejná čtení a kontrolní číslice; jde napsat i ručně), Hledat (asi 70 základních potravin + vlastní jídla + oblíbené, bez ohledu na diakritiku), Rychle (jen kalorie a makra), Nedávné (oblíbené a nejčastější za 30 dní, jedním ťuknutím).
- **Produkt chybí v Open Food Facts:** formulář na opsání etikety (na 100 g), uloží se natrvalo.
- Úprava a mazání záznamů s posuvníkem gramáže, „Vrátit“ po přidání i smazání, hvězdička = oblíbené.
- **Offline:** service worker drží všechny soubory, naskenované produkty jsou uložené v aplikaci.
- **Data:** stažení zálohy (JSON), obnovení ze zálohy, smazání všeho.

## Soubory
- `index.html`, `app.css`, `manifest.webmanifest`, `sw.js` (při každé změně souborů zvýšit `V`)
- `js/app.js` obrazovky a logika, `js/i18n.js` všechny texty (EN + CS), `js/foods.js` základní potraviny, `js/store.js` úložiště, `js/scan.js` čtečka a Open Food Facts
- `fonts/` Unbounded a Figtree (OFL), `vendor/` ZXing (Apache 2.0) a qrcode-generator (MIT)
- Ikony: `python3 make-icons.py` (potřebuje Pillow)

## Identita
Barvy: pistácie `#B5D06A`, okurka `#22351C`, malina `#E23D64` (bílkoviny, hlavní akce), žloutek `#FFC83D` (tréninkový den), smetana `#FBFAF3`, noc `#121A10`. Písma Unbounded (čísla, nadpisy) a Figtree (text). Logo: kruh s ukousnutým kouskem vpravo nahoře, slovní značka malými písmeny „sousto“. Tón: kamarád, ne trenér, bez výčitek.

## Dál
2. AI z textu a hlasu (malý backend s limitem na uživatele), 3. AI z fotky jídla a etiket, 4. recepty s proměnnou, „co si mám ještě dát“, nákupní seznam, grafy, váha, série, připomínky, volitelný účet a synchronizace.
