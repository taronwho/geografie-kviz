## 198. Kam odcházejí dospělí tvorové: víc prostředí (návrh, 30. 12. 2026)

Uživatel 30. 12. 2026: „Taky nevím jestli posílat bohy do sovího lesa“ a „pak uděláme víc prostředí kam budou zvířata odcházet“. První část je hotová, druhá je návrh na později a zatím se nestaví.

### 198.1 Hotovo: božský tvor zůstává doma
Každý božský tvor má vlastní domov a hráč ho má jen jednou, takže místo nikomu nebere. Tlačítko Poslat do Sovího lesa u něj není a `Nest.sendToForest` ho odmítne. Kartu prostředí do Karetního duelu dává dál i z domova. Parťákem ani strážcem být nemůže, ty si hráč vybírá z lesa.

### 198.2 Návrh: pět krajů místo jednoho lesa
| Kraj | Kdo tam odchází |
|---|---|
| Soví les | sovy, lesní ptáci a brouci |
| Pobřeží | mořští a vodní tvorové |
| Louky a rybník | tvorové z luk, zahrad a dvora |
| Savana a poušť | tvorové z horkých krajin, pravěcí |
| Hory v oblacích | bájní a legendární |

- Kraj se pozná podle druhu, do stavu hráče se nic nezapisuje. Místo `forest` v uložení zůstává, takže se nemění schéma a starší aplikace funguje dál.
- Dárky, větve, moudrost, parťák, strážce a páry mají ve všech krajích stejná pravidla jako dnes v lese.
- Kraj se ukáže, až v něm někdo bydlí. Prázdné kraje hra neprozrazuje.
- Každý kraj potřebuje malované pozadí pro den, soumrak a noc a místa k sezení podle kraje (větve, skály, kameny u vody).
- K rozhodnutí před stavbou: rozdělení druhů po jednom, páry z různých krajů a jak se mezi kraji přechází.

### 198.3 Krajina z dálky a přiblížení (přání uživatele 31. 12. 2026)
- **Soví les i přechod Hnízdo ↔ Soví les zůstávají, jak jsou.** Uživatel: „tam už je celkem vymakaný ten animovaný přechod z hlavního hnízda do lesa a zpět“.
- Nad kraji je jeden obraz krajiny z dálky. Klepnutím na místo se kamera plynule přiblíží k němu, jedno z míst je Soví les. Zpět se stejnou cestou oddálí.
- Z lesa jde odejít do krajiny, z ostatních hnízd vede do krajiny nový přechod.
- Přiblížení se skládá jako let do lesa (`nest-prechody-ui.js`): krajina, širší záběr místa a samotné místo, usazené podle změřených kotev, aby při prolnutí nic neposkočilo ani se nerozmazalo.
- Nejdřív jeden obraz krajiny a ukázka jediného přiblížení ke schválení, teprve potom další místa.

### 198.4 Rozmístění tvorů (schváleno 31. 12. 2026)
Připomínka uživatele k první ukázce: „Prázdný les, prázdný les a najednou se objeví ten soví les s místy pro tvory. To nevypadá vůbec plynule.“ Ke druhé ukázce: „Už z dálky jsou vidět velcí tvorové a vypadá to, že jsou to nějací obři. Klidně se ten soví les může skrývat jakoby trochu dál a začne být postupně vidět, až kamera vjede do otvoru lesa.“ Proto platí: **nic se nezjeví naráz a velikosti musí sedět**. Ke třetí ukázce: „Teď se zase objeví z ničeho nic ten soví les.“ Cíl se proto nikdy neprolíná ani neodkrývá z mlhy. Stojí na svém místě od začátku, jen je opravdu daleko (Soví les na konci lesní pěšiny za branou) a roste letem kamery. U otevřených míst jsou tvorové z dálky drobní.

Proti 198.2 je míst šest: k pěti krajům přibyl Prales pod vodopádem, protože tropičtí tvorové nemají kam jinam patřit.

- Každé místo má na stránku šest pevných bodů a každý bod má druh: voda, břeh, větev, skála a podobně. Tvor smí jen na bod, který k němu patří, takže labuť neskončí na větvi a varan ve vodě.
- Hráč smí tvory mezi vhodnými body přesouvat jako dnes na větvích. Když vhodné body dojdou, přibude další stránka, stejně jako v Sovím lese.
- Vzadu je tvor menší a vepředu větší. Na zemi má stín, ve vodě je ponořený a má kolem sebe kruhy a odraz.
- V lese zůstává šest polic beze změny.
- Prázdné místo hra neukazuje a nejmenuje, dokud tam nikdo nebydlí.
- Kdo už je dospělý v Sovím lese a patří jinam, při prvním otevření se přestěhuje a hra to krátce oznámí (uživatel 31. 12. 2026: „Ano“). Dárky, moudrost, parťák, strážce i páry zůstanou.
- Božští tvorové zůstávají doma (198.1).

| Místo | Bod | Kdo tam patří |
| --- | --- | --- |
| Soví les | police | Sýček obecný, Puštík obecný, Sova pálená, Kalous ušatý, Kalous pustovka, Výreček malý, Kulíšek nejmenší, Sýček králičí, Výr virginský, Puštík brýlatý, Výreček americký, Sýc rousný, Puštík bělavý, Sovice krahujová, Puštík bradatý, Výr velký, Výr Blakistonův, Kulíšek trpasličí, Sýkora koňadra, Kos černý, Červenka obecná, Sojka obecná, Straka obecná, Strakapoud velký, Brhlík lesní, Havran polní, Krkavec velký, Drozd stěhovavý, Sýkora modřinka, Pěnkava obecná, Sýkora parukářka, Mlynařík dlouhoocasý, Čížek lesní, Dlask tlustozobý, Křivka obecná, Brkoslav severní, Králíček obecný, Hýl obecný, Holub hřivnáč, Roháč obecný, Tesařík alpský |
| Louka a rybník | voda | Kachna divoká, Labuť velká, Husa landeská, Kachnička mandarinská, Kapr koi, Axolotl mexický, Krevetka sladkovodní |
| Louka a rybník | břeh a kámen | Čáp bílý, Ledňáček říční, Mlok skvrnitý, Ptakopysk podivný, Užovka stromová, Plameňák růžový |
| Louka a rybník | louka | Slepice domácí, Páv korunkatý, Kulík zlatý, Hlemýžď zahradní, Slunéčko sedmitečné, Ruměnice pospolná, Ještěrka obecná, Želvička pro štěstí, Blboun nejapný, Kivi jižní |
| Louka a rybník | větev, plot a molo | Vrabec domácí, Vlaštovka obecná, Stehlík obecný, Zvonek zelený, Dudek chocholatý, Vlhovec červenokřídlý, Cetie jižní, Mandelík fialovoprsý, Vlha pestrá, Poštolka obecná, Sokol stěhovavý, Šídlo královské, Světluška větší, Kvesal chocholatý, Origami ptáček, Robot Šroubek |
| Pobřeží | moře | Kareta obrovská, Chobotnice karibská, Mořský koník, Lochneská příšera, Pelikán bílý |
| Pobřeží | skála | Papuchalk severní, Alkoun úzkozobý, Alkoun tlustozobý, Albatros stěhovavý |
| Savana a poušť | tráva | Pštros dvouprstý, Emu hnědý, Triceratops, Stegosaurus, Brachiosaurus, Velociraptor |
| Savana a poušť | kámen a písek | Varan krajkový, Agama vousatá, Gekon leopardí, Ježura australská, Amfisbaena |
| Savana a poušť | větev akácie | Archaeopteryx, Pterodaktyl, Bennu |
| Prales pod vodopádem | větev | Tukan obrovský, Ara ararauna, Kakadu žlutočečelatý, Kolibřík rubínový, Chameleon pardálí |
| Prales pod vodopádem | list a kámen | Pralesnička strašná, Pralesnička dvoubarevná, Pralesnička barvířská, Pralesnička trojbarvá, Rohatka Boieova, Sklípkan barevný, Goliáš obrovský |
| Prales pod vodopádem | zem | Tinama větší, Nága |
| Hory v oblacích | ledové jezero | Tučňák císařský |
| Hory v oblacích | skála | Dráček, Wyverna, Hydra, Bazilišek, Kokatrice, Ohnivá salamandra, Krtník, Sovice sněžná |
| Hory v oblacích | horská louka | Jednorožec, Hipogryf, Cikavac, Čínský drak |
| Hory v oblacích | výšina v oblacích | Fénix, Pták Noh, Pták z rodu garudů, Aruna, pták úsvitu, Yatagarasu, Pták Ohnivák, Obsidiánový motýl |

### 198.5 Jak na sebe přechody navazují (31. 12. 2026)
Průlet ze čtvrté ukázky uživatel schválil („myslím že už dobré“). Návrh navazování:
- Tři úrovně: **hnízdo → krajina z dálky → místo**. Zpět vždy stejnou cestou, tlačítko Zpět v telefonu vrací o jeden krok.
- Hlavní hnízdo ↔ Soví les zůstává přímý let jako dnes. Z lesa přibude odchod do krajiny.
- Z ostatních hnízd se odletí do krajiny a z ní se klepnutím vybere místo. Zpět se hráč vrátí do hnízda, ze kterého přišel.
- Mezi dvěma místy se jde přes krajinu, přímý let mezi nimi není.
- Čerstvě dospělý tvor letí rovnou na své místo a kamera s ním, bez zastávky na výběr.
- Cesta tam asi 5 s, zpět asi 3 s, klepnutí ji přeskočí. S omezeným pohybem v telefonu jen krátké prolnutí. Let začne, až jsou obrázky načtené.
- Místo i tvorové stojí na svém místě od prvního snímku, nic se neprolíná.
- Tvorové ve scénách nemají krémový okraj samolepky (přání uživatele 31. 12. 2026), kreslí se s maskou `-scena.webp` jako v Hnízdě.
- Nad vodopádem je horská louka místa Hory v oblacích.

### 198.6 Kde v krajině leží jednotlivá hnízda (31. 12. 2026)
Souřadnice všech hnízd a domovů jsou v `scripts/krajina-pokus/mapa-hnizd.py` (procenta obrazu krajiny, skript nakreslí i náhled). Odtud kamera při odletu z hnízda vystoupá a sem se při návratu vrátí.
- Domov leží v prostředí, které k němu patří: pouštní v dunách, horské v horách, mořské u zátoky.
- **Hlavní dub stojí v lese vedle Sovího lesa**, vlevo od brány (uživatel 31. 12. 2026: „hlavní dub je přece v lese“). Tak je to i na dnešním obrazu cesty do lesa. Dub v popředí krajiny se proto z ukázky odstraní a z lesa se odlétá branou ven.
- Polohy odpovídají pozadí domova: krmítko mezi zasněženými jehličnany, lípa u vody, První pahorek ve vodě, Kouzelná paseka v lese.
- Ledová kra leží nahoře u zasněžených hor v dálce, ne v teplém moři (uživatel 31. 12. 2026). S ní i dospělý tučňák: ledové jezero v Horách v oblacích.
- Na telefonu je vidět jen střed obrazu, proto žádné hnízdo neleží u kraje.
- V krajině jsou vidět jen hnízda, která hráč má, a nic nenaznačuje, že existují další.
- Tajemné hnízdo v krajině své místo nemá, aby poloha neprozradila, kdo se vylíhne.

### 198.7 Plynulý odlet z hnízda (návrh 31. 12. 2026, nejdřív zkouška na lípě)
Uživatel: „tam na té mapě žádná hnízda nejsou, jak to bude udělané, aby to vypadalo plynule?“ Mapa zatím jen určuje polohu. Platí stejné pravidlo jako u Sovího lesa: hnízdo stojí na svém místě po celý let.
- Každé hnízdo dostane jeden **spojovací obraz**: uprostřed přesně dnešní obrázek hnízda, okolo domalované okolí, které na okrajích přechází do krajiny v daném místě.
- Při odletu kamera couvá: hnízdo se zmenšuje, kolem se odkrývá jeho okolí, potom celá krajina. V krajině zůstane jako drobný strom, zřícenina nebo oáza. Zpátky stejná cesta obráceně.
- Domov uvnitř (kurník, dílna, jeskyně, sluj) opustí kamera dveřmi, oknem nebo ústím jeskyně. V krajině je vidět chaloupka nebo otvor ve skále. Z Podvodní zahrady se vynoří nad hladinu.
- Drobný obrázek hnízda se do krajiny kreslí jako samostatná vrstva jen tomu, kdo ho má.
- Nejdřív lípa jako zkouška, po schválení ostatní základní hnízda a pak domovy.
- 31. 12. 2026 hotové lety z krmítka, louky, Nebeské terasy, pravěké mýtiny, dračí sluje a skalního štítu (nejdřív místa tvorů, které hráči mají). Výchozí poloha v krajině je v `scripts/krajina-pokus/mapa-hnizd.py`, přesná v `scripts/krajina-pokus/lety/vrstvy.json`.
- Hnízdo má v krajině **skutečnou velikost** vůči stromům: krmítko je jako krabice od bot a visí na velkém smrku, list na louce se z dálky ztratí mezi květinami.
- Louka je od 31. 12. 2026 bez oblohy (přání uživatele), takže se od ní letí rovnou, bez sklápění kamery.

### 198.8 Hotovo v aplikaci (31. 12. 2026)
- Data: `nest-kraje.js` (kdo kam patří, body tvorů, jejich velikost, poloha hnízd a kroky letů). Ve stavu hry se nic nemění, dospělý venku má dál `w = 'forest'` a kraj se pozná z druhu. Dárky, učení, parťák, strážce i páry fungují všude stejně.
- Obrazovka Krajina a lety kamery: `nest-krajina-ui.js`. Kreslí se na plátno, tvorové letí jako kopie skutečných prvků a na konci stojí na bod přesně (`tests/e2e-nest-krajina.test.js`). Obrázky letu se stáhnou předem. Když se nestihnou do 3,5 s, nebo má hráč omezený pohyb, obrazovky se jen prolnou. Klepnutí let přeskočí.
- **Mapa zůstává volná** (uživatel 31. 12. 2026: „Popisky tam takhle být nemůžou mapa není. Vůbec vidět“). Na místech jsou jen malé značky, větší s ikonou pro místa s obyvateli (s dárkem v rohu) a menší tečky pro hnízda. Klepnutí na značku ukáže název a kdo tam bydlí na místě spodních tlačítek, letí se tlačítkem Letět nebo druhým klepnutím.
- Na mapě jsou jen místa, kde někdo bydlí, a hnízda s tvorem nebo vejcem. Tajemná hnízda na ní nejsou.
- Hnízda s vlastním letem: lípa, krmítko, louka, Nebeská terasa, Pravěká mýtina, Dračí sluj, Skalní štít. Ostatní se zatím v krajině měkce rozplynou.
- **Žádný rozmazaný rámeček** (uživatel 31. 12. 2026: „Hlavně je vždycky nějaký rozmazaný rámeček dokola“). Za okraji krajiny je panorama `krajina-pano-<doba>`, na kterém krajina leží přesně uprostřed. Rozostřené zůstává jen úplně za ním ve velmi širokém okně.
- **Stejné světlo hnízda a okolí** (uživatel: „jiná osvětlení těsně kolem toho hnízda než v okolí“). Lípa stojí v háji ve stejném teplém světle jako krajina a do světla hnízda se změní celý obraz naráz. Kolem krmítka pokračuje světlý zimní les, který je i v hnízdě za ním. Pravěká mýtina je z výšky skutečná mýtina a svah s loukou je jeden obraz. Obraz s jiným úhlem pohledu nebo pozadím se přidává až při přiblížení (`near` v `nest-krajina-ui.js`).
- **Ovládání se vynoří pozvolna** (uživatel: „teď to tak jakoby rychle blikne a přijde mi to rušivé“). Před letem mizí 0,45 s, po doletu se objevuje celou sekundu a klepnout na něj jde hned.
- **Tvor sedí v pelíšku po celý let** (uživatel: „až se to úplně přiblíží teprve skočí na správné místo“). Usazení `--hn-bed` platí i pro kopii tvora v letu (`.hn-ride` v `src/input.css`), hlídá test.
- Když leží sníh, je předposlední obraz lípy zasněžený (`let-lipa-zima`) a zelená se do něj promění přes celou obrazovku. Celá zasněžená krajina zatím není.
- **Návrat do posledního hnízda** (uživatel: „mělo by se to vrátit do toho hnízda, kde jsem byl naposledy“). Zpět do hnízda z krajiny i Hnízdo v Sovím lese vedou tam, kde byl hráč naposledy (`homeTarget`), dřív les vedl vždy do dubu.
- **Plynulejší let** (uživatel: „někdy trochu seká“). Zmenšeniny, měkké okraje a dekódované obrazy se připraví před startem, plátno za letu má nejvýš 1,5násobné rozlišení. Zpomalený zkušební prohlížeč: typický snímek 40 → 20 ms, zaškobrtnutí nad 50 ms z 22–50 na 2–13 za let.
- **Odloženo:** cesta z krajiny do dubu má vést přes Soví les (branou do lesa a odtud původním přechodem do dubu). Uživatel 31. 12. 2026: „asi by měla jít přes soví les“, hned potom „to teď asi neřeš“.
