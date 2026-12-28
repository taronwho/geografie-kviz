## 150. Kapr koi, krevetka a čtyři dinosauři, Podvodní zahrada (připraveno 27. 12. 2026, schéma 123)

**Stav: kód, server, texty, karetní duel a prompty jsou hotové, čeká se na obrázky.** Do živé aplikace půjde až s nimi. Prompty, cena a postup
obrázků: `docs/obrazky/126-ryba-kreveta-dinosauri.md`.

| Tvor | Vzácnost | Skupina | Domov | Vejce | Vlastní vzor | Schopnost dospělého |
|---|---|---|---|---|---|---|
| `triceratops` Triceratops | super vzácný | pravěk | Pravěká mýtina | Achátové (`achatove`) | Mozaiková | maliny a 3 peříčka |
| `stegosaurus` Stegosaurus | super vzácný | pravěk | Pravěká mýtina | Malachitové (`malachitove`) | Podzimní | pampelišku a 3 peříčka |
| `brachiosaurus` Brachiosaurus | super vzácný | pravěk | Pravěká mýtina | Ametystové (`ametystove`) | Pralesní | šišku a 3 peříčka |
| `archaeopteryx` Archaeopteryx (křídla) | super vzácný | pravěk | Pravěká mýtina | Lazuritové (`lazuritove`) | Drahokamová | brouky a 3 peříčka |
| `koi` Kapr koi | vzácný | ryba (`fish`), žije pod vodou (`water`) | Podvodní zahrada | přírodní | pohádkové barvy | žížalky a 2 peříčka |
| `krevetka` Krevetka sladkovodní | vzácná | bezobratlý (`bug`), žije pod vodou (`water`) | Podvodní zahrada | přírodní | pohádkové barvy | řasy a 2 peříčka |

Hra má 111 druhů: 79 běžných a vzácných, 32 super vzácných a legendárních.

**Šance se nemění:** celkem padá stejně vzácných, super vzácných i legendárních tvorů jako dřív (`LEGEND_CHANCE`, `SUPER_FROM_RARE`
a `SUPER_DAILY` zůstávají), noví tvorové se o podíl dělí s ostatními ve skupině.

**Vejce nic neprozradí:** čtyři super vzácná vejce jsou z leštěných kamenů (achát, malachit, ametyst, lazurit), oblá a s ozdobou celou uvnitř
obrysu. Název, popis ani obrázek nemluví o pravěku. Přírodní vejce kapra a krevetky jsou průsvitná a kulatá či oválná, před vylíhnutím má
každé vejce stejný text.

### Podvodní zahrada (domov `tun`)

Dno čisté tůně s oblázky, vodními rostlinami a pískovým lůžkem uprostřed, shora mezi leknínem padá světlo. Bydlí v ní kapr koi a krevetka,
oblíbená péče je Prohledat oblázky. Domov má den, soumrak, noc a přední vrstvu jako Zátoka u jezera, k tomu bubliny (`bubble`
v `nest-domovy-ui.js`). Poloha lůžka a přední vrstvy je prozatím podle jezera, změří se z hotového obrázku. Pravěká mýtina má teď šest
druhů, v jednu chvíli v ní ale jako v každém domově bydlí jeden tvor. Když je obsazená, další mládě čeká v Tajemném hnízdě nebo u babičky sovy
jako dřív (oddíl 72). Dospělí tvorové z obou domovů odcházejí do Sovího lesa jako ostatní, takže dospělý kapr koi je na větvi stejně jako dnes
chobotnice nebo kareta.

### Texty podle skupiny tvora (`nest-skupiny.js`)

Texty nemocí a péče vznikly pro sovy. Nový modul je opravuje pro celé skupiny, ne po jednom druhu: `pero` (sovy, ptáci a tvorové s peřím, beze
změny), `bez` (tvorové bez peří) a `voda` (kdo dýchá pod vodou: kapr koi, krevetka, a nově i axolotl, chobotnice a mořský koník).

| Místo | Dřív u všech | Teď |
|---|---|---|
| Svědění peří | svědění peří | bez peří jen Svědění, „Pořád se o něco otírá.“ |
| Sucho v krku | žízeň | pod vodou Kalná voda, „Voda je dlouho nevyměněná a špatně se v ní dýchá.“ |
| Napojit | miska vody | pod vodou Nová voda |
| Koupání | koupel | pod vodou Vyčistit |
| Zima | potřebuje teplo (šála nebo dečka) | pod vodou Odhrnout sníh z ledu, zdarma |
| Odchod tvora | odletí | kdo nemá křídla, odejde |

Všechno platí i pro tvory, kteří už ve hře jsou (axolotl, chobotnice, mořský koník, tvorové bez křídel). Lék, cena i počítání péče jsou stejné.

**Zima pod vodou** (`SKUPINY_NEEDS.voda.zima` v `nest-skupiny.js`): dole je záložka **Odhrnout** s lopatkou na sníh (`predmet-lopatka`), karta
**Odhrnout sníh z ledu** a věta „Dostaneš 1 peříčko. Pod sněhem je ve vodě tma a ubývá kyslík.“ Jde to jednou za zimní den, zdarma a bez
předmětu, odměna je stejná jako za zahřátí (klíč `p|tvor|den|zima`), takže axolotl, chobotnice ani mořský koník o peříčko nepřišli. Šálu od Mudrlanta
dostane hráč, až bude mít mladého tvora, kterému je zima. Tučňák zimu dál miluje a kareta s Lochneskou, které dýchají vzduch, chtějí teplo.
Proč ne rozbít led: bouchání do ledu rybám škodí a sníh na ledu je jeden z hlavních důvodů, proč pod ním ubývá kyslík.
Zdroje: extension.illinois.edu (sníh a led brání světlu, rostliny přestanou tvořit kyslík, odklidit sníh asi ze 30 % hladiny),
extension.psu.edu a senr.osu.edu (totéž).

### Soví les: káď s vodou

Kdo dýchá pod vodou (kapr koi, krevetka, mořský koník, axolotl, chobotnice), nesedí v Sovím lese na větvi nasucho, ale stojí v **dřevěné kádi s vodou**.
Celá káď je za tvorem, přední stěna s vodou před ním, takže nohy zmizí v kádi a hladina jde tvorovi po bocích. Kareta a Lochneska dýchají
vzduch a sedí jako ostatní.

- `nest-kad-ui.js`: `wrap` pro les a cestu z hnízda do lesa a zpátky, `sticker` pro kopii pod prstem při stěhování, `files` pro stažení
  předem. Při stěhování mezi větvemi jde káď s tvorem. Při pohlazení a v klidu poskočí jen tvor, káď i její stín stojí. Při cestě z hnízda
  se káď na začátku objeví a při cestě domů na konci zmizí. Vypuštěný tvor se i s kádí rozplyne, tvor bez křídel odejde stranou.
- **Obrázek zatím chybí** (prompt, cena a postup v `docs/obrazky/126-ryba-kreveta-dinosauri.md`). Dokud je `ready` v `nest-kad-ui.js`
  `false`, vypadá les jako dřív. Z jednoho obrázku udělá `scripts/hnizdo-kad.py` celou káď i přední stěnu.
- Rozměry (rám 480 × 224, hladina, dno) mají skript, `src/input.css` i kód stejné, hlídá `tests/nest-kad.test.js`.
- Pohled do lesa kamaráda ve hře není, jinde než v lese se dospělý na větvi neukazuje.

### Mořský koník z oddílu 147

Přibyl dřív než tahle várka a dýchá pod vodou, proto má od ní `water: true`: péči, nemoci, zimu, výlet pod hladinou i káď jako chobotnice.
Bydlí dál na Písečné pláži, takže se nikomu, kdo ho už má, nepřestěhuje. Jména, barvy ani karta se nemění.

### Karetní duel

| Karta | Lucerny | Útok a výdrž | Co umí | Výhry (3× 60 000 her) |
|---|---|---|---|---|
| Triceratops | 5 | 3/6 | Hlídka, po zahrání smí hned zaútočit na tvora | 50,3 % |
| Stegosaurus | 4 | 2/6 | kdo na něj zaútočí, ztratí 2 výdrže | 49,6 % |
| Brachiosaurus | 6 | 4/7 | po zahrání odkryje skryté karty soupeře, nejvyšší výdrž ve hře | 50,7 % |
| Archaeopteryx | 2 | 2/4 | útočí i přes Hlídku, silnější proti bezobratlým | 49,6 % |
| Kapr koi | 3 | 3/4 | ostatním plazům, obojživelníkům a rybám přidá 1 výdrž | 50,3 % |
| Krevetka | 2 | 2/3 | ostatním bezobratlým přidá 1 výdrž | 47,8 % |

- Skupina plazů se jmenuje **Plazi, obojživelníci a ryby**, ryba sama by na balíček nestačila. Krevetka patří k bezobratlým.
  V návodu na stránce Kdo je na koho silnější je kratší místo, tam stojí **Plazi, ryby a obojživelníci** (dva řádky místo tří).
- Na malé kartě v sestavě se **Brachiosaurus** a **Archaeopteryx** dělí spojovníkem na dva řádky (`SPLIT` v `duel-mrizka-ui.js`), jinak by písmo
  bylo menší než 8 px. Jméno ve dvou řádcích stojí na celé kartě o kousek výš a symboly schopností nad ním jsou menší, ať ho nic nezakrývá.
- Kvůli rovnováze se změnily dvě stávající karty: **sovice sněžná 4/3** (dřív 4/4) a **puštík bělavý 2/5** (dřív 2/4).
- Průměr tří měření po 60 000 hrách se všemi 111 druhy: 109 druhů je mezi 47,5 a 53,0 % (nejníž axolotl), lehce nad cílem jsou pralesnička
  dvoubarevná (53,8 %) a ptakopysk (53,6 %). Začínající vyhrává 50,4 %, hra trvá průměrně 7,8 tahu.
- Podle skupin (průměr výher a rozsah): sovy 49,6 (47,8 až 51,5), ptáci 50,1 (47,9 až 53,0), plazi, obojživelníci a ryby 50,0 (47,5 až 53,8),
  bezobratlí 49,4 (47,5 až 51,1), báje 50,3 (47,8 až 52,6), savci 52,7 (51,7 a 53,6). Osm tvorů z oddílu 147: koník 51,7, mlok 49,5,
  pralesnička strašná 51,5, dvoubarevná 53,8, barvířská 49,0, trojbarvá 48,6, rohatka 51,3, Yatagarasu 52,6.
- Verze katalogu zůstala 3, takže rozehrané hry pokračují. Server si pravidla bere ze stránky, funkce se znovu nenasazuje.

### Jídlo a Přání dne

- **Co jedí** (`nest-predmety.js`, oddíl 138): triceratops, stegosaurus a brachiosaurus jsou přísní býložravci, archaeopteryx, raptor a pterodaktyl lovci bez rostlin.
  Kapr koi a krevetka jedí obojí, i ve skutečnosti.
- **Druhé oblíbené jídlo** (`FAVS2`) jen tam, kde to potvrzují zdroje: triceratops hrozny (příbuzní vinné révy rostli už za jeho dob),
  archaeopteryx kobylky (zkameněly ve stejném vápenci), kapr koi larvy (vybírá je z bahna). Stegosaurus, brachiosaurus a krevetka druhé nemají,
  nic z nových jídel na ně doopravdy nesedí.
- **Přání dne** (oddíl 137): kdo dýchá pod vodou, si místo procházky přeje výlet pod hladinou.

### Server

Schéma 123 a `supabase/aktualizace-122-na-123.sql`: katalog Hnízda (`nest_admin_catalog`: druhy, vejce, přírodní vejce) a domov `tun`
(`nest_domov_of`, `nest_domov_ids`). Upozornění do telefonu říká „Pírko brzy odejde“ místo „brzy odletí“ (`nest_push_items`, blok 62), ať platí
i pro tvory bez křídel. Stejně tak popis upozornění na záložce Já a tip. Data hráčů se nemění.

### Ověřená fakta

Každá zajímavost je ověřená ve dvou nezávislých zdrojích.

| Tvor | Zdroje |
|---|---|
| Triceratops | nhm.ac.uk (Dino Directory), en.wikipedia.org/wiki/Triceratops, phys.org 6/2015 (zuby) |
| Stegosaurus | nhm.ac.uk (Dino Directory), amnh.org (11 otázek o stegosaurovi), livescience.com |
| Brachiosaurus | nhm.ac.uk (Dino Directory), en.wikipedia.org/wiki/Brachiosaurus, arXiv 1302.5142 (krk sauropodů) |
| Archaeopteryx | nhm.ac.uk (Dino Directory), ucmp.berkeley.edu, Nature Communications 2012 (ncomms1642, barva pera) |
| Kapr koi | en.wikipedia.org/wiki/Koi, nationalzoo.si.edu, denik.cz (chovatelství), SRAC 7201, studie o spirulině a zbarvení |
| Krevetka | en.wikipedia.org (Neocaridina davidi), UF/IFAS IN1301, Aquarium Co-Op |

- **Délka brachiosaura:** 22 metrů a 46,9 tuny i v okruhu Biologie (dřív 30 metrů a 58 tun), v denních hrách od 1. 1. 2027 (oddíl 127).
- **Latinské jméno kapra koi:** zdroje se rozcházejí mezi *Cyprinus rubrofuscus* a *Cyprinus carpio*, hra používá první.
- **Výlety pod hladinou a druhá jídla:** kapr a bahno (scholarworks.wm.edu, marylandbiodiversity.com), semínka révy (floridamuseum.ufl.edu, nsf.gov),
  kobylky v solnhofenském vápenci (orthoptera.speciesfile.org, Ponomarenko 1985), škeble (fws.gov), plovatka (Biological Bulletin 2008, MIT), vodouch
  a potápník (National Geographic, uwm.edu), leknín (J. Exp. Bot. 1986, usgs.gov), úhoř (utmsi.utexas.edu, WWF), šupina a víčka ryb (fisheries.noaa.gov),
  zvuk a červené světlo (oceanexplorer.noaa.gov, manoa.hawaii.edu), světlý kruh (en.wikipedia.org/wiki/Snell's_window, optics.arizona.edu).
- **České jméno krevetky** *Neocaridina davidi* se v odborném zdroji nepodařilo ověřit, ve hře je proto obecně Krevetka sladkovodní.
- **Velikost vajíček krevetky** (asi 1 mm) je z úryvků dvou studií, ne z celých článků.

### Testy

`tests/nest-skupiny.test.js` (texty podle skupiny, zima pod vodou), `tests/nest-kad.test.js` (káď v lese), počty druhů v testech Hnízda a duelu, pozice karet v `tests/duel-texty.test.js`. Dokud nejsou
obrázky, padají testy, které kontrolují soubory obrázků (atlas, barvy, domovy, líhnutí, nátěr, portréty duelu). V dočasné kopii s náhradními
obrázky (kopie raptora, pterodaktyla, karety, šneka, Hlubinného vejce a jezera) prošly všechny, takže se skutečnými mají projít beze změny.
Stropy velikosti složek obrázků jsou zvednuté předem podle téhle kopie: `icons/hnizdo` 70 MiB, `icons/hnizdo/barvy` 245 MiB.
