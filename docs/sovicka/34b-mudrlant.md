## 34b. Dárek a nabídky od Mudrlanta (6. 12. 2026, jen pro správce hry)

Přání správce hry: „Chci poslat jakékoli tvory, vejce a karty do skutečného účtu (svého i cizího), ať přijdou do Hnízda jako dárek
od Mudrlanta. A chci dávat na skutečnou Burzu nabídky, kde prodává Mudrlant (ne moje jméno): jakéhokoli tvora, vejce či kartu, za pevnou
cenu i do dražby, ať Burza není při spuštění prázdná a jde všechno vyzkoušet.“ Smí to jen účet zapsaný v `dev_admins` (stejně jako
ostatní vývojářské nástroje, návod v `docs/SUPABASE.md`). Serverová část je SQL blok 60 na konci `supabase/schema.sql` (schéma 60,
`REQUIRED_SCHEMA` v `app.js`; pevná cena bez platnosti a upozornění na dárek blok 63, schéma 63), volání serveru `social.js` (`devNestGrant`, `devNestGrantCancel`, `devMarketSystemOffer`,
`devMarketSystemCancel`, `devNestMudrlant`). Okna v aplikaci popisuje **Aplikace** na konci oddílu. Testy
`tests/sql-nest-mudrlant.test.js`, `tests/nest-mudrlant.test.js` (logika) a `tests/e2e-nest-mudrlant.test.js` (okna s falešným serverem).
Dnešní okno (výběry z obrázků, dárek na zvolený den a hodinu, všechny balíčky karet, skutečná vejce a tvorové v balíčku) popisuje poslední
odstavec **Cokoliv, kdykoliv a z obrázků** (blok 104). Starší odstavce říkají, jak věci vznikaly a jak fungují na serveru.

- **Dárek od Mudrlanta** (`dev_nest_grant(p_to, p_kind, p_payload, p_note)`, od bloku 70 aplikace volá verzi s obalem `p_wrap`,
  oddíl 34c): do účtu `p_to` (i vlastního) přijde vejce (`egg`),
  dospělý tvor (`tvor`), mladý tvor (`mlady`) nebo karta (`karta`) s poznámkou pro příjemce (nejvýš 200 znaků, např. „Vítej v Hnízdě!“).
  Dárek leží ve vlastní tabulce `nest_admin_grants` (dárky mezi přáteli `nest_gifts` mají vždy dárce a jen vejce či dospělého).
  Schránka dárků (`nest_gift_inbox`, oddíl 33) ho vrací ve stejném tvaru jako dárek od přítele: od **Mudrlant**, `from_id` null,
  obrázek 🦉, `system: true`, `note`, u mladého `young: true`. Přijetí a odmítnutí jsou tytéž funkce (`nest_gift_claim`,
  `nest_gift_decline`), přijatý dárek je i v seznamu `got` (druhé zařízení si ho doplní). Dárek od Mudrlanta nepropadá a nikomu
  se nevrací; odmítnutý jen zmizí. Do odeslaných dárků správce (`out`, `back`, `today`) se nepočítá, takže aplikace správci
  nic neodebere. Nepřijatý dárek může správce vzít zpět (`dev_nest_grant_cancel`), přijatý ani odmítnutý ne.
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
    vejce bez růstu a bez `hatched`; barva `col` jen barva druhu (`colorsFor`), u vejce a mladého tvora barva dospělého (od bloku 70,
    vejce jen se známým druhem); jméno nejvýš 16 znaků; styl
    karty `card`, styly karty tvora `kr` (`s`, `r`, `l`, `x`) a karet navíc `ke` jen ze `STYLE_IDS` (karta vejce `ke.e` i
    z `EGG_STYLE_IDS`), póza jako `Cards.cleanPose`. Neznámá vlastnost se odmítne; vlastnosti, které podrobně čistí aplikace
    (`cleanCreature`), hlídá server jen typem. Server odebere údaje o darech, burze, péči a místě (`dr`, `od`, `gk`, `kd`, `tz`,
    `mk`, `st`, `pet`, `at`, `pe`, `peAt`, `end…`, `ps`, `w`; vejce a dospělý i `done`, `sick`, `cured`; karta tvora `kr.b`, `kr.g`)
    a doplní místo (vejce sklad, dospělý les, mladý hnízdo; aplikace ho při přijetí stejně usadí sama). Jméno tvora jde od bloku 68
    s tvorem i na Burzu (jako u hráčů, oddíl [34](34-burza.md)): nabídka si nechá jméno, které jí správce dá, i rodné jméno `rn`;
    prázdné = bez jména.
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
    Vývojář záložka **Mudrlant** (oddíl [95](95-okno-vyvojar.md), dřív oddíl Od Mudrlanta nahoře) s tlačítkem **Dárek a burza od Mudrlanta** (zpět, X a Escape vedou do Vývojáře) a Poslat
    do mého účtu ze zkoušky. Hráč mimo `dev_admins` nic z toho nevidí.
  - **Okno Od Mudrlanta** má záložky **Dárek**, **Burza** a **Přehled**. Dárek a Burza sdílejí skládačku: vejce, dospělý, mladý tvor
    či karta, výběry (tvar a barva vejce, druh, barva tvora z `colorsFor`, fáze mladého 1 až 4, jméno, styl a póza karty; póza
    Křídla jen u druhu, který ji má) a náhled (u karty a u tvora s kartou skutečná karta s vodoznakem **Náhled**, klepnutí ji
    zvětší s otáčením jako v Burze, `nest-burza-karta-ui.js`; v Přehledu karta nabídky s vodoznakem Na prodej, karta dárku bez). Obsah sestaví `Nest.mudrlantBuild` ve tvaru, který přijme `nest_admin_item`
    (dospělý má růst na práh, mladý podle fáze pod prahem, vejce bez růstu). Dárek: komu (můj účet, přítel ze seznamu, od
    24. 12. 2026 kterýkoli hráč podle přezdívky, viz Komu níž), poznámka (nejvýš 200 znaků), **Poslat**. Burza: peříčka a kterýkoli předmět z Hnízda (od 7. 12. 2026 výběr po
    skupinách, počet a +, nejvýš 6 druhů, klepnutí na dlaždici věc odebere; dřív 8 věcí z obchůdku a nejvýš 3 druhy, viz
    `34-burza.md` Cena z jakýchkoli předmětů), pevná cena či dražba (dražba aspoň 10 peříček), u dražby platnost v hodinách
    (prázdné = 72), u pevné ceny místo ní **Neomezeně**, poznámka pro správce (ve stejném řádku jako způsob prodeje), **Vystavit** (hláška „pevná cena bez časového omezení“). V Přehledu má živá pevná cena „· neomezeně“.
    Přehled: dárky po 3 a nabídky po 4 řádcích, u dárku ve schránce **Vzít zpět**, u naplánovaného dárku a živé nabídky **Zrušit** (do
    24. 12. 2026 všude Stáhnout, což se četlo jako stažení souboru), dole dnešní počty a limity. Chyby serveru se ukážou v okně jako
    věta. Stav je pak Vzato zpět, nebo Zrušeno (`cleanGift` v `social.js` stav `cancelled` drží).
  - **Poslat do mého účtu** (zkouška): ve Vývojáři během zkoušky výběr z tvorů, vajec a karet zkušebního Hnízda (`Nest.mudrlantItems`)
    a tlačítko **Poslat do mého účtu**. `Nest.mudrlantItem` vezme obsah bez údajů o péči, darech, burze a místě (u karty tvora bez
    `kr.b`, `kr.g`) a bez rodného jména a zvykání (`rn`, `nz`, oddíl [41](41-rodne-jmeno.md): `nest_admin_item` je nezná, od
    9. 12. 2026), mladému nechá růst, vejci smaže `hatched`. Pošle se `devNestGrant` s poznámkou „Ze zkoušky“ do vlastního účtu,
    dárek pak čeká ve skutečném Hnízdě v Burze › Kamarádi › Dárky. Mimo zkoušku je tam jen věta, jak ji začít.
  - **Schránka** (`nest-burza-ui.js`): náhled dárku dělá `Nest.giftRowView` (karta a mladý tvor jen od Mudrlanta, ostatní jako dřív
    `giftView`). U dárku od Mudrlanta řádek „Od: Mudrlant“ se štítkem **Dárek od Mudrlanta** a poznámka v uvozovkách (od 14. 12. 2026
    je dárek od Mudrlanta zabalený a obsah ukáže až rozbalení po Přijmout, oddíl 34c). Mladý tvor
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
  - **V aplikaci** (část `gift-notice.js` k `app.js`): na záložce Dnes čip dárku na banneru Hnízda a v okně **Co dnes čeká** zlatý
    řádek **Dárek pro tebe** („Od: Mudrlant · čeká v Burze“, víc dárků „3 dárky pro tebe“ a „Nejnovější od: X · čekají v Burze“)
    s tlačítkem **Ukázat** (Burza › Kamarádi › Dárky). Přijatý či odmítnutý dárek hned ubude. Poslední stav se pamatuje v zařízení
    pro přihlášený účet (`mudrlant.giftNotice`), bez sítě zůstane poslední známý. Funguje i se starší databází (bez bloku 63 jen
    nepřijde upozornění na telefon). Test `tests/gift-notice.test.js`.
  - **Dárek od Mudrlanta se na Dnes ukáže vždy** (22. 12. 2026, přání hráče: „Prosím, ať se vždy objeví na hlavní obrazovce denní,
    když hráčovi přijde balíček od Mudrlanta.“). Bez změny serveru a schématu.
    - **Proč dřív zapadl**: čip dárku byl na banneru Hnízda až za Truhlou a při nedostatku místa se složil do **+N**, v tenkém pruhu
      (nízký displej, víc odměn) do jednoho obrázku s počtem, kde byl vidět jen obrázek Truhly. Po studeném startu se Dnes vykreslila
      dřív, než byla známá verze schématu (výměny ještě „neběžely“), a když pak server vrátil stejný stav, jaký už byl v zařízení, Dnes
      se nepřekreslila a čip chyběl až do další změny. Nový dárek se ověřoval jen po přihlášení a při návratu do aplikace (nejvýš
      jednou za 3 minuty a jen na hlavní obrazovce), ne při přepnutí na Dnes, takže v otevřené aplikaci se nový dárek ukázal až po
      otevření Burzy. Upozornění na telefon během hry nic neověřilo. Balíček věcí, který správce dá na Burzu jako nabídku (Od Mudrlanta ›
      Burza › Balíček věcí), není dárek: hráč ho najde jen v Burze › Nabídky a na Dnes se neukáže (tak to má zůstat).
    - **Okno s dárkem**: nový dárek od Mudrlanta, který hráč ještě neviděl, jednou sám ukáže na Dnes okno **Mudrlant ti poslal dárek**
      (u balíčku věcí **Mudrlant ti poslal balíček**, víc nových dárků v jednom okně **Mudrlant ti poslal 3 dárky** / **5 dárků**, samé
      balíčky **2 balíčky** / **5 balíčků**) s obrázkem obalu nejnovějšího dárku (`Nest.wrapArt`, bez sítě `darek-od-sovy.webp`), u víc
      dárků s počtem v rohu. Obal se pohoupne a za ním dýchá zlatá záře (`.gift-pop-art`, `.gift-pop-glow` v `src/input.css`, při
      omezeném pohybu jen záře). Pod ním „Čeká v Burze mezi dárky. Co je uvnitř, uvidíš po rozbalení.“ (víc dárků „Čekají“) a u jednoho
      dárku poznámka od Mudrlanta v uvozovkách. Obsah se neprozradí (dárek od Mudrlanta je překvapení, oddíl 34c). Tlačítka **Ukázat**
      (Burza › Kamarádi › Dárky) a **Později**. Dárek od kamaráda okno nemá, jen čip. Dárek ve Vánočním obalu má okno přes celou
      obrazovku se scénou, ve které s ním Mudrlant přiletí (oddíl [101](101-vanocni-darek.md)).
    - **Jednou podle id dárku**: id ukázaných dárků se pamatují v zařízení zvlášť pro každý účet (`mudrlant.giftSeen`, nejvýš 60 id
      a 4 účty). Viděný je dárek z okna, dárky v seznamu otevřeném z čipu, řádku, okna či upozornění na telefonu (`openGifts` v `app.js`)
      a dárky načtené, když je seznam dárků v Burze otevřený. Okno se ukáže jen podle odpovědi serveru v této relaci, ne podle starého
      stavu v zařízení.
    - **Kdy se okno ukáže**: nepřeruší rozehranou hru ani jiné okno. Počká, až je hráč na Dnes a nic jiného neběží, podle stejných
      pravidel jako Novinka a nabídka upozornění (`pushOfferBlocked`: tutoriál, načítání, jiné okno, oslava) a navíc až po odložených
      oslavách, Truhle, Sezóně a oslavě Čistého dne (`giftPopupCalm` v `app.js`). Ukáže se chvíli po vykreslení Dnes, a když něco běží,
      zkouší to každou 1,5 s nejvýš 3 minuty. Když hráč z Dnes odejde, zkusí se znovu při dalším vykreslení Dnes. Jiná okna, která
      se ukazují sama, na něj počkají stejně (otevřené okno je blokuje). Automatické testy (`navigator.webdriver`) okno vidí jen
      s `mudrlant.giftPopupTest`, jako Novinku.
    - **Čip má přednost**: dokud dárek (od Mudrlanta i od kamaráda) čeká, jeho čip je na banneru Hnízda první a celý a nikdy se
      nesloží do +N ani do obrázku s počtem (`pin` v `dnes-ui.js`). Do +N ubývají jen ostatní odměny. V tenkém pruhu je čip celý, jen
      když jménu tvora zbude aspoň 110 px, jinak samostatný čip s obrázkem dárku (pořád první a mimo počet). Obrázek dárku v čipu
      se občas zavrtí (`.gift-art`).
    - **Kontrola**: při startu, jakmile je známá verze schématu, při každém přepnutí na Dnes (lišta, návrat ze hry či z Hnízda)
      a při návratu do aplikace nejvýš jednou za minutu, během pobytu na Dnes jednou za minutu (jen viditelná aplikace) a při každém
      načtení dárků v Burze. Hned po odeslání dárku správcem (Od Mudrlanta › Dárek, i do vlastního účtu) se dárky ověří, ať je čip
      a okno na Dnes bez otevření Burzy (hlášení správce 22. 12. 2026). Upozornění na dárek, na které hráč klepne během hry, dárky
      hned ověří. Než je verze schématu známá, čip ukáže poslední známý stav ze zařízení (nečeká na síť).
    - **Zkouška ve vývojářském režimu** (`devActive`, oddíl 78) dárky skutečného účtu na Dnes neukazuje (čip, řádek ani okno),
      neověřuje je a viděné dárky nemění. Po vrácení postupu se okno ukáže jako obvykle.
    - Testy `tests/gift-notice.test.js` (nové dárky, zapamatovaná id, víc dárků, jiný účet, zkouška, klid) a
      `tests/e2e-nest-mudrlant.test.js` (okno na Dnes, Později, čip první a celý, další nový balíček, Ukázat).
- **Balíček od Mudrlanta** (7. 12. 2026, blok 64, přání správce: „ať může Mudrlant darovat kromě tvorů i různé předměty: jídlo, léky,
  vitamíny atd. Balíček různých věcí, který si hráč rozbalí“). Nový druh dárku `balicek` (od 8. 12. 2026 i na Burzu, blok 68 níže). Obsah
  `{ "v": 1, "b": { "f": peříčka, "i": { id předmětu: počet } } }`: peříček 0 až 10000, nejvýš 12 druhů předmětů po 1 až 99 kusech,
  aspoň něco. Předměty jsou celé `ITEMS` z `nest.js` (jídlo, péče a hračky, léky, vitamíny a posilovače, výbava, výzdoba, materiál);
  server je zná z `nest_admin_item_ids()` (shodu s `Nest.ITEM_IDS` hlídá `tests/sql-nest-mudrlant.test.js`) a obsah ověří
  `nest_admin_box` (česká věta, co je špatně). Od bloku 67 můžou být v balíčku i vejce, karty a balíčky karet (níže).
  - **Okno Od Mudrlanta › Dárek › Balíček**: peříčka, výběr předmětu po skupinách, počet a +; přidané věci jako dlaždice (klepnutím
    pryč, × vyprázdní); **Překvapení** složí pestrý balíček (`Nest.boxSurprise`: jídlo, péče, lék, posilovač, materiál, občas
    lékárnička a ozdoba, 20 až 80 peříček; bez předmětů jen pro některé druhy a bez sezónních ozdob). Náhled řekne obsah slovy
    („24 věcí a 25 peříček“). V přehledu je řádek „Balíček: …“.
  - **Hráč**: v Burze › Kamarádi › Dárky karta „Balíček od Mudrlanta“ s řádkem „Uvnitř: 12 věcí a 40 peříček“ a poznámkou.
    Po Přijmout se otevře okno rozbalení (od 14. 12. 2026 společné okno `nest-rozbaleni-ui.js` v barvách obalu, oddíl 34c; dlaždice
    dál dělá `nest-balicek-ui.js`): balíček se vrtí a svítí, rozbalí se sám (klepnutí urychlí) a věci po jedné vyskočí (dlaždice s obrázkem, názvem a počtem; bez pohybu, když si to hráč přeje). Věci jdou do zásoby
    Hnízda (`Nest.giftBoxIn`, klíč `vym|<id dárku>`, podruhé nic); základní jídlo a péče nad zásobu (60, oddíl 40) se promění na peříčka
    a okno to řekne. Hotovo vrátí Burzu. Druhé zařízení si balíček doplní ze seznamu přijatých (`reconcileGifts`).
- **Balíčky karet od Mudrlanta a vejce s kartami v balíčku** (7. 12. 2026, blok 67, schéma 67, přání správce: Mudrlant ať prodává
  na Burze balíčky karet a do dárku Balíček ať jde dát i vejce a karty; hráč ať vidí, jaká je šance na kartu). Logika
  `nest-balicky.js` (část `nest.js`), HTML `nest-balicky-ui.js` (část `nest-ui.js`).
  - **Balíček karet na Burze** (druh nabídky `pack`, jen od Mudrlanta): Od Mudrlanta › Burza › **Balíček karet** (do bloku 68
    jen Balíček), výběr typu (od 8. 12. 2026 podle barvy obalu: Vínový, Zelený, Červený, Modrý a Zlatý balíček, dřív podle místa;
    `Nest.PACK_TYPES`, názvy `PACK_TYPE_NAMES` = `nest-karty.js` `PACK_NAMES`, oddíl [32](32-balicek-karet.md)), náhled s obalem
    (`nest-pack.js` `packIcon`) a cena jako u ostatních (pevná bez časového omezení či dražba). Obsah `{ "v": 1, "p": { "t": typ } }`,
    `cls` je `karta` (do 14. 12. 2026 ho ukázal filtr Karty, teď druh **Balíčky**, oddíl [34](34-burza.md)). Na Burze má vlastní řádek s obalem, štítkem **Balíček karet** a názvem typu;
    hledání najde `balíček` (všechny typy) i název typu (`vínový`, `zlatý`), Jen co si můžu dovolit platí beze změny. Hráči
    balíček karet prodat nemůžou (`MARKET_KINDS` beze změny, `social.js` ho z Vystavit odmítne).
  - **Koupě a dražba**: kupující dostane obyčejný balíček karet (`Nest.packMarketIn` z `marketBuy`, i při vyrovnání vyhrané dražby
    `reconcileMarket`): klíč `<typ>|burza-<id nabídky bez pomlček>`, odměna `burzak|<id>` (podruhé nic), záznam `bz` jako u jiných
    koupí. V Hnízdě ho otevře jako každý jiný (5 karet do Sbírky karet, jedno vejce si vybere), nadpis podle barvy (název typu) a podtitul „Z Burzy“.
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
- **Balíček od Mudrlanta na Burze a úprava vystavených nabídek** (8. 12. 2026, blok 68, schéma 68, přání správce: „Prosím dej
  možnost přidat balíček od Mudrlanta i na burzu, a půjde tam zatrhnout, že to je balíček překvapení a nebude vidět, co v něm je.“
  a „A ať jde upravovat už vystavené věci, ne jen stáhnout.“).
  - **Okno Od Mudrlanta › Burza**: šest druhů, **Vejce, Dospělý, Mladý, Karta, Balíček karet a Balíček věcí** (názvy se nepletou:
    balíček karet je druh `pack` z bloku 67, balíček věcí je dárek Balíček, druh `balicek`; na kartě Dárek zůstává jen Balíček).
    Balíček věcí má stejnou skládačku jako dárek (záložky Věci, Vejce, Karty, Balíčky; Překvapení složí náhodný obsah). V náhledu je
    místo názvu zaškrtávátko **Balíček překvapení** a pod obsahem věta „Obsah nebude na Burze vidět“; náhodné Překvapení je na Burze
    jen ikonou s popiskem „Překvapení: náhodný obsah“ (dvě různá překvapení vedle sebe by mátla a samostatný řádek by se na 360 × 640
    nevešel). Cena jako u ostatních: pevná bez časového omezení, nebo dražba. Dárek Balíček se při přechodu na Burzu nemění, zůstane
    Balíčkem věcí se vším, co v něm je. Obsah je `{ "v": 1|2, "b": { f, i, e, k, p } }` jako u dárku, překvapení navíc `"s": 1`
    (`Nest.boxBuild(raw, surprise)`, `Nest.boxSurpriseOf`).
  - **Co hráč vidí**: řádek s obalem dárku, názvem **Balíček od Mudrlanta**, štítkem **Balíček překvapení** nebo **Balíček věcí**
    a štítkem Od Mudrlanta. Překvapení má jen větu „Co je uvnitř, uvidíš po rozbalení.“, balíček bez překvapení „Uvnitř: 6 věcí
    a 20 peříček.“ Obě okna Koupit? a Přihodit říkají „Balíček rozbalíš, jakmile bude tvůj, a všechno přijde do Hnízda.“
    (bez věty o 7 dnech: balíček se dál neprodává).
  - **Přesný obsah balíčku bez překvapení** (přání hráče 9. 12. 2026: „Když balíček není překvapení, musí být vidět, co přesně je
    vevnitř.“, `nest-balicek-obsah-ui.js`, bez změny schématu: server obsah balíčku bez překvapení posílá celý už od bloku 68):
    - **Řádek ikon s počty** (`ObsahUi.stripHtml`, tlačítko `data-box-peek`, vpravo „Obsah ›“) v kartě nabídky v Nabídkách, v oknech
      Koupit? a Přihodit (místo dřívějších dlaždic `BalicekUi.contentsHtml`), u dražby v **Moje**, u řádku **Historie** (koupeno,
      vyhráno) a v **Přehledu** správce (dárky i nabídky, tam i u překvapení, správce obsah zná). Pořadí: peříčka, věci, vejce, karty
      (tvor z karty), balíčky karet podle barvy; víc než 9 ikon = „+N“. Popisek pro čtečku je souhrn slovy.
    - **Okno Obsah balíčku** (klepnutím na řádek; v Burze krok uvnitř okna, v okně Od Mudrlanta místo záložek řádek „Obsah balíčku“):
      hlavička s obalem dárku a souhrnem slovy, pod ní úplný seznam po skupinách **Peříčka a věci**, **Vejce**, **Karty**,
      **Balíčky karet** (u skupiny počet kusů), každá položka s obrázkem, názvem, podrobností a počtem: věc se skupinou (Jídlo,
      Léky, Materiál a další), vejce s tvarem, barvou a vzácností („Tvar oválné kropenaté, barva modrá, vzácné“; super vzácné vzácnost
      a popis), **druh tvora ve vejci se neprozradí**, karta s tvorem, stylem, vzácností a barvou (skutečná karta pod klíčem, pod
      kterým ji kupující dostane, `boxCardKey`; klepnutím se zvětší), balíček karet podle barvy obalu (Vínový, Zelený, Červený,
      Modrý, Zlatý) s počtem kusů. Seznam se posouvá uvnitř okna, okno samo se vejde na 360 × 640. **Zpět** (i křížek) vrátí, odkud
      hráč přišel (Nabídky, Moje, Historie, Koupit?, Přihodit; rozepsaný příhoz zůstane).
    - **Balíček překvapení beze změny**: server obsah neposílá, řádek ikon ani okno nemá, jen „Co je uvnitř, uvidíš po rozbalení.“
  - **Obsah překvapení neodejde ze serveru**: `nest_market_shown` ho všem kromě kupujícího vrací jako `{ "v": 1, "s": 1 }` (seznam,
    hledání, moje příhozy, historie, prohraná dražba, výsledek příhozu, i správci, který se dívá jako hráč). Celý ho dostane jen
    kupující (výsledek koupě, `nest_market_mine` bought, historie koupeno a vyhráno) a správce v přehledu, výsledku vystavení, úpravy
    a stažení. Starší aplikace druh `balicek` nezná a nabídku vynechá (`marketView` vrátí null).
  - **Filtr vzácnosti a hledání** (rozhodnutí): balíček věcí má `cls` `balicek` a je ve **Vše** a od 14. 12. 2026
    v druhu **Balíčky** (`p_find.t`, blok 70), nikdy pod vzácností (ta by u překvapení prozradila obsah, `p_cls` `balicek` server odmítne „Neplatná vzácnost.“). Hledání `balíček` najde balíčky karet i balíčky věcí,
    `věcí` jen balíčky věcí, `překvapení` jen balíčky překvapení (`bs`). Balíček bez překvapení najde i jeho obsah (vejce `eg`, karty
    a druhy `sp`, typy balíčků karet `pt`, předměty `i`), balíček překvapení podle obsahu nikdy (hledání `fénix` ho nenajde, ani
    když v něm fénixí vejce je). Předmět v ceně najde každou nabídku. **Jen co si můžu dovolit** platí beze změny (cena je veřejná).
  - **Koupě a rozbalení**: koupě a příhoz jsou atomické jako dřív, peníze z prodeje nikdo nedostane (nabídka Mudrlanta nemá
    prodávajícího), hráč balíček dál prodat nemůže (`nest_market_offer` druh `balicek` nebere, obsah se rozbalí na věci). Po koupi se
    hned otevře okno rozbalení (`nest-rozbaleni-ui.js`, oddíl 34c, nadpis „Balíček z Burzy je tvůj“), Hotovo vrátí Burzu. Obsah jde do Hnízda
    přes `Nest.marketBuy` (`boxMarketIn`): odměna `burzak|<id nabídky>` (podruhé nic), platba `bz[<id>]`, věci do zásoby, vejce do
    skladu (`giftIn` od Mudrlanta pod `vym|<id>-v<pořadí>`), karty do Sbírky karet (`boxCardKey`), balíčky karet do Hnízda
    (`<typ>|burza-<id bez pomlček>-<pořadí>`, podtitul Z Burzy). Druhé zařízení si koupi doplní ze `nest_market_mine` (jen hláška,
    obsah už nerozbaluje).
  - **Vyhraná dražba** (rozhodnutí): obsah se připíše při srovnání se serverem (`reconcileMarket` vrací `boxes`), hned po otevření
    Hnízda nebo Burzy, s hláškou „Burza: vyhraná dražba 1. Vše je v Hnízdě.“. Okno rozbalení („Vyhraná dražba: balíček je tvůj“) se
    ukáže při nejbližším otevření Burzy na tomto zařízení (fronta, víc balíčků po sobě); po novém spuštění aplikace zůstane jen
    hláška, obsah je v Hnízdě tak jako tak.
  - **Upravit** (Od Mudrlanta › Přehled › Nabídky): u živé nabídky všech druhů (tvor, vejce, mladý, karta, balíček karet, balíček
    věcí) je **Upravit** nad Zrušit. Otevře stejnou skládačku předvyplněnou z nabídky (`Nest.mudrlantForm`: druh, obsah, cena,
    způsob, poznámka, příznak překvapení), nahoře řádek „Úprava nabídky na Burze“ místo záložek, dole **Zpět** (i křížek, beze
    změny) a **Uložit** (na místě, stejné id, `dev_market_system_edit`). Rozdělaná skládačka Dárku či Burzy se po úpravě vrátí.
    Přehled pak ukáže „upraveno <kdy>“.
    - Jde měnit obsah, druh, cenu, poznámku, u balíčku příznak překvapení. Přepnout pevnou cenu a dražbu jde **jen bez příhozu**
      (rozhodnutí: s příhozem by se hráči změnila pravidla). Délka dražby: prázdné pole = konec zůstane (v poli šedě zbývající hodiny),
      zapsané číslo = nová délka od teď (1 až 336 hodin); přepnutí na dražbu bez zadané délky = 72 hodin.
    - **Dražba s příhozem**: jen poznámka, okno řekne „Dražba už má příhoz, změnit jde jen poznámka.“
  - **Server** (`dev_market_system_edit(p_id, p_rev, p_kind, p_payload, p_price, p_mode, p_hours, p_note)`, jen `dev_admins`):
    obsah ověří stejně jako vystavení (`nest_admin_offer_item`, `nest_market_price`), zámek `nest_mudrlant` a řádek nabídky
    (`for update`) proti souběhu s koupí, příhozem i jinou úpravou. Prodanou, staženou ani skončenou nabídku upravit nejde, jiná
    verze = „Nabídka se mezitím změnila. Načti přehled znovu.“ Kdo a kdy upravil a kolikrát: `nest_market_mudrlant` (`edited_by`,
    `edited_at`, `edits`, v přehledu `editor`, `edited_at`, `edits`). Výsledek vystavení, úpravy i stažení vrací celý obsah a poznámku.
  - **Ochrana kupujícího**: nabídka má verzi `rev` (jen u nabídek Mudrlanta, jinak 0). Každá změna obsahu, druhu, ceny či způsobu ji
    zvýší, poznámka ne (hráč ji nevidí). Aplikace posílá při koupi i příhozu verzi, kterou hráč viděl (`nest_market_buy(p_id, p_rev)`,
    `nest_market_bid(p_id, p_amount, p_rev)`); jiná = „Nabídka se mezitím změnila.“, okno se vrátí do Nabídek a Burza se načte
    znovu s novou cenou a obsahem. Starší aplikace volá funkce bez `p_rev`: upravenou nabídku (rev > 0) nekoupí ani do ní nepřihodí
    („Nabídka se mezitím změnila. Obnov aplikaci a zkus to znovu.“), takže nikdy nekoupí za jinou cenu, než viděla.
  - **Testy**: `tests/sql-nest-mudrlant.test.js` (skrytí překvapení v seznamu, hledání, historii, příhozech i u správce jako hráče,
    hledání `fénix`, koupě a dražba, úprava a zákazy, souběh úpravy s koupí, stará verze při koupi), `tests/nest-mudrlant.test.js`,
    `tests/nest-burza-filtr.test.js`, `tests/nest-balicek-ui.test.js`, `tests/nest-balicek-obsah-ui.test.js` (přesný obsah, řádek ikon,
    okno Obsah balíčku) a `tests/e2e-nest-mudrlant.test.js` (skládačka s Balíčkem překvapení, Upravit i dražba s příhozem, řádek na
    Burze, Přihodit s obsahem, změněná nabídka, koupě s rozbalením, vyhraná dražba, obsah balíčku v Nabídkách, Koupit?, Přihodit,
    Moje, Historii a Přehledu, překvapení bez obsahu; 360 × 640 světle a 390 × 780 tmavě).
- **Barva dospělého u vejce a mladého tvora** (14. 12. 2026, blok 70, schéma 70, přání správce: vybrat i vejci a mladému tvorovi,
  jakou barvu bude mít v dospělosti). Od Mudrlanta › Dárek i Burza, u **Vejce** a **Mladý** výběr **Barva dospělého**: první
  **Náhodná** (nic se nezapíše, barva se v dospělosti losuje jako dřív), pak barvy druhu z `colorsFor` („Dospělý: Mechová“). Ukáže se
  jen se známým druhem, který barvy má (`hasColors`): u super vejce podle tvaru, jinak až po výběru druhu; vejce bez druhu barvu
  nemá. Výběr barvy dospělého tvora (Dospělý) zůstává, jak byl.
  - **Obsah**: barva leží v `c.col` už od vejce (`mudrlantBuild` pole formuláře `ac`, `mudrlantForm` ho při Upravit předvyplní;
    `mudrlantItem` ze zkoušky ji u vejce a mladého nechá, jen platnou). Totéž projde v balíčku (vejce v Balíčku jdou přes stejnou
    kontrolu) a na Burze od Mudrlanta.
  - **Celý život tvora** (`presetCol` v `nest.js`): vejce a holátko vypadají jako dosud, od mláděte má nádech rovnou k vybrané barvě
    (vzácná jemně, třpytivá a vzor jen tajemně zajiskří), barevné pamlsky ji nezmění („Barvu už vybral Mudrlant, teď jen chutná.“,
    info o barvě „Barvu vybral Mudrlant, pamlsky ji nezmění.“). V dospělosti se barva nelosuje (`settle` losuje jen bez `col`)
    a zůstane vybraná. Do té doby ji nezná album sbírky (`albumKeys` počítá barvu až od fáze 5), styl a šance karet fází
    (`cardClass`, `legacyStyle`), karta tvora ve Sbírce karet, výměně a na Burze (`cardRefView`, `marketCardList`, `cardInfo`)
    ani karta tvora poslaná ze zkoušky.
  - **Náhled jen pro správce**: skládačka v okně Mudrlanta řekne barvu krátce („Vejce · Super vzácné · vylíhne se Dráček · v dospělosti
    Mechová“, u mladého „· v dospělosti Půlnoční“). **Hráči se barva neprozradí** (přání hráče 14. 12. 2026: i když ji Mudrlant
    určil, je to překvapení až v dospělosti): okno rozbalení, řádek dárku v Dárcích (Od, Nepřijato, Nevyzvednuto), název nabídky
    na Burze ani Historie ji neukážou. Info o barvě u mláděte řekne jen „Barevnou formu vybral Mudrlant a prozradí ji až dospělost.“
    `Nest.presetCol` proto v rozhraní používá jen `nest-mudrlant-ui.js` (hlídá `tests/nest-rozbaleni-ui.test.js`).
  - **Server**: `nest_admin_item` bere `col` i u `egg` a `mlady`, jen barvu druhu; vejce bez známého druhu odmítne („Barvu dospělého
    (col) jde vejci dát jen se známým druhem (sp).“). Výměny a Burza hráčů tvora berou z účtu a barvu nekontrolují, vejce s barvou
    tedy projde i dál. Karta tvora z účtu (`nest_market_card`, `nest_card_item`) nese barvu jen u dospělého (`nest_grown_col`: růst
    aspoň práh druhu). Aktualizace `supabase/aktualizace-69-na-70.sql`.
  - **Testy**: `tests/nest-mudrlant.test.js` (skládačka, Upravit, dárek, nádech, pamlsky, album a karta až v dospělosti, mladý se
    vzácnou barvou), `tests/sql-nest-mudrlant.test.js` (blok 70: všechny druhy, chyby, karta mladého bez barvy) a
    `tests/e2e-nest-mudrlant.test.js` (výběr Barva dospělého, náhled, obsah dárku, rozbalení bez barvy, 360 × 640 a 390 × 780).
- **Karta v dospělosti u vejce a mladého tvora** (14. 12. 2026, blok 72, schéma 72): výběr **Karta v dospělosti** (náhodná, nebo
  styl karty, který v dospělosti padne místo losu, `c.dk`). Celý popis v oddílu 53 (`docs/sovicka/53-karta-v-dospelosti.md`).
- **Cokoliv, kdykoliv a z obrázků** (24. 12. 2026, blok 104, schéma 104). Přání správce: „aby dárek od Mudrlanta mohl mít odložené
  odeslání“, „ať to funguje hezky přehledně, podobně jak v nástroji pro vývojáře“ a „ať může Mudrlant darovat v podstatě cokoliv“.
  - **Skládačka z obrázků** (`nest-mudrlant-vyber-ui.js`, společná pro Dárek, Burzu, Upravit i přidávání do balíčku věcí): místo
    rozbalovacích nabídek dlaždice s obrázkem podle cesty tvora. Nahoře **Hráč dostane** (vejce a kdo se z něj vylíhne, u tvora druh, fáze
    či barva, karta, póza, jméno), dole v rámečku **Až tvor dospěje** jeho barva a karta („hráč to předem neuvidí“). Klepnutí na dlaždici
    otevře v témže okně výběr z obrázků: vejce ve čtyřech záložkách (Skutečná vejce, Super a legendární, Sváteční, Nabarvená s barvou
    z koleček), druhy a karty s hledáním, barvy na dospělém tvorovi, karty po vzácnostech jako skutečné karty toho tvora v barvě, kterou
    bude mít. První je vždy Náhodná (u druhu nabarveného vejce Podle vejce, u karty Bez karty). **Zpět**, Escape i Zpět v telefonu vedou do
    skládačky. Dlaždice, kterou určuje něco jiného, je vypnutá a řekne proč („určuje vejce“, „nejdřív vyber druh“). Změna druhu či vejce
    nenechá barvu ani pózu, kterou nový tvor nemá (`cleanForm`). Mřížky jsou společné s oknem Vývojář (`nest-mrizka-ui.js`,
    oddíl [95](95-okno-vyvojar.md)).
  - **Komu** (`nest-mudrlant-komu-ui.js`, přání uživatele 24. 12. 2026): volba **Najít podle přezdívky** otevře podokno s hledáním při psaní
    (`search_players`: část přezdívky od dvou znaků, nejvýš 8 hráčů, bez blokovaných). Klepnutí hráče vybere a do zavření aplikace zůstane
    v seznamu Komu nad přáteli. Hráč nemusí být v přátelích, server to nikdy nevyžadoval. Do stejného pole jde vložit i celé id účtu
    (dřív samostatná volba Jiný účet). Změna je jen v aplikaci, databáze zůstává.
    Den a čas je řádek navíc a zpráva po naplánování má dva, na nízkém telefonu se proto skládačka o kousek stáhne (`data-mudr-tight`).
  - **Kdy** (`nest-mudrlant-kdy-ui.js`): **Hned** (výchozí), nebo **Den a čas** s poli telefonu na vlastním řádku, předvyplněná nejbližší
    celá hodina. Tlačítko řekne „Naplánovat na 24. 12. v 18:00“, obal se předvybere podle dne doručení, dokud ho správce sám nezmění. Čas je
    vždy pražský (`p_when` jako `RRRR-MM-DDTHH:MM`), nejvýš rok dopředu, minulý čas aplikace i server odmítnou. Hráč se do té doby nic
    nedozví: dárek není ve schránce, na Dnes, v upozornění ani v exportu dat a přijmout ho nejde. Potom přijde jako každý jiný, i se
    svátečním obalem, a dny v obsahu (kdy tvor přišel) se posunou na den doručení, takže nejde poznat, kdy se zadal.
  - **Přehled**: naplánované dárky jsou nahoře podle času, na řádku co, „Přijde 24. 12. v 18:00“ a komu, tlačítko **Zrušit** (hráč se
    nikdy nic nedozví). Denní limit 50 dárků počítá dárek v den, kdy ho správce zadal. Naplánovaný dárek se počítá i do 50 nevyzvednutých.
  - **Jak rychle po zvoleném čase hráč upozornění dostane**: ve hře ho uvidí do minuty (Dnes se ptá serveru jednou za minutu, po návratu
    do aplikace hned). Na telefon odejde obvykle do dvou až tří minut: `push_kick` běží v databázi každou minutu a spustí workflow
    Upozornění, které potřebuje chvíli na start. Noční klid 21:00 až 7:00 platí i tady, dárek na 22:00 tedy na telefon zazvoní až po
    sedmé ráno (ve hře čeká od 22:00). Upozornění na dárky přijde nejvýš jednou za 55 minut, druhý dárek hned po prvním se na telefonu
    ohlásí později.
  - **Skutečné vejce druhu** (`c.re`, oddíl [82](82-realisticka-vejce.md)): kterýkoli z druhů, které mají skutečné vejce (`Nest.REAL_IDS`),
    s nátěrem **Hráč si vybere sám** (okno převzetí jako u nalezeného vejce), **Přírodní**, nebo **Náhodný nátěr** (vylosuje se hned, další
    klepnutí vylosuje jiný). Druh se hráči nikde neprozradí (`c.sp` je prázdné), správce ho ve skládačce vidí.
  - **Balíček karet jako dárek**: všech 12 typů (`Nest.PACK_TYPES`: Vínový, Zelený, Červený, Modrý, Zlatý, Stříbrný, Tyrkysový a pět
    obalů za Čistý den) v Dárku, v balíčku věcí i na Burze, výběr podle obalu ve dvou skupinách (s vejcem na výběr, jen karty bez vejce),
    čísla v podokně **Šance v balíčku**. Samotný balíček karet jde do schránky jako balíček věcí s jedinou položkou
    (`Nest.mudrlantGift`), takže server ani starší aplikace nepotřebují nový druh dárku. Po rozbalení je
    v okně velký obal se jménem a obsahem („5 karet tvorů, jedno vejce na výběr“).
  - **Balíček věcí** má pět záložek (Věci, Vejce, Karty, Tvorové, Balíčky). Přidat otevře stejné dlaždice jako samostatný dárek, vejce
    v balíčku tak má i barvu a kartu v dospělosti. **Tvorové** (nejvýš 3, `BOX_BEING_MAX`, obsah `b.t`, verze 3): dospělý přijde do
    Sovího lesa, mladý do volného hnízda, a když volné není, čeká u babičky sovy.
  - **Starší aplikace** obsah verze 3 ani nový typ balíčku karet nezná, dárek nechá ležet ve schránce a po aktualizaci ho přijme celý.
    Dárek hned bez nových věcí jde poslat i do databáze se schématem 103, plánování řekne „Naplánovat dárek databáze zatím neumí“.
  - **Server** (blok 104, `supabase/aktualizace-103-na-104.sql`): sloupec `nest_admin_grants.deliver_at`, `dev_nest_grant` s `p_when`,
    `nest_admin_grant_here` (přišel už k hráči?), `nest_admin_grant_plan` (den a čas pro správce), `nest_admin_days_on` (posun dnů),
    schránka, přijetí, odmítnutí, upozornění a export berou jen doručené dárky. `nest_admin_item` přijme `re`, `nest_admin_box` tvory
    a `nest_admin_pack_types` všech 12 typů. Zrušený před doručením se hráči neukáže nikdy.
  - **Testy**: `tests/sql-nest-darek-cas.test.js` (doručení, tajemství do té doby, upozornění, limity, letní a zimní čas),
    `tests/sql-nest-mudrlant-obsah.test.js` a `tests/nest-mudrlant-obsah.test.js` (vejce druhů, typy balíčků, tvorové),
    `tests/nest-mudrlant-vyber-ui.test.js` (úplnost výběrů, neplatné volby, Upravit), `tests/nest-mudrlant-kdy-ui.test.js`
    a `tests/e2e-nest-mudrlant.test.js` (celý průchod správce i hráče, 360 × 640 a 390 × 780).
- **Ochrana série a pomůcky** (24. 12. 2026, blok 105, schéma 105). Přání správce: „ať může Mudrlant darovat v podstatě cokoliv“. Vzhled,
  truhly, body, liga, úspěchy a rámečky se nedarují.
  - **Druhy** (`nest-pomucky.js`, `Nest.POMUCKY`): Ochrana série (nejvýš 2), do Dobývání Tah navíc (1), 50/50 (2) a Ankh vzkříšení (3), do
    Řetězovky Záchrana navíc (1), na Bosse týdne Dvojitý úder (2), Zmrazení času (2), Srdce navíc (1), Nápověda zdarma (2) a Další
    pokus (1). Názvy, stropy a obrázky jsou stejné jako v `conquest.js` a `rewards.js`, hlídá to test.
  - **Skládačka**: sedmý druh dárku **Pomůcka** má dlaždici s obrázkem a vedle ní Počet (jen tolik, kolik jich jde mít naráz), pod nimi
    větu, co pomůcka dělá. V **Balíčku věcí** je šestá záložka **Pomůcky**: každý výběr přidá jednu, nad strop řekne proč to nejde.
    Obojí jde poslat hned i na den a čas. Na Burzu pomůcky nejdou (koupené by se nemusely vejít): druh ani záložka tam nejsou
    a z rozdělaného balíčku se vynechají, náhled to napíše. Překvapení (náhodný obsah) je nepřidává.
  - **Obsah** má klíč `b.u` (`{ "fifty": 2 }`) a verzi 4. Samotná pomůcka je balíček jen s ní (`Nest.mudrlantGift`), v Přehledu se jmenuje
    podle sebe. Starší aplikace verzi 4 nezná, dárek nechá ležet a po aktualizaci ho přijme celý.
  - **Stropy**: jinde ve hře pomůcka nad strop propadne. U dárku se potichu neztratí nic, platí to samé, co pro mladého tvora bez volného
    hnízda: dárek čeká ve schránce a místo Přijmout je věta („Ochrana série: máš plný počet (2). Dárek počká, až se nějaká použije.“).
    Z balíčku přijde, co se vejde, a zbytek zůstane ve schránce jako další dárek ve stejném obalu (`nest_admin_grants.rest_of`), rozbalení
    to napíše. Zbytek se nepočítá do denního limitu správce, v Přehledu je jako „Zbytek dárku, čeká na místo“ a jde vzít zpět. Čip na
    Dnes o dárku, na který není místo, po prvním zhlédnutí mlčí a ukáže se zase, až se místo uvolní (`gift-notice.js`).
  - **Zbytek v Dárcích** (24. 12. 2026, dotaz hráče „Co znamená tohle?“ nad zbytkem, který vypadal jako nový nerozbalený dárek): místo obalu
    má obrázek a jméno pomůcky, pod nimi „Zbytek rozbaleného dárku od Mudrlanta“, co pomůcka dělá a proč čeká („Jednu takovou pomůcku už
    máš a víc mít nejde. Tahle počká, až tu svou použiješ.“). Přijmout má, až na něj bude místo. Odmítnout nemá (hráč by o něj jen
    přišel) a do té doby se nepočítá do červených čísel v Burze (`PomuckyUi.restHtml`, `Nest.pomuckyRest`).
  - **Právě jednou**: všechno připíše server v jedné transakci s přijetím (`nest_gift_claim`), zařízení si jen načte nový stav. Pomůcky
    mají v `player_item_grants` klíč `gift:<dárek>:<druh>:<pořadí>`. Ochrana série je v odměnách účtu (`profiles.rewards`), kde platí
    novější změna, proto si účet vede i počet darovaných ochran (`dar`). Sloučení (`rewards.js merge`) přičte jen rozdíl, takže se
    ochrana neztratí ani nezapočte dvakrát, a spouštěč `profiles_keep_rewards_dar` ji uhlídá i při zápisu ze starší aplikace. Před
    přijetím ochrany aplikace nejdřív pošle do účtu svoje odměny (`claimGift` v `app.js`).
  - **Testy**: `tests/sql-nest-darek-pomucky.test.js` (stropy, zbytek, souběžné přijetí, zápis odměn), `tests/nest-pomucky.test.js`,
    `tests/rewards.test.js`, `tests/gift-notice.test.js` a `tests/e2e-nest-mudrlant.test.js`.

- **Upravit odeslaný dárek** (přání uživatele 24. 12. 2026: „Prosím ať jdou odeslané balíčky kromě zrušení také upravit, včetně popisku
  od mudrlanta“, schéma 106): v Přehledu má každý dárek, který hráč ještě nepřijal, nad **Zrušit** nebo **Vzít zpět** i **Upravit**.
  - **Co jde změnit**: obsah (i druh dárku), poznámka a obal vždy, u naplánovaného i den a čas nebo **Hned**. Komu dárek jde, se nemění.
    Doručený dárek má místo času větu „Dárek už má ve schránce, zatím nepřijatý.“ a hráč nové upozornění nedostane.
  - **Skládačka** se předvyplní z obsahu (`startGift`, `Nest.mudrlantForm`). Když se obsah nezmění, odejde zpátky přesně ten, který je na
    serveru (`edit.base`), takže se nic nepřepíše. Rozepsaný nový dárek v záložce Dárek po Zpět i Uložit zůstane.
  - **Řádek v Přehledu**: balíček se jmenuje jen „Balíček“ a co v něm je, ukazuje řádek ikon přes celou šířku (4 a „+N“), po úpravě je
    za poznámkou „upraveno 09:30“. Chyba při úpravě stojí v hlavičce místo „Úprava dárku“, protože skládačka s časem nemá na 360 × 640
    volný řádek.
  - **Server** (blok 106): `dev_nest_grant_edit(p_id, p_edits, p_kind, p_payload, p_note, p_wrap, p_when)` jen pro `dev_admins`. Obsah projde
    stejnou kontrolou jako nový dárek, dny v něm se srovnají na den doručení. `p_when`: null = čas zůstává, '' = hned, text = nový čas.
    `edits` hlídá, že dárek mezitím neupravil někdo jiný („Dárek se mezitím změnil. Načti přehled znovu.“), řádek je po dobu úpravy
    zamčený, takže se nepotká s přijetím. Přijatý, odmítnutý a zrušený dárek upravit nejde. Denní limit se nepočítá znovu.
  - Testy: `tests/sql-nest-darek-uprava.test.js` a `tests/e2e-nest-mudrlant.test.js`.
