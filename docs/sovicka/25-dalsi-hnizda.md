## 25. Další hnízda ze stavby (30. 11. 2026)

Rozhodnutí hráče: **„Postavit z materiálu“** – hráč sbírá materiál a postaví nové hnízdo jinde v lese; 2. hnízdo zhruba za 1–1,5 měsíce
běžného hraní (od 16. 12. 2026 za polovinu materiálu, dřív 2–3 měsíce), 3. později; v každém hnízdě jeden tvor. Logika `nest.js` oddíl „Oddíl 25“, obrazovky a okno Stavba `nest-ui.js`, vzhled
`src/input.css` (oddíl 25), obrázky `docs/OBRAZKY.md` oddíl 54, testy `tests/nest-stavba.test.js` a `tests/e2e-nest-hnizda.test.js`.

- **Místa** (`HOMES`, pořadí zleva doprava = posun obrazovky): hnízdo v **dubu** (původní), **dutina staré lípy u potoka** (`lipa`, 2. hnízdo)
  a **skalní výklenek** (`skala`, 3. hnízdo), pak **Vánoční krmítko** (jen Vánoční tvor, beze změny). Lípa: velká dutina s mechem,
  pod kmenem čistý potůček s oblázky, pomněnkami a kapradím; staré stromy s dutinami jsou domovem sov. Skála: chráněný výklenek
  vysoko v pískovcové skále s miskovitým hnízdem z větviček; na skalních římsách hnízdí třeba výr velký. Pořadí stavby je pevné
  (nejdřív lípa, pak skála). Ve stavěném hnízdě může bydlet kdokoli, kdo bydlí v hnízdě (sovy i super vzácní tvorové), ale jen když
  je postavené (`siteBuilt`); druh místa (`kindOf`: hnízdo / krmítko) dál určuje druh tvora (`placeOf`).
- **Materiál** (`MATERIALS`, předměty `ITEMS` s `mat`, `tier: 'mat'`, bez ceny, nekupuje se): **Větvičky**, **Mech**, **Chomáček vlny**
  (obrázky `predmet-vetvicky`, `predmet-mech`, `predmet-vlna`). Zdroje (každý pod pevným klíčem odměny, sloučení je nesečte):
  - **Kvíz dne**: vždy větvičky a k nim jeden kus navíc (větvičky 45 %, mech 30 %, vlna 25 %).
  - **Každá další hra přes nestGame** (Dnešní otázky, Řetězovka, Tajemná otázka, Řazení dne, Skládačka, trénink): jeden kus (40/35/25 %).
  - **Strop proti farmení**: z her nejvýš **5 kusů denně** (`MAT_DAY_CAP`, i s Kvízem dne).
  - **Hotová péče** (celé „Co dnes potřebuje“ u kteréhokoli tvora, i vejce): jednou denně mech (70 %) nebo vlna (30 %), `careMats`.
  - **Soví les**: první dárek dne od obyvatele lesa přinese i kousek materiálu (vlna 60 %, mech 40 %), další dárky téhož dne ne.
  - **Strážce hnízda**: ke každému dárku talentu chomáček vlny (rytmus strážce se nemění, nejčastěji jednou za 4 dny).
  - Jakmile stojí obě hnízda, materiál už nepřichází (zbytek zůstane v zásobě jako vzpomínka).
- **Stavba po šesti krocích** (`STAGES`, od 14. 12. 2026; dřív tři etapy, každá je teď rozdělená na dva kroky se stejnou cenou
  dohromady). **Od 16. 12. 2026 za polovinu** (přání hráče, schéma 74). Kroky a cena (V = větvičky, M = mech, Vl = chomáčky vlny):

  | Krok | Lípa | Skála |
  | --- | --- | --- |
  | 1. Základ z větviček | V 25 | V 28 |
  | 2. Věnec z větviček | V 15 + M 10 | V 17 + M 12 |
  | 3. Mech do mezer | V 15 + M 12 | V 18 + M 15 |
  | 4. Mechový polštář | V 5 + M 18 | V 7 + M 22 |
  | 5. Chomáčky vlny | V 5 + M 7 + Vl 7 | V 5 + M 7 + Vl 10 |
  | 6. Teplá výstelka | V 5 + M 8 + Vl 13 | V 5 + M 8 + Vl 15 |

  Celkem lípa 145 kusů (40 V + 10 M, 20 V + 30 M, 10 V + 15 M + 20 Vl po dvojicích kroků), skála 169 kusů (45 V + 12 M,
  25 V + 37 M, 10 V + 15 M + 25 Vl). Dřív lípa 290 a skála 340: dvojice kroků stojí přesně polovinu dřívější etapy, jen u skály se
  půlka kusu mechu zaokrouhlí dolů. Cena se počítá z klíčů postavených kroků, takže i dřív postavené kroky stojí nově polovinu a hráč
  má zbytek materiálu zpět v zásobě. Stejné ceny odečítá zůstatek na serveru (`nest_market_wallet`, blok 74).
  Krok se postaví tlačítkem, když je na něj všechen materiál (`buildStage`); materiál za něj odečte `balance` z postavených kroků
  (`state.bd`: klíč → den), ne po zařízeních. **Klíče**: dřívější `místo|1`, `místo|2`, `místo|3` zůstávají a znamenají kroky 2, 4
  a 6 (hranice dřívějších etap) s **cenou celé etapy** (obou kroků dvojice); první krok dvojice má klíč `místo|1a`, `místo|2a`, `místo|3a`
  a platí jen svou polovinu, a to **jen když chybí klíč hranice** (`stageNeed(klíč, bd)`), takže dvojice stojí vždy právě tolik
  jako dřívější etapa a nic se neplatí dvakrát. Hotové kroky se počítají za sebou (`stagesDone`): krok 2k−1 je hotový s `ka` nebo
  `k`, krok 2k s `k`. **Rozestavěná hnízda** se nepřevádějí: kdo měl hotové etapy, má hotové odpovídající dvojice kroků, stejný
  zůstatek materiálu a stejná postavená hnízda (`siteBuilt`); s materiálem na celou dřívější etapu postaví dva kroky za sebou.
  **Starší aplikace** (bez kroků) poloviční klíče při čtení zahodí (pro ni krok 2k−1 nic nestojí, ukáže o něco víc materiálu);
  po sloučení se vrátí a hranice postavená starší aplikací zaplatí celou dvojici jednou. Záporný zůstatek se nikde neukazuje
  (`balance` bere jen kladné kusy, okno ukazuje „má“ nejméně 0). **Tempo** se nemění (každá polovina stojí nejvýš tolik co celá
  etapa, takže hranice padnou na stejné dny; test porovnává se starou stavbou po etapách; simulace, semínko pevné): Kvíz dne,
  péče a 1 hra denně: lípa za 42 dní, skála celkem za 85; se 2 hrami 34 a 70 dní; kdo hraje hodně (strop) 27 a 57 dní; jen Kvíz
  dne a péče 62 a 128 dní (od 16. 12. 2026 za polovinu materiálu; dřív 91 a 189, 66 a 145, 59 a 124, 126 a 256 dní). Běžné hraní
  tedy dá 2. hnízdo za 1–1,5 měsíce a 3. za 2–3 měsíce. Od 24. 12. 2026 dává materiál i Karetní duel (vlastní strop 6 kusů denně) a Dobývání (5 kusů, oddíl
  [114](114-odmeny-za-duel.md)): se 2 výhrami v duelu denně k jedné hře v průměru 26 a 54 dní, s 5 výhrami a hodně hrami 15 a 31 dní. Server počítá poloviny stejně
  (`nest_market_wallet`, blok 71 ve `supabase/schema.sql`, schéma 71, `supabase/aktualizace-70-na-71.sql`).
- **Okno Stavba hnízda** (cedulka **Stavba** dole uprostřed scény hnízda v dubu: svazek větviček, procenta a zlatá tečka, když jde
  postavit další krok; v horních rozích visí ozdoby a cedulka míst, ta má s vlaječkami nahoře jen obrázek; okno Víc má jen přehledy,
  ať se vejde na 360×640, `nest-stavba-ui.js`): **scéna** = prázdné místo (`Nest.emptyArt`, `lipa-prazdna`, `skala-prazdna`, jen denní
  obrázek; za soumraku a v noci ho jemně zbarví vrstva přes celou scénu podle `timeOfDay`) a přes něj obrázek posledního hotového
  kroku (`Nest.stageArt`, `stavba-<místo>-<n>`, oddíl obrázků 71) přesně na místě hnízda: vnitřní rámeček 1080 × 1912 se ořízne
  jako pozadí Hnízda (object-cover 50 % 62 %) a krok leží v pixelech pozadí na x 232, šířka 612, spodek 1296 (lípa) a x 282, šířka
  516, spodek 1262 (skála) (`src/input.css` `.hn-bld-at-lipa`, `.hn-bld-at-skala`). Pod scénou název a „hotovo X %“ (podíl
  materiálu jako na cedulce, nejvýš 99 %, dokud hnízdo nestojí), **šest kroků** s malým obrázkem (hotové s fajfkou, rozestavěný zvýrazněný, další bledé), věta „3. krok ·
  Mech do mezer.“ s popisem, materiál na rozestavěný krok (obrázek, má/potřeba, ukazatel), „Z her dnes X z 5 kusů“ (po výhře v duelu i „z duelu X ze 6“) a odkud materiál
  je, tlačítko **Postavit: …** (bez materiálu „Ještě chybí 20 větviček, 30 mechu“). **Animace kroku** (asi 1,7 s, jen transform
  a opacity, Web Animations): po dvou kouscích každého použitého materiálu přiletí obloukem z dlaždic do hnízda, nový krok se prolne
  přes předchozí s malým usazením a kolem hnízda zajiskří; tlačítko je mezitím neaktivní (`aria-busy`). Při „omezit pohyb“ jen
  krátké prolnutí. Okno se po kroku neotvírá znovu (žádné probliknutí), obsah pod scénou se přepíše na místě. Po šestém kroku
  **oslava**: „Hnízdo v lípě je postavené!“, obrázek nového místa s jiskřičkami, krátký fakt a pravidlo (jeden tvor v hnízdě,
  společný seznam péče), tlačítka **Podívat se** (posun do nového hnízda) a **Vložit vejce (N)** / **Koupit vejce**.
- **Přepínání mezi hnízdy** (rozšíření cedulky a posunu z oddílu 16; od 1. 12. 2026): vpravo nahoře jsou pod sebou **stejně velké
  čtvercové cedulky všech ostatních míst** (pořadí Dub → Lípa → Skála → Krmítko jako tečky) s obrázkem tvora, který tam bydlí (prázdné
  hnízdo: výřez místa), a zlatou tečkou v rohu, když tam dnes něco čeká (název místa v aria-label a title). Mezi místy jde i **přejet
  prstem** (i myší): obrazovka jde za prstem (jen transform), po puštění za čtvrtinou šířky nebo švihem dojede na sousední místo, jinak
  se vrátí; na kraji pořadí jen pružně cukne. Tah se rozhodne po 10 px (svisle = posouvání stránky, scéna má touch-action: pan-y), netýká
  se cedulek a tlačítek ani tažení věcí z inventáře, klepnutí na tvora po přejetí se zahodí; při „omezit pohyb“ se místo přepne hned.
  Bublina „Pamatuju si“ je vlevo nahoře ve scéně, končí před cedulkami a pod štítky; spící tvor „mumlá ze spaní“. Posun obrazovky jde směrem podle pořadí míst (1,4 s, jen transform, klepnutí přeskočí, při „omezit pohyb“ hned).
  S více hnízdy jsou pod scénou **tečky** (kde hráč je, jen obrázek) a dub má popisek „Dub“, jinak zůstává „Hnízdo“ (hráč s jedním
  hnízdem nic nového nevidí). Nadpis prázdného hnízda a záhlaví aplikace říkají „Hnízdo v lípě“, „Hnízdo ve skále“. Zpět (šipka
  vlevo nahoře) z lípy, skály i krmítka vede do dubu; Soví les jde ze všech míst (z dubu přechodem s kamerou, odjinud posunem).
- **Řádek na Dnes** se všemi hnízdy (`homeView.homes`, `nest-ui.js` `multiRow`): obrázek prvního tvora a v rozích malí ostatní,
  „Hnízda · Pírko, Lístek a vejce“, jeden **společný seznam** „Péče 3/11“ (od 23. 12. 2026 bez místa, vypadalo by, že všichni bydlí tam), jinak „Na dnes
  hotovo“, případně „prázdné hnízdo: lípa“; vede tam, kde čeká péče či líhnutí, jinak do prázdného hnízda. Hráč jen s jedním hnízdem
  (a krmítkem) vidí řádek jako dřív.
- **Inventář a potřeby** platí pro tvora v hnízdě, kde hráč právě je (`care`, `cure`, `boost`, `hatch`, `careExtra`, `learn` mají
  parametr místa). Denní balíček za Kvíz dne dá dečku za každé vejce, lék každému nemocnému a lampičku každému mladému tvorovi ve všech
  hnízdech (zásoba je společná). Každé hnízdo se zdobí zvlášť (lípa a skála berou pozice ozdob z dubu, dutina je na stejném místě).
- **Vejce ze skladu** jde do **kteréhokoli prázdného postaveného hnízda**: v prázdném hnízdě „Ze skladu“ vloží vejce přímo tam;
  Tržnice › Sklad › „Do hnízda“ s více prázdnými hnízdy nabídne okno **Do kterého hnízda?** (obrázek místa, „Volné“), jinak rovnou.
  Jsou-li obsazená všechna, nejdřív se zeptá (oddíl [108](108-dva-ucty-a-do-hnizda.md)).
  Vejce z Tržnice a Novoroční vejce jdou do prvního prázdného hnízda (dub, lípa, skála), jinak do skladu. `moveToNest(…, target)`.
- **Soví les › Do hnízda** nabídne volné hnízdo: jedno volné rovnou, víc volných (nebo výměna s dospělým) okno s výběrem místa,
  výměnu s jediným dospělým hráč nejdřív potvrdí;
  `bringHome(…, target)` a `canBringHome(state, id, place)`. Do nepostaveného hnízda ani do krmítka sova nejde.
- **Strážce hnízda a parťák**: strážce hlídá **všechna hnízda** (talent jde, když je mládě nebo vejce v kterémkoli; jeden společný
  rytmus, víc hnízd dárky nezrychlí, dárek jde do společné zásoby) a nosí chomáček vlny na stavbu. Parťák (nápověda v tréninku) je dál
  vybraný dospělý z lesa, jinak první vylíhnutý tvor v pořadí míst; kapky ze správných odpovědí dostanou všichni vylíhnutí tvorové doma.
- **Oprava stavu** (`resolveNest`): tvor v nepostaveném hnízdě (poškozený stav, starší zařízení) uhne jako při sloučení (vejce do
  skladu, mládě k babičce, dospělý do lesa); v každém místě nejvýš jeden tvor.
- **Uložení verze 7**: jediné nové pole `bd` (postavené kroky), materiál jsou běžné předměty v odměnách `g`, nic se nepřepočítává
  (kroky z 14. 12. 2026 přidaly jen nové klíče `místo|ka`, verze uložení zůstává). **Sloučení zařízení**: kroky z obou zařízení se
  sjednotí (dřívější den), materiál za krok se počítá z kroků, takže krok postavený na dvou zařízeních se zaplatí jednou a polovina
  vedle hranice nic nestojí; tvor, kterého starší aplikace (bez lípy a skály) uložila do skladu se stejným časem přesunu, se vrátí
  do svého hnízda; dva tvorové v jednom hnízdě se rozdělí bez ztráty. Účet dál přes `bonus-sync.js`; peněženka Burzy na serveru
  odečítá kroky stejně jako `balance` (schéma 71).
- **Vývojář** (Víc › Vývojář › Stavba hnízd): Postavit (rozestavěné hnízdo hned celé, materiál zdarma: dostane jen to, co chybělo
  k už zaplaceným krokům, takže zůstatek se nezmění), Zbourat poslední (smaže všechny kroky místa i materiál zdarma), +50 materiálu.
- **Telefon**: Hnízdo, lípa, skála, okno Stavba, oslava a výběr hnízda se vejdou bez posouvání na 360×640 i 390×780, světle
  i tmavě; animace jen transform a opacity (posun obrazovky, let materiálu, prolnutí kroku, jiskřičky), při „omezit pohyb“ jen
  krátké prolnutí. Vánoční ozdoby mají světýlka i kolem dutiny lípy a výklenku skály (`LIGHTS.lipa`, `LIGHTS.skala`).
- **Tip Mudrlanta**: Stavba dalších hnízd.
