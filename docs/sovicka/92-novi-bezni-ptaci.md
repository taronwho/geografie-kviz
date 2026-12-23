## 92. Osm běžných ptáků: červenka, stehlík, sojka, straka, strakapoud, holub hřivnáč, brhlík a poštolka (22. 12. 2026, schéma 100)

Druhá část přání mít víc běžných tvorů (první jsou čtyři sovy ze světa, oddíl [91](91-nove-sovy.md)). Druhy vybral uživatel. Obrázky, prompty,
cena a zdroje fotek jsou v `docs/obrazky/99-novi-bezni-ptaci.md`. Ptáci se líhnou z běžných vajec a chovají se jako šest starších běžných
ptáků: fáze holátko až dospělý, výrazy, protřepání s křídly, pohádkové barvy, přírodní vejce i texty o ptácích.

| Druh | Klíč | Latinsky | Přírodní vejce | Oblíbené jídlo a hračka | Talent strážce | Host v domově |
| --- | --- | --- | --- | --- | --- | --- |
| Červenka obecná | `cervenka` | *Erithacus rubecula* | S, B, asi 2 cm | žížalky, zvoneček | U rýče (žížalky) | Kamenná zídka |
| Stehlík obecný | `stehlik` | *Carduelis carduelis* | S, B, asi 1,7 cm | semínka, pírko na proutku | Sběrač z bodláků (semínka) | Rozkvetlá louka |
| Sojka obecná | `sojka` | *Garrulus glandarius* | M, C, asi 3,1 cm | oříšky, šiška | Zásoba žaludů (oříšková kulička) | |
| Straka obecná | `straka` | *Pica pica* | M, C, asi 3,4 cm | brouci, zrcátko | Kdo je to v zrcátku (zrcátko) | |
| Strakapoud velký | `strakapoud` | *Dendrocopos major* | S, A1, asi 2,6 cm | brouci, šiška | Kovárna na šišky (šiška) | Starý kmen |
| Holub hřivnáč | `holub` | *Columba palumbus* | M, A2, asi 4,1 cm | semínka, míček z peří | Holubí mléko (kukuřičná kulička) | |
| Brhlík lesní | `brhlik` | *Sitta europaea* | S, B, asi 2 cm | oříšky, klubíčko | Spíž v kůře (semínka) | Starý kmen |
| Poštolka obecná | `postolka` | *Falco tinnunculus* | M, B, asi 3,9 cm | myší sušenka, pírko na proutku | Třepotání na místě (myší sušenka) | Hradní zřícenina |

### Pravidla ve hře

- **Šance se nemění.** Běžné vejce vybírá rovnoměrně z 25 běžných druhů místo 17, jeden druh tedy padá asi ve 4 % běžných vajec. Šance na
  vzácné, super vzácné a legendární tvory (`SURPRISE_RARE`, `SURPRISE_SUPER`, `LEGEND_CHANCE`, `SUPER_FROM_RARE`, `SUPER_DAILY`) zůstaly stejné.
- **Domov:** všichni bydlí na stromě a pět z nich smí být hostem v domově, který hráč už má a který je volný (`hosts` v `nest-domovy.js`,
  oddíl [72](72-specialni-domovy.md)). Oblíbená péče má pro hosta vlastní větu a název (`care.guest`): strakapoud Oťukat kůru,
  brhlík Prohlédnout dutinu, stehlík Poletovat mezi květy, poštolka Vyhlížet hraboše, červenka se vyhřívá na kameni jako ještěrka. Sojka, straka a hřivnáč mají jen strom.
- **Barvy** (`paint: true`): 10 běžných, 2 vzácné, Zlatá a Měsíční. Barevné formy v přírodě druhy nemají. Straka, strakapoud, hřivnáč
  a brhlík se přebarvují pravidlem pro tmavé peří, bílé peří, zobák, nohy a oči zůstávají (oddíl 99 v obrázcích).
- **Rod a texty** (4. pády v `ACC` v `nest-ui.js` a v `NAMES` v `duel-kroky.js`): červenka, sojka, straka a poštolka jsou ženského rodu, ostatní mužského. Dospělý strakapoud a poštolka jsou nakreslení
  jako samečci, holub se v krátkém názvu jmenuje Holub.
- **Talent** přináší jednu obyčejnou věc z Tržnice jako u ostatních běžných druhů, bez peříček navíc.
- **Nepořádek:** druhy jsou ve skupině pták (`GROUPS` v `nest-neporadek-ui.js`).
- **Usazení:** strakapoud ve fázi 4 sedí o 4 % níž (`sink`), stehlík ve fázi 3 je o 4 % a dospělá straka o 7 % vlevo (`dx`).
- **Server (schéma 100):** osm řádků v `nest_admin_catalog()`, `supabase/aktualizace-99-na-100.sql`. Tabulky ani data hráčů se nemění.
  Hosty domovů server nezná (jako u sov).

### Karetní duel

`duel-katalog.js` má 80 druhů, texty karet jsou v `duel-texty.js` a vlastnosti jsou jen z těch, které engine už umí. Pět z osmi ptáků stojí 3 až 4 lucerny, protože levných
běžných karet bylo dost. Výhra balíčku s kartou ze simulace `LABEL=<semínko> N=60000 node scripts/duel-sim.js`:

| Druh | Cena | Útok/výdrž | Vlastnost a schopnost | ptaci2 | ptaci3 | Balíčky hráčů (`hraci`) | Proč zrovna tak |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Červenka | 2 | 2/3 | Hlídka | 48,1 % | 47,3 % | 48,1 % | brání své území po celý rok |
| Stehlík | 1 | 2/3 | Vědění: hrdina +2 výdrž | 48 % | 48,5 % | 48,6 % | drobný zpěvák z bodláků, levný začátek |
| Sojka | 3 | 3/4 | při příchodu odhalí lsti a skryté tvory soupeře | 48,7 % | 48,5 % | 48,8 % | najde i to, co je schované, a křikem ohlásí každého |
| Straka | 3 | 3/4 | Vědění: dober kartu | 51,4 % | 52,6 % | 52,1 % | chytrá, pozná se i v zrcadle |
| Strakapoud | 4 | 3/5 | útok ruší Pancíř a Ocas | 49 % | 49,8 % | 49,6 % | vytesá brouky i zpod kůry |
| Hřivnáč | 3 | 2/5 | na konci tahu vyléčí 1 jinému tvému tvorovi | 49 % | 48,6 % | 49,7 % | krmí mláďata holubím mlékem |
| Brhlík | 2 | 2/3 | na konci tahu +1 výdrž | 50,1 % | 50 % | 50,7 % | schovává si zásoby do kůry |
| Poštolka | 4 | 4/3 | Přelet, +1 útok proti savcům | 47 % | 47,2 % | 47,6 % | třepotá se na místě a loví hraboše shora |

První čísla byla stehlík 2/2 (46,3 %) a brhlík 2/2 (47,2 %), oba dostali o 1 výdrž víc. Každá karta má v
`tests/duel-texty.test.js` pozici, na které se ověří, že dělá přesně to, co je na ní napsané.

### Fakta

Fakta na kartách, u jídla, talentů a vajec jsou ověřená, zdroje jsou na konci `docs/obrazky/99-novi-bezni-ptaci.md` (BTO BirdFacts, RSPB,
Wikipedie a odborné články ke strace v zrcadle, žaludům sojky a holubímu mléku). Tvrzení, že poštolka vidí stopy hrabošů v ultrafialovém
světle, ve hře není, novější práce ho zpochybňuje.

### Testy

`tests/nest-novi-bezni-ptaci.test.js` (druhy, líhnutí, hosté domovů, texty, karty, schéma), počty druhů v `tests/nest.test.js`,
`tests/nest-schopnosti.test.js` a `tests/duel-katalog.test.js`, hosté v `tests/nest-domovy.test.js`.
