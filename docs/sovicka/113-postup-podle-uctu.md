## 113. Postup podle účtu: Statistiky a počítadla her má na společném telefonu každý svoje (24. 12. 2026)

Rozhodnutí uživatele z 24. 12. 2026: když se na jednom telefonu střídají dva účty, oddělí se podle účtu celý postup, stejně jako Hnízdo
(oddíl [108](108-dva-ucty-a-do-hnizda.md)). Dělá se to po dávkách, hotová je první.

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
- **Ostatní zatím míchá dál:** XP, odznaky, poznané položky, Pas a vše z tabulky níž.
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

### Co se ještě míchá

| Data | Dnes při přihlášení jiného účtu |
|---|---|
| XP a odznaky (`progress`) | přejdou i na server, natrvalo a do týdenního pořadí Skupin |
| Poznané položky, Pas, Můj obor, odměny, truhly, diplomy | sjednotí se, i na serveru |
| Rámeček a titul (`look`) | zapíšou se do profilu druhého hráče |
| Série Dnešních otázek, týdenní cíle, Kronika, rekordy, Zlatá otázka, opakování, chyby | společné v telefonu |
| Boss, Řetězovka, Kvíz dne, Váhy, Hádej | druhý hráč má utracené pokusy a hotové dny prvního, neodeslané odpovědi může přepsat |
| Tajemná otázka | neodeslaný tip odejde pod cizím účtem |

### Rozhodnutí uživatele

1. **Hraní po odhlášení patří poslednímu účtu**, jako u Hnízda. Odhlášený hráč k tomu dostane tlačítko „Hraje tu někdo jiný“, které začne
   načisto a nic cizího nesmaže.
2. **Účet, který už na telefonu hrál, dostane jednorázovou kopii** toho, co je jen v telefonu (série, opakování, rekordy). XP a odznaky
   ze serveru.
3. **Motiv, talár, rámeček a vzhled Mudrlanta patří hráči.** Zvuk, velikost písma a způsob odpovídání telefonu.
4. XP a odznaky, které už na serveru k jinému účtu přešly, se neopravují. Nejde poznat, čí jsou, a někomu by klesla úroveň.
5. XP nahrané bez účtu a XP v účtu se nesčítají, dál platí vyšší číslo.

### Návrh dalších dávek

Společný základ je modul `postup-ucty.js` podle vzoru `nest-ucty.js`. Klíče v telefonu patří vždy tomu, kdo je na řadě. Při přepnutí se
všechny klíče účtu odloží do jednoho balíčku (`mudrlant.ucet.<id>`), vezme se balíček nového účtu a aplikace se jednou načte znovu.
Čí data jsou na řadě, drží `mudrlant.postupUcet` (`uid`, rozdělané střídání `to`). Databáze se nemění.

- **Postup výměny:** odložit, zapsat `to`, vyměnit klíče, zapsat majitele, smazat balíček. Každý krok jde zopakovat. Když balíček chybí
  a `to` je zapsané, výměnu dokončila jiná karta a jen se zapíše majitel. Balíček nového účtu se zakládá prázdný, aby bylo poznat, že platí.
- **Balíček si pamatuje, které klíče obsahuje.** Klíč přidaný až v další dávce se nebere jako prázdný, ale projde přechodem.
- **Účet, který je na telefonu poprvé:** XP nahrané, než účet odpoví, se k XP z účtu přičtou. Snímek týdenních cílů se posune o poznané
  položky z účtu, jinak se cíl „Poznej 15 nových položek“ splní sám.
- **Přechod:** dosavadní data dostane účet, který se na telefonu naposledy sloučil. Druhý známý účet dostane kopii (rozhodnutí 2).

| Dávka | Obsah |
|---|---|
| 2 | Modul a všechno, z čeho se počítají XP a odznaky, naráz. Po částech by jeden hráč dostal odznak nebo cíl za druhého. I vzhled, smazání účtu, export a `soukromi.html` |
| 3 | Zbylé denní hry a neodeslané výsledky. Odhlášení odešle, co čeká |
| 4 | Opakování, chyby, drobný stav Dobývání a nejlepší liga jen svého účtu. Odložené duely ostatních přežijí smazání účtu (dnes zmizí) |
| 5 | Tlačítko „Hraje tu někdo jiný“ u odhlášeného hráče a spojení hosta s účtem, který už na telefonu balíček má: počítadla se sečtou, sbírky sjednotí, XP platí vyšší |

### Komu patří který klíč

Všech 142 klíčů z kódu k 24. 12. 2026, i s větví oprav Dobývání (`conquestPaid`, `conquestKicked`). Revize her Hádej nový klíč nepřidaly.

| Klíče (`mudrlant.`) | Vlastník | Dávka |
|---|---|---|
| `bonussync`, `bonusUcty`, počítadla ve `statistiky`, `skladacka`, `sorting`, `snack`, `duelXp` | účet | 1, hotovo |
| `progress`, `learned`, `passport`, `obor`, `goals`, `week`, `rewards`, `prestige`, `prestige-seen`, `perks`, `tourXp`, `freezeLog` | účet | 2 |
| `stats`, `daily`, `dailyQuiz`, `chain`, `boss`, `modes`, `gold` | účet | 2 |
| zbytek `statistiky`, `skladacka`, `sorting`, `snack`, `duelXp` (rekordy, sbírka, hra dne, denní strop) | účet | 2 |
| `look`, `looks`, `avatarColor`, `avatarParts`, `owlAvatar` | účet | 2 |
| `mystery`, `weekendQuiz`, `vahy`, `hadej-co`, `hadej-kde`, `archiv`, `cistyDen`, `bossOdpovedi` | účet | 3 |
| `session`, `openChallenges`, `finishedChallenges`, `answerStats.queue` | účet | 3 |
| `review`, `mistakes`, `pulnoc`, `nestLearn`, `leagueSeasons` (jen nejlepší liga, zbytek majitele má) | účet | 4 |
| `conquest`, `conquestFinale`, `conquestAsked`, `conquestInvitesSeen`, `conquestKicked` | účet | 4 |
| `hnizdo`, `hnizdoUcet`, `hnizdoUcty`, `ochranaUcty`, `duel`, `duelUcty` | účet, už oddělené | beze změny, jen pořadí při střídání (2) a smazání duelů (4) |
| `duelUcet`, `duelLide`, `duelHraje`, `duelLiga`, `duelRamecky`, `quizAccount`, `profileSnapshot`, `giftNotice` | účet, má v sobě majitele | beze změny |
| `bets`, `giftSeen`, `pushOffer`, `tourXpClaim`, `nickAsked`, `avatarAsked`, `reports`, `pendingSnapshots`, `conquestPaid` | víc účtů v jednom klíči | nestřídá se, ale smazání účtu a export musí brát jen vlastní část (2) |
| `variant`, `sound`, `reviewOn`, `tutorial`, `tips`, `account`, `ageSeen`, `news`, `schemaSeen`, `errors`, `cas`, `casRekl` | telefon | žádná |
| `history`, `dnesHry`, `hrajDal`, `mapGap`, `fakt`, `wiki`, `answerStats.topic.*`, `pohyb`, `hnizdo-predem`, `duelZarizeni`, `cq.lite`, `mystery-zare` | telefon | žádná |
| `nestAlbumBig`, `nestBurzaDruh`, `nestProfileTab`, `nestSpinTip`, `nestPetTip`, `hadejCo.pravidla`, `quizSkipIntro`, `tourPromo` | telefon | žádná |
| `settings` (obtížnost, témata a kategorie v mixu) | zatím telefon | čeká na rozhodnutí, doporučení: hráči, dávka 4 |
| `pendingChallenge`, `pendingConquest`, `pendingGroup`, `referral`, `nickPending`, `quizLogin`, `weekendLogin` | nikdo, čeká na přihlášení | žádná, balíček je nesmí odložit |
| `auth`, v sessionStorage `nav` a `accountDeleted` | přihlášení a záložka | žádná |
| `dev`, `dev.*`, `avatarTest`, `framesTest`, `giftPopupTest`, `newsTest` | zkouška vývojáře | žádná, při zkoušce se nestřídá |
| `geoQuiz`, `geoQuizFilters`, `geoQuizHistory`, `geoQuizMistakes`, `geoQuizStats`, `geoQuizVariant`, `geoSessionState` (bez předpony) | nejstarší verze | převod při startu musí proběhnout před prvním střídáním |

Na co si dát v dávce 2 pozor:
- **Hlídací test:** projde kód a spadne, když v něm je klíč `mudrlant.*`, který seznam v `postup-ucty.js` nezná. Nový klíč tak nejde zapomenout.
- **Pořadí při střídání:** nejdřív balíček účtu, potom ochrany série a počítadla. Díly z `ochranaUcty` a `bonusUcty` si balíček vezme, když se
  účet přihlásí poprvé po aktualizaci, a dál už nevznikají.
- **XP připsané po odpovědi serveru** (Dobývání, turnaj, duel, sázky) se zapíše, jen když postup v telefonu patří účtu, který se ptal.
  `conquestPaid` si u účtu poznamená výplatu hned s XP, takže ve špatném balíčku by odměna chyběla napořád.
- **Klíče s víc účty najednou:** export dnes vydá i záznamy ostatních (čísla účtů, neodeslaná hlášení a snímky otázek) a smazání účtu je
  smaže i jim.
- **`conquestAsked` rozlišuje jen hry, ne hráče.** Po opravách Dobývání v něm je i zavřená otázka s ubranými možnostmi, takže dva hráči
  téže hry na jednom telefonu by si ji předali. Stejně `conquestInvitesSeen` a `conquestKicked`: okno uvidí jen první z nich.
- **Světlý a tmavý režim** aplikace neukládá, řídí se nastavením telefonu. Pro každého hráče zvlášť by potřeboval nový přepínač.
  Vlastní velikost písma aplikace taky nemá.
