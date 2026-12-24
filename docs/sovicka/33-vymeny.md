## 33. Výměny mezi hráči: dar kamarádovi (6. 12. 2026, za vypínačem)

Hráč může darovat příteli vejce ze skladu nebo dospělého tvora ze Sovího lesa. Všechno je **za vypínačem** `Nest.TRADE_ON = false`:
serverová část (blok 55 na konci `supabase/schema.sql`) zatím není nasazená. Ve vývojářském režimu jde výměny zapnout na zkoušku
v Nastavení, řádek **Výměny v Hnízdě** (`localStorage` `mudrlant.dev.vymeny`, `app.js` `tradeForced`); bez nasazeného bloku 55
okna jen ohlásí „Výměny zatím na serveru nejsou.“ Logika `nest.js` (oddíl „Výměny mezi hráči“), okna `nest-ui.js` (`openGift`,
`giftsPart` v okně Burza, oddíl 34), položka v Další `nest-profile.js` (`moreItems`, `opts.trade`), volání serveru `social.js` (`nestGift*`), napojení
`app.js` (`deps.trade`). Testy `tests/nest-vymena.test.js`, `tests/e2e-nest-vymena.test.js`.

- **Co jde darovat**: vejce ve skladu a dospělý tvor v Sovím lese (`giftKind`). Mladý tvor a tvor v hnízdě ne (potřebuje péči,
  hnízdo se nepředává); profil řekne proč (položka v Další je šedá s důvodem). Druhy bez obrázků (`ready: false`) ne.
- **Postup u dárce**: profil tvora › Další › **Darovat kamarádovi** › výběr přítele (jen přijatá přátelství z `friends_list`,
  po 4 na stránce, bez posouvání) › potvrzení („Petr dostane Hůhů. U tebe zůstane vzpomínka.“) › Darovat. Vzácný dar
  (`giftSpecial`: legendární, sváteční, super vzácný) má v potvrzení větu proč je vzácný a zaškrtávátko **Opravdu chci
  darovat**; bez něj tlačítko nejde stisknout. Bez přihlášení okno řekne, že výměny jdou jen s účtem.
- **Odebrání až po potvrzení serveru**: `prepareGift` jen připraví klíč a náhled, nic nemění. Teprve úspěšné `nest_gift_send`
  zavolá `giftOut`: tvor se stane vzpomínkou (`w: 'memory'`, `end: 'gift'`, `gk` = klíč daru, `kd` = komu), ve Vzpomínkách
  „Darováno: Petr“, v Albu sbírky zůstane. Chyba serveru (limit, ne přítel, výpadek) se ukáže v okně a tvor zůstane. Byl-li tvor
  parťákem nebo strážcem, role se uvolní.
- **Schránka Dárky** (okno Burza › Kamarádi › Dárky, oddíl 34; dřív samostatná dlaždice ve Víc): dárky na cestě ke mně (Přijmout / Odmítnout) a moje dary, které nikdo
  nepřijal (odmítnuté nebo po 30 dnech nevyzvednuté: Vzít zpět), po 20 na stránce (seznam se posouvá, oddíl 34). Přijetí: nejdřív `nest_gift_claim` na serveru,
  pak `giftIn`; vejce jde do skladu (i nad limit, nevychladne), dospělý do Sovího lesa. Tvor si nese `dr` (den, kdy přišel)
  a `od` (od koho). Odmítnutý dárek se vrátí dárci do jeho schránky, ten si ho vezme zpět (`giftBack`, vzpomínka ožije).
- **Proti zneužití** (hlídá server, aplikace to jen předem řekne):
  - jen přátelům (přijaté přátelství, ne blokovanému; blok přátelství zruší a dárky od blokovaného se ve schránce neukážou). Dárek, který je
    už na cestě, jde přijmout i po zrušení přátelství, to je záměr (oddíl [108](108-dva-ucty-a-do-hnizda.md));
  - nejvýš **3 dary denně** (pražský den, `GIFT_DAY_MAX`), u příjemce nejvýš 20 nevyzvednutých dárků;
  - tvora z dárku **30 dní nejde darovat dál** (`GIFT_REGIFT_DAYS`, v aplikaci podle `c.dr`, na serveru podle přijatých darů
    i podle `dr` v Hnízdě v účtu), tentýž tvor nemůže být na cestě dvakrát;
  - obsah dárku bere server z Hnízda uloženého v účtu (`bonus_progress.data.hnizdo.c[id]`, blok 52), ne od aplikace: podvržený
    tvor, barva nebo moudrost neprojde. Tvor, který ještě není v účtu, se nepošle („Zkus to za chvíli.“);
  - vzácné dary s potvrzením zaškrtnutím (viz výše).
- **Idempotentní klíče, nic se nezdvojí**:
  - klíč daru `giftKey` = `<id tvora>-<otisk semínka, id, dne, kdy tvor přišel, a posledního návratu>`: stejný na všech zařízeních (semínko se slučuje),
    server má `unique (from_id, gift_key)`. Druhé zařízení, které chce tentýž tvor darovat (i jinému příteli), dostane zpět
    původní dar (`dup`) a tvora odebere s ním. Tvor, který se vrátil, má nový klíč, i když jde darovat týž den
    (oddíl [104](104-kontrola-vymen.md));
  - přijetí má pevný klíč odměny `vym|<id dárku>` (prázdná odměna v `g`), vzetí zpět `vymz|<id dárku>`: podruhé nic nepřidají;
  - id přijatého tvora je původní id (volné, nebo vlastní darovaná vzpomínka na téhož tvora, která se tím vrací), jinak odvozené z id
    dárku (`incomingId`, `sameOne`), takže dvě zařízení dají tvorovi stejné id a sloučení ho spojí;
  - sloučení (`mergeCreature`): darovaný tvor (`end: 'gift'`) zůstane darovaný, i když druhé zařízení s ním mezitím pohnulo
    (novější `at`). Ožije jen tvor, který se podle času serveru `tk` vrátil později (`mergePresun`, oddíl [104](104-kontrola-vymen.md));
  - ztracená odpověď: schránka při každém otevření a při vstupu do Hnízda srovná stav se serverem (`reconcileGifts`): moje odeslané
    dary (`out`) tvora odeberou i na zařízení, kde se o daru neví; přijaté (`got`, 60 dní a všechny nepřevzaté) se doplní, když přijetí prošlo, ale odpověď ne;
    vzaté zpět (`back` se stavem `returned`) se obnoví.
- **Data v zařízení** (nová nepovinná pole tvora, verze stavu se nemění): `dr`, `od`, `gk`, `kd`; konec `end: 'gift'`.
  Darované vejce (`dr`) ve skladu nevychladne. Dárek obsahuje celého tvora (jméno, barvu, karty, schopnosti, moudrost, objevy),
  bez péče, nemocí, místa a údajů o darech; dospělému se dny růstu sečtou do `gn`.
- **Jméno jde s tvorem (8. 12. 2026, SQL blok 68)**: přání správce „Chci, aby se jméno právě přenášelo i od jiného majitele.“
  Dárek kamarádovi i výměna nesou jméno (`name`, `nameAt`) a rodné jméno (`rn`); rozpracované přejmenování (`nz`, `{ n, d }`)
  zůstane starému majiteli (server ho z přenášeného tvora odstraní, aplikace ho při příjmu zahodí, `giftCreature`). Server jméno
  ověří (`nest_carry_name`: nejvýš 16 znaků, bez `<>&"`\{}` a řídicích znaků, jinak prázdné), vejce jméno nemá
  (`nest_carry_creature`); hlídají to triggery na `nest_gifts` a `nest_trades` (nové a změněné řádky, už uložené dárky se nemění).
  Starší dárek bez jména funguje jako dřív: tvor dostane jméno od nového majitele. Burza stejně (oddíl [34](34-burza.md)).
- **SQL** (blok 55, `if not exists` / `or replace`, jde spustit opakovaně): tabulka `nest_gifts` (`id`, `from_id`, `to_id`,
  `gift_key`, `creature_id`, `kind` egg | tvor, `payload` do 16 kB, `status` sent | claimed | declined | returned, `created_at`,
  `done_at`; RLS: čte jen dárce a příjemce, zapisují jen funkce). Funkce (security definer, jen `authenticated`):
  `nest_gift_send(p_to, p_key, p_creature)`, `nest_gift_inbox()` (in, got, out, back, today, limit), `nest_gift_claim(p_id)`
  (příjemce přijme, dárce vezme zpět; řádek se zamkne, takže obojí naráz nejde), `nest_gift_decline(p_id)`. Stav `expired`
  počítá `nest_gift_json` (na cestě déle než 30 dní). **Před zapnutím**: spustit blok 55, zvýšit `schema_version()` na 55 spolu
  s `REQUIRED_SCHEMA` v `app.js`, přidat dary do `export_my_data` a přepnout `TRADE_ON` na `true`.
- **Otevřené otázky pro majitele**: limity (3 dary denně, 30 dní zákaz dalšího darování, 30 dní na vyzvednutí, 20 dárků ve
  schránce) a zda smí darovat i mladší tvor.

### 33b. Výměna dvou tvorů (rozhodnutí majitele 6. 12. 2026, za stejným vypínačem)

Tvor za tvora (nebo vejce) mezi dvěma přáteli, stejný vypínač `Nest.TRADE_ON` i vývojářský přepínač `mudrlant.dev.vymeny`.
Logika `nest.js` (oddíl „Výměna dvou tvorů“), okna `nest-ui.js` (`openTrade`, `tradesPart` v okně Burza, oddíl 34), položka v Další `nest-profile.js`
(`moreItems`, id `trade`), volání serveru `social.js` (`nestTrade*`), napojení `app.js` (`deps.trade.items/offer/trades/accept/close`),
SQL blok 56 na konci `supabase/schema.sql`. Testy `tests/nest-vymena.test.js` a `tests/e2e-nest-vymena.test.js`.

- **Postup u A (nabízí)**: profil tvora › Další › **Vyměnit s kamarádem** › výběr přítele (jen přijatá přátelství, po 4) ›
  **Co chceš za to?**: tvorové přítele po 4 na stránce (mřížka 2 × 2) ze serverové kopie jeho Hnízda (`nest_trade_items` čte
  `bonus_progress.data.hnizdo.c` přítele stejně jako dar čte Hnízdo dárce), nebo **Ať vybere kamarád** › potvrzení Dáš ⇄ Dostaneš
  („Pro: Petr. Než odpoví, nejdéle 7 dní, bude Hůhů v úschově.“) › **Nabídnout**. Vzácný tvor (legendární, sváteční, super) má
  zaškrtávátko **Opravdu chci vyměnit**.
- **Úschova**: teprve úspěšné `nest_trade_offer` zavolá `tradeOut`: tvor se stane vzpomínkou `end: 'trade'` s klíčem nabídky
  (`gk`) a jménem přítele (`kd`), ve Vzpomínkách „Výměna: Petr“. Nejde ho tak mezitím darovat, vystavit na burze ani nabídnout podruhé. Chyba
  serveru tvora nechá.
- **Výměny** (okno Burza › Kamarádi › Výměny, oddíl 34; dřív samostatné okno z dlaždice ve Víc): nabídky pro mě
  („Od: Petr“, „Chce: Sýkorka“ s obrázkem, nebo „Vybereš, co dáš“; **Odmítnout** / **Vyměnit**) a moje čekající nabídky („Pro: Eva ·
  čeká na odpověď“, **Zrušit nabídku**), po 20 na stránce (seznam se posouvá, oddíl 34). Vyměnit: když A chce konkrétního tvora, rovnou potvrzení; jinak výběr
  vlastního vejce ze skladu nebo dospělého z lesa (`Nest.tradeable`, po 4) a potvrzení. Po přijetí `tradeOut` (můj tvor) a `tradeIn`
  (tvor od přítele do lesa či do skladu, `dr` a `od` jako u daru).
- **Server, jedna atomická funkce** `nest_trade_accept(p_id, p_key, p_creature)`: řádek výměny `for update`, zámek hráče
  (`pg_advisory_xact_lock`), kontrola stavu, platnosti (7 dní), přátelství, přání A (`want_id`), tvora B z jeho Hnízda v účtu, a obě
  strany zapíše naráz (`status = 'accepted'`, `back_key`, `back_creature`, `back_payload`). Unikátní `(to_id, back_key)` a kontrola
  „odešel dřív, než se Hnízdo uložilo“ (`created_at`/`done_at` > `bonus_progress.updated_at`) brání dát jednoho tvora do dvou výměn.
- **Idempotentní klíče**: klíč nabídky `tradeKey` = `<id>-t<otisk semínka, id, dne příchodu a posledního návratu>` (jiný než u daru,
  stejný na všech zařízeních), server `unique (from_id, offer_key)`; tvor, který přijde z výměny, pevný klíč odměny
  **`vymt|<id výměny>`**; návrat nevyřízené nabídky **`vymtz|<id výměny>`**. Id přijatého tvora jako u daru (`incomingId`), jen
  vlastní vzpomínka z téže výměny se nepřepíše (kolize id obou tvorů).
- **Srovnání** při každém otevření okna a při vstupu do Hnízda (`reconcileTrades`): moje nabídky `out` (offered/accepted: tvor do úschovy i na zařízení,
  které o nabídce neví; accepted: tvor od přítele; declined/cancelled/expired: návrat `tradeBack`, tvor dostane `tz` = den návratu)
  a přijaté `acc` (můj tvor pryč, tvor od A u mě). Sloučení zařízení (`mergeCreature`): konce `gift`, `trade`, `sold` a `burza` jsou trvalé
  (`GONE_ENDS`), ožije jen tvor, který podle času serveru `tk` znovu přišel nebo se vrátil později (oddíl [104](104-kontrola-vymen.md)).
  Vrácení daru (`giftBack`) taky zapíše `tz` a `tk`, takže vrácený dar po sloučení se starou vzpomínkou zůstane doma.
- **Pravidla jako u daru**: jen přátelé, vejce ze skladu nebo dospělý z lesa, 30 dní od příchodu (dárek či výměna) nejde vyměnit,
  vzácné s potvrzením. Navíc: **3 nabídky denně** (`TRADE_DAY_MAX`, počítá se zvlášť od darů), najednou nejvýš **5 otevřených
  nabídek**, u příjemce nejvýš 20, nabídka platí **7 dní** (`TRADE_EXPIRE_DAYS`, pak se tvor vrátí).
- **SQL blok 56** (nenasazený, `if not exists` / `or replace`): tabulka `nest_trades` (`offer_key`, `creature_id`, `kind`, `payload`,
  `want_id`, `status` offered | accepted | declined | cancelled, `back_*`, RLS: čtou jen oba hráči, píší jen funkce); funkce
  (security definer, jen `authenticated`): `nest_trade_items(p_friend)`, `nest_trade_offer(p_to, p_key, p_creature, p_want)`,
  `nest_trade_accept(p_id, p_key, p_creature)`, `nest_trade_close(p_id)` (příjemce odmítne, nabízející zruší), `nest_trade_inbox()`
  (in, out, acc, today, open, limit); pomocné `nest_trade_item`, `nest_trade_friends`, `nest_trade_json` klient volat nemůže.
  Blok je vyzkoušený na PostgreSQL 16 s náhradními tabulkami (nabídka, dvakrát stejný klíč, mladý tvor, cizí hráč, přání, přijetí
  jiným tvorem, opakované přijetí, jeden tvor do dvou výměn, odmítnutí). **Před zapnutím**: spustit bloky 55 a 56, `schema_version()`
  na 56 spolu s `REQUIRED_SCHEMA`, přidat dary i výměny do `export_my_data`, `TRADE_ON = true`.

#### Výměna karet (6. 12. 2026, za stejným vypínačem)

Karta za kartu mezi dvěma přáteli. Karta je buď karta ze **Sbírky karet** (`state.sb`, oddíl 32), nebo **jeden styl karty tvora**
(`c.kr`, oddíl 24). Odkaz na kartu (`CARD_REF`): `sb:<klíč ve sbírce>` nebo `kr:<id tvora>:<styl>`. Logika `nest.js` (oddíl „Výměna
karet“), okna `nest-ui.js` (`openCardTrade`, řádky karet v `tradesPart`), volání serveru `social.js` (`nestCard*`), napojení `app.js`
(`deps.trade.cardItems/cardOffer/cardTrades/cardAccept/cardClose`), SQL blok **59** na konci `supabase/schema.sql`. Testy
`tests/nest-vymena-karet.test.js`, `tests/sql-nest-karty.test.js` a `tests/e2e-nest-vymena-karet.test.js`. Dárky, Výměny i Burza
jsou od 6. 12. 2026 jedno celoobrazovkové okno Burza (oddíl 34, „Jedno okno Burza“).

- **Odkud**: Album › Sbírka karet › karta ve zvětšení › **Vyměnit kartu**, nebo karta tvora › Styly karty › **Vyměnit kartu** ›
  která karta (styly tvora, které jde vyměnit, po 4). Pak výběr přítele (jen přijatá přátelství) › **Co chceš za to?** (karty
  přítele po 4, server je čte z jeho Hnízda v účtu: `nest_card_items`) nebo **Ať vybere kamarád** › potvrzení Dáš ⇄ Dostaneš ›
  **Nabídnout**. Legendární a vzácnější karta (`cardSpecial` = `rare`) i luxusní (`luxus`) má zaškrtávátko **Opravdu chci vyměnit**.
- **Výměny** (Burza › Kamarádi › Výměny): tvorové i karty v jednom seznamu (nejdřív nabídky pro mě, pak moje), karta má ikonu karet, tvor ikonu ptáka.
  U karty „Chce: Hůhů: Akvarel“ s malou kartou, nebo „Vybereš, kterou kartu dáš“ (výběr ze Sbírky karet i stylů tvorů, po 4).
  Přijetí: potvrzení, server zapíše obě strany naráz (`nest_card_accept`), pak `tradeCardOut` (moje karta odejde) a `cardIn`.
- **Přijatá karta jde vždy do Sbírky karet** pod klíčem `vymk|<id výměny>#0` s původem **„Z výměny“** (`z: 1`, `od` = přezdívka,
  `o` = póza), pevná odměna `vymk|<id>`, takže ji druhé zařízení nepřidá podruhé. Dál vyměnit ji jde až po 30 dnech.
- **Tvor si nechá aspoň jednu kartu**: poslední styl vyměnit nejde (klient i server). Když odejde nasazená karta, nasadí se
  nejvzácnější zbylá (`fixWorn`).
- **Úschova** až po potvrzení serveru (`tradeCardOut`; po sloučení s burzou se funkce výměny karet, které se jmenovaly stejně jako
  funkce burzy, jmenují `tradeCardOut`, `tradeCardKey`, `tradeCardCheck`, `tradeCardSpecial`): styl tvora dostane záznam v `kr.g` (`{ k: klíč, s, d }`, styl je skrytý, dokud
  ho nepřebije novější los nebo leštění), karta ze sbírky záznam v `state.kx` (záznam ve `sb` zůstane, ať ho `fillCollection`
  nevzkřísí, jen se nezobrazuje). Odmítnutí, zrušení a vypršení (7 dní) kartu vrátí (`cardBack`, odměna `vymkz|<id>`, záznam
  `b: 1`); při sloučení zařízení návrat vyhrává. Karta dávaná při přijetí má `a: 1` a do denního limitu se nepočítá.
- **Klíče**: klíč nabídky `tradeCardKey` je stejný na všech zařízeních a po návratu karty se změní; server `unique (from_id, offer_key)`
  a `unique (to_id, back_key)`. Srovnání se serverem při každém otevření Výměn (`reconcileCardTrades`).
- **Limity**: 3 nabídky karet denně (`CARD_TRADE_DAY_MAX`, zvlášť od tvorů), najednou nejvýš 5 otevřených, u příjemce nejvýš 20,
  platnost 7 dní.
- **SQL blok 59** (nenasazený, `if not exists` / `or replace`, jde spustit opakovaně): tabulka `nest_card_trades` (`offer_key`,
  `card`, `payload`, `want`, `status` offered | accepted | declined | cancelled, `back_*`; RLS: čtou jen oba hráči). Funkce pro
  `authenticated`: `nest_card_items(p_friend)`, `nest_card_offer(p_to, p_key, p_card, p_want)`, `nest_card_accept(p_id, p_key, p_card)`,
  `nest_card_close(p_id)`, `nest_card_inbox()`. Pomocná `nest_card_item` ověří kartu v Hnízdě v účtu (úschova `kx` a `kr.g`, poslední
  karta tvora, vzpomínka, 30 dní u karty z výměny, otevřená nabídka téže karty, „odešla dřív, než se Hnízdo uložilo“). Vyzkoušeno
  jen na místním PostgreSQL 16. **Před zapnutím**: spustit blok 59 (po 55 až 58), zvýšit `schema_version()` spolu
  s `REQUIRED_SCHEMA`, přidat výměny karet do `export_my_data`.
- **Výměna a burza karet se navzájem vylučují** (po sloučení s Burzou v2, oddíl 34). Klient: úschovy se navzájem vidí
  (`sbInTrade` = `state.kx`, `sbOnMarket` = `state.sbb`, `sbHidden` = kterákoli z nich; `styleInTrade` = `kr.g`, `styleOnMarket` =
  `kr.b`, styl v úschově navíc není v `kr.s`), takže karta na burze se nenabídne k výměně („Tahle karta je na burze. Vyměnit ji jde
  až po stažení z burzy.“) a karta ve výměně se nenabídne na burzu („Tahle karta je ve výměně s kamarádem. Na burzu ji teď dát
  nejde.“). Klíče karet sbírky jsou společné (`SB_KEY`, `CARD_REF`, klíč alba): karta koupená na burze (`burza|<id>`) jde vyměnit
  a karta z výměny (`vymk|<id>#0`) prodat. Server: `nest_card_item` (blok 59) odmítne kartu v živé či prodané nabídce `nest_market`
  i kartu tvora, který je na burze, a úschovu `sbb` z Hnízda v účtu; `nest_market_card` (blok 58) volá `nest_card_busy` (blok 59:
  otevřená nabídka v `nest_card_trades`, vyměněná karta, úschova `kx`/`kr.g`; vnořené `if` s `to_regprocedure`, ať blok 58 jde
  spustit i bez bloku 59). Výměna karet bere stejný zámek hráče jako dary, výměny tvorů a burza (`nest_trade:<hráč>`), takže souběh
  nabídky na burzu a do výměny téže karty projde jen jednou. Test `tests/sql-nest-karty.test.js` (poslední krok)
  a `tests/nest-vymena-karet.test.js`.
