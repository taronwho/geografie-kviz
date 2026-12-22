## 68. Pohyb otázky: okamžik odpovědi, verdikt, příchod otázky a razítko odznaku (20. 12. 2026)

Přání uživatele (20. 12. 2026): hezké profesionální animace, ale zachovat styl a nepřeplácat. Podle stylového průvodce vizuálu starších her
(méně, ale přesně, každý pohyb něco říká o ději hry) dostala nejčastější interakce aplikace vlastní okamžik odpovědi. Vše je v `app.js`
a v bloku „Odpověď a oslava“ v `src/input.css`.

### Okamžik odpovědi

- Po klepnutí na možnost se **stav zapíše hned** (`submitAnswer`: body, čas zápasu turnaje, statistiky, Kvíz dne, výzva i Víkend na server,
  uložená relace) a hned zazní zvuk. Čeká jen **vykreslení výsledku**: správně **450 ms**, špatně **600 ms**, při „omezit pohyb“ **200 ms**
  (`ANSWER_PAUSE`). Výsledek se vykreslí, jen když je hráč pořád u téže otázky (`holdResult`, kontrola obrazovky, kola a otázky).
- Zvolená **správná** možnost zezelená a krátce nadskočí (`ans-hop`, 280 ms), zvolená **špatná** zčervená a zatřese se (`ans-shake`,
  `chainShake` 420 ms) a **správná** se po chybě rozsvítí zeleně (`ans-lit`, záře přes `filter` 550 ms po 150 ms). Ostatní možnosti
  ztlumí. V rohu správné možnosti vyskočí fajfka, u zvolené špatné křížek (`ans-mark`, `modePop` 300 ms): tvar pomůže i bez rozlišení barev.
  Barvy jsou stejné jako v Bleskovce a Přežití (`ANSWER_TONE`), značky jsou absolutně v rohu, takže tlačítko nezmění rozměr.
- **Psaná odpověď:** okraj pole krátce zezelená, nebo zčervená a pole se zatřese. Pole a odeslání do výsledku nejdou použít.
- Během chvíle se na otázce nic dalšího nezmáčkne (Nevím, nápověda), posouvat jde. Lišta dole se ukáže až s výsledkem a oslavy (úroveň,
  odznak) počkají na výsledek (`answerReveal.held`), ať nezakryjí obarvené možnosti.
- Platí pro všechny hry s běžnou otázkou: trénink, Dnešní otázky, Učení a procvičování, Kvíz dne, Víkendový kvíz, výzva i zápas turnaje.
  **Boss týdne** obarví možnosti stejným pomocníkem (`markChoiceButtons`, výsledek zůstává na místě jako dřív, Nevím a vypršený čas jen
  rozsvítí správnou) a psaná odpověď v souboji nadskočí nebo se zatřese. **Bleskovka, Přežití a Půlnoční výzva** mají stejné barvy,
  značky i pohyb (časy z `modes.js` se nemění). Bez pauzy zůstává Nevím, otázka na mapě a číselné otázky.

### Verdikt výsledku

- Výsledek se jen krátce prolne (`res-in`, 200 ms, bez posunu), ať vynikne verdikt.
- Správně: sova vyskočí (`modePop` 300 ms) a štítek „+N XP“ i počítadlo bodů hry o 120 ms později.
- Špatně (i Nevím): sova se jemně skloní a vrátí (`verdictBow` 700 ms), rámeček Správná odpověď jednou měkce zazáří zeleně (1 s). Bez
  třesení, chyba už se ukázala na tlačítku.
- Pohyb jen při prvním vykreslení po odpovědi (`freshVerdicts`): překreslení výsledku (popis z Wikipedie, téma načtené později) ani
  znovu otevřený výsledek nic nepřehraje. Totéž platí pro značky fajfky a křížku na tlačítkách.

### Příchod otázky a nápověda

- Nová otázka přijede o 12 px zprava za 220 ms (`q-in`) místo obecného `fade-in`, i v Bleskovce a Přežití (tam jen poprvé, překreslení
  kvůli zlaté otázce nic nepřehraje). Překreslení po nápovědě stojí. Během příjezdu má `#app-content` skrytý vodorovný přesah, takže
  se neukáže posuvník. Testy, které měří přesah obrazovky, proto měří až po doběhnutí příjezdu (jako po `fade-in`).
- Právě odemčená nápověda: její zlatá tečka v počítadle „Nápovědy 2/4“ vyskočí a záložka jednou zazáří zlatě (900 ms), i v Bossovi.

### Oslava nového odznaku

- Karta oslavy (i malý štítek během hry) přijede shora (`cele-in`, 340 ms), protože je nahoře pod hlavičkou.
- „Nový odznak“ ukazuje místo obecné sovy **symbol odznaku** ve stejné medaili jako v Odznacích (`badgeCelebrationArt`, `medalHtml`,
  `icons/topics/odznak-*.webp`) a medaile dopadne jako razítko (`sealStamp` 600 ms po 150 ms, pak se rozejde zlatý kruh). Karta má stejnou
  výšku jako se sovou. Nový titul a úroveň dál slaví sova.

### Pravidla pohybu

- Animují se jen `scale`, `translate`, `rotate`, `opacity` a `filter`, rozměry se nemění, nic neuhne pod prstem.
- Při `prefers-reduced-motion: reduce` je hned konečný stav, zůstanou jen barvy a výsledek po 200 ms.
- Pohyby bez zpoždění nemají výplň `both`: posun, který by zůstal na obalu obrazovky, by z něj udělal rámec pro prvky s `position: fixed`.
- Žádné inline styly (přísné CSP), třídy jen v `src/input.css`.
- Test: `tests/e2e-question.test.js` (okamžik odpovědi, verdikt, nápověda a razítko odznaku s pohybem i bez něj).

### Hlavička: XP pruh přiteče a Mudrlant reaguje (22. 12. 2026)

Poslední vlna vizuálu starších her (návrh 8). Modul `hlavicka-pohyb.js` (`MudrlantHlavicka.paint`) volá `app.js` (`updateControlsUI`) po
každém vykreslení hlavičky s logem a porovná XP, úroveň a prestiž s naposledy ukázaným stavem.

- **Získané XP na stejné úrovni:** pruh doteče z minulé hodnoty (600 ms) a logo jednou mrkne (vrstva `mrknuti`, 240 ms po 300 ms).
- **Nová úroveň:** pruh doběhne do konce, dráha pruhu jednou zazáří zlatě, pruh začne od nuly a doteče na novou hodnotu (1,25 s). Sova
  lehce nadskočí, překvapí se (`prekvapeni`) a pak má v očích srdíčka (`srdicka`), celé do 1,7 s. Text úrovně je hned konečný.
- **Bez pohybu:** úplně první vykreslení po spuštění, méně XP, nová prestiž a „omezit pohyb“. Vzácné mrknutí naprázdno se nedělá.
- **Vrstvy výrazů** jsou hotové obrázky `icons/vyrazy/<výraz>-vek<n>[-monokl][-<barva>].webp` (`look-owl.js expressionSrc`: stupeň
  stárnutí, monokl jako logo, barva obleku, vlastní barva obleku dostane vínovou). Vrstva `.owl-vyraz` leží hned za obrázkem loga (doplňky
  zůstávají nad ní) a po doběhnutí zmizí. S doplňkem v obličeji přes oči (brýle, maska, páska, šnorchl) se výraz vynechá a hýbe se jen
  pruh. Knír nechá oči volné (`eyesFree` v `look.js`).
- Pohyb je WAAPI přes konečný stav a je funkcí času od změny: překreslení hlavičky během pohybu ho jen dovede dál.
- Testy: `tests/look-owl-hlavicka.test.js` (plán, snímky, vrstvy, soubory výrazů), `tests/e2e-owl.test.js` (hlavička v prohlížeči).

### Statistiky: grafy vyrostou (22. 12. 2026)

Návrh 13. Při otevření okna Statistiky pro nadšence pruhy úspěšnosti vyrostou zleva, sloupce vývoje zdola s krokem 20 ms a kalendář
hraní se prolne po týdnech (25 ms). Každá část se rozpohybuje jen při prvním ukázání během jednoho otevření okna (`app.js openStats`,
`ui.grow` pro `statistiky.js pageHtml`). Řazení tabulky, přepnutí období a rozbalení okruhů graf nerozpohybují. Třídy `st-grow-x`,
`st-grow-y`, `st-fade` a pořadí `st-i0` až `st-i22` jsou v bloku „Statistiky: grafy vyrostou“ v `src/input.css`, pohyb jen bez omezeného
pohybu (jen `transform` a `opacity`). Testy: `tests/statistiky.test.js`, `tests/e2e-statistiky.test.js`.

### Sdílený obrázek se scénou hry (22. 12. 2026)

Návrh 14. Sdílený obrázek výsledku Bleskovky, Přežití a Kvízu dne (`share-card.js`, vstup `scene`) má pod hlavičkou pruh scény hry
z úvodu (`icons/uvody/<scéna>.webp`, výřez jako `.hra-hero` na 35 % výšky, krémový rámeček). Karta se scénou má 1080 × 1350 (4 : 5 jako
diplom), zbytek karty je o 270 px níž beze změny. Půlnoční ani ostatní karty scénu nemají. Když se scéna nenačte, vznikne čtvercová karta
jako dřív. Testy: `tests/share-card.test.js`, `tests/e2e-daily-quiz.test.js`.

### Sdílený výsledek Bosse týdne (22. 12. 2026)

Na výsledku souboje (výhra i prohra) je pod verdiktem bílé tlačítko **Sdílet výsledek** (`boss.js resultHtml`, `share`, akce
`boss-share` v `app.js`). Obrázek 1080 × 1350 (4 : 5) kreslí `share-card-boss.js` (část `share-card.js`, kind `boss`, vstup skládá
`boss.js shareCard`) a vypadá jako obrazovka výsledku, jen zjednodušeně: aréna bosse v barvách `boss-theme-<id>`, nahoře logo a týden,
boss (u výhry poražený s hvězdičkami a konfetami, jinak podle stupně), verdikt jako na obrazovce (BOSS PORAŽEN, Vítězství!, „<Boss> padl!“,
u prohry pokus, Boss odolal a zbývající životy), hláška bosse v bílé bublině s ocáskem k bossovi, lišta životů, dlaždice Poškození,
Správně a Srdce, u výhry zlatá karta s emblémem a titulem, dole jméno hráče (jako na diplomu) a adresa hry. Bez tlačítek, společné lišty
a XP. Obrázek se připraví hned při ukázání výsledku a sdílí se jako soubor (`navigator.share`), jinak stáhne
(`mudrlant-boss-<id>-<týden>.png`), počítá se do sdílených obrázků. Text: „Boss týdne v Mudrlantu: Kapitán Mudrlant poražen, 9 z 9
správně, 950 poškození. Zvládneš to taky?“ (u prohry „Kapitán Mudrlant vydržel s 9 % životů“ a „Zvládneš víc?“) a adresa hry
(`boss.js shareText`).
Ocásek bubliny na obrazovce výsledku míří k bossovi vlevo (`.boss-speech-tail-left`), ne k tlačítku. Testy: `tests/share-card.test.js`
(model, rozložení, kreslení), `tests/boss.test.js` (tlačítko, vstup, text), `tests/e2e-boss.test.js` (sdílení PNG a stažení,
`BOSS_SHOTS` uloží karty).

### Moje odpovědi po souboji Bosse týdne (22. 12. 2026)

Přání hráče: po souboji si prohlédnout všechny svoje odpovědi. Každá odpověď souboje se hned uloží do zařízení (`mudrlant.bossOdpovedi`,
`boss-odpovedi.js record`): téma a položka, zadání, začátek zakrytého popisu celými větami (nejvýš 240 znaků, nikdy uprostřed věty),
obrázek otázky (jen Wikimedia nebo obrázky aplikace), správná a moje odpověď, správně či špatně, čas, psaná odpověď, vypršený čas
a Dvojitý úder. Drží se jen týden posledního souboje (nový týden záznam vymaže), schéma databáze se nemění, na server nic nejde.

Vstup **Moje odpovědi** (ikona seznamu, akce `boss-answers`):
- na výsledku souboje (výhra i prohra) vedle Sdílet v hlavičce u bosse. Obě tlačítka jsou v jednom řádku užší a u sdílení je vidět jen
  „Sdílet“ (celý název „Sdílet výsledek“ zůstává pro čtečku), takže výsledek je stejně vysoký a vejde se bez posouvání i na 360×640;
- na úvodu souboje v dolním řádku mezi Zpět a Síní bossů (užší tlačítka), i po znovuotevření aplikace a po výhře, dokud trvá týden.

Tlačítko je jen u pokusu, který má odpovědi uložené (dohrané pokusy týdne, rozehraný souboj ne). Okno (vzhled jako Rozpis otázek po
výzvě) ukáže otázky pokusu v pořadí: číslo, zadání, popis v uvozovkách, správnou odpověď tučně a malý obrázek otázky, pod tím dvě buňky:
moje odpověď (zeleně se zatržítkem, nebo červeně s křížkem; „Čas vypršel“ a „Nevím“, čas na odpověď, psaná) a co odpověď udělala
(Zásah −N s rozpisem 80 + bonus za rychlost, Dvojitý úder ×2, poslední rána jen do zbylých životů; u chyby Srdce −1). Nahoře lepkavě
pokus, Boss poražen nebo Boss odolal, počet správných a poškození, při víc pokusech přepínač pokusů. Klepnutí na otázku otevře okno
s popisem položky (`openItemInfo`, témata otázek se po znovuotevření aplikace dočtou). Seznam se v okně posouvá, okno se vejde na
obrazovku. Pokus z verze před touto úpravou odpovědi nemá, tlačítko se u něj neukáže. Testy: `tests/boss-odpovedi.test.js` (záznam,
popis celými větami, uložení po týdnech, poškození, HTML), `tests/boss.test.js` (tlačítka), `tests/e2e-boss.test.js` (prohra a výhra
přes rozhraní, okno po obnovení stránky).
