## 82. Realistická vejce: při převzetí velké skutečné vejce druhu, nabarvení ze 3 návrhů nebo přírodní vzhled se zajímavostí, přemalování a vliv na barvu tvora (zapojeno 22. 12. 2026)

**Stav: zapojeno 22. 12. 2026, bez změny schématu (zůstává 93).** Logika `nest-realvejce.js`, okna `nest-realvejce-ui.js`, obrázky
49 přírodních vajec v `icons/hnizdo` (docs/obrazky/91-realisticka-vejce.md, užovka a varan docs/obrazky/97-uzovka-varan-jezura.md,
čtyři sovy ze světa docs/obrazky/98-nove-sovy.md, osm běžných ptáků docs/obrazky/99-novi-bezni-ptaci.md), nátěr na obrysu druhu `nest-nater.js`,
testy `tests/nest-realvejce.test.js` a `tests/nest-nater.test.js`. Skutečný stav
popisuje oddíl **Jak to funguje (zapojeno)** hned níž; zbytek oddílu je původní rozbor a návrh, odchylky jsou v něm označené.
Hádání druhu nebude. Super vzácných a legendárních vajec se změna netýká.

### Jak to funguje (zapojeno)

- **Které vejce:** `re` dostane při vzniku (`addCreature` → `realAttach`) každé nevylíhnuté běžné nebo vzácné vejce s `got` od
  `REAL_FROM` (`2026-12-22`), jehož druh má řádek v `REAL_EGGS` (= obrázek `vejce-prirodni-<druh>`). Platí pro Tržnici, odměny,
  truhly, turnaj, první vejce `e-prvni`, vejce z páru a z balíčku (druh z `c.sp`) i vejce z okna Vývojář (Vejce › Skutečná vejce druhů,
  oddíl [95](95-okno-vyvojar.md)). Nikdy:
  super vzácná a legendární vejce, tvary s vlastním druhem (`EGG_SHAPES[s].sp`, i starší vejce bezobratlých), starší vejce,
  druh bez přírodního obrázku. Takové vejce je dál klasické: vzhled z `eg`, druh při líhnutí přes `speciesFor`, bez okna.
- **Druh** (`re.s`) = základní los `speciesFor` bez překvapení (`realBase`, test to hlídá na 3000 vejcích každé vzácnosti). Do
  `c.sp` se nedává. Nikde se před vylíhnutím nenapíše (texty, aria-label); je jen v cestě obrázku přírodního vejce.
- **Vzácnost** vždy `eggTier(c)`: u `re` z `re.t`, jinak z tvaru. Bere ji `marketClass` (Burza), `eggName`, Tržnice, profil i scéna.
  Ozdobný vzor z návrhu tak vzácnost vejce nezmění.
- **Okno převzetí** (`openTake`): hned po koupi v Tržnici a jinak při příchodu do Hnízda (1,9 s po vykreslení, po průvodci a novince
  Burzy, ne přes jiné okno ani tutoriál), po jednom vejci. Velké vejce vyroste a zhoupne se, u vzácného medová záře. 4 dlaždice:
  Přírodní (vybraná) a 3 nátěry z `realOffers` (u Tržnice je první to, co hráč v nabídce viděl; asi v pětině kol je jeden vzácnější
  s hvězdičkou). Krémový hladký nátěr se u krémových vajec (`KREM` v `nest-nater.js`: husa, výr, páv a dalších sedm) zdarma
  nenabízí, protože by od přírodního nebyl poznat. Výjimka: vzhled, který hráč viděl předem (Tržnice, dárek, balíček), je první návrh
  vždycky, i krémový. V placeném přemalování krémová zůstává. Pod vejcem věta Mudrlanta: u přírodního „Takhle vypadá doopravdy.“ a obecná věta (oddíl [109](109-karty-a-ochrana-serie.md)), u nátěru věta o barvě
  tvora. Uložit = `realPick` (zdarma). Volba zdarma jde jen do prvního placeného přemalování.
- **Nátěr nemění tvar** (přání uživatele 22. 12. 2026: „Jak to je, zůstane tvar a opravdu se jen přebarví? Třeba u vážky, aby
  najednou nebylo kulaté místo protáhlého“). Nabarvené vejce s `re` je pořád obrázek přírodního vejce svého druhu, takže má jeho
  obrys, velikost, místo prasklin i skořápky. `Nest.eggLook(c)` vrací přírodní `{ s, c, r: druh }`, nabarvené `{ s, c, o: druh }`
  a klasické vejce bez `re` přímo `c.eg` (tvar z `EGG_SHAPES`, beze změny, stejně jako super vzácná vejce, která se barvit nedají).
  `Nest.lookArt`, `Nest.shellArt` a měřítko berou druh z `Nest.realOf(look)`.
  - **Vrstvy nátěru** skládá `Nest.eggLayers(look)` (`nest-nater.js`) a kreslí je stejně scéna, okna, karta, fotka i líhnutí. Hladký
    nátěr je jen přebarvení: maska `vejce-prirodni-<druh>-skorapka` nechá jemně vidět vlastní kropení či skvrny. U vzoru je pod ním
    hladký podklad (`-podklad`, jen u vajec s vlastní kresbou) a společná vrstva `nater-<vzor>`, natažená na skořápku druhu podle
    tabulky `EGGS` a oříznutá i vystínovaná maskou druhu (`.hn-vzor` v `src/input.css`, rozměry přes `data-at`). Natažení je
    nejvýš o `STRETCH`, ať se vzor na úzkém vejci nezmáčkne, přebytek se ořízne.
  - **Rozlišuje se jen vzor, ne tvar:** `repaintShapes` má každý vzor jednou, návrhy se liší vzorem nebo barvou, příplatek za vzor
    neplatí za stejný vzor na jiném tvaru a popisky slovo o tvaru nemají (`Nest.eggPatternName`, „Nabarvené, puntíkaté“). Uložené
    `eg.s` je dál platné ID z `EGG_SHAPES`; při stejném vzoru se nemění, aby seděl i server a starší verze aplikace.
  - **Skořápky po líhnutí** mají nátěr jen na vnější straně, oříznutý podle zubaté hrany (`Nater.lomOf`, `data-lom` → `clip-path`).
  - Nový druh s přírodním vejcem: po `scripts/hnizdo-art.py` pustit `python3 scripts/vejce-nater.py <druh>` (docs/obrazky/91).
- **Okno převzetí se neztratí** (hlášení hráče 22. 12. 2026: do výběru nátěru skočila karta nového vejce, okno se zavřelo a už nešlo
  otevřít). `re.v` = 1 se zapíše, až když hráč okno sám zavře nebo uloží (`watchClose`), ne při ukázání: když ho přeruší obnovení
  aplikace, nabídne se znovu. Karta vejce počká (`revealCards` přeskočí vejce v `realPending`) a ukáže se hned po okně. U vejce
  vloženého do hnízda na téže obrazovce okno přijde za 0,9 s (`DELAY_PLACED`), dřív než karta. Dokud hráč první nátěr nevyužil
  (`realFree`), má v profilu vejce Další › **Nabarvit vejce** zdarma. Nová verze aplikace stránku obnoví, až hráč otevřené okno
  zavře (nejdéle po 3 minutách, `reloadWhenFree` v `app.js`). Hlídá `tests/e2e-nest-nater.test.js`.
- **Přemalování** (`openRepaint`, profil vejce › Další › Přemalovat vejce): 8 barev jako kulaté vzorky, Přírodní
  (umýt, zdarma) a pás vzorů na obrysu tohohle vejce (`repaintShapes`: každý vzor jednou, běžné vejce 13, vzácné s ozdobnými 25). Cena `repaintPrice`:
  nová barva **20 peříček u běžného, 40 u vzácného**, jiný vzor navíc **10 a 20**, umytí zdarma. Platí se rovnou peříčky, bez
  nového předmětu (proto beze změny schématu). Každé přemalování zvýší `re.k` a nastaví `re.p`.
- **Proč tyto ceny:** běžné vejce v Tržnici stojí 80, vzácné 350 peříček. Barva za 20 a 40 je čtvrtina, resp. asi desetina ceny
  vejce, tedy znatelná, ale ne trest, a odpovídá tomu, co zvolil uživatel (20 a 40). Vzor je čistě ozdoba (na barvu tvora nemá vliv),
  proto stojí polovinu barvy. Umytí je zdarma, ať se nedá „uvíznout“ v nechtěném nátěru.
- **Barva tvora** (`colorWeights` přes `realLean`): přírodní táhne k Původní, nabarvené k `EGG_LEAN[barva]`, obojí silou `EGG_PULL` 4.
  Po pozdějším přemalování nebo umytí (`re.p`) jen `EGG_PULL_LATE` 2. Sovy bez pohádkových barev beze změny.
- **Líhnutí a kukaččí vejce** (`hatchSpecies` → `realHatch`): hod `speciesFor(seed, id, re.t)` se stejnými prahy `SURPRISE_SUPER`
  a `SURPRISE_RARE`; padne-li jiná vzácnost, vylíhne se ten tvor (`re.u` = 1, `result.cuckoo`), jinak `re.s`. Šance jsou přesně
  stejné (test na 2 × 100 000 vejcích). Po vylíhnutí toast s `REAL_TEXTS.cuckoo` a v profilu „z kukaččího vejce“.
- **Dar, Burza:** `re` jde s tvorem (server kopíruje `bonus_progress` beze změny). Příjemce dostane vejce s nátěrem odesílatele
  (nebo přírodní) bez okna převzetí (`realIn` nastaví `re.v`). Druh se u příjemce znovu nelosuje, kukaččí hod ano (nové id).
- **Velikost:** scéna násobí měřítko `REAL_SIZE` (S 0,88, M 0,94, L 1, XL 1,1) a normalizací plochy obrázku (`LihnutiUi.sizeOf`).
- **Zobrazení:** přírodní vejce má vlastní obrázek bez tónování (nabarvené tentýž s nátěrem) ve skladu, hnízdě, kartě, Burze, páru i při líhnutí (vlastní skořápky
  `skorapka-prirodni-<druh>`, praskliny podle obrysu). Karta vejce u přírodního „Přírodní vejce.“ a obecná věta, po vylíhnutí zajímavost skupiny.
- **Atlas vajec** (`openAtlas`, Atlas vajec v albu): od 22. 12. 2026 vlastní modul `nest-atlas-ui.js`, sbírka v deskách jako alba karet
  a i se super vzácnými vejci, popis v `docs/sovicka/94-atlas-vajec.md`. Přírodní vejce se objeví po prvním vylíhnutí druhu.
- **Mudrlant (dárek správce):** od 24. 12. 2026 (schéma 104, oddíl [34b](34b-mudrlant.md)) jde darovat, dát do balíčku i na Burzu skutečné
  vejce kteréhokoli druhu. `nest_admin_item` ověří `re`. Nátěr vybere hráč v okně převzetí (`re.v` = 0), nebo je vejce přírodní či
  s náhodným nátěrem (`re.v` = 1). Do té doby přišel dárek vždy nabarvený a bez `re`.

### Rozhodnutí uživatele (dotazník 21. a 22. 12. 2026, doplněno po dalším kole)

1. **Převzetí:** nové běžné nebo vzácné vejce se ukáže velké a co nejvěrnější skutečnému vejci druhu. Hráč si ho hned, ještě před
   uložením do skladu nebo hnízda, nabarví, nebo ho nechá přírodní. U přírodního vejce Mudrlant řekne, že takhle vejce vypadá doopravdy,
   a přidá krátkou zajímavost, proč tak vypadá.
2. **Nabarvení:** 3 náhodné návrhy z dnešních tvarů a vzorů (`EGG_SHAPES`) a barev (`EGG_COLORS`) podle vzácnosti vejce, občas jeden
   vzácnější jako překvapení. Dnešní vzory zůstávají jako ozdobné malování.
3. **Barva tvora:** přírodní vejce táhne barvu tvora k Původní, nabarvené k barvě nátěru jako dnes (`EGG_LEAN`, `EGG_PULL`).
4. **Přemalování později** jde i ve skladu a v hnízdě. Slovy uživatele „může to už trochu mít vliv na obarvení dospělého tvora, tam
   kde to jde“. Platí se peříčky (20 u běžného, 40 u vzácného vejce) a hráč si vybere konkrétní barvu z 8, „vzor je za další
   peříčka“. Umytí zpět na přírodní zdarma.
5. **Žádné hádání druhu.** Slovy uživatele „moc to prozrazuje, mizí to překvapení“. Žádný text před vylíhnutím druh neprozradí.
6. **Super vzácná a legendární vejce** zůstávají, jak jsou. Týká se jen běžných a vzácných vajec.
7. **Vejce, která už hráči mají**, zůstanou, jak jsou.
8. **Vzácnost** se pozná jen podle záře (bez podložky). Obrázky mají věrný vzhled s texturou, u vzácných smí být nejvýraznější
   skutečný prvek trochu zvýrazněný.
9. **Velikost** (předpoklad, uživatel neodpověděl): vejce se liší jen mírně, zhruba o čtvrtinu. Skutečný rozměr, snůška a doba sezení
   jsou až po vylíhnutí (v atlasu vajec).
10. **Dárek** od kamaráda, z Burzy nebo od Mudrlanta přijde s nátěrem odesílatele.
11. **Atlas vajec** v albu: vejce každého druhu, který se hráči už vylíhl, se skutečnou velikostí a zajímavostí.
12. **Kukaččí vejce:** vzhled ukazuje základní druh, vzácnější tvor z překvapení se vysvětlí jako kukaččí vejce.

### Rozbor kódu

#### Losování druhu dnes

- Běžné a vzácné vejce nemá do vylíhnutí druh: `c.sp` je `''`. Druh určí až `speciesFor(seed, id, tier)` v `nest.js` při líhnutí
  (`hatch`, a vývojářské `devPhase`). Výjimky s pevným druhem: super vejce (druh z tvaru), vejce z páru (`nest-par.js`, druh rodiče)
  a vejce z balíčku karet (`nest-karty.js`, druh z karty).
- `speciesFor` je deterministické: `roll = rand(seed, id|prekvapeni)`. Pod `SURPRISE_SUPER` (vzácné 0,3 %, běžné 0,05 %) se vylíhne
  nesváteční nelegendární super tvor. U běžného vejce dalších `SURPRISE_RARE` 0,3 % udělá vzácného tvora. Jinak
  `READY_IDS` dané vzácnosti `[hash(seed|id|druh) % počet]`, tedy rovnoměrně: 25 běžných a 24 vzácných druhů.
- Důsledky, které realistická vejce mění:
  - Dar a Burza dávají vejci u příjemce nové id (`incomingId` v `nest-vymeny.js`), takže se druh u příjemce losuje znovu.
  - Přibude-li nový druh, změní se počet v `READY_IDS` a s ním druh všech nevylíhnutých vajec.
  - Realistické vejce druh zná od převzetí, proto se musí určit při vzniku a uložit.

#### Kde vejce vznikají

| Místo | Co vzniká |
|---|---|
| `nest.js` nové běžné vejce po vychladnutí a odletu | běžné, `eggSpec` |
| `nest.js` lepší věc ze hry (`BETTER_POOL` vejce) | vzácné, s `SUPER_FROM_RARE` super |
| `nest-serie.js` každých 30 dní série (oddíl 107) | vzácné, s `STREAK_RARE_SUPER` 2 % super |
| `nest.js` série 100 a 365 dní, sváteční, půlnoční | jen super (netýká se) |
| `nest.js` turnaj | vzácné, s `TOURNAMENT_SUPER` 25, 15, 10 % super |
| `nest.js` truhly | `CHEST_RARE` 20 a 60 %, `CHEST_SUPER` 1 a 3 %, jinak běžné |
| `nest.js` první vejce `e-prvni` | běžné |
| `nest-trznice.js` `marketEggs` | denně 3 nabídky (běžné, běžné, vzácné) s viditelným `eggSpec`, ceny 80 a 350 peříček |
| `nest-par.js` `layEgg` | vejce z páru, druh rodiče |
| `nest-karty.js` `packEgg` | vejce z balíčku, druh z karty |
| `nest-mudrlant.js` dárek od Mudrlanta | tvar, barva, volitelně druh a barva tvora (server `nest_admin_item`) |
| `nest-vymeny.js` dar a Burza | kopie vejce (`giftSnapshot`, `giftCreature` přes `cleanCreature`) s novým id |
| `nest.js` vývojářské nástroje | `devGive`, `devEgg` (obě přes `devNewEgg`; `re: 1`, `sp` = druh podle vzhledu, `look` = `okno`, `prirodni`, `nater`) |

#### Šance při vzniku (`SUPER_FROM_RARE` a další)

`SUPER_FROM_RARE` 1/6, `SUPER_DAILY` 1/200, `TOURNAMENT_SUPER`, `STREAK_RARE_SUPER`, `CHEST_RARE`, `CHEST_SUPER` a `LEGEND_CHANCE`
0,06 (v `superPick`) rozhodují **při vzniku**, jestli je vejce běžné, vzácné, nebo super. Realistická vejce na ně nesahají: přidají
druh jen k vejci, které už vzniklo jako běžné nebo vzácné. Šance zůstávají stejné.

#### Barva tvora

- `colorWeights`: u druhů s pohádkovými barvami má Původní váhu 1 + `PAINT_NATURAL` 3 a barva vejce přidá `EGG_PULL` 4 barvě podle
  `EGG_LEAN` (krémová táhne k Původní).
- Pohádkové barvy mají běžní ptáci, výr Blakistonův, kulíšek trpasličí, vzácní ptáci a vzácní plazi (chameleon, ještěrka, užovka, varan). Ostatním sovám barva vejce
  nic nedělá (o formě rozhoduje `OWL_FORMS`).

#### Kde se dnes bere vzácnost vejce z tvaru

`eggTier(c)` v `nest.js`, `marketClass` v `nest-vymeny.js` (přes `eggTier`), `eggName`, `nest-ui.js` (`eggImg` a dvě místa s
`EGG_SHAPES[c.eg.s].tier`), `nest-trznice-ui.js`, `nest-profile.js` a na serveru `nest_admin_item` (třída dárku). Když návrh může dát
běžnému vejci vzácnější vzor, musí všechna tato místa brát vzácnost z realistického vejce, jinak by šlo v Burze prodat běžné vejce jako
vzácné.

#### Server

- `nest_gift_send` a `nest_market_offer` kopírují tvora z `bonus_progress` beze změny, nové pole se přenese samo. Třída v Burze
  (`p_cls`) je jen filtr z aplikace.
- `nest_admin_item` má seznam povolených klíčů tvora a `eg` skládá jen z `s` a `c`. Nový klíč by odmítl.
- `nest_admin_item_ids()` je seznam předmětů pro dárky a Burzu. Nový předmět (barvy na vejce) by odmítl.
- `nest_admin_catalog()` už zná druhy a jejich vzácnost, server tedy umí druh realistického vejce ověřit.
- **Změna schématu:** jádro (převzetí, nabarvení, přírodní vzhled, líhnutí) se bez ní obejde, data jsou v `bonus_progress`.
  Zapojeno bez ní: přemalování se platí peříčky, předmět „Barvy na vejce“ není. Schéma 94 by bylo potřeba jen pro dárek od Mudrlanta
  s přírodním vejcem.
  `REQUIRED_SCHEMA` v `app.js` a `schema_version()` jdou na 94 společně, aktualizace `supabase/aktualizace-93-na-94.sql`.
  Před začátkem ověřit, že na 94 souběžně nepracuje jiný agent.

### Návrh

#### Data

Nové pole tvora `c.re` (realistické vejce), jen u běžných a vzácných vajec vzniklých od dne zapojení (`REAL_FROM`):

| Klíč | Význam |
|---|---|
| `s` | druh podle vzhledu vejce (běžný nebo vzácný) |
| `n` | 1 = nabarvené, 0 = přírodní |
| `k` | kolo návrhů (0 při vzniku, každé přemalování +1) |
| `p` | 1 = nátěr nebo umytí bylo až později (poloviční vliv na barvu) |
| `v` | 1 = hráč už okno převzetí zavřel nebo uložil |

- Druh se **nedává do `c.sp`**: podle `c.sp` se řídí domov (`placeOf`, speciální domovy z oddílu 72), třída daru, Burza a líhnutí.
  Vejce s `c.sp` by druh prozradilo místem, kam si samo sedne. Od 23. 12. 2026 se proto vejce s předem daným druhem zahřívá
  v Tajemném hnízdě (oddíl 72) a místo nic neřekne. Vejce s druhem jen v `re.s` (i od Mudrlanta s `re.f`) patří na strom, jen když tam druh opravdu hnízdí, jinak do Tajemného hnízda nebo tůňky (oddíl 164).
- `re.s` = stejný základní los jako dnes v `speciesFor`, jen bez překvapení: `READY_IDS` vzácnosti `[hash(seed|id|druh) % počet]`.
  U vejce z páru a z balíčku je `re.s` jejich `c.sp`.
- `re` doplní jedno místo (`addCreature`, nebo úklid stavu při `settle`) u každého nevylíhnutého běžného nebo vzácného vejce bez `re`
  s `got` od `REAL_FROM`. Je to deterministické ze semínka a id, takže dvě zařízení dají totéž. Starší vejce `re` nikdy nedostanou.
- `c.eg` dál drží nátěr (tvar a barvu), u přírodního vejce původní `eggSpec`. Staré cesty v kódu i serveru tak dál fungují.
- Nové funkce: `eggTier(c)` vrací vzácnost podle `SPECIES[re.s].tier`, `cleanCreature` a `mergeCreature` znají `re` (spojení zařízení:
  vyhrává vyšší `k`, pak `v`).
- Nový modul `nest-realvejce.js` (logika, tabulka `REAL_EGGS`) a `nest-realvejce-ui.js` (okno převzetí a přemalování) podle pravidla
  malých souborů, zápis do `PARTS` v `tests/source-read.js`, `index.html`, `sw.js`, `pages.yml` a `tailwind.config.js`.

#### Líhnutí a „kukaččí vejce“ (povýšení)

- `hatch`: `c.sp = c.sp || superSp || (c.re ? překvapení nebo re.s : speciesFor(seed, id, tier))`. Překvapení má stejný hod
  `rand(seed, id|prekvapeni)` a stejné prahy `SURPRISE_SUPER` a `SURPRISE_RARE`, takže šance zůstávají přesně stejné.
- Když překvapení padne, z vejce, které vypadalo jako běžný druh, se vylíhne vzácný nebo super tvor. Mudrlant to vysvětlí jako
  **kukaččí vejce**: v přírodě kukačka snáší vejce, která se podobají vejcím hostitele. Text až po vylíhnutí.
- Alternativa (nedoporučuji): los překvapení už při převzetí a vejce by vypadalo jako vzácný druh. Hráč by „povýšená“ vejce poznal
  podle vzhledu a překvapení by zmizelo.

#### Okno převzetí

- **Kdy:** hned po získání vejce (Tržnice, odměna, truhla, turnaj) a při otevření Hnízda pro každé vejce s `re` a bez `re.v`. Víc vajec
  po jednom („Další vejce, ještě 2“). Když hráč okno zavře bez volby, vejce zůstane přírodní a příště už se neukáže.
- **Animace:** vejce vyroste z malého do velkého (asi 55 % šířky okna), jemně se zhoupne a u vzácného se rozzáří stávající záře
  (`.hn-egg-aura`, `.hn-sparkle`). Bez podložky. Při omezení pohybu jen prolnutí.
- **Volba:** pod vejcem 4 dlaždice: „Přírodní“ (vybraná) a 3 návrhy nátěru. Klepnutí ukáže nátěr na velkém vejci (prolnutí).
  Tlačítko „Uložit“ (do skladu nebo hnízda podle místa). První volba je zdarma.
- **Návrhy:** deterministicky z `rand(seed, id|natery|k|i)`: tvar a vzor z tvarů stejné vzácnosti, barva z `EGG_COLORS`, tři různé.
  S šancí asi 1 : 5 je jeden návrh vzácnější: u běžného vejce vzor ze vzácných tvarů, u vzácného jedno z 12 ozdobných vajec
  (oddíl 63). Dlaždice ho označí hvězdičkou. Vzácnost vejce se tím nemění (`eggTier` z `re`).
- U vejce z Tržnice je první návrh to, co hráč v nabídce viděl (`eggSpec` stejného id).
- **Mudrlant:** u přírodního „Takhle vypadá doopravdy.“ a obecná věta (níž). U nátěru „Barva nátěru může ovlivnit barvu
  tvora, pokud jeho druh barvy má.“ Stejný text pro všechny druhy, aby nic neprozradil.
- Okno se vejde bez posouvání na 360 × 640 a 390 × 780, světlý i tmavý režim.

#### Přemalování a cena

- V detailu vejce (sklad i hnízdo) akce „Přemalovat“ do vylíhnutí. Zapojeno jinak: vlastní okno s 8 barvami, vzory a Přírodní
  (umýt), viz Jak to funguje.
- **Cena (zapojeno jinak):** peříčky rovnou, konkrétní barva 20 u běžného a 40 u vzácného vejce, jiný vzor navíc 10 a 20, umytí
  zdarma. Předmět „Barvy na vejce“ ani jeho ikona nejsou, schéma se nemění.

#### Vliv na barvu tvora

| Stav vejce | Barva, ke které táhne | Síla |
|---|---|---|
| přírodní (od převzetí) | Původní (jako krémové vejce) | `EGG_PULL` 4 |
| nabarvené při převzetí | `EGG_LEAN[barva nátěru]` | 4 (jako dnes) |
| přemalované nebo umyté později (`re.p`) | podle nového stavu | `EGG_PULL_LATE` 2 |
| druh bez pohádkových barev (většina sov) | nic, jako dnes | 0 |

#### Velikost

Skutečná vejce se liší až stonásobně, ve hře jen mírně, po třídách: S 0,88 (do 25 mm), M 0,94 (25 až 40 mm), L 1,0 (40 až 60 mm),
XL 1,1 (nad 60 mm). Obrázky mají vejce vždy stejně velké, měřítko přidá hra.

#### Karta vejce

- Karty vajec (oddíl 30) dřív jen u vzácných vajec, od 26. 12. 2026 u všech. Přírodní vejce má v kartě „Přírodní“ a obecnou větu (zajímavost skupiny až po vylíhnutí), nabarvené dnešní vzhled.
- Po vylíhnutí karta přidá skutečný rozměr, snůšku, dobu sezení a fakt o druhu (tabulka `REAL_EGGS`). Fakta se před zapojením ověří
  ve dvou zdrojích.

#### Tržnice, dárky, Burza, Mudrlant

- **Tržnice** kreslí všechny nabídky na stejném oválném vejci, liší se jen vzorem a barvou z `eggSpec` (`Nest.offerLook`, od
  22. 12. 2026). Tvar nabídky nerozhoduje: po koupi má vejce obrys svého druhu a první návrh stejný vzor a barvu. Přírodní vzhled se odkryje až po koupi, jinak by si hráč vybíral druh.
- **Dar a Burza** předávají vejce, jak je (`re` přes `cleanCreature`). Druh se u příjemce už nelosuje znovu. Podle rozhodnutí
  uživatele přijde s nátěrem odesílatele a bez okna převzetí (`realIn` nastaví `re.v`).
- **Dárek od Mudrlanta:** návrh: správce zvolí přírodní vejce, nebo nátěr (schéma 94, `nest_admin_item` přijme `re`). Zatím
  nezapojeno: dárek přijde nabarvený bez `re`. Super vejce dál beze změny.

### Skutečný vzhled vajec (49 druhů)

Zdroje: BoE = Birds of Europe (Naturalis, birds-europe.linnaeus.naturalis.nl), AAB = All About Birds (Cornell), NZBO = New Zealand
Birds Online, ADW = Animal Diversity Web. Rozměry sov bez zdroje jsou přibližné a před zapojením karty se ověří.

| Druh | Vzácnost | Skutečné vejce | Rozměr | Třída | Skupina | Zdroj |
|---|---|---|---|---|---|---|
| Sýček obecný | běžné | bílé, skoro kulaté | asi 34 mm | M | A1 | Atlas Obscura, AAB (sovy obecně) |
| Puštík obecný | běžné | bílé, skoro kulaté | asi 47 mm | L | A1 | tamtéž |
| Sova pálená | běžné | matně bílé, eliptičtější než u jiných sov, od hnízda zašpiněné | 39–44 × 31–34 mm | M | A1 | Stanford Birds, AAB |
| Kalous ušatý | běžné | bílé, krátce oválné | asi 40 mm | M | A2 | sovy obecně |
| Kalous pustovka | běžné | krémově bílé, oválné | asi 40 mm | M | A2 | sovy obecně |
| Výreček malý | běžné | lesklé bílé, skoro kulaté | asi 31 mm | M | A1 | sovy obecně |
| Kulíšek nejmenší | běžné | bílé, kulatě oválné | asi 29 mm | M | A1 | sovy obecně |
| Sýček králičí | běžné | bílé, skoro kulaté, od nory zašpiněné | asi 31 mm | M | A1 | Wikipedie (snůška 4–12 vajec, 3–4 týdny) |
| Výr virginský | běžné | matně bílé, kulatě oválné, drsnější | 56 × 48 mm | L | A2 | FEIS (US Forest Service), Audubon |
| Puštík brýlatý | běžné | bílé, kulatě oválné | asi 50 mm (k ověření) | L | A1 | Wikipedie, ADW (snůška 1–2 vejce, asi 35 dní) |
| Výreček americký | běžné | čistě bílé, lehce lesklé, skoro kulaté | 36 × 30 mm | M | A1 | Wikipedie |
| Sýkora koňadra | běžné | bílé s rezavohnědými tečkami (protoporfyrin) | asi 17 mm | S | B | PLOS One 2012, Gosler a kol. 2005 |
| Kos černý | běžné | modrozelené, hustě rezavohnědě kropenaté | asi 29 mm | M | C | discoverwildlife, countryfile |
| Vrabec domácí | běžné | bílé až zelenavě bílé, šedé a hnědé tečky hlavně u tupého konce | asi 22 mm | S | B | Audubon |
| Čáp bílý | běžné | křídově bílé, bez kresby, jemně zrnité, při sezení lehce lesklé | 73 × 52 mm | XL | A2 | BoE 130389 |
| Vlaštovka obecná | běžné | krémově až narůžověle bílé s hnědými, levandulovými a šedými skvrnkami | asi 20 mm | S | B | AAB |
| Kachna divoká | běžné | šedozelené až plavé, bez kresby, hladké, nelesklé | 57 × 41 mm | L | C | BoE 130425 |
| Červenka obecná | běžné | krémově bílé, hustě poprášené jemnými rezavými tečkami | asi 20 mm | S | B | BTO BirdFacts, Wikipedie |
| Stehlík obecný | běžné | bělavé se sotva modrým nádechem, pár červenohnědých teček u tupého konce | asi 17 mm | S | B | BTO BirdFacts, Wikipedie |
| Sojka obecná | běžné | bledě zelené až olivové, jemně hnědě tečkované | asi 31 mm | M | C | BTO BirdFacts, Wikipedie |
| Straka obecná | běžné | bledě modrozelené s hustými olivově hnědými skvrnami | asi 34 mm | M | C | BTO BirdFacts, Wikipedie |
| Strakapoud velký | běžné | čistě bílé, lesklé jako porcelán | asi 26 mm | S | A1 | BTO BirdFacts, Wikipedie |
| Holub hřivnáč | běžné | bílé, hladké, oba konce podobně zakulacené | asi 41 mm | M | A2 | BTO BirdFacts, Wikipedie |
| Brhlík lesní | běžné | bílé s rezavými skvrnkami | asi 20 mm | S | B | BTO BirdFacts, Wikipedie |
| Poštolka obecná | běžné | žlutavě bílé, skoro celé překryté červenohnědými skvrnami | asi 39 mm | M | B | BTO BirdFacts, Wikipedie |
| Sýc rousný | vzácné | bílé, skoro kulaté | asi 32 mm | M | A1 | sovy obecně |
| Puštík bělavý | vzácné | bílé, skoro kulaté | asi 50 mm | L | A1 | sovy obecně |
| Sovice krahujová | vzácné | bílé, oválné | asi 40 mm | M | A1 | sovy obecně |
| Sovice sněžná | vzácné | bílé s krémovým nádechem, eliptické | asi 57 mm | L | A2 | sovy obecně |
| Puštík bradatý | vzácné | matně bílé, oválné | asi 53 mm | L | A2 | sovy obecně |
| Výr velký | vzácné | krémově bílé, skoro kulaté, drsnější | asi 60 mm | XL | A2 | sovy obecně |
| Výr Blakistonův | vzácné | bílé, široce oválné | 61–62 × 48–49 mm | XL | A1 | owlpages.com |
| Kulíšek trpasličí | vzácné | bílé, kulaté až oválné | 27–30 mm | M | A1 | Audubon, Wikipedie |
| Ledňáček říční | vzácné | lesklé porcelánově bílé, skoro kulaté | 23 × 20 mm | S | A1 | garden-birds.co.uk, Wikipedie |
| Tukan obrovský | vzácné | matně bílé, eliptické | asi 4 cm (k ověření) | L | A1 | San Diego Zoo, Wikipedie |
| Plameňák růžový | vzácné | bílé s nepravidelnou křídovou vrstvou, protáhlé | 90 × 55 mm | XL | D | BoE 130398, Wikipedie |
| Papuchalk severní | vzácné | matně krémově bílé, slabé lila a hnědé skvrnky, brzy zašpiněné | asi 61 mm | XL | A1 | hww.ca, npolar, Audubon |
| Kivi jižní | vzácné | světle zelené, obrovské (14–23 % hmotnosti samice) | 131 × 81 mm | XL | C | NZBO |
| Páv korunkatý | vzácné | krémové až nahnědlé, lesklé, drobné hluboké póry | asi 69 × 51 mm | XL | E | NZBO, ADW |
| Kolibřík rubínový | vzácné | matně bílé, bez kresby, tvar fazolky | 12–14 × 8–9 mm | S | A2 | AAB |
| Husa landeská | vzácné | krémově bílé, hladké, nelesklé | 85 × 58 mm | XL | E | BoE 130410, NZBO, BTO |
| Labuť velká | vzácné | světle šedozelené pod křídovou vrstvou, nelesklé | 113 × 74 mm | XL | D | BoE 130402, AAB |
| Pelikán bílý | vzácné | bílé, drsné, silná křídová vrstva | 95 × 60 mm | XL | D | BoE 130366 |
| Kakadu žlutočečelatý | vzácné | matně bílé, nelesklé | 46,5 × 33,5 mm | L | A1 | NZBO, parrots.org |
| Ara ararauna | vzácné | bílé, lehce lesklé | asi 4,5 cm (k ověření) | L | A1 | Wikipedie |
| Chameleon pardálí | vzácné | kožovitá skořápka, bělavá až krémová, zahrabaná snůška 10–40 vajec | asi 1,5 cm (k ověření) | S | F | NatGeo, Wikipedie |
| Ještěrka obecná | vzácné | pergamenová skořápka, bílá, před líhnutím houbovitá | 12–15 × 7–10 mm | S | F | monaconatureencyclopedia, italská práce |
| Užovka stromová | vzácné | pergamenová skořápka, krémově bílá, výrazně protáhlá | asi 4 cm (k ověření) | M | F | Wikipedie (snůška 5–11 vajec, líhnutí po 6–10 týdnech) |
| Varan krajkový | vzácné | silná kožovitá skořápka, bílá, ze snůšky v termitišti | asi 5 cm (k ověření) | L | F | NSW National Parks, Museums Victoria (snůška 6–12 vajec, líhnutí po 6–9 měsících) |

Poznámky: růžový nádech čerstvých vajec ledňáčka se ve zdrojích nepotvrdil, proto ho obrázek nemá. U plazů obrázek ukazuje matnou
kožovitou skořápku, ne tvrdou ptačí (velikost i barva jsou jen obecné pro šupinaté plazy).

### Zajímavosti po vylíhnutí (podle skupin vzhledu)

Od 24. 12. 2026 (oddíl [109](109-karty-a-ochrana-serie.md)) je hráč uvidí až po vylíhnutí a v atlasu vajec. Skupinu sice sdílí aspoň dva
druhy, ale spolu se vzácností vejce by druh prozradila (vzácné modrozelené má jen kivi). Před vylíhnutím je u každého přírodního vejce
stejná věta: „Každé vejce má v sobě zásobu živin, ze které mládě roste. Kdo se z něj vylíhne, je překvapení.“ Fakta se před zapojením
ověří ve dvou zdrojích.

| Skupina | Druhy | Text Mudrlanta |
|---|---|---|
| A1 bílé v dutině nebo noře | sovy z dutin, ledňáček, tukan, kakadu, ara, papuchalk | „Bílá vejce mívají ptáci, kteří hnízdí v dutinách a norách. Ve tmě je není třeba schovávat a rodiče je v šeru líp vidí.“ |
| A2 bílé v otevřeném hnízdě | kalous, pustovka, sovice sněžná, puštík bradatý, výr, čáp, kolibřík | „Tohle vejce je bílé, i když neleží v dutině. Rodiče na něm sedí skoro bez přestávky, takže ho stejně nikdo neuvidí.“ |
| B kropenaté | sýkora, vrabec, vlaštovka | „Rezavé tečky dělá barvivo protoporfyrin. Bývají tam, kde je skořápka tenčí, a možná ji zpevňují.“ |
| C modrozelené | kos, kachna, kivi | „Modrozelenou barvu dělá barvivo biliverdin. Stejné barvivo zbarví do zelena modřinu, když se hojí.“ |
| D křídová vrstva | plameňák, pelikán, labuť | „Bílý povlak je vrstva navíc na skořápce. Vědci si myslí, že vejce chrání ve vlhkém hnízdě.“ |
| E krémový nádech | páv, husa | „Krémový nádech dělá jen tenká vrstva barviva na povrchu. Uvnitř je skořápka skoro bílá.“ |
| F kožovitá skořápka | chameleon, ještěrka, užovka stromová, varan krajkový | „Tahle skořápka není tvrdá, ale pružná jako pergamen. Vejce nasává vlhkost a trochu roste.“ (prozradí plaza, otázka pro uživatele) |

### Dopad na stávající vejce a server

- Vejce bez `re` (všechna dnešní) se chovají přesně jako dnes: druh při líhnutí, barva z `eg`, žádné okno převzetí.
- Super vzácná a legendární vejce `re` nikdy nedostanou.
- Šance na vzácné, super vzácné a legendární tvory se nemění (los při vzniku beze změny, překvapení při líhnutí se stejným hodem).
- Server: beze změny schématu (93). Schéma 94 by bylo jen pro dárek od Mudrlanta s `re`.

### Testy (při zapojení)

- `tests/nest-realvejce.test.js`: `re` u všech zdrojů běžných a vzácných vajec od `REAL_FROM`, u super vajec a starších vajec ne.
  `re.s` se shoduje se základním losem `speciesFor`. Četnost překvapení na 200 000 vejcích stejná jako dnes (0,05 %, 0,3 %, 0,3 %).
  Návrhy deterministické a tři různé, vzácnější návrh asi v pětině kol. Přemalování spotřebuje barvy (nebo peříčka) a zvýší `k`,
  umytí zdarma. Váhy barev: přírodní k Původní silou 4, pozdější nátěr silou 2, sovy bez barev beze změny. `eggTier` a třída v Burze
  z `re`. Dar zachová `re`. `cleanCreature` zahodí neplatné `re`, `mergeCreature` vezme vyšší `k`.
- Texty: před vylíhnutím jedna věta pro všechny druhy, každá zajímavost aspoň u dvou druhů, nic nekončí třemi tečkami.
- `tests/hnizdo-art.test.js`: 49 přírodních vajec a jejich skořápky ve `THEMED`, strop velikosti `icons/hnizdo` asi o 2,3 MiB výš
  (jedno vejce se skořápkami a scénou asi 67 kB).
- SQL: beze změny (schéma 93).
- Zapojeno: 15 testů v `tests/nest-realvejce.test.js` včetně vykreslení oken bez prohlížeče (druh se v textu ani aria-label neobjeví).
- Prohlížeč: okno převzetí a přemalování na 360 × 640 a 390 × 780, světlý i tmavý režim, `e2e-dialogs-fit`, `e2e-ui-audit`.

### Pořadí kroků implementace (hotovo 22. 12. 2026)

1. Obrázky: dávka vyzvednutá, kontaktní arch, `scripts/hnizdo-art.py`, test obrázků. Hotovo.
2. Logika v `nest-realvejce.js` a testy. Hotovo.
3. Okna převzetí, přemalování a atlas v `nest-realvejce-ui.js` (atlas je od 22. 12. 2026 v `nest-atlas-ui.js`), zobrazení přírodního vejce, měřítko velikosti. Hotovo.
4. Předmět „Barvy na vejce“ a schéma 94: nahrazeno platbou peříčky, schéma beze změny.

### Otevřené body

- Fakta v `REAL_EGGS` ověřit ve dvou zdrojích, hlavně přibližné rozměry tukana (asi 4 cm), ary (asi 4,5 cm), chameleona (asi 1,5 cm), užovky stromové (asi 4 cm) a varana krajkového (asi 5 cm).
- Skupina F (kožovitá skořápka) prozradí, že jde o plaza (chameleon, ještěrka, užovka nebo varan). Otázka pro uživatele, jestli to nevadí.
- Hledání v Burze podle jména nenajde slovo „Přírodní“ (server hledá v `eg.s` a `eg.c`, přírodní vejce tam má původní nátěr).
- Cesta obrázku přírodního vejce obsahuje druh (`vejce-prirodni-<druh>.webp`); v textu ani aria-label není, ale zvídavý hráč ho najde
  ve vývojářských nástrojích prohlížeče. Stejně tak `re.s` v datech daru a Burzy na serveru.
- Dárek od Mudrlanta přišel nabarvený bez `re` (klasické vejce), přírodní jde od schématu 104.
- `REAL_FROM` je den zapojení (22. 12. 2026); při pozdějším nasazení ho posunout na den nasazení, ať se okno neukáže u vajec
  získaných před ním.
- Bezobratlí (beruška, vážka, světluška, tarantule, roháč, šnek, ruměnice, tesařík, goliáš) jsou od 24. 12. 2026 vzácní a mají
  přírodní vejce (oddíl [97](97-bezobratli-vzacni.md)). Okno převzetí a přírodní vzhled závisí jen na řádku v `REAL_EGGS` (= obrázek
  `vejce-prirodni-<druh>`), vejce tvarů s vlastním druhem (i starší vejce bezobratlých) `re` nikdy nedostanou, takže vzácný druh bez
  obrázku má dál klasické vejce bez okna a nikdy cizí obrázek.
  Pro přírodní vejce takového druhu stačí doplnit obrázek a řádek v `REAL_EGGS`.
