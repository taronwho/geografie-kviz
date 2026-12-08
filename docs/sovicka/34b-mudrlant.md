## 34b. Dárek a nabídky od Mudrlanta (6. 12. 2026, jen pro správce hry)

Přání správce hry: „Chci poslat jakékoli tvory, vejce a karty do skutečného účtu (svého i cizího), ať přijdou do Hnízda jako dárek
od Mudrlanta. A chci dávat na skutečnou Burzu nabídky, kde prodává Mudrlant (ne moje jméno): jakéhokoli tvora, vejce či kartu, za pevnou
cenu i do dražby, ať Burza není při spuštění prázdná a jde všechno vyzkoušet.“ Smí to jen účet zapsaný v `dev_admins` (stejně jako
ostatní vývojářské nástroje, návod v `docs/SUPABASE.md`). Serverová část je SQL blok 60 na konci `supabase/schema.sql` (schéma 60,
`REQUIRED_SCHEMA` v `app.js`; pevná cena bez platnosti a upozornění na dárek blok 63, schéma 63), volání serveru `social.js` (`devNestGrant`, `devNestGrantCancel`, `devMarketSystemOffer`,
`devMarketSystemCancel`, `devNestMudrlant`). Okna v aplikaci popisuje **Aplikace** na konci oddílu. Testy
`tests/sql-nest-mudrlant.test.js`, `tests/nest-mudrlant.test.js` (logika) a `tests/e2e-nest-mudrlant.test.js` (okna s falešným serverem).

- **Dárek od Mudrlanta** (`dev_nest_grant(p_to, p_kind, p_payload, p_note)`): do účtu `p_to` (i vlastního) přijde vejce (`egg`),
  dospělý tvor (`tvor`), mladý tvor (`mlady`) nebo karta (`karta`) s poznámkou pro příjemce (nejvýš 200 znaků, např. „Vítej v Hnízdě!“).
  Dárek leží ve vlastní tabulce `nest_admin_grants` (dárky mezi přáteli `nest_gifts` mají vždy dárce a jen vejce či dospělého).
  Schránka dárků (`nest_gift_inbox`, oddíl 33) ho vrací ve stejném tvaru jako dárek od přítele: od **Mudrlant**, `from_id` null,
  obrázek 🦉, `system: true`, `note`, u mladého `young: true`. Přijetí a odmítnutí jsou tytéž funkce (`nest_gift_claim`,
  `nest_gift_decline`), přijatý dárek je i v seznamu `got` (druhé zařízení si ho doplní). Dárek od Mudrlanta nepropadá a nikomu
  se nevrací; odmítnutý jen zmizí. Do odeslaných dárků správce (`out`, `back`, `today`) se nepočítá, takže aplikace správci
  nic neodebere. Nepřijatý dárek může správce stáhnout (`dev_nest_grant_cancel`), přijatý ani odmítnutý ne.
- **Nabídka Mudrlanta na Burze** (`dev_market_system_offer(p_kind, p_payload, p_price, p_mode, p_hours, p_note)`): řádek
  `nest_market` s `system = true` a bez prodávajícího (`seller_id` null). V seznamu i v historii je prodávající **Mudrlant**
  (`seller`, u koupě `who`), nabídka má `system: true`. Pevná cena (`fixed`) i dražba (`auction`, vyvolávací cena aspoň 10 peříček),
  dražba s platností `p_hours` 1 až 336 hodin (bez ní 72 hodin), vyhodnotí ji `nest_market_settle` jako u hráčů. **Pevná cena
  od Mudrlanta je bez časového omezení** (blok 63, 7. 12. 2026: přání správce „výjimka na věci vystavené Mudrlantem do pevné burzy,
  ať nejsou časově omezené“): `ends_at` je null, `p_hours` se u ní nebere a nabídka platí, dokud se neprodá nebo ji správce
  nestáhne (`nest_market_live`). Blok 63 při spuštění zruší platnost i už vystaveným živým pevným nabídkám Mudrlanta; ty, které
  mezitím propadly, zůstanou propadlé. Dřív (blok 60) měla pevná cena platnost jako dražba (bez ní 336 hodin) a propadla.
  Vzácnost (`cls`) spočítá server stejně jako `Nest.marketClass`. Kupující
  platí a dostane tvora či kartu přesně jako z nabídky hráče (`nest_market_buy`, `nest_market_bid`, připsání přes
  `nest_market_mine`); **peníze z prodeje nikdo nedostane** (prodávající není, správce v `nest_market_mine` nic nemá). Do limitů
  správcových vlastních nabídek (3 denně, 5 najednou) se nepočítá. Správce ji vidí v seznamu jako ostatní a smí ji i koupit
  (vyzkoušení koupě). Hráč nabídku Mudrlanta stáhnout nemůže (`nest_market_cancel` hledá jen vlastní nabídky); správce ji stáhne
  i s příhozem (`dev_market_system_cancel`, příhozy se uvolní), prodaná zůstane prodaná. Poznámka `p_note` je jen pro správce.
- **Přehled** (`dev_nest_mudrlant()`): posledních 100 dárků (komu, stav, kdo poslal) a 100 nabídek Mudrlanta (stav, poznámka, kdo
  vystavil, kdo koupil či vede dražbu), dnešní počty a limity.
- **Obsah zadává správce, proto ho server přísně ověří** (`nest_admin_item` podle katalogu `nest_admin_catalog`, který odpovídá
  `nest.js` a `nest-cards.js`; shodu hlídá test, při novém druhu, barvě, tvaru vejce či stylu karty se katalog musí doplnit):
  - tvor či vejce `{ "v": 1, "c": { … } }`: tvar vejce `eg.s` z `EGG_SHAPES` a barva `eg.c` z `EGG_COLORS` (bez ní krémová); druh
    `sp` jen hotový (`isReadySp`), u super vejce jen jeho druh (bez `sp` se doplní); `got` a `hatched` skutečné dny nejpozději dnes
    (bez `got` dnes, bez `hatched` v den `got`); `grown` a `boost` nejvýš 120 různých dní, `gn` celé 0 až 1000; dospělý má růst
    (`gn` + dny v `grown` a `boost`) aspoň práh dospělosti (`growOf(sp)[5]`: 70, hýl 22; bez `gn` se doplní), mladý pod prahem,
    vejce bez růstu a bez `hatched`; barva `col` jen u dospělého a jen barva druhu (`colorsFor`); jméno nejvýš 16 znaků; styl
    karty `card`, styly karty tvora `kr` (`s`, `r`, `l`, `x`) a karet navíc `ke` jen ze `STYLE_IDS` (karta vejce `ke.e` i
    z `EGG_STYLE_IDS`), póza jako `Cards.cleanPose`. Neznámá vlastnost se odmítne; vlastnosti, které podrobně čistí aplikace
    (`cleanCreature`), hlídá server jen typem. Server odebere údaje o darech, burze, péči a místě (`dr`, `od`, `gk`, `kd`, `tz`,
    `mk`, `st`, `pet`, `at`, `pe`, `peAt`, `end…`, `ps`, `w`; vejce a dospělý i `done`, `sick`, `cured`; karta tvora `kr.b`, `kr.g`)
    a doplní místo (vejce sklad, dospělý les, mladý hnízdo; aplikace ho při přijetí stejně usadí sama). Na Burze se jméno tvora
    nepřenáší (jako u hráčů).
  - karta `{ "v": 1, "k": { "sp", "s", "c", "o" } }`: hotový druh, styl ze `STYLE_IDS`, barva druhu (`puvodni` se vynechá), póza.
  - Chyba je česká věta pro správce („Barva duhova u druhu kalous není.“, „Dospělý tvor (kalous) potřebuje růst aspoň 70 …“).
  - Příklady: dospělý fénix `{"v":1,"c":{"eg":{"s":"ohnive"},"sp":"fenix","col":"duhova","name":"Plamínek"}}`, vzácné vejce
    `{"v":1,"c":{"eg":{"s":"ovalne-kropenate","c":"modra"}}}`, mladý sýček `{"v":1,"c":{"eg":{"s":"ovalne-hladke"},"sp":"sycek","gn":10}}`,
    karta `{"v":1,"k":{"sp":"kalous","s":"zlato","c":"mesicni","o":{"e":"m"}}}`.
- **Limity a bezpečnost**: 50 dárků a 50 nabídek denně na správce (pražský den), nejvýš 50 nevyzvednutých dárků od Mudrlanta
  u příjemce, nejvýš 200 živých nabídek Mudrlanta, obsah do 16 kB. Souběh hlídá zámek `pg_advisory_xact_lock`. Funkce `dev_*`
  smí volat jen přihlášený (`authenticated`) a uvnitř kontrolují `dev_admins` (jinak chyba s „dev_admins“, `social.js` z ní udělá
  „Tenhle účet není v dev_admins“); pomocné funkce (`nest_admin_*`) hráč volat nesmí. Kdo co komu poslal či vystavil, zůstává
  v tabulkách (`nest_admin_grants.admin_id`, `nest_market_mudrlant`); hráč je nečte. Export dat příjemce má
  `hnizdo_od_mudrlanta` (jeho dárky od Mudrlanta bez správce), koupě od Mudrlanta jsou v `hnizdo_burza` (bez správce).
  Blok jde spustit opakovaně a nic nemaže.
- **Aplikace** (7. 12. 2026). Okna jsou v části `nest-mudrlant-ui.js` (ovladač ji skládá v `nest-ui.js` a předává oknu Vývojář),
  logika v části `nest-mudrlant.js`, napojení na server `deps.trade.mudrlant` v `app.js` (`admin`, `me`, `grant`, `grantCancel`,
  `offer`, `offerCancel`, `overview`). Jestli je účet v `dev_admins`, se ověří jednou za přihlášení (`Social.isDevAdmin()`).
  - **Kde**: správce má v nabídce Hnízda vedle Burzy čárkované tlačítko **Mudrlant** (objeví se, jakmile server potvrdí
    `dev_admins`), i ve vývojářském režimu (7. 12. 2026: jen ve Vývojáři ho nešlo najít). Ve vývojářském režimu je navíc v okně
    Vývojář nahoře oddíl **Od Mudrlanta** s tlačítkem **Dárek a burza od Mudrlanta** (zpět, X a Escape vedou do Vývojáře) a Poslat
    do mého účtu ze zkoušky. Hráč mimo `dev_admins` nic z toho nevidí.
  - **Okno Od Mudrlanta** má záložky **Dárek**, **Burza** a **Přehled**. Dárek a Burza sdílejí skládačku: vejce, dospělý, mladý tvor
    či karta, výběry (tvar a barva vejce, druh, barva tvora z `colorsFor`, fáze mladého 1 až 4, jméno, styl a póza karty; póza
    Křídla jen u druhu, který ji má) a náhled (u karty a u tvora s kartou skutečná karta s vodoznakem **Náhled**, klepnutí ji
    zvětší s otáčením jako v Burze, `nest-burza-karta-ui.js`; v Přehledu karta nabídky s vodoznakem Na prodej, karta dárku bez). Obsah sestaví `Nest.mudrlantBuild` ve tvaru, který přijme `nest_admin_item`
    (dospělý má růst na práh, mladý podle fáze pod prahem, vejce bez růstu). Dárek: komu (můj účet, přítel ze seznamu, jiné id
    účtu), poznámka (nejvýš 200 znaků), **Poslat**. Burza: peříčka a kterýkoli předmět z Hnízda (od 7. 12. 2026 výběr po
    skupinách, počet a +, nejvýš 6 druhů, klepnutí na dlaždici věc odebere; dřív 8 věcí z obchůdku a nejvýš 3 druhy, viz
    `34-burza.md` Cena z jakýchkoli předmětů), pevná cena či dražba (dražba aspoň 10 peříček), u dražby platnost v hodinách
    (prázdné = 72), u pevné ceny místo ní **Neomezeně**, poznámka pro správce (ve stejném řádku jako způsob prodeje), **Vystavit** (hláška „pevná cena bez časového omezení“). V Přehledu má živá pevná cena „· neomezeně“.
    Přehled: dárky a nabídky po 4 řádcích, u nepřijatého dárku a živé nabídky **Stáhnout**, dole dnešní počty a limity. Chyby
    serveru se ukážou v okně jako věta. Stažený dárek se ukáže jako Staženo (`cleanGift` v `social.js` stav `cancelled` drží,
    dřív ho měnil na `sent`).
  - **Poslat do mého účtu** (zkouška): ve Vývojáři během zkoušky výběr z tvorů, vajec a karet zkušebního Hnízda (`Nest.mudrlantItems`)
    a tlačítko **Poslat do mého účtu**. `Nest.mudrlantItem` vezme obsah bez údajů o péči, darech, burze a místě (u karty tvora bez
    `kr.b`, `kr.g`), mladému nechá růst, vejci smaže `hatched`. Pošle se `devNestGrant` s poznámkou „Ze zkoušky“ do vlastního účtu,
    dárek pak čeká ve skutečném Hnízdě v Burze › Kamarádi › Dárky. Mimo zkoušku je tam jen věta, jak ji začít.
  - **Schránka** (`nest-burza-ui.js`): náhled dárku dělá `Nest.giftRowView` (karta a mladý tvor jen od Mudrlanta, ostatní jako dřív
    `giftView`). U dárku od Mudrlanta řádek „Od: Mudrlant“ se štítkem **Dárek od Mudrlanta** a poznámka v uvozovkách. Mladý tvor
    bez volného místa (`canHouse`) má místo Přijmout větu z `houseReason`. Přijetí `Nest.giftRowIn`: karta přes `giftCardIn`
    (Sbírka karet pod `burza|<id dárku>`, album `ka`, odměna `vym|<id dárku>`, hláška „Dárek je u tebe: karta ve Sbírce karet“),
    tvor a vejce přes `giftIn` (mladý s `young: true`). Po odmítnutí dárku od Mudrlanta hláška „Dárek zmizí“. `reconcileGifts`
    přijímá ze seznamu `got` i karty a mladé tvory. V historii Kamarádů je řádek **Dárek od Mudrlanta**.
  - **Burza**: nabídka se `system` má štítek **Od Mudrlanta** v seznamu i v přehledu příhozů. Pevná cena od Mudrlanta je bez
    platnosti („Prodává: Mudrlant“); „Platí do <datum>“ ukáže jen starší nabídka, která `ends_at` ještě má.
- **Upozornění na dárek** (7. 12. 2026, blok 63, přání správce: „ať hráči přijde nějaké upozornění, že dostal dárek“). Platí pro
  dárek od Mudrlanta i od kamaráda.
  - **Na telefon** (server, `nest_gift_push_items` v `push_pending`, druh `gift`): hráč s nevyzvednutými dárky z posledních 3 dní
    dostane jedno upozornění „Máš dárek v Hnízdě“ s textem „Od: Mudrlant. Přijmeš ho v Burze mezi dárky.“ (u kamaráda jeho
    přezdívka); víc dárků naráz „Máš 2 dárky v Hnízdě“ / „Máš 5 dárků v Hnízdě“ a „Čekají v Burze mezi dárky. Nejnovější od: X.“.
    Klíč `gift:new:hráč:id nejnovějšího dárku`: každý nový dárek upozorní znovu (po hodinovém limitu druhu, v nočním klidu až
    ráno), stejný stav ne. Přijatý, odmítnutý, stažený či starší dárek nic. Vypíná se dlaždicí **Hnízdo** v Nastavení
    (`profiles.push_hnizdo`, popis „Upozornění: nemoc, hrozící odlet a dárky v Hnízdě“). Odkaz `./?hnizdo=dary` otevře Hnízdo
    a nad ním Burzu › Kamarádi › Dárky; po studeném startu se dárky otevřou, jakmile aplikace zjistí verzi schématu (výměny
    běží až s ní). Testy `tests/sql-nest-darky-push.test.js` a `tests/e2e-nest-mudrlant.test.js`.
  - **V aplikaci** (část `gift-notice.js` k `app.js`): na záložce Dnes zlatý řádek **Dárek pro tebe** („Od: Mudrlant · čeká v Burze“,
    víc dárků „3 dárky pro tebe“ a „Nejnovější od: X · čekají v Burze“) s tlačítkem **Ukázat**, nebo čip, když se řádky nevejdou.
    Ověří se po přihlášení (po zjištění verze schématu), při návratu do aplikace nejvýš jednou za 3 minuty a při každém načtení
    dárků v Burze; přijatý či odmítnutý dárek z řádku hned ubude. Poslední stav se pamatuje v zařízení pro přihlášený účet
    (`mudrlant.giftNotice`), bez sítě zůstane poslední známý. Funguje i se starší databází (bez bloku 63 jen nepřijde upozornění
    na telefon). Test `tests/gift-notice.test.js`.
- **Balíček od Mudrlanta** (7. 12. 2026, blok 64, přání správce: „ať může Mudrlant darovat kromě tvorů i různé předměty: jídlo, léky,
  vitamíny atd. Balíček různých věcí, který si hráč rozbalí“). Nový druh dárku `balicek` (jen dárek, na Burzu ne). Obsah
  `{ "v": 1, "b": { "f": peříčka, "i": { id předmětu: počet } } }`: peříček 0 až 10000, nejvýš 12 druhů předmětů po 1 až 99 kusech,
  aspoň něco. Předměty jsou celé `ITEMS` z `nest.js` (jídlo, péče a hračky, léky, vitamíny a posilovače, výbava, výzdoba, materiál);
  server je zná z `nest_admin_item_ids()` (shodu s `Nest.ITEM_IDS` hlídá `tests/sql-nest-mudrlant.test.js`) a obsah ověří
  `nest_admin_box` (česká věta, co je špatně). Od bloku 67 můžou být v balíčku i vejce, karty a balíčky karet (níže).
  - **Okno Od Mudrlanta › Dárek › Balíček**: peříčka, výběr předmětu po skupinách, počet a +; přidané věci jako dlaždice (klepnutím
    pryč, × vyprázdní); **Překvapení** složí pestrý balíček (`Nest.boxSurprise`: jídlo, péče, lék, posilovač, materiál, občas
    lékárnička a ozdoba, 20 až 80 peříček; bez předmětů jen pro některé druhy a bez sezónních ozdob). Náhled řekne obsah slovy
    („24 věcí a 25 peříček“). V přehledu je řádek „Balíček: …“.
  - **Hráč**: v Burze › Kamarádi › Dárky karta „Balíček od Mudrlanta“ s řádkem „Uvnitř: 12 věcí a 40 peříček“ a poznámkou.
    Po Přijmout se otevře okno rozbalení (`nest-balicek-ui.js`): balíček se vrtí a svítí, klepnutím (nebo Rozbalit) se otevře
    a věci po jedné vyskočí (dlaždice s obrázkem, názvem a počtem; bez pohybu, když si to hráč přeje). Věci jdou do zásoby
    Hnízda (`Nest.giftBoxIn`, klíč `vym|<id dárku>`, podruhé nic); základní jídlo a péče nad zásobu (60, oddíl 40) se promění na peříčka
    a okno to řekne. Hotovo vrátí Burzu. Druhé zařízení si balíček doplní ze seznamu přijatých (`reconcileGifts`).
- **Balíčky karet od Mudrlanta a vejce s kartami v balíčku** (7. 12. 2026, blok 67, schéma 67, přání správce: Mudrlant ať prodává
  na Burze balíčky karet a do dárku Balíček ať jde dát i vejce a karty; hráč ať vidí, jaká je šance na kartu). Logika
  `nest-balicky.js` (část `nest.js`), HTML `nest-balicky-ui.js` (část `nest-ui.js`).
  - **Balíček karet na Burze** (druh nabídky `pack`, jen od Mudrlanta): Od Mudrlanta › Burza › **Balíček**, výběr typu (Ligový,
    Mistrovský, Balíček Kvízu dne, Balíček Dnešních otázek, Zlatý; `Nest.PACK_TYPES`, názvy `PACK_TYPE_NAMES`), náhled s obalem
    (`nest-pack.js` `packIcon`) a cena jako u ostatních (pevná bez časového omezení či dražba). Obsah `{ "v": 1, "p": { "t": typ } }`,
    `cls` je `karta` (filtr vzácnosti Karta ho ukáže). Na Burze má vlastní řádek s obalem, štítkem **Balíček karet** a názvem typu;
    hledání najde `balíček` (všechny typy) i název typu (`ligový`, `zlatý`), Jen co si můžu dovolit platí beze změny. Hráči
    balíček karet prodat nemůžou (`MARKET_KINDS` beze změny, `social.js` ho z Vystavit odmítne).
  - **Koupě a dražba**: kupující dostane obyčejný balíček karet (`Nest.packMarketIn` z `marketBuy`, i při vyrovnání vyhrané dražby
    `reconcileMarket`): klíč `<typ>|burza-<id nabídky bez pomlček>`, odměna `burzak|<id>` (podruhé nic), záznam `bz` jako u jiných
    koupí. V Hnízdě ho otevře jako každý jiný (5 karet do Sbírky karet, jedno vejce si vybere), podtitul „Z Burzy“ a název typu.
    Okno Koupit? i Přihodit říká „Balíček karet přijde do Hnízda. Všech 5 karet přibude do Sbírky karet, jednoho tvora si vybereš
    jako vejce.“ (bez věty o 7 dnech: balíček se dál neprodává).
  - **Šance v balíčku**: rozbalovací řádek (`<details>`, rozbalení se pamatuje do zavření okna) v náhledu Od Mudrlanta › Burza ›
    Balíček a v oknech Koupit? a Přihodit u balíčku karet. Čísla počítá `Nest.packOdds(typ)` přesně z pravidel hry (žádná ručně
    psaná čísla): `PACK_ODDS` 60 / 32 / 8 % (běžný, vzácný, super vzácný tvor na kartu), pojistka `PACK_MIN` (aspoň jeden vzácný,
    u balíčků Kvízu dne a Dnešních otázek aspoň jeden super vzácný; pojistka padne na náhodnou z 5 karet, proto se počítá všech
    3^5 kombinací), legendární tvor `LEGEND_CHANCE` 6 % mezi super vzácnými, styl karty podle třídy tvora (`Cards.chancesFor`)
    a luxusní styl `LUX_PACK` (od 8. 12. 2026 je 0, Luxusní tedy 0,01 % na kartu a je nejvzácnější). Ukazuje šanci na kartu pro běžný, vzácný a super vzácný tvor (a z toho legendární), větu
    o pojistce se šancí na super vzácného v balíčku a 10 stylů karet na kartu. Procenta: od 1 % na desetiny, pod 1 % na 2 platné
    číslice (`Nest.pctText`). Shodu s opravdovým otevíráním balíčků hlídá simulace v `tests/nest-balicky.test.js`.
  - **Vejce, karty a balíčky karet v dárku Balíček**: v okně Od Mudrlanta › Dárek › Balíček záložky **Věci** (peříčka a předměty
    jako dřív), **Vejce** a **Karty** (stejná pole jako dárek vejce či karta, náhled s kartou, +) a **Balíčky** (typ, +), každá
    s počtem. Nejvýš 5 vajec (`BOX_EGG_MAX`), 5 karet (`BOX_CARD_MAX`) a 3 balíčky karet (`BOX_PACK_MAX`); vybrané jsou dlaždice,
    klepnutím pryč. Překvapení přepíše jen peříčka a předměty. Náhled i karta dárku to řeknou slovy („4 věci, 2 vejce, 1 karta
    a 50 peříček“). Obsah s vejci, kartami či balíčky karet má verzi 2 (`{ "v": 2, "b": { f, i, e, k, p } }`), aby ho starší
    aplikace nepřijala bez nich (dárek jí nezobrazí); bez nich zůstává verze 1. Neplatné vejce, karta či typ = celý balíček nejde
    přečíst (nic se neztratí napůl).
  - **Rozbalení**: dlaždice i pro vejce, karty (skutečná karta, klepnutím se zvětší) a balíčky karet (obal); víc než 12 dlaždic
    jde po 6 v řadě bez názvů (názvy má čtečka), aby se okno vešlo. Vejce jdou do skladu jako dárek vejce (`giftIn` pod
    `vym|<id dárku>-v<pořadí>`, i nad limit skladu, nevychladne), karty do Sbírky karet pod `boxCardKey` (`burza|<id dárku>`
    se znakem verze uuid a až e podle pořadí karty, nepotká se s jinou kartou) a do alba, balíčky karet do Hnízda
    (`<typ>|dar-<id dárku bez pomlček>-<pořadí>`, podtitul „Dárek od Mudrlanta“). Věta pod dlaždicemi řekne, kam co přišlo.
  - **Server (blok 67)**: omezení bloku 58 pustí druh `pack` (s `cls` `karta`), `nest_market_pack` dovolí `pack` jen jako
    nabídku Mudrlanta (`system`, bez `card`, typ z `nest_admin_pack_types()`). `dev_market_system_offer` ověří balíček karet
    `nest_admin_pack` (jen správce v `dev_admins`); koupě a příhoz jsou beze změny (atomické jako dřív). `nest_admin_box` bere
    verzi 1 i 2: vejce ověří jako dárek vejce, karty jako dárek karta (`nest_admin_item`), typy balíčků karet, velikost do 8192
    znaků, česká věta, co je špatně. `nest_market_find` má navíc `pt` (typy balíčků karet, nejvýš 5) a `k` nejvýš 5 druhů.
    Testy `tests/sql-nest-mudrlant.test.js`, `tests/sql-nest-burza-filtr.test.js`, `tests/nest-balicky.test.js`,
    `tests/e2e-nest-mudrlant.test.js` a `tests/e2e-nest-balicek.test.js`.
