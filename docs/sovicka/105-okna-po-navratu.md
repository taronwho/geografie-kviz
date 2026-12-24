## 105. Okna po návratu do Hnízda a pár, který drží pohromadě (24. 12. 2026)

Opravy z kontroly Hnízda (místa a přechody tvorů).

### Okna po návratu (`nest-udalosti-ui.js`)

- **Chyba:** po delší pauze se ukázala jen jedna událost. Když odletěli dva tvorové, zchladlo vejce a vejce ve skladu vychladlo, hráč se
  dozvěděl jen o prvním odletu.
- **Teď se dozví o všem, nejvýš ve třech oknech po sobě:**
  1. Odlety, zchladlá a vrácená vejce, vejce uklizená do skladu a nemoci. Jediná věc má okno jako dřív, víc věcí je v přehledu „Co se
     v Hnízdě stalo“: řádek na druh události, v něm jména (nejvýš tři, jinak dvě a kolik je dalších). Od pěti řádků jsou vysvětlivky jen
     u nemocí (lék).
  2. Dospělost: jeden nebo dva tvorové mají každý své okno s odhalením karty, tři a víc jedno okno „Noví dospělí tvorové“ s tlačítkem
     Ukázat karty.
- **Drobnosti** (nové vejce od Mudrlanta, šála, dárek strážce, nový obor, stěhování do domova) jsou věty v prvním okně. Co se do přehledu
  nevejde bez posouvání (`ROOM`), řekne krátká zpráva po zavření posledního okna. Samotné drobnosti jsou krátká zpráva jako dřív.
- **Pořadí:** tlačítko Dál otevře další okno v tomtéž, po zavření křížkem, klepnutím vedle nebo tlačítkem Zpět se další ukáže samo. Odejde-li
  hráč z Hnízda, zbytek počká na jeho návrat.
- **Přes otevřené okno se nic neotevře** (`BLOCKERS`): události můžou přijít i později než první vykreslení, okno počká, až hráč to své
  zavře. Proměna tvora má přednost jako dřív, karty a okna průvodce, novinky a převzetí vejce přijdou až po událostech.
- **Ukazuje se jen to, co pořád platí** (`live`): tvor, který je po synchronizaci v pořádku, okno o odletu nedostane, vyléčená nemoc také ne.
- **Testy:** `tests/nest-okna-navrat.test.js` a `tests/e2e-nest-okna.test.js`.

### Pár v lese

- **Chyba:** tvor, kterému hráč nevybral větev (`pe` -1), sedí na první volné. Když z lesa odešel kdokoli před ním (domů, do divočiny, na
  Burzu), všichni za ním se o místo posunuli a pár na sousedních větvích se rozpadl. Námluvy pak běžely znovu od začátku.
- **Oprava** (`nest-par.js` `keepPerch`): při vzniku páru si oba zapamatují větev, na které sedí. Platí i pro pár, který už je. Čas výběru
  (`peAt`) se posune jen o pár jednotek: při sloučení přebije starý stav bez větve, výběr hráče ho přebije vždy. Starší verze aplikace
  poli rozumí. Dvě zařízení, která viděla pár na jiných větvích, vyberou po sloučení stejně.
- Ostatním tvorům se větev nezapisuje, sedají si na první volnou jako dřív.
- **Testy:** `tests/nest-par.test.js`.

### Pravdivé texty

- **Vzít domů** (profil dospělého v lese, Další; `nest-profile.js` `bringText`): když na všech místech bydlí dospělí, text řekne, kdo místo
  uvolní: „Vrátí se do hnízda. Beta odtud odejde do Sovího lesa.“ S víc obsazenými hnízdy „Vybereš si, kam půjde. Kdo tam teď bydlí, odejde
  do Sovího lesa.“ Kdo by odešel, říká `Nest.bringSwap`. Totéž zopakuje i zpráva po návratu.
- **Vypustit** (potvrzení, `nest-les-ui.js` `rolesLost`): u parťáka a strážce hnízda okno napíše, že o ně hráč přijde.
- **Testy:** `tests/nest-okna-navrat.test.js`.
