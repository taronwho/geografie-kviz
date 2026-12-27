## 141. Řetězovka: řetězy ze známých věcí, předem sestavené (platí od 30. 12. 2026)

Revize výběru řetězů: dřívější generátor skládal řetěz z celých dat témat, a tak se ptal na města úmrtí, učitele a žáky, účast v bitvách nebo na
osobnosti, které zná málokdo. Obtížnost se den ode dne hodně lišila a otázka Záchrany bývala těžší než ta původní. Od 30. 12. 2026 (`FROM`)
jsou řetězy dne sestavené předem z ruční sítě známých věcí. **Dny před tím se nemění**, archiv je dál skládá stejným kódem jako dřív.
Body, milníky, série, Záchrana, ukládání i databáze zůstaly, vzhled popisuje oddíl 142.

### Co kde je

| Soubor | K čemu je |
|---|---|
| `scripts/retezovka-sit/*.txt` | ruční síť: věci a vazby mezi nimi po okruzích, `tvary.txt` skloňování a výjimky |
| `scripts/retezovka-sit/pravdy.txt` | vazby, které platí, ale neptají se: hlídají, aby pravdivá věc nebyla mezi nesprávnými možnostmi |
| `scripts/retezovka-sit.mjs` | čtení sítě a typy vazeb (`TYPES`): otázka v obou směrech a věta, čím spolu věci souvisejí |
| `scripts/retezovka-plan.mjs` | plánovač: cesty na všechny dny, rozestupy, pestrost, obtížnost cesty |
| `scripts/build-retezovka-hotove.mjs` | nesprávné možnosti, Záchrana, kontrola správnosti, zápis souborů |
| `data/retezovka/<rok>-<měsíc>.json`, `cvicna.json` | hotové řetězy dne po měsících a cvičné řetězy |
| `chain-hotove.js` | zápis a čtení souborů (`MudrlantChainHotove`), společné pro telefon i skript |
| `tests/chain-hotove.test.js` | hlídá všechno níž na všech uložených řetězech |

`chain.js` v den od `FROM` jen přečte řetěz ze souboru (`readyChain`), tvar článku pro obrazovku je stejný jako dřív. Řetěz uložený na serveru má
dál přednost. Cvičná řetězovka bere řetězy ze stejné sítě (`cvicna.json`), dvojice z nich se v prvních osmi měsících neobjeví jako řetěz dne.
Bez internetu a bez uloženého měsíce se ukáže stejná hláška jako dosud.

Service worker ukládá předem jen tento a příští měsíc (`CHAIN_MONTHS` v `sw.js`), od 22. dne v měsíci si hra další měsíc stáhne sama.
Texty v souborech jsou zapsané záměnou písmen (každý soubor jinou), ať pohled do souboru neprozradí odpovědi dalších dnů. Není to šifra,
stejně jako u ostatních denních her, které odpovědi počítají přímo v telefonu.

### Pravidla pro řetězy

- Každá věc i každá možnost je ze seznamu známých věcí. Vazba má úroveň: `*` zná skoro každý, bez značky střední, `!` těžší.
- Začátek a první dva články jsou vždy lehké, články 3 až 5 střední, 6 a 7 těžší, ale fér (`LIMITS`). Odborná vazba (sloh, olympiáda)
  je nejvýš jedna na řetěz a jen v článcích 6 a 7.
- Zrušené vazby: učitel a žák, účast v bitvě, město úmrtí, město narození u méně známých, sloh tam a zpět.
- Obor nebo sport osoby se neptá hned po otázce, která ho prozradila (kdo režíroval, kdo hrál), kromě prvních tří článků.
- Řetěz má věci většinou aspoň ze čtyř okruhů, nikdy méně než ze tří. Dvojice se vrací nejdřív za rok (níž), věc nejdřív za 30 dní (obvykle za 40,
  `NODE_WISH`), skupina (žánr, nástroj) za 12, obor a století za 7, země a velké město za 6 dní, vždycky s jinou dvojicí (`PAIR_REST`,
  `NODE_REST`, `GROUP_REST`, `HUB_REST`, `PLACE_REST`). Plánovač zkouší den postavit s delším odstupem a čtyřmi okruhy, potom s kratším
  odstupem a teprve nakonec se třemi okruhy.
- **Bez opakování:** všechny řetězy dne i cvičné mají různou cestu a žádné dva nemají za sebou víc než tři společné věci, ani pozpátku
  (`SHARED`, `pieces`). Stejná otázka se stejnou odpovědí se v řetězu dne vrátí nejdřív za 365 dní (`PAIR_REST`), plánovač se napřed snaží
  o 450 dní (`PAIR_WISH`). S nejkratším odstupem 400 dní už v síti na všechny dny nezbývaly cesty. Cvičné řetězy
  neberou dvojice z prvních 240 dnů, dál jim síť na jiné nestačí.
- Obor osoby (literatura, výtvarné umění) je obvykle jen v posledním článku, uprostřed řetězu by po něm šla druhá obecná otázka.
- Čísla obtížnosti článku: úroveň vazby, její typ a jak blízké jsou nesprávné možnosti. Součet za den má být kolem `TARGET`,
  test hlídá rozptyl.
- Na začátku řetězu jsou nesprávné možnosti zjevně jiné, na konci co nejpodobnější (`NEARNESS`, `HOME`: česká věc mezi českými).

### Správnost

- Nesprávná možnost nesmí být s ničím z otázky spojená v ruční síti (včetně pravd se značkou `+`, které se samy neptají) ani v datech témat
  (text údajů o osobě, filmu, místu). Sporná možnost se vynechá, a když nezbudou aspoň čtyři jisté, vazba se neptá.
- Nápověda ke jménu a otázka na občanské jméno mají mezi nesprávnými možnostmi jen osoby stejného rodu („Francouzská královna z Vídně“ by jinak odpověď prozradila).
- **Stejný kořen:** otázka a správná odpověď nesmí mít společný začátek slova („boxerské rukavice“ a „box“, „Pražské jaro“ a „Praha“).
  Hlídá to `sameRoot` v `scripts/retezovka-sit.mjs` a test, zná střídání hlásek (h, g, ž a z, k, č a c, ch a š, ou a u). Kořeny, které se
  mění jinak (Karel a Karlštejn), jsou v `tvary.txt` pod `## pribuzne`, slova, která spolu nesouvisí (Mark a Markéta), pod `## nekoren`.
- **Jedna věc, jeden název:** dva názvy téže věci (Obraz a Portrét Doriana Graye) by si nepředaly pravdy a mohly by stát proti sobě
  v možnostech. Skript i test hlásí názvy, které se liší jen háčky nebo jediným slovem (`twinNames`). Různé věci s podobným názvem se
  zapíšou do `tvary.txt` pod `## ruzne`, druhý název téže věci pod `## stejne`.
- **Tragédie** (`tvary.txt`, `## tragedie`, skutečná nebo z příběhu) se jako nesprávná možnost objeví jen u otázek na dějiny,
  příběhová i u filmů s historickou událostí. U sportu, jídla, her a jiné zábavy nikdy.
- **Názvy s víc významy** se ve všech textech rozlišují (`tvary.txt`, `## nazvy`: Michelangelův David, Alžběta I. Anglická)
  a druhý význam (film téhož názvu, klub s jiným sídlem, další socha) je v `pravdy.txt` se značkou `+`.
- Název nebo vysvětlení nesmí prozradit odpověď ani věci dalších článků, rok v závorce se vynechá před otázkou na století nebo desetiletí.
- **Záchrana** je uložená předem u každého článku: jiný typ otázky, ne těžší než původní. Buď se ptá na stejnou odpověď (dvě až tři původní
  možnosti a nové), nebo na jinou věc.

### Jak se síť upravuje

1. Oprava nebo nová vazba se zapíše do `scripts/retezovka-sit/`. Řádek je `Levá věc = *položka; položka; !položka; +pravda jen na hlídání {poznámka}`
   pod nadpisem s typem vazby. Věc s víc významy má druh za zavináčem (`Bídníci@film`).
   Když je nesprávná možnost ve skutečnosti taky správná, patří se značkou `+` do `pravdy.txt`. Pozor u zemí: jakmile má osoba v síti jakoukoli
   zemi (i se značkou `+`), země z dat témat se k ní už nedoplní a musí se napsat výslovně.
2. `node scripts/build-retezovka-hotove.mjs` soubory přegeneruje. Odehrané dny se nezmění nikdy, budoucí den zůstane, dokud v síti platí,
   a změní se jen dotčené dny. `MOZNOSTI=1` vybere u budoucích dnů znovu nesprávné možnosti, `ZNOVU=1` naplánuje budoucí dny celé znovu.
3. `--vypis složka` přidá čitelný výpis na kontrolu očima. Patří mimo repozitář (repozitář je veřejný a výpis prozrazuje budoucí dny).
4. Řetězy končí 29. 12. 2028 (`LAST`). Prodloužení: posunout `LAST` v `chain-hotove.js` a `DAYS` ve skriptu, spustit skript.
