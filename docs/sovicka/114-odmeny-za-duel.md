## 114. Odměny z Karetního duelu a z Dobývání do Hnízda (24. 12. 2026)

Přání uživatele z 24. 12. 2026: duel i Dobývání mají do Hnízda dávat štědré odměny, „vždy i materiál na stavbu, možná víc materiálu na
úkor peříček klidně, ale zase aby se nedalo až moc farmit, třeba max pět her, nebo víc a bude se to snižovat trochu“. K tomu posilovač, balíček
a vzácné vejce za víc výher. Týdenní balíček je jen s kartami, balíček s vejcem až za čtvrtletí. Platí proti botům i proti lidem. Schéma
databáze se nemění.

### Co hra dá

| Výhra v ten den | lehký soupeř | střední | těžký a člověk | k tomu |
|---|---|---|---|---|
| 1. | 8 peříček | 16 | 24 | 2 kusy na stavbu a 2 běžné věci |
| 2. | 6 | 13 | 19 | 1 kus na stavbu |
| 3. | 5 | 10 | 14 | 1 kus |
| 4. | 3 | 6 | 10 | 1 kus |
| 5. | 2 | 3 | 5 | 1 kus |

- **Remíza** dá polovinu peříček (zaokrouhleno nahoru) a jeden kus na stavbu. Bere jedno z pěti míst dne, ale výhra to není: do výher za
  týden se nepočítá a bonus první výhry počká na skutečnou výhru.
- **Dohraná prohra** dá 3 peříčka, nejvýš dvakrát denně. Místo výhře nebere. **Vzdaná hra a lekce** nic.
- **Od šesté hry** s odměnou nic, jen XP a Odvaha jako dosud (oddíl 85.35).
- **Materiál** má vlastní denní strop 6 kusů (`MAT_SOURCE_CAP.duel`), takže neubírá materiál z ostatních her. Když už není co stavět, přijde
  místo něj běžná věc.
- **Proti člověku** dá odměnu jen hra, kterou server počítá. Čtvrtá a další hra se stejným soupeřem za 7 dní (`nad_limit`) dá jen XP a okno
  výsledku to řekne.
- **Den hry** je pražský den, kdy hra skončila (`nestEnded` v `app.js` přes `pragueDayKey`), i v telefonu v jiném časovém pásmu.
  `getDayKey(datum)` se tu použít nesmí, dá den podle pásma telefonu. Platí i pro Dobývání.
- **Strop dne:** 72 peříček za pět výher nad těžkým soupeřem, u středního 48, u lehkého 24. Pro srovnání péče o jednoho tvora vynese asi
  10 peříček denně, Čistý den 20 až 40, běžné vejce stojí 80 a vzácné 350.

### Odměny za víc výher

| Kolik | Za jak dlouho | Co přijde | Klíč |
|---|---|---|---|
| 3 výhry | týden (pondělí až neděle) | posilovač: Zlatý pamlsek, Vitamíny nebo Teplý kámen | `duel-tyden\|<pondělí>` |
| 7 výher | týden | **Olivový balíček**, jen karty do Sbírky, vejce z něj není | `liga\|duel-<pondělí>` |
| 20 výher | měsíc | vzácné vejce, stejná šance na super vzácné jako za 30 dní série | `duel-vejce\|RRRR-MM` |
| 75 výher | čtvrtletí | **Korálový balíček**, jde z něj vzít i vejce | `liga\|duel-RRRR-q1` až `q4` |

- Počítá se nejvýš 5 výher denně, každá odměna přijde jednou za období. Výhry se počítají ode dne nasazení, starší se nedopočítávají.
- **Šance** se nemění: vejce bere `STREAK_RARE_SUPER`, Olivový balíček má šance Pískového za Čistý den, Korálový Tyrkysového za Diamant
  (`nest-karty.js` `DUEL_PACKS`). Mudrlant je na Burze ani v dárku nenabízí, proto nejsou v `LEAGUE_PACKS`.
- **Vejce každého hráče je jiné:** jeho číslo je `dv-RRRR-MM-<otisk semínka Hnízda>` (`eggId`), jako u vejce za sérii. Dvě zařízení téhož hráče
  ho mají stejné, takže přijde jednou. S vejcem za tentýž měsíc od někoho jiného (dar, výměna, Burza) se nikdy nespojí. Že je milník
  vyplacený, řekne klíč odměny, ne to, jestli takové vejce v Hnízdě je.
- **Plný sklad:** vejce počká jako u série (oddíl [107](107-hlidani-sklad-datum.md)), nárok drží klíč `ceka|duel-vejce|RRRR-MM`. Nikdy nepropadne:
  `settleDuel` prochází čekající klíče (`eggWaits`), protože výhry se po konci dalšího čtvrtletí smažou.
- **Obaly** jsou z existujícího obrázku jinou barvou (`.hn-pack-tint-duel`, `.hn-pack-tint-duelq`), nový obrázek není.

### Jak se to ukládá (`nest-duel-odmeny.js`)

- Každá hra má vlastní odměnu s klíčem `<den>|duel|<čas>-<v, r nebo p><1 až 3>-<číslo hry>`. **Pořadí v klíči není.** Kolikátá hra dne to byla,
  spočítá `rankDuel` ze všech her dne, takže dva telefony, které hrály každý zvlášť, dají po sloučení přesně tolik co jeden. Hry nad denní
  počet se při sloučení smažou.
- **Stejná hra dvakrát** (hra proti člověku otevřená na dvou telefonech, zavřená aplikace) má stejné číslo a platí jednou, i když ji každé
  zařízení zapsalo do jiného dne.
- **Výhry pro týden, měsíc a čtvrtletí** drží `state.dv` (den → čísla nejvýš 5 her). Denní odměny se po čase sečtou do `base`
  (`nest-odmeny.js`), počet výher tím ale neklesne. Drží se tohle a minulé čtvrtletí.
- **Milníky dává i usazení** (`settleDuel` v `Nest.settle`) a prochází každé období, ne jen to dnešní: výhry ze dvou telefonů se můžou sečíst
  až sloučením a výhra z neděle dorazit v pondělí. Takový milník ohlásí krátká zpráva v Hnízdě.
- **Špatné datum v telefonu:** hra platí za skutečný dnešek podle času serveru jako u ostatních her (oddíl 107).
- **Server** klíče nemusí znát: `nest_market_wallet` sčítá peříčka a věci ze všech odměn, karta z balíčku má tvar `liga|…#0` až `#4`, který
  výměny, album i Burza berou, a do 40 znaků se vejde. Hlídá `tests/nest-duel-odmeny.test.js`.

### Vyplacení (`duel-odmeny.js`)

Pořadí je Hnízdo, zápis, že je hra vyplacená, Odvaha a XP. Hnízdo pozná hru podle čísla, proto může jít první: když se aplikace zavře uprostřed,
do Hnízda příště nic navíc nepřijde a XP se nepřičtou dvakrát. Hra patří do dne, kdy skončila (`due.at`, u hry proti člověku čas ze serveru).

**Odměna, kterou teď zapsat nejde, počká** v uložení duelu toho účtu (`nest`, nejvýš 60 her) a přijde do svého dne při dalším otevření nebo
opuštění duelu. Okno výsledku místo věcí řekne „Odměna do Hnízda dorazí, až se Hnízdo načte z účtu.“ Rozhoduje `nestLater` v `app.js` přes
`nestUcty.waits`, stejně pro duel i Dobývání:

| Kdy čeká | Proč |
|---|---|
| V novém zařízení se ještě neví, jestli účet Hnízdo má | ptá se přímo na účet (`unknown`), ne na hlášku na Dnes: ta to po 6 sekundách nebo po chybě synchronizace vzdá |
| Na řadě je Hnízdo jiného účtu | druhá karta prohlížeče mezitím přihlásila někoho jiného, nebo se účet vyměnil při otevřeném duelu |
| Běží zkouška vývojáře | Hnízdo v zařízení je zkušební |
| Zápis skončil chybou v kódu | stejnou hru Hnízdo pozná podle čísla, takže podruhé nic nepřidá, ani když se napoprvé zapsala |

Kdo hraje bez účtu, dostane odměnu hned, i po odhlášení. Čekající hry nepřihlášeného hráče převezme účet, který se přihlásí, i když má v zařízení
svoje uložení duelu (`adopt` v `duel-nacteni.js`). Hlídá `tests/hnizdo-odmeny-cekani.test.js`.

### Co hráč vidí (`duel-hnizdo-ui.js`, `nest-duel-odmeny-ui.js`)

- **Okno výsledku:** pod XP řádek Do Hnízda s peříčky a obrázky věcí, které naskočí jako v ostatních odměnách, a „výhry tento týden 4 ze 7“. Když nic
  nepřišlo, řekne proč (dnešní odměny jsou pryč, čtvrtá hra se stejným soupeřem).
- **Milník** má vlastní velké odhalení nad výsledkem, víc milníků jde po sobě. Oslava nové úrovně na ně počká. Kdo odejde dřív, dostane krátkou
  zprávu. Po hře dohrané při zavřené aplikaci se odhalí nad výběrem soupeře.
- **Proti botům** (záložky podle [98.30](98-duel-proti-lidem.md)) stojí peříčka vedle XP jednou v nadpisu řady podle obtížnosti (`.dv-rank-win`).
  **Proti lidem** je celá výhra v řádku nad seznamem přátel, i když už je dnešních XP plný počet. Peříčka jsou i na tlačítku Hrát.
- **Místo na malém telefonu:** s ukazatelem výher je proužek hrdiny nižší a mezery užší a text o odměnách se schová (`.dv-xp-opt`, proti lidem
  do výšky 700 px, proti botům do 800 px), celý je v okně ukazatele. Řady botů tak mají na 360×640 se záložkami asi 330 px (nejméně 285), na
  390×780 asi 460 px, a obrázek bota má vždy aspoň 36 px. Jak často boti odpovídají správně, je s ukazatelem vidět až od výšky
  490 px. Seznam přátel ukáže na vyšším telefonu o jeden řádek méně (`WEEK` v `duel-lide-ui.js`).
- **Ukazatel** „Výhry tento týden 4 ze 7“ s nejbližší odměnou. Po týdenních odměnách ukazuje měsíc a pak čtvrtletí. Klepnutí otevře okno se všemi
  čtyřmi odměnami, tím, co dá výhra, a kolik her s odměnou dnes zbývá.
- **Bez Hnízda** nic nepřijde a okno výsledku jednou větou řekne proč a kudy na to: první vejce přinese Mudrlant na záložce Dnes, odložené
  čeká na záložce Hrát.
- Vejce ani balíček předem neprozradí obsah.

### Tempo stavby

Dní do postavení lípy a pak i skály (stejný výpočet jako v oddílu [25](25-dalsi-hnizda.md), průměr 12 běhů, péče 9 dní z 10, u řádku hodně
každý den):

| Hraje denně | bez duelu | 1 výhra | 2 výhry | 5 výher |
|---|---|---|---|---|
| jen Kvíz dne | 60 a 128 | 36 a 76 | 30 a 62 | 20 a 42 |
| Kvíz dne a 1 hru | 44 a 93 | 30 a 62 | 26 a 54 | 19 a 38 |
| Kvíz dne a 2 hry | 35 a 73 | 25 a 53 | 23 a 47 | 17 a 34 |
| hodně (strop ostatních her) | 29 a 61 | 22 a 46 | 20 a 42 | 15 a 31 |

Dává to pořád smysl. Kdo hraje hry i duel, má obě hnízda asi za dva měsíce místo tří, a ani při pěti výhrách každý den to není pod měsíc.
Kdo duel nehraje, má tempo stejné jako dřív.

S Dobýváním (stejný výpočet, bez duelu):

| Hraje denně | bez Dobývání | jedno 2. místo | jedna výhra | tři výhry |
|---|---|---|---|---|
| jen Kvíz dne | 60 a 129 | 45 a 95 | 35 a 74 | 23 a 47 |
| Kvíz dne a 1 hru | 43 a 94 | 35 a 74 | 30 a 62 | 20 a 42 |
| Kvíz dne a 2 hry | 34 a 75 | 29 a 61 | 25 a 53 | 18 a 37 |
| hodně (strop ostatních her) | 28 a 59 | 24 a 52 | 22 a 46 | 16 a 33 |

Úplné maximum, tedy tři výhry v Dobývání a pět v duelu každý den, je 11 a 23 dní.

### Dobývání (`nest-dobyvani-odmeny.js`, `conquest-odmena.js`)

| Umístění | 1. hra dne | 2. hra | 3. hra | k tomu |
|---|---|---|---|---|
| 1. místo | 24 peříček | 18 | 12 | 2 kusy na stavbu, za výhru v první hře dne i 1 běžná věc |
| 2. místo | 16 | 12 | 8 | 1 kus |
| 3. místo | 10 | 8 | 5 | 1 kus |

- **Boti:** peříčka se násobí stejným podílem jako XP (`xp_share` ze serveru: 20, 50 nebo 100 % podle síly botů, průměr přes boty), nejméně 2.
  Materiál se nekrátí.
- **Poslední místo** a hra, kterou server neodmění (moc krátká ve dvou, bez dobytí, skoro neodehraná, čtvrtá za den), nedá nic. Rozhoduje
  odpověď serveru, hranice se v aplikaci podruhé nepočítají.
- **Strop:** 3 hry denně i pro hry aspoň na 12 hodin, které se do denních XP nepočítají, a vlastní strop 5 kusů materiálu denně
  (`MAT_SOURCE_CAP.dobyvani`). Nejvýš tedy 54 peříček denně. Když už není co stavět, je místo materiálu běžná věc. Strop platí i po
  sloučení dvou zařízení, která hrála každé zvlášť: kusy navíc ubere `rankConquest` u nejpozdější hry dne.
- **Výhry do týdne** se z Dobývání nepočítají, milníky jsou jen za duel.

**Klíč** je `<den>|dobyvani|<čas konce>-<místo><kusy>-<podíl>-<číslo hry>`. Pořadí v něm není, spočítá ho `rankConquest` ze všech her dne podle
času konce, takže dvě zařízení dají po sloučení totéž co jedno a hry nad tři denně zmizí. Počet kusů v klíči drží denní strop materiálu: podle
něj se pozná, kolik kusů hra dostala, i když se část proměnila v peříčka kvůli plné zásobě. Věc navíc má klíč `<den>|dobyvani|prvni`.
Rozhoduje den, kdy hra skončila, ne kdy si hráč odměnu vyzvedl.

**Vyplacení** (`createPayer`) jde pořadím Hnízdo, kniha vyplacených her v zařízení, XP, potvrzení serveru. První tři kroky jsou v jednom kuse kódu:

| Co se stane | Jak to dopadne |
|---|---|
| Aplikace se zavře po zápisu do Hnízda, před knihou | server vydá výsledek znovu, Hnízdo hru pozná podle čísla, XP se připíšou poprvé |
| Potvrzení serveru se ztratí | server vydá výsledek znovu, kniha hru zná, nic se nepřičte, potvrzení se zopakuje |
| Hru vyzvednou dvě zařízení před potvrzením | v Hnízdě je po sloučení jednou (stejné číslo hry) |
| Víc her čeká naráz | vyřizují se po jedné od nejdřív skončené, pořadí dne by vyšlo stejně i v opačném pořadí |
| Hra se vyzvedne až další den | patří do dne, kdy skončila, a dnešní počet nebere |
| Na řadě je Hnízdo jiného účtu, běží zkouška vývojáře, nebo se v novém zařízení ještě neví, jestli účet Hnízdo má | XP hned, odměna do Hnízda počká v knize (`why: 'ceka'`), výsledek to řekne. Připíše se při dalším otevření Dobývání, do svého dne, s krátkou zprávou |
| Účet Hnízdo ještě nezačal | do Hnízda nic a výsledek řekne, jak s ním začít. Zpětně se to nedoplácí, stejně jako u duelu a ostatních her |
| Za tenhle den už tři odměny v Hnízdě jsou | do Hnízda nic a výsledek to řekne |

Čekající odměna je jen v tom zařízení, které hru vyzvedlo. Když někdo mezitím smaže data aplikace, odměna do Hnízda propadne, XP zůstanou.
Zařízení, které přijde po potvrzení, ukáže výsledek podle serveru bez řádku Do Hnízda.

**Databáze se schématem 108** (`conquest_claim(game)` bez potvrzení): vydá výsledek jen jednou (`claimed_now`) a místo `reward` a `reason` má jen
`eligible`. Aplikace proto čas konce hry zjistí předem a do Hnízda zapíše odměnu jen k odpovědi, ve které je `claimed_now` a `eligible`. Tři odměny
denně tu hlídá jen Hnízdo. Když se odpověď cestou ztratí, nepřijde nic, ani XP, stejně jako dosud, a aplikace si nic nedomýšlí. Když se aplikace
zavře hned po zápisu do Hnízda, odměna v něm zůstane a chybí jen XP. Žádná odměna tu tedy nepřijde dvakrát. Schéma se kvůli Hnízdu nemění.

**Co hráč vidí:** ve výsledku hry pod XP řádek Do Hnízda s peříčky a obrázky věcí (`cq-nest`), u hry s boty „50 % XP i peříček“. Když odměna je,
ale do Hnízda nic nepřišlo, je tam krátká věta proč. Poslední místo má větu „Za poslední místo nejsou XP ani věci do Hnízda.“ Nápověda ke hře to
říká jednou větou na záložce Body.

Testy: `tests/dobyvani-hnizdo-odmeny.test.js` (čísla, dvě zařízení, výpadky, účty, schéma 108), `tests/hnizdo-odmeny-cekani.test.js` (nové zařízení,
dvě karty prohlížeče, chyba zápisu) a `tests/e2e-conquest.test.js` (okno výsledku).

### Známé věci, které zůstávají

- **Plné úložiště telefonu** aplikace nepozná (`writeJson` chybu spolkne), a tak odměnu ohlásí, i když se neuložila. Platí to pro celé Hnízdo i
  ostatní postup, ne jen pro duel.
- **Dluh peříček po sloučení:** když dvě zařízení bez sítě odehrají každé celý den a peříčka hned utratí, platí po sloučení jen pět her dne a
  útraty z obou. Zůstatek může vyjít pod nulu. Hnízdo pak ukazuje 0 a první další peříčka dluh nejdřív srovnají. Stejně to mají ostatní
  hry s denním stropem.
- **Posunuté datum bez účtu:** kdo hraje bez přihlášení a posouvá si datum v telefonu, nasbírá výhry „v jiných“ měsících a s nimi víc vzácných vajec
  a balíčků. Každé vejce ho pořád stojí 20 vyhraných her a každé období platí jednou. `undoFuture` (`nest-usazeni.js`) výhry, vejce ani balíčky z
  budoucích dnů nevrací. Přihlášeným hlídá datum server (oddíl 107). Oprava by musela měnit výhry, vejce i obsah balíčků na obou stranách
  slučování, poctivému hráči se špatným datem by brala odměny a posun do minulosti stejně nepozná.
- **Stará verze aplikace** otevře Olivový balíček jako ligový, tedy i s nabídkou vejce. Týká se jen zařízení, které se ještě neaktualizovalo a
  balíček dostalo sloučením z novějšího.
