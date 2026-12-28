## 113. Postup podle účtu: na společném telefonu má každý svoje XP, odznaky, série i počítadla her (24. 12. 2026)

Rozhodnutí uživatele z 24. 12. 2026: když se na jednom telefonu střídají dva účty, oddělí se podle účtu celý postup, stejně jako Hnízdo
(oddíl [108](108-dva-ucty-a-do-hnizda.md)). Dělalo se to po dávkách, hotových je všech pět.

### Hotovo: počítadla (dávka 1, `bonus-sync.js`, `app.js` `bonusTurn`)

- **Chyba:** Statistiky, dohrané Skládačky, hry Seřaď to a Jednohubky a výhry v duelu nad roboty měly v telefonu jen jedno místo. Kdo se
  přihlásil po někom jiném, dostal do účtu i jeho čísla, a protože se při každém přepnutí přičetl i díl z dalších telefonů, čísla rostla,
  i když nikdo nehrál. Naměřeno: A 200 odpovědí, po třech střídáních 440. B se svými 30 viděl 390.
- **Teď:** při přihlášení jiného účtu se počítadla předchozího odloží k jeho účtu a na řadu přijdou vlastní, i s hrami, které se ještě
  neodeslaly. Ve stejném měření má A pořád 200 a B 30, v telefonu i v účtu.
- **Kde to je:** `mudrlant.bonussync` říká, komu počítadla v telefonu patří (`user`), `mudrlant.bonusUcty` drží odložené díly ostatních
  účtů (`d` zařízení, `c` vlastní díl, `o` vlastní díl při posledním sloučení, `b` díly odjinud, `f` ještě se nesloučil
  s účtem) a během výměny značku `to`: kdo přichází na řadu.

| Co se stane | Počítadla |
|---|---|
| Na telefonu je jen jeden účet | nic se nemění, čísla vycházejí přesně jako dřív |
| Hráč bez účtu se přihlásí poprvé | všechno, co nahrál, patří jemu, i když účet zatím neodpověděl |
| Odhlášení a hraní dál bez účtu | čísla zůstanou vidět a patří poslednímu účtu |
| Přihlásí se jiný účet | první díl se odloží, nový účet má jen svoje |
| Účet je na telefonu poprvé | začne od nuly a svoje čísla dostane z účtu, co mezitím odehraje, se k nim přičte |
| Účet se vrátí bez signálu | má svoje hned, i s neodeslanými hrami |
| Plné úložiště nebo pád uprostřed výměny | platí odložené díly, výměna se příště dokončí a do té doby se do účtu nic nepošle |
| Smazání účtu | odložená počítadla ostatních účtů zůstanou |
| Stáhnout moje data | počítadla ostatních účtů v souboru nejsou |
| Návrat ke starší verzi aplikace | ta čísla smíchá jako dřív. Po návratu nové verze nikomu nic neklesne a růst se zastaví |

- **Už smíchaná čísla** zpětně rozdělit nejde, zůstanou, jak jsou. Hry, které hráč ve starší verzi neodeslal a pak ho někdo vystřídal,
  zůstanou u toho druhého.
- **Odpověď pro jiný účet:** `syncProgress` po čekání na server ověří, že je přihlášený pořád ten, kdo se ptal. Dřív se při přihlášení
  v druhé kartě mohly zapsat XP z účtu A do postupu B.
- Testy: `tests/bonus-sync.test.js` (střídání, bez signálu, druhý telefon, jediný účet, přechod ze starší verze a zpět,
  přerušení po každém zápisu), `tests/e2e-bonus-sync.test.js`, `tests/e2e-nest-ucty.test.js` (smazání účtu), `tests/e2e-account.test.js` (export).

### Hotovo: neodeslané hry se neztratí ani na pátém zařízení (`bonus-sync.js`, `MARK`)

- **Chyba:** v účtu mají vlastní díl počítadel nejvýš čtyři zařízení, díly starších se sečtou do společného `gone`. Když se telefonu zápis
  nepovedl a jeho díl se mezitím sloučil, odečetl si i hry, které v účtu nebyly. Zmizely napořád, i hráči s jediným účtem (ze 37 her
  zbylo 7). Novým zařízením je i každá přeinstalace.
- **Teď:** každý díl nese značku `c.z = { id zařízení: součet všech jeho čísel }`. Do `gone` se přičte s ním, takže v účtu zůstane, kolik
  se z kterého zařízení sloučilo. Telefon si v `mudrlant.bonussync` pamatuje poslední díl (`own`) a nejvýš tři starší, které v účtu můžou
  být místo něj (`sent`). Po návratu podle značky vybere ten pravý, odečte ho a zbytek pošle pod novým číslem zařízení.

| Situace | Co se stane |
|---|---|
| Zápis se nepovedl | hry zůstanou v telefonu a pošlou se příště |
| Server zápis uložil, jen odpověď nedorazila | značka to ukáže, nic se nezapočítá dvakrát |
| Vedle běží telefon se starší verzí aplikace | značku přičte s dílem, i když ji nezná, nový telefon se podle ní pozná |
| Díl zapsala ještě starší verze (bez značky) | platí poslední stav, který telefon v účtu viděl |
| Přeinstalovaná aplikace | začne s novým číslem a čísla dostane z účtu. Co před smazáním neodeslala, zmizelo s ní |
| Starý telefon se vrátí po víc než 60 nových zařízeních | dřív se jeho hry započítaly dvakrát, teď to platí až po 200 |

- **Do čtyř zařízení se nezmění ani jedno číslo.** Po aktualizaci každý telefon jen jednou zapíše díl znovu, kvůli značce.
- **Velikost:** značek je nejvýš 200, dohromady do 6 kB (aplikace posílá nejvýš 380 kB, server vezme 512 KiB). Databáze se nemění.
- **Hry, které neodeslala starší verze,** se zachránit nedají, pokud se jejich díl sloučil dřív, než se telefon aktualizoval.

### Hotovo: XP, odznaky, sbírky, série a vzhled (dávka 2, `postup-ucty.js`, `postup-klice.js`, `postup-zapojeni.js`)

- **Chyba:** kdo se přihlásil po někom jiném, dostal do účtu jeho XP a odznaky, natrvalo a i do týdenního pořadí. Společné byly i poznané
  položky, Pas, odměny, série, týdenní cíle, rekordy, Zlatá otázka, dnešní Kvíz, Boss a Řetězovka, rozehrané výzvy, talár a rámeček.
- **Teď:** pod klíči v telefonu leží vždy postup toho, kdo je na řadě. Postup ostatních je odložený v balíčku a při jejich přihlášení se
  vrátí celý, i bez signálu. Střídá se 54 klíčů naráz (`SWAP` v `postup-klice.js`), v dávce 2 jich bylo 35.
- **Střídá se jen při startu**, dřív než cokoli postup přečte. Přihlásí-li se jiný účet za běhu, aplikace se jednou načte znovu. Bez sítě
  a bez uložené aplikace počká na připojení a do té doby nic neodešle.

| Co se stane | Postup |
|---|---|
| Na telefonu je jen jeden účet | nic se nemění, žádný balíček nevznikne a aplikace se nenačítá navíc |
| Hráč bez účtu se přihlásí poprvé | všechno, co nahrál, patří jemu, XP jako dřív: platí vyšší číslo |
| Odhlášení a hraní dál bez účtu | patří poslednímu účtu |
| Přihlásí se jiný účet | postup prvního se odloží, druhý má jen svoje |
| Účet je na telefonu poprvé | začne prázdný a dostane, co má v účtu. XP nahraná, než účet odpoví, se přičtou právě jednou. Poznané položky z účtu nesplní týdenní cíl, odznaky se neslaví podruhé a uložený vzhled se nepřepíše |
| První spuštění po aktualizaci, na telefonu už bylo víc účtů | postup patří tomu, kdo se tu naposledy sloučil. Každý další účet, který tu kdy byl přihlášený, dostane hned jednu kopii toho, co je jen v telefonu, bez XP a odznaků, ty má v účtu. Co první hráč nahraje potom, v ní není, ať se druhý vrátí kdykoli |
| Účtů je tolik, že by kopie zaplnily telefon | přednost má ten, kdo se právě přihlásil, pak účty se stopou po hře (`players` v `postup-klice.js`), pak naposledy viděné. Na koho místo nezbylo, začne tím, co má na serveru |
| Host se přihlásí k účtu, který tu má balíček | počítadla se sečtou, sbírky a odměny sjednotí, XP platí vyšší. Nic se nepřičte dvakrát |
| Pád uprostřed výměny | od zapsané značky jsou v balíčcích oba celí, výměna se příště zopakuje |
| Rozehraná výzva nebo zápas turnaje | čeká na svého hráče, druhému se nenabídne |
| Dvě karty | starší karta píše do balíčku svého účtu a hned se načte znovu. Rozehraná hra v ní skončí, co je uložené, zůstane jejímu hráči |
| Plné úložiště | nejdřív se smaže mezipaměť, kterou si aplikace stáhne znovu, pak kopie, na které jejich účet ještě nesáhl, od poslední založené. Jejich účet začne tím, co má na serveru: pozdější kopie by nesla i to, co mezitím nahrál někdo jiný. Balíček s vlastním hraním se nesmaže nikdy. Když to nestačí, zůstane postup předchozího účtu, okno „Málo místa v zařízení“ to řekne a nic se nikam neposílá |
| Záznam majitele chybí nebo je nečitelný | majitele prozradí podpis postupu, jinak účet, který se tu naposledy sloučil. Nejde-li to poznat, nic se neodešle |
| Chyba při přípravě postupu | aplikace se spustí, okno „Postup se nenačetl“ to řekne, nic se neodešle ani nesmaže a příště se to zkusí znovu |
| XP z účtu ještě nedorazila (`fresh`) | změna vzhledu uloží jen tu jednu volbu, zamčený motiv, oblek a doplňky zůstanou. Výhra nebo prohra sázky se v telefonu nepřipisuje, v XP z účtu už je |
| Návrat ke starší verzi aplikace a zpět | co se v ní nahrálo, dostanou všechny účty, které v ní hrály. Nikomu nic neubude |
| Smazání účtu | zmizí jen jeho postup, a když se nedokončí, dokončí se při dalším startu. Ostatní účty zůstanou celé |
| Stáhnout moje data | jen data toho, kdo si o ně řekl, i z klíčů, kde je víc účtů najednou, a bez pokusů a výzev druhého hráče z doby, kdy byl postup společný |

- **`mudrlant.postupUcet`** = `{ v, uid, n, keys, m, to, gone, next, c }`: majitel postupu v telefonu, kolikrát se střídalo, které klíče se
  střídají, jestli postup nese podpis, rozdělaná výměna, rozdělané smazání, žádost o hru bez účtu (dávka 5) a značka, že se
  společný postup už rozdělil (`c` = účty, na které nezbylo místo ani na prázdný balíček).
- **`mudrlant.ucet.<číslo účtu>.<pořadí>`** = balíček. Platí ten s nejvyšším pořadím, takže smazání vyzvednutého balíčku nikdy nesmaže
  novější z jiné karty. `copy` na začátku (pořadí, v jakém vznikla) má jen kopie, na kterou její účet ještě nesáhl. Kopie se nezaloží, když by vedle ní
  nezbylo 100 tisíc znaků volného místa (zkouší to dočasný klíč `misto`).
- **Podpis `u` v `progress`** má postup, jen když je na telefonu účtů víc. Starší verze ho při prvním zápisu zahodí a podle toho se pozná,
  že mezitím běžela.
- **`fresh` v `progress` a `goals`** = účet tu začal prázdný a se svým postupem ze serveru se ještě nepotkal.
- **Nikdo cizí se neodešle:** dokud postup v telefonu nepatří přihlášenému (`postup.mine`), chová se aplikace jako bez přihlášení.
  `conquestPaid` se nestřídá a drží výplaty podle účtu, XP z Dobývání se zapíšou jen do postupu toho, komu patří.
- **Klíče postupu se čtou a píšou jen přes `readJson`, `writeJson`, `keepJson` a `accountStorage`** v `app.js`, ne rovnou přes `localStorage`.
- **Nový klíč** se musí zapsat do `postup-klice.js`, jinak spadne `tests/postup-klice.test.js`.
- Testy: `tests/postup-ucty.test.js` (přerušení po každém zápisu, dvě karty, plné úložiště, starší verze a náhodná zkouška, která po každém
  kroku porovná každý účet s tím, co má mít, `KOL=60000` pro dlouhý běh), `tests/postup-zapojeni.test.js`, `tests/e2e-postup-ucty.test.js`.

### Hotovo: denní hry, opakování, chyby a drobný stav Dobývání (dávky 3 a 4)

- **Chyba:** druhý hráč měl utracené pokusy a hotové dny prvního, neodeslaný tip Tajemné otázky odešel pod cizím účtem a výsledek Vah nebo
  Hádej se po otevření zapsal i jemu. Společné bylo i opakování, chyby, Půlnoční výzva, uložené volby v Dobývání a nejlepší liga, takže se
  jednomu odemkly rámečky druhého.
- **Teď:** těchto 19 klíčů se střídá s ostatními. Tip, který čeká na odeslání, odejde až svému hráči, stejný den po návratu.
- **Tip se posílá i po přihlášení, po obnovení spojení a při odhlášení**, ne až při dalším otevření Tajemné otázky.
- **Odhlášení nejdřív odešle, co čeká** (nejvýš 2,5 s, bez sítě hned): Kvíz dne, Víkendový kvíz, tip Tajemné otázky, souboj s bossem,
  statistiky odpovědí, hlášení, Hnízdo a XP. Co se nestihne, počká v telefonu na téhož hráče (`app.js` `sendWaiting`).
- **Dvě karty prohlížeče:** přihlášení mají společné. Kdo je přihlášený, se proto ověří před každou odeslanou odpovědí Kvízu dne a Víkendového
  kvízu, pokusem u bosse, tipem Tajemné otázky a dávkou statistik, ne jen na začátku. Přihlásí-li se mezitím jiný účet, zbytek počká na
  svého hráče (`tests/odeslani-dve-karty.test.js`). Dřív mohly odejít pod cizím jménem.
- **Dobývání a statistiky odpovědí** si úložiště berou zvenku, dostávají `accountStorage` (`app.js`), který jde přes postup účtu.

Co dostane druhý účet, který na telefonu už hrál (jednou, při prvním spuštění po aktualizaci):

| Data | Kopie |
|---|---|
| Tajemná otázka, Váhy, Hádej, co jsem, Hádej, kde jsem | minulé dny, počty her a rekordy. Dnešek ne, zahraje si ho sám, a rozehranou hru dne taky ne |
| Víkendový kvíz, Kvíz dne, Řetězovka | historie a vlastní pokus. Den hotový cizím pokusem ne |
| Archiv | hotové dny, dnešní strop XP má vlastní |
| Moje odpovědi u bosse | jen z vlastních pokusů |
| Čistý den, odpovědi do statistik | jen vlastní, majitel je v nich zapsaný |
| Opakování, chyby, Půlnoční výzva, učení v Hnízdě, volby a drobný stav Dobývání | všechno |
| Nejlepší liga | jen vlastní. Účtu, který v telefonu zůstal, ji jednou opraví server, pak zase jen roste |

- **Čistý den po odhlášení** patří poslednímu účtu, dřív kalendář zmizel a neodeslaný den se mohl přepsat. Odpověď serveru, která dorazí, až
  když se v druhé kartě přihlásil jiný účet, se zahodí a svému hráči přijde po návratu. Dřív peříčka přibyla do Hnízda toho druhého.
- **Aktualizace uprostřed přerušené výměny:** nové klíče se nejdřív doplní do obou balíčků (`postup-ucty.js` `widen`), pak se výměna dokončí.
- **Co vzniklo dřív,** se zpětně nerozdělí: dnešní výsledek na telefonu patří tomu, kdo tu hrál naposledy, i kdyby ho odehrál druhý.
- **Návrat k verzi s dávkou 2** umí všechny klíče kromě `cistyDen` a `answerStats.queue`, odložené dny a odpovědi z nich by zmizely.
  Potvrzené čisté dny se vrátí z účtu.
- Testy: `tests/postup-klice.test.js` (kopie a spojení každého klíče), `tests/postup-ucty.test.js` (aktualizace přerušená po každém zápisu),
  `tests/e2e-postup-ucty.test.js` (cizí tip se neodešle, vlastní odejde po návratu i při odhlášení).

### Hotovo: Hraje tu někdo jiný (dávka 5, `postup-jiny-ui.js`, `postup-ucty.js` `offer` a `guest`)

Odhlášený telefon patří dál poslednímu účtu. Kdo na něm chce hrát sám za sebe a účet nemá, najde na záložce Já řádek „Hraje tu někdo jiný“.
Vidět ho je jen po odhlášení a jen tam, kde leží postup účtu. Na Dnes nic nepřibylo.

- **Hra bez účtu patří někomu jinému než účtům na telefonu.** Střídá se jako další hráč s číslem `host`: má vlastní XP, dny, rekordy, odměny,
  Hnízdo, duel, počítadla i ochrany a začíná úplně načisto. S účtem, který tu postup už má, se nikdy nespojí.
- **Okno to řekne předem:** postup účtu zůstane uložený a vrátí se po přihlášení, co se zahraje teď, zůstane mimo něj a najde se zase přes tohle
  tlačítko, a že hra přejde na účet, který se tu přihlásí poprvé. Ostatní karty se pak načtou znovu (pořadí střídání `n` se posune). Čeká-li už dřívější hra bez účtu, okno ukáže její úroveň a kdy se naposledy hrála a nabídne pokračovat.
- **Začít načisto** dřívější hru bez účtu smaže i s Hnízdem a duelem, proto až po druhém potvrzení. Účtů se to netýká.

| Co se stane | Postup |
|---|---|
| Přihlásí se účet, který tu postup má | vrátí se mu všechno, i bez signálu. Hra bez účtu se odloží a po odhlášení na ni čeká tlačítko |
| Přihlásí se účet, který tu ještě nebyl | hru bez účtu dostane celou, jako dnes na novém telefonu: XP platí vyšší číslo, sbírky a Hnízda se spojí. Jen jednou, nic z ní tu nezůstane a dalšímu účtu ji přidat nejde |
| Hra bez účtu čeká a účet, který tu ještě nebyl, se přihlásí, když je na řadě jiný účet | začne prázdný, hra bez účtu čeká dál |
| Zavřená aplikace, několik dnů hraní | hraje se dál bez účtu, dokud se někdo nepřihlásí |
| Po klepnutí se aplikace načte znovu | do té doby se nic nemění. Přihlásí-li se mezitím někdo, žádost (`next` v `mudrlant.postupUcet`) propadne |
| Bez sítě a bez uložené aplikace | počká se na připojení, hráč to ví |
| Plné úložiště | nic se nesmaže ani nevystřídá, okno „Málo místa v zařízení“ to řekne |
| Pád uprostřed | postup účtů i hra bez účtu zůstanou celé, výměna se příště dokončí nebo zopakuje. Dřívější hra se při Začít načisto maže, až když je na všechno místo |
| Dvě karty | stará karta nepíše do hry, která mezitím začala načisto, a hned se načte znovu |
| Rozehraná hra, neodeslané odpovědi | zůstanou v postupu svého hráče. Odesílají se jen pod svým účtem |
| Smazání posledního účtu na telefonu | hraje se dál ve hře bez účtu, když tu nějaká čeká |
| Zkouška vývojáře | tlačítko se nenabízí |

- **Odměny podruhé nejde získat:** první vejce, dárek na začátek, Čistý den, denní odměny do Hnízda i XP dne má hra bez účtu svoje a účet, který tu
  hrál, z ní nedostane nic. Nový účet ji dostane jednou, stejně jako na novém telefonu nebo v anonymním okně.
- **Duel:** rozehraná hra bez majitele jde s tím, kdo z řady odchází. Má-li ten i svou, počká v `duelUcty` pod `<číslo účtu>+`, až ji dohraje.
- **Co tlačítko neumí:** omylem zahranou hru bez účtu nejde přidat k účtu, který tu postup už má. K postupu účtu se dá
  vrátit jen přihlášením.
- **Návrat ke starší verzi** (před dávkou 5) bere hru bez účtu jako další účet: nic se neztratí, jen ji nový účet nedostane.
- Testy: `tests/postup-jiny.test.js` (pád po každém zápisu i se skutečným Hnízdem a duelem), náhodná zkouška v `tests/postup-ucty.test.js`,
  `tests/e2e-postup-ucty.test.js`, okna v `tests/e2e-dialogs-fit.test.js`.

### Rozhodnutí uživatele

1. **Hraní po odhlášení patří poslednímu účtu**, jako u Hnízda. Odhlášený hráč k tomu má tlačítko „Hraje tu někdo jiný“, které začne
   načisto a nic cizího nesmaže. Taková hra se s účtem, který tu postup už má, nespojí (dávka 5).
2. **Účet, který už na telefonu hrál, dostane jednorázovou kopii** toho, co je jen v telefonu (série, opakování, rekordy). XP a odznaky
   ze serveru.
3. **Motiv, talár, rámeček a vzhled Mudrlanta patří hráči.** Zvuk, velikost písma a způsob odpovídání telefonu.
4. XP a odznaky, které už na serveru k jinému účtu přešly, se neopravují. Nejde poznat, čí jsou, a někomu by klesla úroveň.
5. XP nahrané bez účtu a XP v účtu se nesčítají, dál platí vyšší číslo.

### Komu patří který klíč

Všech 142 klíčů z kódu k 24. 12. 2026, i s větví oprav Dobývání (`conquestPaid`, `conquestKicked`). Revize her Hádej nový klíč nepřidaly.

| Klíče (`mudrlant.`) | Vlastník | Dávka |
|---|---|---|
| `bonussync`, `bonusUcty`, počítadla ve `statistiky`, `skladacka`, `sorting`, `snack`, `duelXp` | účet | 1, hotovo |
| `progress`, `learned`, `passport`, `obor`, `goals`, `week`, `rewards`, `prestige`, `prestige-seen`, `perks`, `tourXp`, `freezeLog` | účet | 2, hotovo |
| `stats`, `daily`, `dailyQuiz`, `chain`, `boss`, `modes`, `gold` | účet | 2, hotovo |
| zbytek `statistiky`, `skladacka`, `sorting`, `snack`, `duelXp` (rekordy, sbírka, hra dne, denní strop) | účet | 2, hotovo |
| `look`, `looks`, `avatarColor`, `avatarParts`, `owlAvatar`, `ageSeen` (oslavená podoba Mudrlanta), `settings` (obtížnost, témata a kategorie v mixu) | účet | 2, hotovo |
| `mystery`, `weekendQuiz`, `vahy`, `hadej-co`, `hadej-kde`, `archiv`, `cistyDen`, `bossOdpovedi` | účet | 3, hotovo |
| `session`, `openChallenges`, `finishedChallenges` (rozehraná hra a výzvy) | účet | 2, hotovo |
| `answerStats.queue` | účet, má v sobě majitele | 3, hotovo |
| `review`, `mistakes`, `pulnoc`, `nestLearn`, `leagueSeasons` | účet | 4, hotovo |
| `conquest`, `conquestFinale`, `conquestAsked`, `conquestInvitesSeen`, `conquestKicked` | účet | 4, hotovo |
| `hnizdo`, `hnizdoUcet`, `hnizdoUcty`, `ochranaUcty`, `duel`, `duelUcty` | účet, už oddělené | beze změny, pořadí při střídání a odložené duely při smazání jiného účtu řeší dávka 2 |
| `duelUcet`, `duelLide`, `duelHraje`, `duelLiga`, `duelRamecky`, `quizAccount`, `profileSnapshot`, `giftNotice` | účet, má v sobě majitele | beze změny |
| `bets`, `giftSeen`, `pushOffer`, `tourXpClaim`, `nickAsked`, `avatarAsked`, `reports`, `pendingSnapshots`, `conquestPaid` | víc účtů v jednom klíči | nestřídá se, ale smazání účtu a export berou jen vlastní část |
| `variant`, `sound`, `reviewOn`, `tutorial`, `tips`, `account`, `news`, `schemaSeen`, `errors`, `cas`, `casRekl` | telefon | žádná |
| `history`, `dnesHry`, `hrajDal`, `mapGap`, `fakt`, `wiki`, `answerStats.topic.*`, `pohyb`, `misto`, `hnizdo-predem`, `duelZarizeni`, `cq.lite`, `mystery-zare` | telefon | žádná |
| `nestAlbumBig`, `nestBurzaDruh`, `nestProfileTab`, `nestSpinTip`, `nestPetTip`, `nestUkazatele`, `hadejCo.pravidla`, `quizSkipIntro`, `tourPromo` | telefon | žádná |
| `pendingChallenge`, `pendingConquest`, `pendingGroup`, `referral`, `nickPending`, `quizLogin`, `weekendLogin` | nikdo, čeká na přihlášení | žádná, balíček je nesmí odložit |
| `auth`, v sessionStorage `nav` a `accountDeleted` | přihlášení a záložka | žádná |
| `dev`, `dev.*`, `avatarTest`, `faktTest`, `framesTest`, `giftPopupTest`, `newsTest` | zkouška vývojáře | žádná, při zkoušce se nestřídá |
| `geoQuiz`, `geoQuizFilters`, `geoQuizHistory`, `geoQuizMistakes`, `geoQuizStats`, `geoQuizVariant`, `geoSessionState` (bez předpony) | nejstarší verze | převod při startu musí proběhnout před prvním střídáním |

Na co si dát pozor dál:
- **Světlý a tmavý režim** aplikace neukládá, řídí se nastavením telefonu. Pro každého hráče zvlášť by potřeboval nový přepínač.
  Vlastní velikost písma aplikace taky nemá.
