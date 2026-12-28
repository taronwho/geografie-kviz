## 127. Kvíz dne a Dnešní otázky jen ze známých věcí, bez opakování (od 28. 12. 2026)

Přání uživatele 26. 12. 2026: „Udělej ještě kontrolu kvízu dne a denních otázek“ (stejně jako Váhy, Tajemná otázka a Seřaď to: opravdu známé věci, nic se nemá vracet, žádné chyby).

**Co kontrola ukázala** (871 otázek od 11. 11. do 26. 12. 2026 a 4 912 odpovědí hráčů): 20 věcí se za 46 dní objevilo dvakrát, otázky na neznámé věci měly 33 % správně (známé 60 %), některé druhy otázek byly jen tip (desetiletí 27 %, autor uměleckého díla 26 %, při náhodném výběru je to 25 %) a u 23 % věcí vypadla nejpodobnější možnost (Neptun dostal Sextant místo Saturnu).

### Výběr (`denni-vyber.js`, od `FROM` = 28. 12. 2026)

- **Seznam známých věcí:** `scripts/denni-zname.txt` (9 660 věcí v 16 tématech), z něj `node scripts/build-denni-zname.js` sestaví `denni-zname.js`. Úroveň 1 zná skoro každý, úroveň 2 zná většina lidí nebo ji z popisu a možností odvodí. `+Název` je věc, kterou data mezi známými nemají (`k`), ale zná ji hodně lidí (Othello, Sen noci svatojánské, Harry Potter po dílech). **Vlajky jsou v seznamu všechny** (197 států, přání uživatele 26. 12. 2026), hlídá to `ALL` v sestavovacím skriptu. **Změna seznamu přeskládá naplánované dny**, po 28. 12. 2026 ji proto dělej jen s novým datem.
- **Dnešní otázky** projdou celý seznam tématu, teprve pak se něco vrátí. **Kvíz dne** má první čtyři otázky z úrovně 1 a zbytek z úrovně 2, každá úroveň se střídá dokola. Stejná věc není v obou hrách blíž než 30 dní od sebe (`APART`). Nejkratší odstup téže věci v jedné hře jsou tři čtvrtiny kola (`RECENT`).
- **Jak dlouho to vydrží bez opakování:** Dnešní otázky geologie 213 dní, umění 349, mytologie 356, technika 414, vlajky 424, chemie 447, ostatní 1,3 až 3,7 roku. Kvíz dne vlajky 8 měsíců, geologie 10 měsíců, ostatní 1,3 až 3,5 roku, biologie přes 5 let.
- **Hádací druhy jen u známých věcí** (`adjust`, přání uživatele 26. 12. 2026: „autor díla často může být známý“): autor obrazu, knihy, písně a hry, režisér, architekt a vynálezce zůstávají vždy. Tvůrce seriálu nebo pohádky, studio, vzorec, sloh, pořadatel, zakladatel, mýtus, skupina, svátek, jednotka a původ pohádky jen u věcí z ručního seznamu `scripts/denni-otazky.txt` (autor Krtečka, studio Lvího krále, vzorec vody, svátek svatého Mikuláše). U ostatních se hra ptá na název.
- **Desetiletí ob jedno** (`spacedDecades`, stejné přání): možnosti jsou 30., 50., 70. a 90. léta, ne čtyři po sobě, takže stačí znát dobu zhruba. Jen u filmů, seriálů, pořadů, večerníčků, komiksů, elektroniky, softwaru, letadel, aut, firem, vynálezů a raket, nejstarší nabízené desetiletí je v `DECADE_SINCE`. Věci se sporným rokem mají v seznamu řádek `bez desetiletí:`.
- **Řád** („Do kterého řádu patří?“) jen u savců, ptáků, hmyzu, plazů a obojživelníků. Čeledi rostlin a hub a řády ryb a bezobratlých zná málokdo, tam se hra ptá na název (`TAXON_CATEGORIES`).
- Století jen od 18. století. Časové otázky jen čtyř druhů (kdo se mohl a nemohl potkat, kdo se narodil dřív, co bylo dřív) a bez jmen, která mají dvě věci z různých let (Bídníci román a muzikál).
- **Ukaž na mapě a Seřaď** dál nejméně jednou za tři dny (oddíl o druzích, `daily-quiz-druhy.js`), také jen ze seznamu.
- Dny do 27. 12. 2026 a archiv zůstávají beze změny.

### Samozřejmosti se neptají (`EASY_FROM` = 30. 12. 2026)

Přání uživatele 28. 12. 2026 k otázce na mlhu: „Takováto otázka mi přijde zase až příliš jednoduchá.“

- Řádky `0:` v `scripts/denni-zname.txt` (520 věcí, `EASY` v `denni-zname.js`): věci, které z popisu pozná každý bez přemýšlení. Od 30. 12. se na ně neptá Kvíz dne ani Dnešní otázky.
- Řádky `0 jinak:` (44 věcí, `ONLY_KINDS`): na název se neptá, na jiný údaj ano (autor, rok, vzorec). Druh otázky se losuje znovu, dokud nevyjde jiný než název.
- Otázek „Co to je?“ na samozřejmost tak ubylo ze 157 na 0 za rok v Kvízu dne a z 346 na 0 v Dnešních otázkách. Vlajky v seznamu samozřejmostí nejsou, zůstávají všechny.
- **Ukaž na mapě a Seřaď** se od stejného dne posouvají v seznamu o skoro dvě pětiny (`nthOrder`), ne o tři: v kratším seznamu by se jinak podobná řada vrátila za pár dní.
- Rozehrané dny 28. a 29. 12. zůstaly stejné (otisk hlídá `tests/denni-vyber.test.js`).
- Víkendový kvíz bere jen věci, které kolem víkendu nejsou v denních hrách, takže se u dvou víkendů roku 2028 změnil výběr. Okruhy Materiály kolem nás a Bohové Egypta a severu proto dostaly tři nové ručně psané otázky.

### Otázky a možnosti

- Možnosti od 28. 12. nevypadnou kvůli stejnému krátkému popisu (`composeRound` s `daily`, `choiceConflict` se `sameText: false`): k Uranu jsou zase Saturn, Mars a Merkur.
- Popis: iniciály a zkratky nekončí větu („David O. Selznick“), popis nezačíná uprostřed článku bez jména odpovědi, věta se jménem nesprávné možnosti se vynechá místo zakrytí.
- Jídlo: na zemi původu se neptá u sporných věcí (`NO_ORIGIN`: halušky, vafle, whisky, chilli con carne), k sýrům není možnost Indie, možnosti jsou jen země, ze kterých v tématu něco je.
- Znění podle druhu: Které souhvězdí to je, Která skupina látek to je, Co je to za zařízení. Včelka Mája je seriál, ne anime. V mytologii „Kdo to je?“ jako ve všech tématech.
- Panovníci s dvěma trůny v různých stoletích (Napoleon, František I., Zikmund, Rudolf Habsburský) nemají otázku na století. Lidové pohádky (Popelka, Červená karkulka, Šípková Růženka) nemají otázku na autora.
- Druh a jeho zástupce nejsou spolu mezi možnostmi (`PART_OF` v `quiz-core.js`: antibiotikum a penicilin, avantgarda a kubismus).

### Opravy dat (`scripts/oprava-dat.mjs`)

Písmo 19 jazyků (kazaština cyrilice, tamilština tamilské písmo, romština latinka, dřív všude špatně arabské písmo nebo dévanágarí). Hmotnosti vajec a mláďat místo dospělých zvířat (70 položek bez hmotnosti), vznik Shakespearových her místo roku tisku 1623, Hledání ztraceného času, Satirikon, Zlatý osel, vzorce (HCN), jednotky, země původu (salát Caesar Mexiko, brownie USA), délka Harryho Pottera a Návratu krále, rozměry Poslední večeře, Oldřich Nový narozen 1899, překlepy. Patnáct známých zvířat (zebra stepní, klokan obrovský, mamut srstnatý), Emil Hácha a Boleslav II. jsou nově mezi známými. Opravy platí v denních hrách od 28. 12. 2026 (`pu`, `ks`). Brachiosaurus (27. 12. 2026): délka 22 m a hmotnost 46,9 t místo 30 m a 58 t, v denních hrách od 1. 1. 2027 (oprava má vlastní den, pole `day`). Zdroje: Natural History Museum (Dino Directory) a Wikipedie (18 až 22 m, 28 až 47 t). Po novém sestavení dat témat se skript pustí znovu a po něm kalendář řetězů. Změna dat, která se řetězů netýká, stačí ověřit: `node scripts/build-retezovka-kalendar.mjs --overit` (pár minut).

Chybné hmotnosti byly i ve hře Hádej, co jsem (Vážíš víc než 1 kilogram?): 36 zvířat odpovídalo opačně (čáp bílý, vydra říční, tučňák císařský), 11 na hranici kilogramu teď odpoví, že se to nedá jednoznačně říct. Opraveno i Salát Caesar, Brownie, Hledání ztraceného času a názvy Mochi, iCarly a Bluey (`scripts/hadej-co-opravy.json`, `.mjs`). Hádanky dne zůstávají stejné.

### Rychlost

Výběr nesprávných možností (`buildItemChoices`) porovnával každou položku kategorie s každou. Teď skončí u třetí možnosti: z 19 ms na 3,6 ms na otázku, výsledek je stejný (ověřeno na 2 365 otázkách). Týká se všech kvízů.

### Vzhled na telefonu

- Nový modul `denni-vzhled.js` (globálně `MudrlantDenniVzhled`, v `app.js` konstanta `Denni`): postup jako políčka, kompaktní verdikt, odznak XP s rozpisem, náznak dalšího textu pod okrajem a tlačítko na další hru dne. Jen funkce data → HTML, bez stavu. Styly mají v `src/input.css` předponu `den-`, testy jsou v `tests/denni-vzhled.test.js`.
- Úvod Kvízu dne i Víkendového kvízu: karta s nadpisem a ikonami témat se nikdy nesmrskne (`data-intro-card`, `shrink-0`), na nízkých displejích mizí okraje a vedlejší text. Začít kvíz je přilepené dole, takže je vidět i na 320×568. Rozměry 360×640, 375×667, 390×780 a 320×568 hlídají `tests/e2e-daily-quiz.test.js` a `tests/e2e-weekend-quiz.test.js` podmínkou, že karta uvnitř nic neuřezává.
- Postup v hlavičce: 10 políček v Kvízu dne, 16 v Dnešních otázkách. Zelená je správně, červená šrafovaná špatně (rozdíl není jen barvou), obrys je právě otevřená otázka. Čtečka dostane větu „Hotovo 3 z 10, správně 2“.
- Verdikt po odpovědi má v obou hrách stejnou podobu jako v Řazení: sova, nadpis s body, správná a tvoje odpověď (klepnutím se otevře popis) a jeden odznak XP s rozpisem „za co“. Stejnou podobu má i Víkendový kvíz (oddíl 148). Trénink a výzvy mají dál původní velký verdikt.
- V Kvízu dne se po odpovědi neukáže spodní lišta, vrátí se až na výsledku. V Dnešních otázkách zůstává.
- Po odpovědi na mapě je hned pod verdiktem mapa s vyznačeným místem i tipem. Seznam „Kolik bodů za jakou vzdálenost“ se otevírá přes mapu a neposouvá ji. Výprava Na mapě se nemění.
- Výsledek Seřaď je na nízkém displeji zhuštěný a vejde se bez posouvání, u špatně zařazené položky je „tvoje 3. místo“.
- Časové souvislosti se čtyřmi věcmi neukazují jména dvakrát: na nízkém displeji jsou obrázky přímo v tlačítkách možností, na vyšším je panel s obrázky a jmény nad nimi. Když se některé slovo vedle obrázku nevejde celé (Rabíndranáth), všechny čtyři možnosti přejdou na obrázek nad textem, případně na menší písmo (`fitChoices` v `time-questions.js`, kroky `data-krok` v `src/input.css`). Hlídá to `tests/e2e-time-questions.test.js` na nejdelších slovech z `data/souvislosti.json`.
- Obrázky u možností Časových souvislostí jsou vždy u všech čtyř, nebo u žádné (přání uživatele 26. 12. 2026, `hasThumbs` v `time-questions.js`). Když některá položka obrázek nemá nebo se nenačte, zmizí všechny: v tlačítkách zůstanou jména na střed a v panelu věta, co se porovnává (`dropPhotos`). Ikona místo obrázku se už neukazuje. Výška panelu i tlačítek zůstane, ať odpovědi neuskočí. Osobnost v zadání má při chybějící fotce ikonu dál.
- Popis nebo název v panelu otázky je větší a na střed, u delšího textu je dole přechod, dokud je pod okrajem další text.
- Když se obrázek otázky nenačte, je u něj Zkusit znovu. Adresa se přitom zjistí znovu z dat tématu (`questionImageUrl` v `app.js`), protože otázka připravená bez obrázku ji uloženou nemá. Po druhém neúspěchu se zdarma otevře popis, u vlajek fakta. Bod to nestojí (neplatí ve výzvách a u Bosse). Hlídá `tests/e2e-photo-source.test.js`.
- Oslava odznaku během hry je malý štítek nad spodním tlačítkem jen se jménem odznaku a s další otázkou zmizí.
- Výsledek Kvízu dne: vedle skóre moje místo a kolik chybí k místu výš, mřížka s fajfkami a křížky otevře Moje odpovědi (rozpis i bez přihlášení), série a Minulé dny jsou vedle sebe a dole je vedle Domů tlačítko Dál s první nehranou hrou dne.
- Poslední dnešní otázka končí souhrnem: okno Dnešní otázky s počtem správných a tlačítkem na další hru dne.
- Pořadí a kalendáře: na řádek pořadí jde klepnout celý, dny a šipky v Minulých dnech a v sérii mají dotykovou plochu 44 px (okno se všemi hrami má na nízkém displeji dny 36 px vysoké, aby se vešlo bez posouvání).
- Texty: žádný text v aplikaci nekončí třemi tečkami („Načítám pořadí“, ne „Načítám pořadí…“). Hlídá `tests/no-ellipsis.test.js`, výjimkou jsou zástupné texty polí v `topics/`.

### Kontroly

`tests/denni-vyber.test.js`, `tests/daily-quiz*.test.js`, `tests/denni-sameness.test.js`, `tests/jednoznacnost.test.js`, `node scripts/build-denni-zname.js --kontrola`, vzhled `tests/denni-vzhled.test.js`, `tests/e2e-daily-quiz.test.js`, `tests/e2e-time-questions.test.js`.
