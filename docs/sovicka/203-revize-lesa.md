## 203. Revize Sovího lesa (ovládání hotové 31. 12. 2026)

Uživatel 30. 12. 2026: „A ještě revizi uživatelského prostředí sovího lesa to chce a i vzhledu.“

### 203.1 Co dnes nesedí
- Pod názvem je „ve voliéře“. Voliéra je klec, tvorové přitom v lese žijí volně.
- Číslo s pírkem vpravo nahoře (Vzpomínky) nemá popis a plete se s peříčky vedle něj. Stejně tak čepička na kartičce (dnes se může učit).
- Největší tlačítko je Domů, i když se používá nejméně. Dárky se berou po jednom a na dalších stránkách nejsou vidět.
- Větve jsou stejná prkna nad sebou, les vypadá jako police. Kapr leží v kádi na větvi a velcí tvorové stojí na tenkém prkně.
- Dárek zakrývá tvorovi hlavu.

### 203.2 Ovládání
- Řádek s popsanými tlačítky Dárky (s počtem, vezme všechny naráz) a Vzpomínky.
- Kartička vybraného tvora: hlavní je to, co jde dnes udělat (vzít dárek, učit se), Domů je vedlejší. Žádná ikona bez popisu.
- Seznam všech obyvatel, ze kterého se skočí rovnou na tvora.
- Dárek leží vedle tvora, ne přes něj.

### 203.3 Vzhled
- Nový obraz lesa: různě silné větve porostlé mechem, dutina, pařez, palouk a tůňka. Sovy a ptáci sedí na větvích, velcí tvorové stojí na palouku, vodní plavou v tůňce místo v kádi.
- Místo k sezení se vybere podle druhu, přesouvání zůstane.
- Den, soumrak, noc a zasněžená podoba na Vánoce. Obraz se připraví ve vrstvách, ať jde později rozhýbat (oddíl 172).
- Souvisí s oddílem 198 (víc krajů): les je první z nich a stejné ovládání převezmou ostatní.

### 203.4 Upřesnění (31. 12. 2026)
Uživatel chce současný obraz lesa a přechod do něj zachovat. Nový obraz z 203.3 se proto nedělá. Platí úpravy ovládání (203.2) a drobnosti v současném obrazu, vodní a velcí tvorové později odejdou do vlastních míst (oddíl 198.3).

### 203.5 Hotovo (31. 12. 2026)
Ovládání podle 203.2 platí v lese i na všech místech krajiny. Řádek Dárky, Obyvatelé, Vzpomínky a okno Obyvatelé jsou v `nest-obyvatele-ui.js`, kartička tvora v `nest-les-ui.js` má Učit se jako hlavní tlačítko, když není dárek. Dárek leží u nohou tvora. „Ve voliéře“ je pryč. Po přestěhování řekne les jednou větou, že někteří tvorové bydlí jinde, dokud hráč neotevře krajinu (`krajina` v `nest-napovedy.js`).
