## 72. Speciální domovy tvorů v Hnízdě (21. 12. 2026, schéma 91)

Plazi, savci, bezobratlí, bájní tvorové, robot a všichni super vzácní a legendární tvorové (i ptáci) bydlí ve vlastním domově
místo hnízda na stromě. Sovy a běžní a vzácní ptáci zůstávají v hnízdech (někteří můžou být v domově hostem, viz tabulka),
vzácní plazi (chameleon, ještěrka) a vzácní bezobratlí (oddíl [97](97-bezobratli-vzacni.md)) domov mají.
Domov se nestaví: hráč ho dostane zdarma, když se mu vylíhne první tvor jeho skupiny. Pak se objeví jako další místo v přepínači míst.
Do vylíhnutí se vejce zahřívá v **Tajemném hnízdě** a nic neprozradí (od 23. 12. 2026, viz níž).

- Logika bez DOMu: `nest-domovy.js` (tabulka domovů, hosté, stěhování, oblíbená péče), zapojená do `nest.js` přes `create(ctx)`.
- Obrazovka: `nest-domovy-ui.js` (scéna a jemné efekty, přední vrstva a místa ozdob, prázdný domov, okno Všechna místa,
  stěhování mezi hnízdem a domovem, oblíbená péče, texty míst). Skládá ji `nest-ui.js`.
- Vzhled: `src/input.css`, třídy `hn-dm-*` a `hn-place-here`.
- Server: blok 91 v `supabase/schema.sql`, aktualizace `supabase/aktualizace-90-na-91.sql`.
- Testy: `tests/nest-domovy.test.js` (logika), `tests/nest-domovy-ui.test.js` (obrazovka bez prohlížeče),
  `tests/nest-tajne-hnizdo.test.js` (vejce neprozradí, kdo se vylíhne, na žádné obrazovce),
  `tests/sql-nest-domovy.test.js` (server), `tests/e2e-nest-domovy.test.js` (prohlížeč).

### Domovy

Domov sdílí jen tvorové, u kterých je to jasné (dinosauři na pravěké mýtině). Plánovaní tvorové mají místo připravené.

| Domov | Kdo tu bydlí | Hosté (běžní a vzácní) | Plánovaní tvorové | Oblíbená péče |
|---|---|---|---|---|
| Pravěká mýtina (`pravek`) | raptor, pterodaktyl, triceratops, stegosaurus, brachiosaurus, archaeopteryx (oddíl 150) | | | Schovat se v kapradí |
| Lesní jezírko (`jezirko`) | axolotl, vážka | kachna, labuť, ledňáček | rosnička, mlok skvrnitý | Zaplavat si |
| Deštný prales (`prales`) | chameleon, tarantule, goliáš | tukan, ara, kakadu, kolibřík, puštík brýlatý | leguán, bazilišek zelený | Osvěžit se v dešti |
| Kamenná zídka (`zidka`) | ještěrka, užovka stromová | červenka | | Vyhřát se na kameni |
| Kurník (`dvorek`) | slepice | husa | zlatá husa | Pozobat zrní |
| Rozkvetlá louka (`louka`) | beruška, světluška, šnek, ruměnice | stehlík | | Prolézt se po květech |
| Vynálezcova dílna (`dilna`) | robot Šroubek, origami ptáček | | křišťálový ptáček | Vyleštit se |
| Hradní zřícenina (`hrad`) | kokatrice, bazilišek | poštolka | – | Hlídat z hradeb |
| Bažina u platanu (`bazina`, oddíl 177) | Hydra | – | – | Poslouchat rákosí |
| Sad se zlatými jablky (`sad`, oddíl 178) | Pták Ohnivák | – | – | Sesbírat jablka |
| Vodopád v soutěsce (`vodopad`, oddíl 178) | čínský drak | – | – | Chytat vodní tříšť |
| Ostrovní les (`mauricius`, oddíl 178) | dodo | – | – | Lehnout si pod palmu |
| Ohnivé hnízdo na skále (`ohen`) | fénix | | raroh | Ohřát se v plamíncích |
| Sopečná jeskyně (`sopka`) | salamandra | | | Vyhřát se u lávy |
| Dračí sluj s pokladem (`sluj`) | dráček | | | Přepočítat poklad |
| Skalní štít ve vichru (`stit`) | wyverna | | | Proletět se ve vichru |
| Horská louka pod hradem (`horska`) | hipogryf | | | Proběhnout se po louce |
| Pouštní oáza (`oaza`) | amfisbaena, Bennu | | | Zchladit se ve stínu |
| Savana s akácií (`savana`) | pštros | sýček králičí | | Proběhnout se savanou |
| Australský potok s norou (`potok`) | ptakopysk | | | Zalovit v potoce |
| Čtyřlístková louka (`ctyrlistky`, oddíl [186](186-ctyrlistkova-louka.md)) | želvička | | | Hledat čtyřlístek |
| Písečná pláž (`laguna`) | kareta | pelikán, plameňák | | Zabrouzdat si v mělčině |
| Ledová kra (`kra`) | tučňák | | | Sklouznout se po ledu |
| Mořský útes (`utes`) | albatros | papuchalk | | Zaplachtit ve větru |
| Nebeská terasa (`nebesa`) | pták Noh | | | Vznést se nad oblaka |
| Lotosová zahrada (`lotos`) | nága | | | Odpočinout mezi lotosy |
| Krystalová nora (`nora`) | krtník | | | Zahrabat se do hlíny |
| Starý kmen (`kmen`) | tesařík, roháč | strakapoud, brhlík | | Zavrtat se do trouchu |
| Blahovičníkový háj (`haj`) | varan krajkový, ježura | | | Prozkoumat termitiště |
| Podvodní zahrada (`tun`, oddíl 150) | kapr koi, krevetka | | | Prohledat oblázky |

Hýl zůstává ve Vánočním krmítku a má tam vlastní oblíbenou péči (Pochutnat si na semínkách).
Nový tvor se do domova přidá řádkem v `DOMOVY` (`sp`, případně `hosts`), plánovaný tvor se při vzniku přesune z `plan` do `sp`.

### Pravidla

- **Získání:** domov patří hráči, jakmile se mu vylíhl tvor jeho skupiny: mládě, dospělý i vzpomínka. Nevylíhnuté vejce domov nedá,
  prozradilo by, kdo se z něj vylíhne. Nic se nestaví ani neplatí.
  Vlastnictví se odvozuje ze stavu Hnízda, nic dalšího se neukládá.
- **Jeden vylíhnutý tvor v domově, vejce nikdy.** Vejce leží v Tajemném hnízdě, v krmítku, nebo na stromě. Dospělý odchází
  do Sovího lesa jako dnes, tím se domov uvolní. Z lesa jde tvora vzít domů do jeho domova (tlačítko Domů), když je volný.
- **Vejce za hry** (super vejce za sérii, turnaj, truhlu, půlnoční odměnu a podobně) jde rovnou do Tajemného hnízda a Mudrlant k němu
  přidá 2 dečky. Dospělý ani mladý obyvatel budoucího domova se tím nehne.
- **Hosté:** běžní a vzácní tvorové, kterým sedí některý domov (tabulka), v něm můžou bydlet, jen když ho už hráč má.
  - Vejce hosta od vlastního páru nebo z balíčku karet (druh hráč zná) se zahřívá v Tajemném hnízdě, když by host měl volný domov, jinak
    na stromě. Přijaté vejce se známým druhem (dárek, výměna, Burza) jde do Tajemného hnízda vždy, ať je v něm kdokoli.
  - Po vylíhnutí se host přestěhuje do volného získaného domova, jinak do volného hnízda na stromě.
  - Ručně jde hosta přestěhovat oběma směry: z hnízda do domova (Přestěhovat v menu Víc nebo na prázdném domově) a z domova
    zpět do hnízda (Přestěhovat do hnízda). Ruční volbu hosta automatika nemění.
  - Rostoucí host domov blokuje, vylíhnuté speciální mládě mezitím čeká v Tajemném hnízdě. Dospělý host odchází do lesa a domov uvolní.
  - **Dvě sovy jako hosté** (rozhodnutí hráče 22. 12. 2026): sýček králičí na savaně (žije v otevřené krajině a běhá po zemi)
    a puštík brýlatý v deštném pralese (sova tropických lesů). Bez domova bydlí na stromě jako ostatní běžné sovy. Cedulky,
    nepořádek podle místa i usazení v pelíšku platí beze změny, `sinkOf` ani `dxOf` obě sovy nepotřebují (oddíl 91).
  - **Pět běžných ptáků jako hosté** (oddíl [92](92-novi-bezni-ptaci.md)): červenka na kamenné zídce, stehlík na rozkvetlé louce, strakapoud
    a brhlík ve starém kmeni a poštolka na hradní zřícenině.
- **Mírná výhoda:** mladý tvor ve svém domově (i host) má jednou denně oblíbenou péči za 2 peříčka. Opakovat ji jde kolikrát kdo chce, podruhé a dál jen pro radost: bez peříček a bez zápisu (přání hráče 31. 12. 2026). Růst ani pravděpodobnosti
  se nemění. Na serveru je to obyčejná péče s klíčem `p|<id>|<den>|domov`, peněženka ji sečte jako ostatní.
  - **Péče hosta** (`care.guest` v `DOMOVY`, 23. 12. 2026): každý host má vlastní větu podle toho, co jeho druh opravdu dělá, a vlastní
    název a ikonu, když název domácího tvora nesedí (ledňáček neplave mezi lekníny, papuchalk neplachtí). Klíč péče a odměna
    jsou pro všechny stejné, server název nezná. Hlídá `tests/nest-domovy.test.js` (nový host bez vlastní věty neprojde).

    | Domov | Host: oblíbená péče |
    |---|---|
    | Lesní jezírko | kachna a labuť: Zaplavat si, ledňáček: **Zalovit z větve** |
    | Deštný prales | tukan: **Utrhnout si plod**, ara: **Rozlousknout ořech**, kakadu: Osvěžit se v dešti, kolibřík: **Napít se nektaru**, puštík brýlatý: **Zdřímnout si v listí** |
    | Kamenná zídka | červenka: Vyhřát se na kameni |
    | Kurník | husa: **Popást se na trávě** |
    | Rozkvetlá louka | stehlík: **Poletovat mezi květy** |
    | Hradní zřícenina | poštolka: **Vyhlížet hraboše** |
    | Savana s akácií | sýček králičí: Proběhnout se savanou |
    | Písečná pláž | pelikán: **Nabrat ryby do vaku**, plameňák: Zabrouzdat si v mělčině |
    | Mořský útes | papuchalk: **Vyhrabat si noru** |
    | Starý kmen | strakapoud: **Oťukat kůru**, brhlík: **Prohlédnout dutinu** |

### Tajemné hnízdo (23. 12. 2026)

Od 29. 12. 2026 se dělí na hnízdo na zemi a Tajemnou tůňku pro vodní vejce a leží v něm i skutečná vejce ptáků ze země (oddíl 164).

Přání uživatele nad snímkem prázdné Dračí sluje s textem „Bydlí tu dráček. Až přijde další vejce, půjde rovnou sem“: „Tady ty popisky
doufám nejsou i ve chvíli kdy hráč dostane vejce... Aby to neprozradilo co se vylíhne... Vylíhnutí musí být vždy překvapení“. Vejce dřív
leželo rovnou v domově svého tvora, takže místo, cedulka i obrázek říkaly, kdo se vylíhne. Teď se to nedá poznat z místa, textu, ikony,
pořadí míst, scény, upozornění, popisku pro čtečku ani ze stažených obrázků. Vzhled a jméno vejce (Šupinaté vejce) zůstávají záměrně.

- **Co je v Tajemném hnízdě** (`secretEgg`): každé super vzácné a legendární vejce (jen Vánoční patří do Vánočního krmítka) a každé vejce,
  u kterého je předem dané, kdo se vylíhne: přijaté darem, výměnou, z Burzy nebo v balíčku od Mudrlanta (`c.dr`) i vrácené (`c.tz`), i
  soví, a speciální tvor od vlastního páru či z balíčku karet. Běžné a vzácné vejce ze hry a z Tržnice svůj druh nezná (`c.sp`
  prázdné) a patří na strom jako dřív, stejně i skutečné vejce od Mudrlanta (druh jen v `c.re.s` s `c.re.f`, oddíl 82).
- **Víc vajec naráz:** každé má vlastní Tajemné hnízdo (`tajne1` až `tajne24`, jen na konci pořadí míst, pro hráče bez čísla).
  V okně Všechna místa a na cedulkách je rozezná obrázek vejce a čtečka přečte jeho název. Hnízda na stromě nezabírá a do
  limitu skladu se nepočítá.
- **Prázdné se neukazuje.** Není to místo ke stavbě ani zdobení (ozdoby v něm nejsou). Péče, dečky, nepořádek i Foťák fungují jako jinde.
- **Líhnutí odhalí domov** (`hatchHome`): mládě jde rovnou do svého domova. Dospělý obyvatel do té doby zůstane a ustoupí do Sovího lesa
  až při vylíhnutí. Bydlí-li v domově mládě, nové mládě počká v Tajemném hnízdě, dokud se domov neuvolní (`settleDomovy`). Host jde do
  volného získaného domova, ostatní do volného hnízda na stromě. Okno jména to řekne řádkem s obrázkem („Nový domov: Dračí sluj
  s pokladem. Mládě se tam z hnízda hned nastěhovalo.“, nebo „Mládě se z hnízda hned nastěhovalo do dračí sluje. Šupinák teď bydlí
  v Sovím lese.“) a po uložení jména zpráva „Uhlík teď bydlí v dračí sluji.“ (25. 12. 2026, hráče stěhování chobotnice z hnízda
  v dubu na písečnou pláž překvapilo, protože okno u nového domova jen popisovalo místo).
- **Darovat, vyměnit a prodat** jde vejce z Tajemného hnízda stejně jako ze skladu (`giftKind`, `tradeable`). Server ho v účtu
  vidí ve skladu a jeho odmítnutí o domově nemluví.
- **Uložení:** v aplikaci `c.w = 'tajneN'`, v účtu a při spojení zařízení (`Nest.forAccount`) `c.w = 'sklad'` (mládě `wait`, dospělý `forest`)
  a pořadí v `c.tj`, čas `at` beze změny (`Domovy.tajneOut`, `tajneIn`). Starší verze `tj` nezná a vejce vidí ve skladu, kde
  nevychladne. Po jejím uložení se vejce v nové verzi vrátí do Tajemného hnízda s celou péčí a růstem a mezi zařízeními se
  nepřetahuje (`seatEggs`, `merge`). Vejce, které leželo v domově už dřív, se přesune při prvním načtení. Server ani schéma se nemění.
- **Obrázky:** vlastní scéna, tichá mýtina v mlze s mechovým pelíškem (`domov-tajne-*`, oddíl 109 v `docs/obrazky/109-tajemne-hnizdo.md`).
- **Kdo druh vidí dál:** správce v okně Od Mudrlanta a nástroje pro vývojáře. Hráč ho zná u vejce od vlastního páru (oddíl 37) a u vejce,
  které si vybral z balíčku karet (`Nest.knownEgg`). Doba zahřívání se liší jen u hýlka (3 dny), který je jen ve Vánočním vejci.
- **Nová obrazovka nebo text o vejci:** nesmí použít `placeOf`, `homeOf`, `c.sp` ani `c.re.s`, místo `placeOf` je `kindFor`. Hlídá
  `tests/nest-tajne-hnizdo.test.js`: přijatá vejce stejného vzhledu dají pro každý druh do písmene stejné HTML všech obrazovek.

### Tvorové, kteří už v Hnízdě jsou

Od 21. 12. 2026 (`DOMOVY_FROM`) se mláďata speciálních tvorů z hnízd na stromě postupně stěhují do svých domovů (vejce od 23. 12. 2026 do Tajemného hnízda),
jakmile je domov volný (`settleDomovy`). Když je domov obsazený, tvor roste dál, kde je, a přestěhuje se později.
Dospělí se nestěhují. Nic se neztratí ani nezdvojí (tvor jen změní místo `w`). Hráč dostane krátkou zprávu
(„Raptor teď bydlí na pravěké mýtině.“, bez rodu, vejce se stěhuje potichu). Hosté se automaticky nestěhují.

### Starý kmen a stěhování druhu do nového domova (22. 12. 2026)

Hlášení hráče: larva tesaříka (Puntík) na horské louce pod hradem nebyla vidět, zapadla do velkého hnízda ze sena a květin
(hrana přední vrstvy vede po vršku věnce 35–80 px nad nohama a mládě ve fázi 1 je celé pod ní). Larvy tesaříka alpského žijí
v odumřelém dřevě starých buků, larvy roháče v tlejícím dřevě (hlavně dubovém), ne na listech. Rozhodnutí hráče: nový domov
**Starý kmen** (`kmen`) pro tesaříka i roháče. Hipogryf zůstává na horské louce, ostatní bezobratlí na listu rozkvetlé louky.

- **Domov:** zlomený kmen starého listnatého stromu (buk, dub). Plochý vršek z tlejícího dřeva s chodbičkami larev je pelíšek,
  larva i dospělý brouk na něm stojí celí a nic je nezakrývá (`BED_PX` 0, hrana přední vrstvy vede po předním kraji vršku pod stínem).
  Texty v `DOMOVY.kmen`: „Zlomený kmen starého listnatého stromu s měkkým tlejícím dřevem, mechem a choroši.“, oblíbená péče
  **Zavrtat se do trouchu** (ikona brouka): „Měkké tlející dřevo je pro larvy brouků domov i spíž. Larvy roháče v něm rostou
  i několik let.“ Hosté ani plánovaní tvorové nejsou (datel by larvy snědl, sovy patří do hnízd na stromě).
- **Stěhování** (`Domovy.MOVED` = { tesarik: 'horska', rohac: 'louka' }, od schématu 98 i varan a ježura od potoka do
  Blahovičníkového háje, oddíl [93](93-blahovicnikovy-haj.md), `settleMoved` v `settleDomovy`, platí hned, bez data):
  tvor druhu z `MOVED`, který ve starší verzi dostal dřívější domov (vejce, mládě i dospělý), se při usazení (otevření Hnízda,
  sloučení zařízení) přestěhuje do starého kmene, jakmile je volný. Napřed mláďata, pak dospělí, při shodě podle id.
  Do té doby smí v dřívějším domově zůstat (`canStay`), roste tam dál a nikam nezmizí (žádné vyhození do skladu, k babičce
  ani do lesa). Mění se jen místo `w` a čas `at`, růst, jméno, karty, předměty ani peříčka ne. Zpráva jako u stěhování
  z hnízda („Tesařík teď bydlí ve starém kmeni.“).
- **Ozdoby:** předměty se nespotřebují, takže výzdoba dřívějšího domova se do kmene zkopíruje (jen když kmen ještě žádnou nemá)
  a na louce zůstane. Hráč tak o nic nepřijde.
- **Oblíbená péče** má klíč `p|<id>|<den>|domov` bez ohledu na domov: kdo ji ten den měl na louce, v kmeni ji podruhé nedostane.
- **Získání:** kmen hráč má, jakmile má (nebo měl) tesaříka nebo roháče. Horská louka a rozkvetlá louka se dál ukazují jen
  s hipogryfem nebo bezobratlými z louky (domov bez svého tvora se nezobrazí, ozdoby v něm zůstávají uložené).
- **Starší aplikace** kmen nezná a místo `kmen` si uloží jako sklad se stejným `at`. Sloučení na novějším zařízení nechá kmen
  (stejné pravidlo jako u domovů, `merge`). Hlídá `tests/nest-domovy.test.js`.
- **Server:** bez schématu 94 (viz Server níž) server kmen nezná: tesaříka a roháče v kmeni nejde nabídnout v Burze a nákup mladého
  tesaříka či roháče v Burze počítá místo na dřívější louce. Nic se tím neztratí (mladý tvor z Burzy případně počká u babičky).
- **Nepořádek podle místa** (oddíl 90): starý kmen má vlastní pás (kůra s mechem, piliny, bukový list, trouchnivá tříska), kartu
  „Uklidit kmen“ a hlášku. Každý další domov potřebuje řádek v `MESS_PLACE` (`nest-neporadek-ui.js`).

### Obrazovka

- **Přepínač míst:** domovy se ukazují jen získané. Cedulky ostatních míst jdou po celé pravé straně scény od horního okraje
  až nad tlačítka Foťák a Víc (přání hráče 22. 12. 2026, dřív nejvýš 3). Kolik se jich vejde, spočítá podle výšky scény
  `DomovyUi.plaqueRoom` a po rozvržení i při změně velikosti je srovná `DomovyUi.fitPlaques` (nejméně 3, na 390×780 obvykle
  6 až 8). Když se nevejdou všechna místa, mají přednost ta, kde dnes něco čeká, a úplně dole je cedulka „Všechna místa“
  s počtem zbylých: otevře okno se všemi místy (mřížka po čtyřech, tečka u míst, kde něco čeká). Cedulka neotevřených
  balíčků karet je nad ní. Tečky pod scénou nahradí při víc než 7 místech počítadlo „3/9“.
  Přechodové dlaždice mezi místy jsou nejvýš 4.
- **Prázdný domov:** název, popis a kdo sem patří: mládě, které čeká u babičky sovy, dospělý v lese („Žárek je v Sovím lese a může se
  sem vrátit.“, bez rodu), mladý host v hnízdě, nebo „Bydlí tu albatros. Hodí se sem i papuchalk. Až se vylíhne další, nastěhuje se
  rovnou sem.“ O vejcích, která hráč má, neříká nic. Tlačítka Vzít od babičky, Vzít ze Sovího lesa a Přestěhovat sem podle situace.
- **Scéna:** každý domov má vlastní obrázky (oddíl 87 v `docs/obrazky/87-specialni-domovy.md`), viz Obrázky domovů níž.
  Cedulka a dlaždice v okně Všechna místa ukazují výřez scény domova.

### Obrázky domovů (zapojené 21. 12. 2026)

- **Pozadí** `icons/hnizdo/domov-<id>-{den,soumrak,noc}.webp` (768 × 1360, polohy se počítají v 1080 × 1912) podle denní doby, tvor stojí jako v hnízdě
  (nohy v 60 % výšky). Všech 24 domovů je v `ART_READY` (`nest-domovy.js`). Nový domov bez obrázků tam není a má scénu skály.
- **Přední okraj pelíšku** `domov-<id>-<doba>-predek.webp` se klade přes tvora jako u krmítka, přesně na výřez `FRONT_PX`
  v `nest-domovy-ui.js` (x0, y0, x1, y1 v pixelech pozadí, stejné jako `domov_box()` ve `scripts/hnizdo-art.py`, hlídá
  `tests/hnizdo-art.test.js`). Platí i pro fotku z Foťáku. Hrana vrstvy vede po vršku předního okraje pelíšku.
- **Adresa přední vrstvy nese výřez** (hlášení hráče 22. 12. 2026: „Něco je špatně s listem, jsou tam čáry posunuté“): na louce
  vedl přes list pod vejcem i pod dospělou ruměnicí vodorovný šev, obsah pásu byl posunutý proti pozadí. Poloha vrstvy na obrazovce
  byla správně (`fitScene`, odchylka do 0,02 px ve všech místech). Příčina byla v mezipaměti obrázků: 21. 12. se výřez louky změnil
  z 1153–1260 na 1242–1300 a vrstva se přegenerovala (800 × 107 → 800 × 58) pod stejným názvem. Service worker dává obrázky Hnízda
  hned z mezipaměti a nový soubor stáhne až na pozadí (oddíl 52), takže telefon vtěsnal starou vrstvu do nového výřezu. Obsah
  pásu byl tak posunutý o 40–89 px pozadí a zmáčknutý na 54 % (snímky hráče se se starou vrstvou shodují s průměrným rozdílem 4 z 255,
  s novou 30). Oprava: `DomovyUi.frontSrc` dává adresu `…-predek.webp?v=x0-y0-x1-y1` podle `FRONT_PX`, krmítko podle `KRM_FRONT`
  (scéna, fotka i tapeta Čistého dne), a service worker hledá adresu s parametry přesně. Nový výřez je nová adresa a stáhne se nový
  soubor. Hlídá `tests/nest-domovy-ui.test.js`, `tests/sw.test.js` a `tests/e2e-nest-domovy.test.js` (skutečné obrázky louky a kry,
  snímek s vrstvou a bez ní, posun nejvýš 1 px, 412 × 915 a 360 × 640 po změně okna).
- **Usazení v pelíšku** (`BED_PX` v `nest-domovy-ui.js`, 21. 12. 2026): tvor stojí uprostřed pelíšku (vodorovně uprostřed scény, u pelíšků
  mimo střed posunutý `BED_X`: `potok` 50 px a `jezirko` 40 px doprava, `--hn-bed-x`) a přední okraj mu kryje prsty jako mech v dubu. Dospělý je o `BED_PX` pixelů pozadí níž než v dubu (`pravek` 82, `laguna` 100,
  `oaza` 98, `nebesa` 78 a další, tabulka v oddílu 87), mládě a vejce se zanoří úměrně své velikosti (`--hn-bed`, `--hn-bed-k`,
  `nest-ui.js` `fitScene`). Rovné plochy (leknín, list, kámen, polštář, kra, vršek starého kmene), větev, lotos, květinové a ohnivé hnízdo zůstávají na 0.
- **Rovné plochy bez useknutého stínu** (přání hráče 21. 12. 2026: „beruška má pod sebou nějakou divnou čáru a přerušený stín“):
  hrana přední vrstvy uprostřed souvislé plochy usekla stín pod nohama rovnou čarou. U listu (`louka`), leknínu (`jezirko`),
  kry (`kra`), polštáře (`dilna`) a vršku starého kmene (`kmen`) proto vede až pod stínem dospělého, po skutečném předním kraji
  plochy (ohyb listu, kraj leknínu, šev polštáře, v kře asi 80 px pod nohama, u kmene přední kraj vršku asi 70 px pod nohama). Tvor na ploše stojí celý i se stínem, nic ho nezakrývá. U pelíšků s okrajem
  (seno, mech, větvičky) končí stín na okraji, to vypadá přirozeně. Hlídá `tests/hnizdo-art.test.js` (stín na telefonu 390 × 780).
- **Zídka** (přání hráče 21. 12. 2026: „Ještěrka je mimo zídku“): nohy v 1147 px pozadí byly na přední stěně kamene, takže
  ještěrka stála ve vzduchu před zídkou. `BED_Y` (`nest-domovy-ui.js`, `--hn-bed-y`) posune dospělého, mládě i vejce stejně
  o 87 px pozadí výš na horní desku a hrana přední vrstvy vede po jejím šikmém předním kraji (asi 1068 px vlevo, 1020 px vpravo):
  zadní nohy stojí na desce, přední prsty schová kraj desky. Stín leží na desce a končí na jejím kraji.
- **Dílna** (přání hráče 21. 12. 2026: „Robot ještě není uprostřed hnízda“): robot stál vodorovně uprostřed, ale nohy v 1147 px
  pozadí byly u předního švu polštáře. Horní plocha polštáře sahá asi od 997 (zadní obrys) do 1224 px (přední šev), `BED_Y` −37
  posune dospělého, mládě i vejce stejně doprostřed (nohy v 1110). Tvor mimo střed obrázku se navíc posune do strany (`dxOf`, oddíl 18).
- **Mládě uprostřed pelíšku (29. 12. 2026):** kachnátko stálo v Tajemném hnízdě u předního okraje mechu. Tajemné hnízdo má teď
  `BED_Y` −20 a `BED_PX` 40, nohy všech jsou uprostřed prohlubně. Stejně jsou upravené dvorek, útes, hrad, nora, podvodní zahrada
  a novozélandský les: dospělý stojí stejně jako dřív, mládě asi o 20–25 px výš (menší `BED_Y`, o to větší `BED_PX`).
- **Tvorové s ocasem pod nohama** (oddíl 18, `sinkOf`) sedí o kus níž i v domově, ocas leží přes přední okraj pelíšku (tukan,
  kolibřík a ara v pralese, ledňáček na leknínu).
- **Ozdoby** na místech `DOMOV_DECO_AT` z oddílu 87 (`vlevo`, `vpravo`, `mech-l`, `mech-r`). Pozici nahoře (vlaječky, hvězdičky,
  girlanda) domovy nemají, útes nemá místo vpravo dole (za římsou je moře). Výzdoba v domově nabídne jen jeho pozice,
  ozdoba na pozici, kterou domov nemá, se neukáže a hráči zůstane.
- **Živé prostředí** `SCENE` v `nest-domovy-ui.js` podle návrhu animací z oddílu 87, jen to, co jde jednoduše: sluneční paprsky
  (pravěk, prales, kurník, sluj, nora, starý kmen, háj), měsíční svit oknem kurníku, světlušky za soumraku a v noci, jiskry ze sopky a ohnivého
  hnízda, záře lávy, lampy, ohně a lampionů, pulzující krystaly ve sluji a v noře, kruhy a vlnky na vodě, třpyt vody, ledu
  a mincí, sníh na kře, kapky v pralese, pyl a chmýří, plující mlha a mraky, hvězdy v noci. Vše jen ve třídách CSS (`hn-dm-*`
  a třídy z dubu), pohyb jen při `prefers-reduced-motion: no-preference`. Na později zůstává houpání trávy a palem, vlající
  prapory a stužky, točící se kola v dílně, polární záře a tetelení horkého vzduchu.
- **Mezipaměť:** obrázky domovů a Tajemného hnízda (150 souborů, asi 9,7 MiB) se jako ostatní obrázky Hnízda neukládají při instalaci, stáhnou se až při prvním otevření domova (v `sw.js` nejsou, hlídá `tests/hnizdo-art.test.js`).
  Nová verze nezměněné soubory jen přenese z předchozí. Ostatní obrázky Hnízda se dál ukládají až při použití.

### Server (schéma 91)

- `nest_domov_of(sp)` vrací domov druhu (stejná tabulka jako `SP_DOMOV` v `nest-domovy.js`, test to hlídá), `nest_domov_ids()` seznam domovů.
  Hosty server nezná, nový host proto schéma nemění.
  Obě jsou jen pro funkce serveru (bez práva pro `anon` a `authenticated`).
- `nest_market_house` (Burza, nákup mladého tvora) pro speciálního tvora počítá místo v jeho domově (jedno místo), pro hýla krmítko
  a pro ostatní hnízda jako dřív.
- `nest_market_item` bere vejce a mladé tvory i z domovů (místo `w` je domov), host v domově se tak nabízí jako v hnízdě.
- Peněženka, péče a odměny se nemění: oblíbená péče je běžný záznam péče.
- Ověření: starší schéma 90 + aktualizace dává totéž co celé `schema.sql`.
- **Blahovičníkový háj (schéma 98):** `varan` a `jezura` → `haj`, `haj` na konci `nest_domov_ids()` (oddíl 93).
- **Starý kmen (navržené schéma 94, zatím neprovedené):** `nest_domov_of` potřebuje `tesarik` a `rohac` → `kmen` (místo `horska`
  a `louka`) a `nest_domov_ids()` na konci `kmen` (pořadí jako `DOMOV_IDS`), `schema_version()` 94 s `REQUIRED_SCHEMA` v `app.js`
  a `supabase/aktualizace-93-na-94.sql`. Do té doby: `nest_market_item` tesaříka a roháče v kmeni odmítne („Tenhle tvor už
  v Hnízdě není.“), `nest_market_house` počítá místo na horské louce a louce místo v kmeni a `tests/sql-nest-domovy.test.js`
  (porovnání s `Nest.DOMOV_IDS` a `SP_DOMOV`) neprojde. Dárky, výměny (sklad a les) a `bonus_progress` (JSON bez kontroly `w`)
  se nemění.

### Střed hnízda (30. 12. 2026)

Hráč našel tvory mimo střed: mládě ve Sluneční svatyni se vznášelo, robot a kuře v Sadu se zlatými jablky stáli moc vepředu a dospělý Ohnivák měl nohy na pravém okraji. Hnízda navíc nejsou přesně uprostřed obrázku. Všech 43 domovů je proto znovu změřených na mřížce:

- **Rovné dno** (polštář, mech, písek, tráva): tvor stojí ve středu dna, dospělý o kousek níž, protože je větší.
- **Hluboké hnízdo** (svatyně, úsvit, včelín): tvor stojí hned za předním okrajem. Kdyby stál dál, visel by nad tmavou prohlubní.
- **Do strany** (`BED_X`): střed hnízda, ne střed obrázku.
- **Ohnivák**: od fáze 3 se posouvá doleva (`dx` v `nest.js`), aby měl nohy blízko středu.

Stejné usazení berou nepořádek, tapeta i přehled dne. Kontrola je v `scripts/hnizdo-usazeni.py` a je povinná po každém novém tvorovi a domově.
