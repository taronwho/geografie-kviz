## 25. Další hnízda ze stavby (30. 11. 2026)

Rozhodnutí hráče: **„Postavit z materiálu“** – hráč sbírá materiál a postaví nové hnízdo jinde v lese; 2. hnízdo zhruba za 2–3 měsíce
běžného hraní, 3. později; v každém hnízdě jeden tvor. Logika `nest.js` oddíl „Oddíl 25“, obrazovky a okno Stavba `nest-ui.js`, vzhled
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
- **Stavba po třech etapách** (`STAGES`): **Kostra z větviček**, **Mechová výplň**, **Teplá výstelka**. Lípa: 80 V + 20 M, 40 V + 60 M,
  20 V + 30 M + 40 vlny (celkem 290 kusů); skála: 90 V + 25 M, 50 V + 75 M, 20 V + 30 M + 50 vlny (340 kusů). Etapa se postaví
  tlačítkem, když je na ni všechen materiál (`buildStage`); materiál za ni odečte `balance` z postavených etap (`state.bd`: místo|etapa → den),
  ne po zařízeních. **Tempo** (simulace v testu, semínko pevné): Kvíz dne, péče a 1 hra denně: lípa za 91 dní, skála celkem za 189;
  se 2 hrami 66 a 145 dní; kdo hraje hodně (strop) 59 a 124 dní; jen Kvíz dne a péče 126 a 256 dní. Běžné hraní tedy dá 2. hnízdo za
  2–3 měsíce a 3. za 5–6 měsíců.
- **Okno Stavba hnízda** (cedulka **Stavba** dole uprostřed scény hnízda v dubu: svazek větviček, procenta a zlatá tečka, když jde
  postavit další etapu; v horních rozích visí ozdoby a cedulka míst, ta má s vlaječkami nahoře jen obrázek; okno Víc má jen přehledy, ať se vejde na 360×640): obrázek místa (výřez kolem hnízda), nad hnízdem mlha, která s každou etapou řídne, a před ním hromádky
  materiálu postavených etap (nová vyskočí s jiskřičkami), postup v procentech, tři etapy (hotové s fajfkou, rozestavěná zvýrazněná),
  věta o etapě, materiál na rozestavěnou etapu (obrázek, má/potřeba, ukazatel), „Z her dnes X z 5 kusů“ a odkud materiál je,
  tlačítko **Postavit: …** (bez materiálu „Ještě chybí 20 větviček, 30 mechu“). Po třetí etapě **oslava**: „Hnízdo v lípě je
  postavené!“, obrázek nového místa s jiskřičkami, krátký fakt a pravidlo (jeden tvor v hnízdě, společný seznam péče), tlačítka
  **Podívat se** (posun do nového hnízda) a **Vložit vejce (N)** / **Koupit vejce**.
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
  „Hnízda · Pírko, Lístek a vejce“, jeden **společný seznam** „Co dnes potřebuje 3/11 · dub, skála“ (kde ještě něco čeká), jinak „Na dnes
  hotovo“, případně „prázdné hnízdo: lípa“; vede tam, kde čeká péče či líhnutí, jinak do prázdného hnízda. Hráč jen s jedním hnízdem
  (a krmítkem) vidí řádek jako dřív.
- **Inventář a potřeby** platí pro tvora v hnízdě, kde hráč právě je (`care`, `cure`, `boost`, `hatch`, `careExtra`, `learn` mají
  parametr místa). Denní balíček za Kvíz dne dá dečku za každé vejce, lék každému nemocnému a lampičku každému mladému tvorovi ve všech
  hnízdech (zásoba je společná). Každé hnízdo se zdobí zvlášť (lípa a skála berou pozice ozdob z dubu, dutina je na stejném místě).
- **Vejce ze skladu** jde do **kteréhokoli prázdného postaveného hnízda**: v prázdném hnízdě „Ze skladu“ vloží vejce přímo tam;
  Tržnice › Sklad › „Do hnízda“ s více prázdnými hnízdy nabídne okno **Do kterého hnízda?** (obrázek místa, „Volné“), jinak rovnou.
  Vejce z Tržnice a Novoroční vejce jdou do prvního prázdného hnízda (dub, lípa, skála), jinak do skladu. `moveToNest(…, target)`.
- **Soví les › Do hnízda** nabídne volné hnízdo: jedno volné rovnou, víc volných (nebo výměna s dospělým) okno s výběrem místa;
  `bringHome(…, target)` a `canBringHome(state, id, place)`. Do nepostaveného hnízda ani do krmítka sova nejde.
- **Strážce hnízda a parťák**: strážce hlídá **všechna hnízda** (talent jde, když je mládě nebo vejce v kterémkoli; jeden společný
  rytmus, víc hnízd dárky nezrychlí, dárek jde do společné zásoby) a nosí chomáček vlny na stavbu. Parťák (nápověda v tréninku) je dál
  vybraný dospělý z lesa, jinak první vylíhnutý tvor v pořadí míst; kapky ze správných odpovědí dostanou všichni vylíhnutí tvorové doma.
- **Oprava stavu** (`resolveNest`): tvor v nepostaveném hnízdě (poškozený stav, starší zařízení) uhne jako při sloučení (vejce do
  skladu, mládě k babičce, dospělý do lesa); v každém místě nejvýš jeden tvor.
- **Uložení verze 7**: jediné nové pole `bd` (postavené etapy), materiál jsou běžné předměty v odměnách `g`, nic se nepřepočítává.
  **Sloučení zařízení**: etapy z obou zařízení se sjednotí (dřívější den), materiál za etapu se počítá z etap, takže etapa postavená
  na dvou zařízeních se zaplatí jednou; tvor, kterého starší aplikace (bez lípy a skály) uložila do skladu se stejným časem přesunu,
  se vrátí do svého hnízda; dva tvorové v jednom hnízdě se rozdělí bez ztráty. Účet dál přes `bonus-sync.js`, **schéma databáze
  se nemění**.
- **Vývojář** (Víc › Vývojář › Stavba hnízd): Postavit (rozestavěné hnízdo hned celé, materiál zdarma), Zbourat poslední, +50 materiálu.
- **Telefon**: Hnízdo, lípa, skála, okno Stavba, oslava a výběr hnízda se vejdou bez posouvání na 360×640 i 390×780, světle
  i tmavě; animace jen transform a opacity (posun obrazovky, vyskočení materiálu, jiskřičky, mlha řídne prolnutím), při „omezit
  pohyb“ se nic nehýbe. Vánoční ozdoby mají světýlka i kolem dutiny lípy a výklenku skály (`LIGHTS.lipa`, `LIGHTS.skala`).
- **Tip Mudrlanta**: Stavba dalších hnízd.
