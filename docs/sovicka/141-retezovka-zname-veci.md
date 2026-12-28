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
dál přednost. Cvičná řetězovka bere řetězy ze stejné sítě (`cvicna.json`), dvojice z nich se prvního půl roku v řetězu dne neobjeví.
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
- Řetěz má věci většinou aspoň ze čtyř okruhů, nikdy méně než ze tří. Odstup otázek je níž, věc se vrací nejdřív za 30 dní (obvykle za 40,
  `NODE_WISH`), skupina (žánr, nástroj) za 12, obor a století za 7, země a velké město za 6 dní, vždycky s jinou dvojicí (`NODE_REST`,
  `GROUP_REST`, `HUB_REST`, `PLACE_REST`). U století a desetiletí se napřed snaží o 14 dní a u zemí a měst o 10 (`ERA_WISH`, `PLACE_WISH`). Plánovač zkouší den postavit s delším odstupem a čtyřmi okruhy, potom s kratším
  odstupem a teprve nakonec se třemi okruhy.
- **Bez opakování:** všechny řetězy dne i cvičné mají různou cestu a žádné dva nemají za sebou víc než tři společné věci, ani pozpátku
  (`SHARED`, `pieces`). Nejkratší odstup stejné otázky se stejnou odpovědí v řetězech dne je **400 dní** (`PAIR_REST`, plánovač se napřed
  snaží o 450, `PAIR_WISH`). Obrácená otázka na tutéž dvojici (kdo napsal knihu a co napsal autor) je jiná otázka, přijde nejdřív za
  180 dní (`TURN_REST`). S odstupem celého roku i pro obrácenou otázku síť na všechny dny nestačila a přibývalo dnů jen se třemi okruhy.
  Stejná otázka Záchrany se vrátí nejdřív za 45 dní. Cvičné řetězy neberou dvojice z prvních 180 dnů, dál se s řetězy dne mohou
  potkat jednotlivé otázky, celá cesta nikdy.
- **Dostavění dnů:** když na den cesta nezbyde, vezme si věci jiného dne, který hned najde jinou cestu (`settle`). Dnů jen se třemi
  okruhy smí zbýt nejvýš 8 % (`THIN`), ostatním plánovač hledá pestřejší cestu.
- Obor osoby (literatura, výtvarné umění) je obvykle jen v posledním článku, uprostřed řetězu by po něm šla druhá obecná otázka.
- **Obecné otázky co nejméně:** století, desetiletí, obor a země osoby mají srážku (`DULL`), plánovač po nich sahá, až když není nic
  zajímavějšího. V nových dnech jich je asi šestina, v prvních dvou letech to byla víc než čtvrtina.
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
- **Desetiletí bez hraničních let:** u otázky na 90. léta není mezi nesprávnými možnostmi věc z roku 1987 ani 2002 (`NEAR_YEARS`), rozhodoval by jediný rok.
- **Tvary uprostřed věty:** názvy, které se uvnitř věty píšou malým písmenem (loď Argo), jsou v `tvary.txt` pod `## malymi`. Rok narození známý jen
  přibližně se píše se slovem „asi“ (`## narozeni`). Názvy filmů a knih se nezmenšují nikdy.
- **Množné číslo:** jména jako Španělské schody mají sloveso v množném čísle („se nacházejí“). Jsou v `tvary.txt` pod `## mnozne`, dvojice
  osob a postav (Kaj a Gerda) se poznají samy.
- **Jméno bez zavináče** se v síti napojí na věc stejného názvu, která už v ní je. Když má název víc významů (Růže rostlina a píseň, Štír zvíře
  a souhvězdí), musí mít druh za zavináčem, jinak se otázka zeptá na jinou věc.
- **Prozrazená odpověď:** otázka, vysvětlení ani Záchrana nesmí prozradit věci dalších článků (`leaks`, krátká jména jako celé slovo `saysShort`).
  Odpověď hned další otázky v nich nesmí být ani v jiném tvaru: „v Praze“ před Prahou, „Karla IV.“ před Karlem IV., „v podobě býka“ před
  býkem (`betrays`, u osob rozhoduje příjmení). Rok vzniku se z vysvětlení vynechá, když se další otázka ptá na dobu.
- **Doba, věc, doba** se neskládá (rok 1805, bitva u Slavkova, 19. století): druhá otázka by byla zadarmo (`TIME_KINDS`).
- **Nadřazená a podřazená věc** (víno a Chianti, ucho a hlava) nejsou nikdy spolu v možnostech, ani když jsou
  obě špatně. Seznam je v `tvary.txt` pod `## nadrazene`. Dvojice, které spolu nemají v nabídce být z jiného důvodu, jsou pod `## nenabizet`.
- **Nápovědy ke jménu** (nápověda, výrok, přezdívka) mají aspoň dvě ze tří nesprávných možností ze stejného oboru jako odpověď (`SAME_FIELD`),
  pokud jich síť tolik má: k malíři patří malíři, ne závodník a císařovna.
- **Záchrana** je uložená předem u každého článku: jiný typ otázky, ne těžší než původní. Buď se ptá na stejnou odpověď (dvě až tři původní
  možnosti a nové), nebo na jinou věc.

### Jak se síť upravuje

1. Oprava nebo nová vazba se zapíše do `scripts/retezovka-sit/`. Řádek je `Levá věc = *položka; položka; !položka; +pravda jen na hlídání {poznámka}`
   pod nadpisem s typem vazby. Věc s víc významy má druh za zavináčem (`Bídníci@film`).
   Když je nesprávná možnost ve skutečnosti taky správná, patří se značkou `+` do `pravdy.txt`. Pozor u zemí: jakmile má osoba v síti jakoukoli
   zemi (i se značkou `+`), země z dat témat se k ní už nedoplní a musí se napsat výslovně.
2. `node scripts/build-retezovka-hotove.mjs` soubory přegeneruje. Odehrané dny se nezmění nikdy, budoucí den zůstane, dokud v síti platí,
   a změní se jen dotčené dny: možnosti jen u otázky, kde jedna z nich přestala vyhovovat, cesta jen tehdy, když se některá otázka nedá položit. `MOZNOSTI=1` vybere u budoucích dnů znovu nesprávné možnosti, `ZNOVU=1` naplánuje budoucí dny celé znovu.
   Den, kterému po nové pravdě nezbudou jistě nesprávné možnosti, se sám postaví znovu.
3. `--vypis složka` přidá čitelný výpis na kontrolu očima. Patří mimo repozitář (repozitář je veřejný a výpis prozrazuje budoucí dny).
4. Řetězy končí 31. 12. 2031 (`LAST`), je to 1 828 dnů. Prodloužení: posunout `LAST` v `chain-hotove.js` a poslední měsíc v `sw.js` (`CHAIN_MONTHS`)
   a spustit skript s `DRZ=<dosavadní poslední den>`. Uložené dny do toho data i cvičné řetězy pak zůstanou beze změny a nové dny s nimi drží
   stejné rozestupy (dvojice, věci, Záchrany i společné úseky cesty). Takhle vznikly dny od 30. 12. 2028. Než se kalendář prodlouží znovu,
   je potřeba síť rozšířit: s dnešní sítí začíná být ke konci roku 2031 těsno a plánovač sahá po kratších odstupech.

### Rozšíření sítě na pět let (28. 12. 2026)

Síť prvních dvou let měla 12 485 vazeb a na delší dobu nestačila: úzkým hrdlem byly příroda, věda, umění a mytologie. Přibylo 2 665 vazeb,
1 474 věcí a 71 druhů otázek (síť má teď 15 150 vazeb a k nim 5 642 hlídacích pravd), ať se řetězy neptají dokola na země, města a století. Většina je v nových souborech:

| Soubor | Co je v něm |
|---|---|
| `povolani.txt` | povolání podle pomůcky, u postav a v životopisech slavných jmen |
| `zvyky.txt` | svátky, zvyky a znamení zvěrokruhu |
| `vecernicky.txt` | pohádky, večerníčky, předměty a dopravní prostředky postav |
| `cisla.txt` | čísla (počty strun, hráčů, nohou, čísla v příbězích, na dresech) |
| `zdravi.txt` | tělo, nemoci, slavná jména s nemocí, rčení o těle |
| `obloha.txt` | vesmír, souhvězdí a počasí |
| `smery.txt` | směry v malbě, hudbě a literatuře |
| `bohove.txt` | mýty, bible a legendy: rodiče, zvířata, předměty a místa |
| `rostliny.txt`, `zvirata.txt` | květy, plody, hlasy, mláďata, domovy a zvířata slavných jmen |
| `kuchyne.txt` | druhy jídel, popisy jídel a co k nim patří v kuchyni |
| `znacky.txt`, `realie.txt` | loga, barvy a hesla značek, zkratky, výrobky měst |
| `slovicka.txt` | rčení, přirovnání, pozdravy v jiných jazycích, hlášky a věty z knih |
| `mosty2.txt` | mosty mezi okruhy: kluby, knihy a jména se zvířaty, filmy podle tématu a jídla, jídlo podle zvířete |

### Nezávislá kontrola sítě a dnů (28. 12. 2026)

Tři nezávislá čtení sítě a skripty na prozrazené odpovědi a nadřazené věci daly 286 nálezů: chybná fakta, chybějící hlídací pravdy, jména
napojená na jinou věc stejného názvu a nejasné znění. Po opravě se proti síti zkontrolovaly všechny uložené dny, cvičné řetězy i Záchrany.
Novou cestu dostalo 49 dnů (11 z prvních dvou let) a 8 cvičných řetězů, u dalších 197 dnů se vyměnila možnost, jinde jen text nebo Záchrana.
Ostatní dny zůstaly beze změny.
