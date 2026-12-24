## 34. Burza: prodej tvorů jiným hráčům (6. 12. 2026, za vypínačem výměn)

Přání hráče: „Chtěl jsem, aby se dali tvorové prodat, ale jen ostatním hráčům za různé věci, co si hráč nakliká, taková burza.“
Rozhodnutí majitele: **prodej hře se ruší** (Prodat v Další i v Tržnici › Sklad zmizelo, ve skladu je zase **Předat do dobrých
rukou** jako dřív) a místo něj je **burza mezi hráči**. Stejný vypínač jako dary a výměny (`Nest.TRADE_ON`, vývojářský přepínač
„Výměny v Hnízdě“). Logika `nest.js` (oddíl „Burza“), okna `nest-ui.js` (`openBurza`, `openSell`) a `nest-burza-ui.js` (vzhled okna Burza), položka v Další `nest-profile.js`
(id `market`), volání serveru `social.js` (`nestMarket*`), napojení `app.js` (`deps.trade.marketList/marketMine/marketOffer/marketBuy/
marketCancel/marketBid/marketHistory`), SQL bloky 57 a 58 na konci `supabase/schema.sql`. Testy `tests/nest-burza.test.js`,
`tests/e2e-nest-burza.test.js`, `tests/nest-burza-ui.test.js`, `tests/e2e-nest-burza-okno.test.js` a `tests/sql-nest-burza.test.js`.

- **Zpětná kompatibilita prodeje hře**: kdo už prodal, má vzpomínku `end: 'sold'` („Prodáno“) a odměnu pod klíčem `prodat|<id>`;
  obojí dál projde `parse` i sloučením, nic se nevrací ani neodebírá. Konec `sold` se nově používá i pro prodej na burze (s `kd` =
  přezdívka kupujícího, „Prodáno: Petr“).
- **Vystavení**: profil tvora › Další › **Nabídnout na burze**, nebo Burza › Moje › **Vystavit vejce, tvora nebo kartu** (výběr vejce ze skladu
  nebo dospělého ze Sovího lesa, po 4). Okno **Za kolik?**: peříčka krokovačem po 10 (0 až 1000), k tomu nejvýš 3 druhy věcí ze
  zásoby (větvičky, mech, vlna po 5 do 50; lékárnička, zlatý pamlsek, vitamíny, teplý kámen, babička sova po 1 do 5). Cena nesmí
  být prázdná. Návrh: běžné 40, vzácné 120, super 250, sváteční 300, legendární 400 peříček, dospělý o 60 víc. Pak **Vystavit?**
  („bude na burze pro všechny hráče, nejdéle 14 dní; mezitím je v úschově“; od bloku 68 jde tvor i se jménem), vzácný tvor (super,
  sváteční, legendární) se zaškrtávátkem **Opravdu chci prodat**.
- **Úschova**: teprve úspěšné `nest_market_offer` zavolá `marketOut`: vzpomínka `end: 'burza'` („Na burze“), `gk` = klíč nabídky,
  `mk` = den vystavení. Takový tvor nejde darovat, vyměnit ani vystavit podruhé (i na serveru). Chyba serveru tvora nechá.
- **Okno Burza** (Víc › Burza; podrobně „Jedno okno Burza“ níže): záložka **Nabídky** (ostatní hráči, po 20 na stránce, druh
  Vše / Vejce / Tvorové / Karty / Balíčky a u vajec, tvorů a karet Vzácnost; obrázek, druh nebo název vejce, vzácnost, „Prodává:
  přezdívka“, cena, **Koupit**) a **Moje** (moje otevřené a nedávné nabídky, **Stáhnout z burzy**, **Vystavit vejce, tvora nebo
  kartu**). Koupit otevře potvrzení s cenou („Zbude ti
  80 peříček“); na co hráč nemá, napíše „Chybí: 700 peříček, Lékárnička 2×“ a tlačítko je vypnuté.
- **Platba bezpečně**: server je jediný rozhodčí. `nest_market_buy` zamkne kupujícího (`pg_advisory_xact_lock`) i řádek nabídky
  (`for update`), spočte peněženku kupujícího z `bonus_progress.data.hnizdo` (stejný vzorec jako `Nest.balance`: base + odměny `g`
  + vývojářské `dev` − kroky staveb `bd` (poloviční klíč `místo|ka` jen bez hranice `místo|k`, blok 71) − zaplacené nákupy `bz`) **minus nákupy, které ještě nejsou v `bz`** (takže zastaralý snímek,
  starý klient ani smazané `bz` nedovolí zaplatit dvakrát), ověří denní limit, že nejde o vlastní nabídku ani blokovaného hráče,
  a zapíše `status = 'sold'`, `buyer_id`, `done_at`. Teprve po odpovědi serveru klient zapíše platbu `state.bz[<id nabídky>] = { d, f, i }`
  (odečte se v `balance`) a tvora pod klíčem `burzak|<id>` (do lesa nebo do skladu, od bloku 68 se jménem od prodávajícího, `od` = prodávající, `dr` = dnes).
  Dvojí koupě: druhý kupující dostane „Tohle už koupil někdo jiný.“, opakovaná koupě téhož kupujícího vrátí stejný řádek (bez druhé
  platby). Koupě a stažení naráz: zámek řádku, vyhraje první.
- **Prodávající dostane zaplaceno** při otevření Burzy (`reconcileMarket` z `nest_market_mine`): prodaná nabídka = odměna pod klíčem
  `burza|<id nabídky>` (peříčka a věci z ceny) a vzpomínka „Prodáno: přezdívka“; stažená nebo prošlá (14 dní) = návrat tvora pod
  klíčem `burzaz|<id>` s `tz`; otevřená = úschova i na zařízení, které o nabídce neví. U kupujícího se z `bought` doplní tvor a `bz`,
  když koupě prošla, ale odpověď ne. Klíč nabídky `<id>-b<otisk semínka, id, dne příchodu a posledního návratu>` (oddíl [104](104-kontrola-vymen.md)), server
  `unique (seller_id, offer_key)`, takže opakované odeslání nic nezdvojí.
- **Pravidla**: jen přihlášení, vejce ze skladu nebo dospělý z lesa, 30 dní od příchodu (dar, výměna, nákup) nejde dál prodat,
  **3 nové nabídky denně** (`MARKET_DAY_MAX`), najednou nejvýš **5 otevřených** (`MARKET_OPEN_MAX`), nejvýš **5 nákupů denně**
  (`MARKET_BUY_DAY_MAX`), nabídka platí **14 dní** (`MARKET_EXPIRE_DAYS`), vlastní nabídku koupit nejde.
- **Data v zařízení** (verze stavu se nemění): pole tvora `mk`, konec `burza` (v `GONE_ENDS` spolu s `gift`, `trade`, `sold`),
  `state.bz` (sloučení = sjednocení podle id). Dárek, výměna i burza posílají tvora bez `tz`, `tk` a `mk` (a od bloku 68 bez `nz`); jméno jde s tvorem všude (do bloku 68 ho burza mazala).
- **SQL blok 57** (nenasazený, `if not exists` / `or replace`, jde spustit opakovaně): tabulka `nest_market` (`seller_id`, `buyer_id`,
  `offer_key`, `creature_id`, `kind`, `cls`, `payload`, `price`, `price_f`, `status` open | sold | cancelled, `created_at`, `done_at`;
  RLS: čte jen prodávající a kupující, zapisují jen funkce). Funkce pro `authenticated`: `nest_market_offer(p_key, p_creature, p_price,
  p_cls)`, `nest_market_buy(p_id)`, `nest_market_cancel(p_id)`, `nest_market_list(p_cls, p_page)` (bez vlastních, blokovaných
  a prošlých), `nest_market_mine()` (mine, bought za 60 dní, today, open, buys). Pomocné `nest_market_num/obj/price/wallet/busy/json`
  klient volat nemůže. Blok 57 znovu definuje `nest_trade_item` a `nest_gift_send` (tvor na burze nejde darovat ani vyměnit, dar
  sdílí zámek s výměnou). Vyzkoušeno jen na místním PostgreSQL 16 (peněženka, cena, dvakrát stejný klíč, mladý tvor, dar mladší
  30 dní, vlastní nákup, málo peříček, dvojí koupě, souběh dvou kupujících, souběh koupě a stažení, limit 3 denně, prošlá nabídka,
  blokovaný prodávající, RLS).
- **Burza v2 (6. 12. 2026, SQL blok 58)**: nahrazuje meze a pravidla výše tam, kde se liší.
  - **Cena bez horního limitu**: jen technická mez 1 000 000 peříček (`MARKET_F_MAX`) a 9999 kusů věci (`MARKET_N_MAX`), nejvýš
    3 druhy věcí (od 7. 12. 2026 kterýkoli předmět a nejvýš 6 druhů, viz Cena z jakýchkoli předmětů níž). V okně **Za kolik?** krokovač peříček s volbou kroku **po 10 / po 100 / po 1000** (`MARKET_F_STEPS`) a pole, do
    kterého jde číslo napsat.
  - **Každý tvor**: vejce (sklad i hnízdo), dospělý z lesa i **mladý tvor** z hnízda, krmítka nebo od babičky (`Nest.marketable`,
    druh `mlady`). Prodávajícímu se místo uvolní hned po vystavení (úschova). Mladý tvor si nese péči a stav (`done`, `sick`,
    `cured`, růst) a u kupujícího přijde do volného hnízda (Vánoční tvor do krmítka, `Nest.arrive`); bez volného místa koupit ani
    přihodit nejde („Mladý tvor potřebuje volné hnízdo. Teď jsou všechna obsazená.“), klient (`Nest.canBuy`, `Nest.canBid`)
    i server (`nest_market_house` z uloženého Hnízda kupujícího + nepřevzaté koupě mladých + dražby mladých, ve kterých vede).
    Když místo mezitím zmizí na jiném zařízení, tvor počká u babičky.
  - **Karty**: prodej tvora = se všemi jeho kartami. Navíc jde prodat **jednu kartu tvora** (styl z `kr.s`) nebo **kartu ze Sbírky
    karet** (`state.sb`). Tvor si musí nechat aspoň jednu kartu; prodaná nasazená karta → nasadí se nejvzácnější zbylá. Karta na burze
    je v úschově (`kr.b` u tvora, `state.sbb` u sbírky; záznam `{ k, d, sd, z | p }`, sloučení podle klíče), není vidět a vrátí se po
    stažení nebo propadnutí. Tvor s kartou na burze nejde prodat, darovat ani vyměnit. Luxusní a karty od Vzácné výš se potvrzují
    zaškrtnutím. Kupující dostane kartu do Sbírky karet pod klíčem `burza|<id nabídky>` s původem **„Z burzy“** (karta i album).
  - **Skutečná karta v Burze** (přání hráče 7. 12. 2026, `nest-burza-karta-ui.js`): karta na prodej má v Nabídkách, Moje, Přihodit
    a Historii zmenšenou hotovou kartu (stejná data jako ve Sbírce karet: `Nest.sbCardData` pod klíčem `burza|<id nabídky>`, takže
    styl, barva, póza i sériové číslo sedí s tím, co hráč koupí), v kroku **Koupit?** velkou s větou „Klepnutím kartu zvětšíš
    a otočíš.“ Klepnutí kartu zvětší ve stejném okně jako vyjmutou kartu v albu (`Binder.zoomHtml`, otáčení `Tilt.zoom`, živé
    vrstvy nejvzácnějších stylů); Zavřít nebo Escape vrátí Burzu. Karty na burze mají vodoznak **Na prodej**: šikmý průsvitný
    pruh přes obrázek tvora (jméno nahoře a údaje dole zůstanou vidět), jen vrstva CSS nad lícem (`.hn-kn-mark`), do obrázku
    karty se nekreslí, takže koupená karta ve Sbírce karet ho nemá. Malé karty se kreslí líně (až k nim seznam dojede, jedna po
    druhé v nečinnosti), zmenšené obrázky drží mezipaměť po dobu běhu aplikace; do nakreslení zástupce s tvorem. Stejnou kartu
    bez vodoznaku mají dárky s kartou (Kamarádi › Dárky, Historie › Kamarádi), výměny karet (řádek, potvrzení Dáš ⇄ Dostaneš)
    a výběr vlastní karty k výměně či na burzu (uvnitř tlačítka výběru jen obrázek bez zvětšení).
  - **Dražba**: v potvrzení **Pevná cena / Dražba**, délka **1, 3 nebo 7 dní**, vyvolávací cena (peříčka aspoň 10 a volitelně
    věci). Příhozy jen v peříčkách: aspoň vyvolávací cena, pak aspoň o 5 % a nejméně o 10 nad nejvyšší (`Nest.minBid`). Příhoz drží
    peříčka (server je odečte v `nest_market_wallet`, klient v `state.bh`, snímek ze serveru), přehození je hned uvolní. Do vlastní
    dražby přihodit nejde, vedoucí znovu nepřihazuje, příhoz v posledních 5 minutách posune konec na 5 minut od příhozu (nejvýš
    o 24 hodin po původním konci). Vítěz = nejvyšší příhoz, zaplatí příhoz + věci z vyvolávací ceny; dražba bez příhozu se vrátí;
    dražbu s příhozem stáhnout nejde. Denní limit 5 koupí platí jen pro pevnou cenu.
  - **Vyhodnocení bez cronu**: `nest_market_settle()` volá každá funkce burzy (`for update skip locked`, nejvýš 200 naráz); příhoz
    kontroluje konec až pod zámkem řádku (`clock_timestamp`), takže po konci neprojde a dražbu, kterou právě drží příhoz, vyhodnotí
    až další čtení.
  - **Peníze hned po otevření Hnízda nebo Sovího lesa** (`entryMarketSync`, nejvýš jednou za minutu, toast „Burza: prodáno 1. Vše je v Hnízdě.“)
    a **bez časového limitu**: `nest_market_mine` vrací vše, co uložené Hnízdo ještě nepřevzalo (klíče `burza|`, `burzaz|`,
    `burzak|` a `bz`), plus posledních 60 dní; nic dvakrát ani po sloučení (pevné klíče). Dary a výměny s kamarády se při vstupu srovnají
    taky, nejvýš jednou za 10 minut (oddíl [104](104-kontrola-vymen.md)).
  - **Historie**: v okně Burza záložka **Historie** (prodáno, koupeno, vyhraná a prohraná dražba, vráceno; datum, tvor či karta,
    cena; po 4) ze serveru (`nest_market_history`), bez spojení z Hnízda (`Nest.marketHistoryLocal`).
  - **SQL blok 58** (nenasazený, opakovaně spustitelný i nad blokem 57): sloupce `mode`, `ends_at`, `ends_first`, `bid_f`, `bidder_id`,
    `bids`, `card`, druhy `mlady` a `karta`, stav `expired`, tabulka `nest_market_bids` (RLS: vlastní příhozy). Funkce pro hráče:
    `nest_market_offer(p_key, p_kind, p_creature, p_card, p_price, p_cls, p_mode, p_days)` (stará čtyřparametrová se zruší),
    `nest_market_buy`, `nest_market_bid(p_id, p_amount)`, `nest_market_cancel`, `nest_market_list`, `nest_market_mine` (+ `bids`),
    `nest_market_history(p_page)`. Pomocné (`live`, `price`, `settle`, `wallet`, `house`, `busy`, `item`, `card`, `json`) klient
    volat nemůže. Constraint `nest_market_shape` v bloku 57 je `not valid`, aby šel blok 57 spustit znovu i po bloku 58. Vyzkoušeno
    na místním PostgreSQL 16 (`tests/sql-nest-burza.test.js`: celé schéma dvakrát, meze ceny, mladý tvor a volné hnízdo, karty,
    dražba, krok, blokovaná peříčka, anti-sniping, konec bez cronu, souběh dvou koupí, dvou příhozů, příhozů jednoho hráče
    a příhozu s koncem, připsání po 100 dnech, historie, RLS, zakázané pomocné funkce).
- **Jedno okno Burza (přání hráče 6. 12. 2026)**: „Udělej tu burzu jako celé okno a ať je to hezké a přehledné“, ať to vizuálně
  zapadá do Hnízda, a „nebudou tři možnosti dar, výměna a burza, vše to bude schované v jednom okně burzy“. Ve Víc je místo tří dlaždic (Dárky, Výměny, Burza) jedna řada
  **Burza** (jen se zapnutým vypínačem; `data-menu="burza"`). Mění se jen okna a navigace, logika, server a data zůstávají.
  - **Okno přes celou obrazovku** (`hn-burza-panel`, celá výška `100dvh`): nahoře „Burza“ a **peněženka** s peříčky (místo věty
    „Máš X peříček“), pod ní **malovaný pruh lesního tržiště** (`icons/hnizdo/burza-trziste.webp`) s cedulkou, co záložka ukazuje,
    a **čtyři záložky s malovanými ikonami**: **Nabídky** (košík), **Moje** (brašna), **Kamarádi** (dárek se šipkami výměny),
    **Historie** (kniha). Na záložce červený **počet, co čeká**: u Moje přehozené dražby, u Kamarádi nabídky výměn a dárky pro mě.
    Vzhled lesního tržiště z Hnízda (dřevěný pult, pergamenové lístky, nádech mechu dole), světle i tmavě (ořechový pult).
  - **Nabídky**: nabídky ostatních hráčů po 20 (server stránkuje i filtruje, proto dražby nemají vlastní záložku), pod záložkami
    řada **druhů** Vše / Vejce / Tvorové / Karty / Balíčky a pod ní řádek **hledání**, **Vzácnost** (jen u vajec, tvorů a karet)
    a **Jen co si můžu dovolit** (viz „Druh a vzácnost v Nabídkách“ a „Hledání a Jen co si můžu dovolit“ níže). Na rohu obrázku **odznak** kladívka (dražba)
    nebo cenovky (pevná cena), cena v drážce lístku („Příhoz od“ / „Cena“) a **Přihodit** / **Vedeš** / **Koupit**. Dole jen
    „V příhozech máš X peříček“, když nějaké drží příhoz.
  - **Moje**: moje nabídky (Stáhnout z burzy) a dražby, do kterých jsem přihodil (Vedeš, nebo Někdo tě přehodil s Přihodit), dole
    denní limit a **Vystavit vejce, tvora nebo kartu** (od 14. 12. 2026; vejce šlo vystavit i dřív, tlačítko ho jen nejmenovalo).
  - **Kamarádi**: přepínač **Výměny | Dárky** s počty. Výměny = dřívější okno Výměny (tvorové i karty, Vyměnit / Odmítnout /
    Zrušit nabídku), dole **Nabídnout tvora** a **Nabídnout kartu** (od schématu 69 nad nimi **Nabídnout výměnu** a ony se jmenují
    **Jen tvor** a **Jen karta**, oddíl 44); Dárky = dřívější schránka (Přijmout / Odmítnout / Vzít zpět),
    dole **Darovat kamarádovi**. Tlačítka dole otevřou výběr přímo v okně (**Co nabídneš?**, **Kterou kartu nabídneš?**, **Co
    daruješ?**, `Nest.tradeable`, `Nest.cardTradeable`, po 20) a pak dosavadní kroky (přítel, co chci, potvrzení). Po odeslání se
    okno vrátí do Kamarádi › Výměny nebo Dárky. Z profilu tvora (Další) a z Alba se dar a výměny otevírají jako dřív.
  - **Historie**: přepínač **Burza | Kamarádi**. Burza = dosavadní historie burzy (po 20); Kamarádi = dárky a výměny za posledních
    60 dní ze stažených schránek (`nest-burza-ui.js` `friendHistory`: dárek od kamaráda, darováno, dárek na cestě, nepřijatý,
    vrácený; získáno výměnou, výměna odmítnutá, zrušená, vypršela), nejnovější nahoře, po 20. U hotového obchodu (prodáno,
    koupeno, vyhraná dražba, získáno výměnou, dárek, darováno) je přes roh obrázku **pečeť**.
  - **Kroky ve stejném okně**: Koupit?, Přihodit, výběry a potvrzení daru, výměny i vystavení jsou pergamenový list v okně
    (tlačítka dole). Křížek a Escape v kroku vedou o krok zpět (`data-x-back`), v hlavním pohledu okno zavřou.
  - **Načítání**: při otevření se naráz stáhne burza (moje a nabídky, `syncMarket`) a schránky výměn, výměn karet a dárků se
    srovnáním (`reconcileTrades`, `reconcileCardTrades`, `reconcileGifts`), jako dřív při otevření jednotlivých oken. Nabídky a
    Historie › Burza se při přepnutí záložky načtou znovu, ostatní jen překreslí.
  - **Okno se vejde bez posouvání** na 360 × 640 i 390 × 780 světle i tmavě (na nízkém displeji menší pruh a záložky); seznam
    záložky se posouvá uvnitř okna (viz další bod). Obrázky (8, Seedream 5.5) jsou v `docs/OBRAZKY.md` oddíl 68.
- **Seznamy po 20 a posouvání (7. 12. 2026, SQL blok 65)**: přání hráče „Ať se zobrazuje maximum záznamů v burze na obrazovce a ať
  jde spíše scrollovat dolů, než přehazovat stránky. Nebo třeba dvacet záznamů na jednu stránku a až pak přepnout na další.“ Dřív
  byly na stránce 2 nabídky (a pod nimi prázdné místo), v historii 4. Teď mají všechny seznamy okna Burza (Nabídky, Moje,
  Kamarádi › Výměny a Dárky, Historie › Burza a Kamarádi i výběry v krocích: Co daruješ?, Komu darovat?, Co chceš za to? a další)
  až 20 záznamů na stránku (`LIST_PAGE` v `nest-burza-ui.js`) a seznam (`data-burza-scroll`, `.hn-burza-scroll`:
  `overflow-y: auto`, `overscroll-behavior: contain`) se posouvá prstem uvnitř okna; pruh, záložky, filtr i tlačítka dole zůstávají
  na místě, okno samo se neposouvá. Stránkování (na konci seznamu) se ukáže, až je záznamů víc než 20. Obrázky v seznamu mají
  `loading="lazy"`. Po přepnutí záložky, přepínače, filtru či stránky je seznam nahoře; překreslení stejného pohledu (např. po
  Stáhnout z burzy) i návrat z kroku (Koupit?) posun zachová. Velikost stránky Nabídek a Historie › Burza určuje server (`size`):
  blok 65 přepisuje `nest_market_list` (dřív po 2) a `nest_market_history` (dřív po 4) s `size` 20; aplikace bere `size` ze
  serveru, se starší databází proto stránkuje po 2 a 4 bez chyby. Mimo Burzu (dar či výměna z profilu tvora, výměna karty z Alba)
  zůstávají výběry po 4 bez posouvání.
- **Hledání a Jen co si můžu dovolit (7. 12. 2026, SQL blok 66)**: přání hráče „V burze by měl být filtr vyhledávání a možnost
  zatrhnout, zobrazit jen ty které si hráč může dovolit.“
  - **Ovládání**: v Nabídkách jeden řádek pod řadou druhů a nad seznamem: pole **Hledat tvora nebo věc** a zaškrtávátko
    **Jen co si můžu dovolit** (`nest-burza-filtr-ui.js` `rowHtml`). Hledá se 300 ms po posledním písmenu (Enter hned), velká
    písmena a diakritika nevadí, každé slovo zvlášť a kdekoli v názvu (`kremove vzac` najde Krémové vzácné). Najde se: druh tvora
    i karty (krátký i plný název, `pálená`, `kalous`), vejce podle jeho názvu (Šupinaté vejce, Zlatavé běžné; tvor ve vejci se
    neprozradí), předmět v ceně (`větvičky`) a druh nabídky (`vejce`, `karta`, `mladý`). Hledání i zaškrtnutí platí spolu
    s druhem a vzácností; změna vrací na první stránku a seznam začíná nahoře. Prázdný výsledek: „Nic tomu neodpovídá.“ (od
    14. 12. 2026 u vybraného druhu přesněji, viz níže). Filtr zůstane při kroku Koupit? i přepnutí záložek, nové otevření Burzy
    začíná bez hledání a zaškrtnutí (druh a vzácnost si od 14. 12. 2026 pamatuje).
  - **Jen co si můžu dovolit**: pevná cena = hráč má dost peříček i všech předmětů z ceny; dražba = má na nejmenší další příhoz
    (`Nest.minBid`) a věci z vyvolávací ceny; dražba, ve které vede, zůstává. Počítá se ze zůstatku bez blokovaných příhozů
    (`Nest.balance`, stejně jako okno Koupit?). Vlastní nabídky v Nabídkách nejsou (server je neposílá).
  - **Filtruje server** (stránky dávají smysl): `nest_market_find(p_cls, p_page, p_find)` v bloku 66 je `nest_market_list`
    s filtrem a `total` po filtru. Názvy zná jen aplikace, proto text přeloží na seznamy id (`queryOf`, `findOf`): `sp` druhy
    (tvor a mladý tvor podle `payload.c.sp`, karta podle `payload.k.sp`), `eg` vejce (`tvar` u super vajec, `tvar~barva`
    u ostatních), `i` předměty v ceně, `k` druh nabídky, a pro zaškrtávátko `af` zásobu `{ f, i }`. Server bere jen platná id
    (`nest_market_ids`), filtr jen zužuje seznam, koupi a příhoz hlídá dál sám.
  - **Pole se při psaní nepřekresluje**: když už okno ukazuje Nabídky, vymění se jen ostatní části okna (`patchBuy`), pole
    zůstane zaměřené (na telefonu nezmizí klávesnice); platí jen poslední odpověď serveru (`seq`).
  - **Starší databáze** (bez `nest_market_find`, 404): `social.js` vezme `nest_market_list` a aplikace filtruje jen stránku, kterou
    dostala (`filterRows`), dole „Filtr platí jen pro tuto stránku.“ (do 14. 12. 2026 „Hledá se jen na této stránce.“). Starší
    aplikace volá dál `nest_market_list` beze změny.
  - Testy: `tests/nest-burza-filtr.test.js` (normalizace, překlad textu, můžu si dovolit, social.js), `tests/sql-nest-burza-filtr.test.js`
    (server), `tests/e2e-nest-burza-okno.test.js` (okno na 360 × 640 a 390 × 780, pole zůstane zaměřené, první stránka, starší
    databáze).
  - **Balíčky karet od Mudrlanta (blok 67)**: hledání `balíček` najde všechny balíčky karet (druh `pack`), název typu podle barvy
    (`vínový`, `zelený`, `červený`, `modrý`, `zlatý balíček`, od 8. 12. 2026) jen ten typ (`pt`). Řádek nabídky má obal balíčku, štítek Balíček karet a název typu; okna Koupit?
    a Přihodit mají rozbalovací **Šance v balíčku**. Podrobně v [34b](34b-mudrlant.md).
  - **Balíčky věcí od Mudrlanta (blok 68)**: ve Vše a od 14. 12. 2026 v druhu Balíčky, nikdy pod vzácností (ta by prozradila obsah). `balíček` najde i je, `věcí` jen je,
    `překvapení` jen balíčky překvapení (`bs`); balíček bez překvapení najde i jeho obsah, balíček překvapení podle obsahu nikdy.
    Balíček bez překvapení ukazuje přesný obsah (9. 12. 2026): řádek ikon s počty v kartě nabídky, v Koupit?, Přihodit, Moje
    a Historii, klepnutím okno **Obsah balíčku** s úplným seznamem (`nest-balicek-obsah-ui.js`); překvapení obsah nemá.
    Jen co si můžu dovolit beze změny. Koupě a příhoz posílají verzi nabídky (`p_rev`), upravená nabídka = „Nabídka se mezitím
    změnila.“ a Burza se načte znovu. Podrobně v [34b](34b-mudrlant.md).
- **Druh a vzácnost v Nabídkách (14. 12. 2026, SQL blok 70)**: přání hráče „Nejde tam třeba zadat jenom balíčky“ a „Ať je to
  přehledné a logické a hlavně intuitivní.“
  - **Dřív**: pod záložkami řada zkratek Vše · Běžné · Vzác. · Super · Svátek · Leg. · Karty. Míchala vzácnost vajec a tvorů
    s jedním druhem, zkratky byly nesrozumitelné, jen vejce, jen tvory ani jen balíčky vybrat nešlo a Karty ukazovaly i balíčky karet.
  - **Teď**: hlavní řada je **druh** celými slovy s malou ikonou Lucide jako ve Výměně (`nest-burza-filtr-ui.js` `kindsHtml`,
    `data-market-kinds`, vybraný druh je vystouplý lístek s `aria-pressed`): **Vše**, **Vejce** (`egg`), **Tvorové** (`bird`,
    dospělí i mladí), **Karty** (`layers`, jen karty) a **Balíčky** (`package`, balíčky karet i věcí od Mudrlanta). Samotné věci
    se na Burze neprodávají (jsou jen v ceně a v balíčcích), proto druh Věci není.
  - **Vzácnost** jen tam, kde dává smysl: rozbalovací výběr v řádku s hledáním (`rarityHtml`; skutečný `select` leží průhledně
    přes nápis, telefon otevře svůj výběr). Vejce a Tvorové: Všechny vzácnosti, Běžné, Vzácné, Super vzácné, Sváteční,
    Legendární (stejně jako štítek nabídky, server `p_cls`). Karty: vzácnost stylu karty Základní až Luxusní (`Nest.Cards.TIERS`,
    server dostane styly té vzácnosti v `ks`). Vše a Balíčky vzácnost nemají (u balíčků by prozradila obsah). Nápis ukazuje
    vybranou vzácnost celým názvem (dlouhý na dva řádky) a má lístek jako vybraný druh. Přepnutí Vejce a Tvorové vzácnost nechá,
    jiný druh ji zruší.
  - **Řádek pod druhy**: hledání, Vzácnost (je-li) a Jen co si můžu dovolit. U druhu se vzácností má pole krátkou nápovědu
    **Hledat** (na 360 px je užší), jinak **Hledat tvora nebo věc** a **Hledat balíček**. Druh, vzácnost, hledání i zaškrtávátko
    platí spolu. Okno se vejde na 360 × 640 i 390 × 780 světle i tmavě, seznamu ubyly jen 4 px.
  - **Prázdná řada říká, co je vybrané** (`emptyText`): „Teď nikdo neprodává žádná super vzácná vejce.“, „Teď nikdo neprodává
    žádné luxusní karty.“, s hledáním „Hledání nenašlo žádné balíčky.“, jen se zaškrtávátkem „Teď si nemůžeš dovolit žádné
    tvory.“; ve Vše s hledáním nebo zaškrtnutím a s hledáním i zaškrtnutím zároveň krátce „Nic tomu neodpovídá.“, Vše bez filtru
    „Na burze teď nikdo nic neprodává. Zkus to později.“ S jakýmkoli filtrem je pod větou tlačítko **Ukázat všechny nabídky**
    (`data-market-reset`), které zruší druh, vzácnost, hledání i zaškrtnutí.
  - **Burza si pamatuje druh a vzácnost** v tomhle zařízení (`localStorage` `mudrlant.nestBurzaDruh`, jako záložka profilu), takže
    kdo sbírá třeba jen karty nebo balíčky, nemusí je vybírat při každém otevření. Hledání a Jen co si můžu dovolit začínají
    s každým otevřením znovu (zapomenutý text by tiše schovával nabídky). Neplatný či starý záznam znamená Vše (`cleanPick`).
  - **Server (blok 70)**: `nest_market_find` bere navíc `p_find.t` (druhy `egg`, `tvor`, `mlady`, `karta`, `pack`, `balicek`,
    nejvýš 6) a `p_find.ks` (styly karet, nejvýš 200, jen druh `karta`), obojí platí zároveň s ostatním filtrem; jiný typ než pole
    filtr nezapne. Odpověď má navíc `"t": true`. Bez `t` a `ks` se chová jako dřív (blok 68). `schema_version()` je 70 (spolu
    s `REQUIRED_SCHEMA` v `app.js`), změny jsou i v `supabase/aktualizace-69-na-70.sql`.
  - **Starší databáze**: bez `"t": true` v odpovědi (schéma 66 až 69) nebo bez `nest_market_find` filtruje druh a vzácnost karty
    aplikace na stránce, kterou dostala (`filterRows`, `kindFits`); vzácnost vajec a tvorů filtruje server i dřív (`p_cls`). Dole
    pak „Filtr platí jen pro tuto stránku.“
  - **Moje a vystavení**: tlačítko **Vystavit vejce, tvora nebo kartu**, prázdné Moje „Na burze teď nic nemáš. Vystavit jde vejce,
    tvora i kartu.“, ve výběru Co vystavit? záložka **Vejce a tvorové** (dřív Tvorové), prázdná „Teď nemáš žádné vejce ani tvora,
    které jde prodat.“
  - Testy: `tests/nest-burza-filtr.test.js`, `tests/sql-nest-burza-filtr.test.js` (blok 70 proti `filterRows`),
    `tests/e2e-nest-burza-okno.test.js` (druh a vzácnost na 360 × 640 světle i tmavě a 390 × 780, zapamatování, starší databáze),
    `tests/e2e-nest-burza.test.js`.
- **Jméno tvora na Burze (8. 12. 2026, SQL blok 68)**: přání správce „Chci, aby se jméno právě přenášelo i od jiného majitele.“
  Dřív `nest_market_item` jméno mazal a aplikace ho při koupi zahodila; teď jde s tvorem jméno (`name`, `nameAt`) i rodné jméno
  (`rn`), rozpracované přejmenování (`nz`) ne. Server ho ověří stejně jako u dárku (`nest_carry_creature`, trigger na `nest_market`,
  oddíl [33](33-vymeny.md)); nabídka Mudrlanta má jméno, které jí dá správce (prázdné = bez jména, skládačka ho při úpravě
  předvyplní). Starší nabídky se nemění, tvor z nich přijde bez jména a pojmenuje ho nový majitel.
  - **Kde je vidět**: řádek nabídky (Nabídky, Moje, příhozy), okna Koupit? a Přihodit a historie mají u tvora „Jiskra · Sýček“
    (`marketView` vrací `name`, `nest-burza-ui.js` `viewName`); vejce jméno nemá, tvor bez jména jen druh.
  - **Hledání**: najde tvora i podle jména (bez diakritiky, každé slovo hledání musí být ve jméně, i část jména). Aplikace posílá
    slova v `p_find.n` (nejvýš 5 po 16 znacích `[a-z0-9]`, `findOf`, `social.js` `cleanMarketFind`), server je porovná se jménem
    bez diakritiky (`nest_fold`); u starší databáze filtruje stránku aplikace stejně (`rowMatches`).
  - Testy: `tests/sql-nest-jmeno.test.js` (dárek, výměna, Burza, koupě, nebezpečné jméno, `nz`, `rn`, hledání),
    `tests/nest-burza.test.js`, `tests/nest-burza-filtr.test.js`, `tests/e2e-nest-burza-profil.test.js`.
- **Profil nabízeného tvora (8. 12. 2026)**: přání správce „Ať si jde na Burze rozkliknout profil nabízené sovy.“ U tvora, mladého
  tvora i vejce je obrázek s názvem nabídky jedno tlačítko se šipkou (`data-market-profile`, `nest-burza-ui.js` `profileHead`)
  v Nabídkách, v Moje (moje nabídky i příhozy) a v oknech Koupit? a Přihodit. Otevře profil tvora jen pro čtení (oddíl
  [31](31-profil-tvora.md), `openReadProfile`): jméno v nadpisu, druh pod ním, záložky O tvorovi, Schopnosti a Karty, bez akcí;
  vejce druh neprozradí. Karta, balíček karet a balíček věcí profil nemají (karta se klepnutím dál zvětší). **Historie profil
  nemá**: server u ní neposílá id tvora a bez něj by povaha a vlastnosti byly vymyšlené (schéma se kvůli tomu neměnilo).
  - **Zpět na stejné místo**: Zpět, křížek i Escape v profilu nakreslí Burzu znovu ze stavu okna, takže zůstane záložka, stránka,
    druh a vzácnost, hledání i posun seznamu (`scrollMem`), z Koupit? a Přihodit se vrací do nich (rozepsaný příhoz zůstane).
    Nic se znovu nenačítá. Profil je samostatné okno (ne `.hn-burza-panel`), takže ho načítání Burzy na pozadí nepřekreslí.
- **Cena z jakýchkoli předmětů (7. 12. 2026, SQL blok 64)**: přání hráče „V burze by mělo jít zadat jakýkoliv předmět, který hráč
  může požadovat za nabídnutého tvora.“ Dřív šlo k peříčkům chtít jen 8 věcí (větvičky, mech, vlna, lékárnička, zlatý pamlsek,
  vitamíny, teplý kámen, hlídací babička) a nejvýš 3 druhy.
  - **Co jde chtít**: kterýkoli předmět z Hnízda (`ITEMS` v `nest.js`, `Nest.MARKET_ITEM_IDS` = `Nest.ITEM_IDS`, teď 64): jídlo
    a barevné pamlsky, péče a hračky, léky, vitamíny a posilovače, šála, výzdoba (i sezónní) a materiál. Nejvýš **6 druhů**
    (`MARKET_KINDS_MAX`; 6 se vejde do jedné řady dlaždic s tlačítkem Bez věcí a cena na kartě nabídky zůstane čitelná), každý
    0 až 9999 kusů (`MARKET_N_MAX`), peříčka beze změny.
  - **Výběr v okně Za kolik?** (i v okně Od Mudrlanta › Burza): select po skupinách jako ve skládačce balíčku (Jídlo, Péče
    a hračky, Léky, Vitamíny a posilovače, Výbava, Výzdoba, Materiál), počet kusů a **+**; stejný předmět se sečte. Vybrané věci
    jsou dlaždice s počtem, klepnutím se věc z ceny odebere, křížek odebere všechny. Sdílený kus je `pickerHtml`, `pickAdd`
    a `pickDel` v `nest-balicek-ui.js`. Okno se vejde bez posouvání na 360 × 640 i 390 × 780 (výběr zabere míň místa než dřívější
    mřížka 8 dlaždic s krokovačem).
  - **Server**: `nest_market_price` v bloku 64 (přepisuje blok 58) bere id z `nest_admin_item_ids()` (stejný seznam jako `ITEMS`,
    shodu hlídá `tests/sql-nest-mudrlant.test.js`), nejvýš 6 druhů. Peněženka (`nest_market_wallet`), koupě a příhozy počítají
    věci podle id obecně, takže kupujícímu se odečte jakýkoli předmět bez další změny.
  - **Vyrovnání**: kupující platí po potvrzení serveru (`state.bz`, `balance` odečte i ozdobu nebo šálu; zaplacená ozdoba z hnízda
    zmizí, protože ji hráč už nemá). Prodávajícímu cena přijde jako odměna `burza|<id>` přes `grant`: běžné věci (jídlo, péče,
    hračky) nad zásobu `COMMON_CAP` (60, oddíl 40) se promění v peříčka (1 peříčko za kus), stejně jako u jiných odměn; server čte už uloženou
    odměnu, takže klient a server se shodnou. Ostatní věci (léky, posilovače, šála, výzdoba, materiál) přijdou celé.
- **Zapnutí (6. 12. 2026)**: `schema_version()` je 59 spolu s `REQUIRED_SCHEMA` v `app.js`, `export_my_data` má `hnizdo_darky`,
  `hnizdo_vymeny`, `hnizdo_burza`, `hnizdo_burza_prihozy` a `hnizdo_vymeny_karet`. `TRADE_ON` zůstává `false`: dary, výměny i Burza
  se zapnou **samy**, jakmile databáze po přihlášení hlásí schéma aspoň 59 (`app.js` `tradeLive`, `TRADE_SCHEMA`). Stačí tedy spustit
  celé `supabase/schema.sql` (bloky 55 až 59 jsou v něm v tomto pořadí) a aplikace je při dalším spuštění zapne bez dalšího nasazení.
- **Otevřené otázky pro majitele**: limity (3 nabídky denně, 5 otevřených, 5 koupí denně, 14 dní pevné ceny), zda nechat druh
  dospělý / mladý u tvora v hnízdě na klientovi (server ho bere od aplikace, v lese je vždy dospělý).
- **Snadnější cesta do Burzy (přání hráče 10. 12. 2026)**: „Mělo by se snadněji dát dostat do Burzy a mělo by do ní jít
  prokliknout i z Tržnice.“ Vedle řádku ve Víc je Burza i **tlačítkem v záhlaví**: v Hnízdě (i v dalších hnízdech a ve Vánočním
  krmítku) vedle Tržnice, v Tržnici vedle peříček. Malá cedulka s obrázkem nabídek (`burza-nabidky.webp`, košík s vejci a cenovkou; od 11. 12. 2026 na přání hráče
  bez nápisu, jen obrázek jako Tržnice vedle, název nese `aria-label` a `title` „Burza“)
  (`nest-ui.js` `burzaChip`, `data-nest-burza-chip`, akce `nest-burza`), jen se zapnutými výměnami (stejná podmínka `tradeApi()`
  jako řádek ve Víc). Otevře Burzu › Nabídky. Burza je okno nad obrazovkou, takže křížek nebo Escape vrátí tam, odkud hráč přišel
  (do Hnízda, nebo do Tržnice; Zpět z Tržnice dál vede do Hnízda). Záhlaví se vejde na 360 × 640 (nadpis má dál místo, nic se
  nepřekrývá). Test `tests/e2e-nest-burza-okno.test.js` („Burza v záhlaví Hnízda a Tržnice“).
- **Okno Novinka: Burza (11. 12. 2026)**: každý hráč, kterému se ukazuje tlačítko Burzy, dostane po příchodu do Hnízda jednou
  za život okno, co Burza je a kde ji najde, s tlačítkem **Na Burzu** (`nest-ohlaseni-ui.js`, podrobně v oddílu 42).
