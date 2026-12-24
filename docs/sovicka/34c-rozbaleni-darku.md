## 34c. Rozbalení dárku a vzhled dárku (14. 12. 2026)

Zadání správce hry (14. 12. 2026): dárek od Mudrlanta přijde zabalený v obalu podle příležitosti, který správce vybere, a po přijetí
se pořádně rozbalí (zavrtí se, povolí mašle, blikne to, vyletí konfety a postupně se ukáže obsah). Logika obalů je `nest-obaly.js` (část `nest.js`, API `Nest.WRAPS`, `Nest.WRAP_IDS`, `Nest.cleanWrap`, `Nest.wrapArt`,
`Nest.wrapForDay`), okno rozbalení `nest-rozbaleni-ui.js` (část `nest-ui.js`, volá ho Burza v `nest-burza-ui.js`). Obrázky obalů jsou
`icons/hnizdo/darek-<obal>.webp` (popis a prompty v `docs/obrazky/70-obaly-darku.md`); nejsou v precache `sw.js`, načtou se, až
jsou potřeba. Server je SQL blok 70 (schéma 70, spolu s barvou dospělého z oddílu 34b). Testy `tests/nest-obaly.test.js`,
`tests/nest-rozbaleni-ui.test.js`, `tests/sql-nest-mudrlant.test.js` a `tests/e2e-nest-mudrlant.test.js`.

- **Obaly** (pořadí ve výběru): Obyčejný (`mudrlant`, hnědý papír se zelenou mašlí), Vánoční (`vanoce`), Novoroční (`novy-rok`),
  Velikonoční (`velikonoce`), Valentýnský (`valentyn`), Narozeninový (`narozeniny`), Prázdninový (`leto`) a Slavnostní (`slavnostni`).
  Každý obal má svoje barvy pozadí, záře a konfet (třída `.hn-wrap-<obal>` v `src/input.css`): Obyčejný hnědá a zelená, Vánoční
  červená, zlatá a bílá, Novoroční tmavě modrá, zlatá a stříbrná, Velikonoční pastelově žlutá, zelená a růžová, Valentýnský růžová
  a červená, Narozeninový tyrkysová, fialová, žlutá a růžová, Prázdninový žlutá, oranžová a tyrkysová, Slavnostní zlatá a vínová.
- **Vzhled dárku v okně Od Mudrlanta › Dárek**: u všech druhů dárku (vejce, tvor, mladý tvor, karta, balíček karet, balíček věcí) je vedle
  poznámky výběr Vzhled dárku s malým obrázkem obalu. Předvybraný je obal podle dne, kdy dárek přijde (pražský den, u naplánovaného dárku
  den doručení, oddíl [34b](34b-mudrlant.md)): 1.–26. 12. Vánoční, 27. 12.–6. 1. Novoroční,
  od neděle týden před Velikonoční nedělí po Velikonoční pondělí Velikonoční, 7.–14. 2. Valentýnský, jinak Obyčejný. Správce ho může
  změnit. Nabídka na Burze obal nemá.
- **Server** (blok 70): `nest_admin_wraps()` je seznam obalů (stejný jako `Nest.WRAP_IDS`, hlídá test). Dárek si obal pamatuje
  v `nest_admin_grants.wrap` (výchozí `mudrlant`, tvar `^[a-z-]{1,24}$`), schránka ho vrací v řádku dárku (`nest_admin_grant_json`:
  `wrap`). Aplikace posílá dárek přes `dev_nest_grant(p_to, p_kind, p_payload, p_note, p_wrap)`: neznámý obal odmítne „Neznámý vzhled
  dárku“, obsah, limity a zápis jsou stejné jako u čtyř parametrů (starší aplikace volá ty a dárek přijde v Obyčejném obalu).
- **Schránka (Burza › Kamarádi › Dárky)**: dárek od Mudrlanta je překvapení. Místo obsahu je obrázek obalu, nadpis Dárek od Mudrlanta,
  věta Co je uvnitř, uvidíš po rozbalení. a poznámka. U mladého tvora zůstává věta, proč zatím nejde přijmout (chybí volné hnízdo),
  a stejně tak u ochrany série a pomůcek, když jich má hráč plný počet (`nest-pomucky-ui.js`, oddíl [34b](34b-mudrlant.md)).
  Dárek od přítele ukazuje obsah jako dřív.
- **Rozbalení** (po Přijmout, u dárku od Mudrlanta i od přítele, a po koupi či vyhrané dražbě balíčku od Mudrlanta na Burze): okno
  přes celou obrazovku v barvách obalu. Dárek se vrtí čím dál víc, mašle povolí, blikne světlo a vyletí konfety v barvách obalu,
  dárek zmizí a ukáže se obsah: balíček věc po věci (peříčka, předměty, vejce, karty, balíčky karet, jako dřív v okně balíčku),
  vejce se září a větou „Co se z něj vylíhne, ukáže až líhnutí.“ (druh neřekne nikdy, přání hráče 23. 12. 2026), tvor se jménem, druhem a fází (barvu dospělého neprozradí ani
  u vejce, ani u mladého tvora, i když ji vybral Mudrlant: je to překvapení až v dospělosti, přání hráče 14. 12. 2026), karta s obrázkem (klepnutím se zvětší). Pod obsahem je, kde dárek je (Karta je ve Sbírce karet. / Vejce je ve skladu
  vajec, nebo tam, kam ho už mezitím dalo druhé zařízení. / Je v Sovím lese. / Čeká u babičky sovy na volné hnízdo. / Je ve Vánočním krmítku. / Je v hnízdě.), a Hotovo, které vrátí
  Burzu. Dárek od přítele se rozbalí v Obyčejném obalu s nadpisem Dárek a řádkem Od: <jméno> (bez skloňování jako v Dárcích),
  balíček z Burzy s nadpisem Balíček z Burzy je tvůj
  či Vyhraná dražba: balíček je tvůj. Klepnutí kamkoli rozbalení urychlí (vrtění rovnou otevře, záblesk rovnou ukáže obsah,
  postupné vyskakování dokončí naráz), Escape přeskočí na obsah a pak okno zavře. Kdo si nepřeje pohyb (`prefers-reduced-motion`),
  uvidí jen krátké zastavení a prolnutí. Okno se vejde bez posouvání na 360×640 i 390×780, ve světlém i tmavém režimu. Dřívější
  samostatné okno rozbalení balíčku (Rozbalit, Uvnitř bylo) nahradilo toto společné.
- **Vánoční obal** má od 24. 12. 2026 místo toho vlastní scénu s příletem Mudrlanta a odhalením věc po věci (oddíl [101](101-vanocni-darek.md)).
- **Když se obrázek obalu nenačte** (bez sítě, chyba): okno místo něj ukáže obrázek Obyčejného obalu, a když chybí i ten, obrázek
  dárku od sovy (`darek-od-sovy.webp`, ukazuje ho i náhled balíčku v Burze).
- **Ochrana série a pomůcky** (24. 12. 2026, schéma 105): samotná má v okně velký obrázek se štítkem počtu, jméno a větu, co dělá.
  V balíčku je z každého druhu dlaždice s počtem. Co se nevešlo, řekne věta pod obsahem („Ochrana série se nevejde, máš plný počet.
  Počká na tebe v Dárcích.“).
