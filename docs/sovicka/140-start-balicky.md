## 140. Start hry: skripty v balících a hlídač startu (27. 12. 2026)

### 140.1 Co se dělo

Chyby z provozu 27. 12. 2026 ukázaly dvě zařízení, kterým se hra tři a deset minut po nasazení nespustila (`null 'PLAIN'`, `'SPECS'`,
`'MAP_GROUPS'`). Prohlížeč dostal novou stránku a k ní část starých skriptů: GitHub Pages dovoluje brát soubory z mezipaměti 10 minut
a skriptů bylo 256, každý se stahoval zvlášť. Komu už hru drží service worker, tomu se to nestalo, ten má celou verzi pohromadě.

Druhá věc byla délka prvního načtení: 256 souborů, 3,5 MB po stlačení, na slabším telefonu s pomalejším internetem 8,6 s do úvodní obrazovky.

### 140.2 Balíky při nasazení (`scripts/balicky.js`)

- V repozitáři, v testech i při vývoji zůstávají skripty zvlášť, nic se v nich nemění. Balí se až hotová složka webu v `pages.yml`,
  po `duel-motor.js` a před `precache-manifest.js`.
- Skripty z `index.html` se spojí ve stejném pořadí do několika balíků `js/<číslo>-<otisk>.js`, styly do `styl-<otisk>.css` (v kořeni, kvůli
  adresám obrázků). Otisk je z obsahu: změní se obsah, změní se jméno, takže stránka vždy dostane právě ty skripty, ke kterým patří.
- Každý skript běží ve vlastní funkci. Jeho chyba nezastaví další a jde do chyb z provozu jako dřív. Skript s deklarací mimo svůj obal
  nasazení zastaví (`GLOBAL`).
- Balík se spustí, jen když běžely všechny před ním (`guard`). Napůl načtená hra by padala nebo ukládala neúplný postup.
- esbuild jen vynechá komentáře a mezery. Jména proměnných zůstávají, aby šly číst chyby z provozu. Když se při nasazení nestáhne, balíky
  vzniknou bez zhuštění a nasazení projde (varování v běhu).
- Balíky předchozích nasazení zůstávají 7 dní (`js/seznam.json`, `KEEP_DAYS`), aby své našla i stránka z mezipaměti prohlížeče.
- Původní soubory se nasazují dál: Karetní duel si je bere podle potřeby a chtějí je staré stránky.
- Service worker: nasazení dosadí do `sw.js` `BALIKY` a do mezipaměti jdou balíky místo skriptů, které jsou v nich.

Výsledek: 256 skriptů je v 6 balících, po stlačení 2,2 MB místo 3,5 MB.

### 140.3 Hlídač startu (`start-hlidac.js`)

První skript stránky, bez `defer`. Když se některý skript nebo styly nestáhnou, nebo hra 1,5 s po načtení pořád ukazuje „Načítám“
(`#start-nacitam`), stránku jednou sám obnoví. Když to nepomůže, ukáže „Hru se nepodařilo celou načíst“ s tlačítkem Zkusit znovu.
Samo se to opakuje nejdřív za 10 minut, jinak by se hra bez internetu obnovovala dokola. Povedený druhý pokus zapíše do chyb z provozu
„Start až na druhý pokus“ se jménem souboru.

### 140.4 Nový skript

Postup je stejný jako dřív: řádek do `index.html`, `sw.js`, `pages.yml` a `tailwind.config.js`. Do balíku se dostane sám.

Hledání chyby z provozu: ve hlášení je místo jako `js/3-<otisk>.js:12:345`. Ze stejného commitu vznikne stejný balík
(`node scripts/balicky.js <složka> --esbuild=<složka balíčku esbuild>`, verze je v `pages.yml`).

Testy: `tests/balicky.test.js`, `tests/e2e-balicky.test.js` (sestavený web v prohlížeči, service worker, bez internetu, chybějící balík).
