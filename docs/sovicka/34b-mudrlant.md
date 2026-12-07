## 34b. Dárek a nabídky od Mudrlanta (6. 12. 2026, jen pro správce hry)

Přání správce hry: „Chci poslat jakékoli tvory, vejce a karty do skutečného účtu (svého i cizího), ať přijdou do Hnízda jako dárek
od Mudrlanta. A chci dávat na skutečnou Burzu nabídky, kde prodává Mudrlant (ne moje jméno): jakéhokoli tvora, vejce či kartu, za pevnou
cenu i do dražby, ať Burza není při spuštění prázdná a jde všechno vyzkoušet.“ Smí to jen účet zapsaný v `dev_admins` (stejně jako
ostatní vývojářské nástroje, návod v `docs/SUPABASE.md`). Serverová část je SQL blok 60 na konci `supabase/schema.sql` (schéma 60,
`REQUIRED_SCHEMA` v `app.js`), volání serveru `social.js` (`devNestGrant`, `devNestGrantCancel`, `devMarketSystemOffer`,
`devMarketSystemCancel`, `devNestMudrlant`). Okna v aplikaci zatím nejsou (viz **Co bude potřebovat aplikace**). Testy
`tests/sql-nest-mudrlant.test.js`.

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
  platnost `p_hours` 1 až 336 hodin (bez ní dražba 72 hodin, pevná cena 336); pevná cena po platnosti propadne (`expired`),
  dražbu vyhodnotí `nest_market_settle` jako u hráčů. Vzácnost (`cls`) spočítá server stejně jako `Nest.marketClass`. Kupující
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
- **Co už teď funguje bez úprav aplikace**: dárek vejce a dospělého tvora se ukáže v okně Burza › Kamarádi › Dárky („Od: Mudrlant“),
  Přijmout ho dá do skladu či Sovího lesa (`giftIn`, tvor má `od: 'Mudrlant'` a `dr`), druhé zařízení ho doplní ze seznamu `got`.
  Nabídky Mudrlanta jsou v seznamu Burzy s prodávajícím Mudrlant a jdou koupit i dražit (všechny druhy včetně mladého tvora
  a karty). Do vyzkoušení bez oken jde volat z konzole prohlížeče přihlášeného správce, např.
  `await MudrlantSocial.devNestGrant({ to: MudrlantAuth.getState().user.id, kind: 'tvor', payload: {…}, note: 'Na zkoušku' })`
  nebo `await MudrlantSocial.devMarketSystemOffer({ kind: 'egg', payload: {…}, price: { f: 50 }, mode: 'auction', hours: 24 })`.
  Tvor z dárku i z Burzy má jako každý příchozí tvor `dr`, takže ho 30 dní nejde darovat dál ani prodat (pravidlo oddílu 33 a 34).
- **Co bude potřebovat aplikace** (server je připravený; okna patří do částí ovladače: schránka a Burza `nest-burza-ui.js`,
  vývojářské nástroje `nest-dev-ui.js`, logika přijetí do `nest.js` nebo nového modulu):
  - **Vývojářský formulář** (okno Vývojář `nest-dev-ui.js` nebo Nastavení › vývojářský režim, jen když `Social.isDevAdmin()`): komu (vlastní účet, přítel ze seznamu,
    nebo id účtu), co (vejce, dospělý, mladý tvor, karta), skládačka obsahu (druh, tvar a barva vejce, barva tvora z `colorsFor`,
    růst či fáze, jméno, styl karty a póza) s náhledem přes `Nest.giftView` / `Nest.marketView` / `Nest.cardFromPayload`, poznámka;
    Poslat (`devNestGrant`). Pro Burzu navíc cena (peříčka a věci jako `openSell`), pevná cena či dražba, platnost v hodinách;
    Vystavit (`devMarketSystemOffer`); napojení přes `deps` v `app.js` jako `deps.trade`. Přehled `devNestMudrlant` s tlačítky Stáhnout (`devNestGrantCancel`, `devMarketSystemCancel`).
  - **Zkušební režim**: u tvora, vejce či karty vytvořené na zkoušku tlačítko **Poslat do mého účtu** (jen pro `dev_admins`):
    obsah tvora ze zkušebního Hnízda (bez údajů o péči) jako `payload`, `to` = vlastní id, `devNestGrant`; tvor pak přijde do
    skutečného Hnízda jako dárek od Mudrlanta.
  - **Přijetí mladého tvora**: schránka (`inboxItems` v `nest-burza-ui.js`) teď dárek mladého tvora skryje (`giftView` přijme jen
    vejce a dospělého). Pro dárek
    s `young: true` (jen od Mudrlanta) náhled přes `giftCreature(payload, true)`, před přijetím kontrola volného místa (`canHouse`,
    jinak věta jako na Burze), přijetí `giftIn` s `young: true` (`receive` to už umí: volné hnízdo, Vánoční tvor krmítko, jinak
    čeká u babičky sovy). `cleanGift` v `social.js` už `young` předává, `reconcileGifts` ho tak dostane i v seznamu `got`.
  - **Přijetí karty**: nová funkce (např. `giftCardIn`) uloží kartu do Sbírky karet pod klíčem `burza|<id dárku>` (stejně jako karta
    koupená na Burze, `cardFromPayload`, album `ka`) s pevným klíčem odměny `vym|<id dárku>`; klíč `burza|<uuid>` už přijímají
    `SB_KEY`, `ALBUM_CARD_KEY`, `CARD_REF` v aplikaci i regulární výrazy na serveru, takže kartu půjde hned dál prodat či vyměnit.
    `reconcileGifts` musí karty v `got` přijmout touto funkcí, ne `giftIn`.
  - **Vzhled**: ve schránce u dárku od Mudrlanta řádek „Od: Mudrlant“ a poznámka (`note`), štítek **Dárek od Mudrlanta**; po odmítnutí
    hláška „Dárek zmizí“ místo „Dárek se vrátí dárci“. Na Burze u nabídky s `system` (`cleanMarket` ho už předává) štítek
    **Od Mudrlanta** a u pevné ceny platnost podle `ends_at`.
