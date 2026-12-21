## 65. Archiv denních her: minulé dny za půlku XP a porovnání s ostatními (20. 12. 2026, schéma 88)

Přání hráče (20. 12. 2026): u všech denních her archiv, aby si hráč, který přijde později, zahrál i minulé dny. Volby uživatele: **malé XP se
stropem**, rozsah **od začátku každé hry** a **porovnání s ostatními vždy**, vstup **obojí** (okno Všechny hry dne i odkaz v každé hře).

### Co archiv nabízí

| Hra | Minulé dny od | Základ XP v ten den | Z archivu (půlka) |
|---|---|---|---|
| Dnešní otázky (každé téma zvlášť) | 17. 11. 2026 | XP za odpověď + 15 za dnešní otázku | polovina |
| Kvíz dne | 23. 11. 2026 | XP za odpovědi + 30 za dokončení | 15 až 165 |
| Řetězovka | 13. 11. 2026 | 2 XP za bod + 10 za celý řetěz | polovina |
| Řazení dne | 13. 11. 2026 | 20 + 10 napoprvé | 10 až 15 |
| Váhy dne | 13. 11. 2026 | 20 + 10 bonus | 10 až 15 |
| Skládačka dne | 13. 11. 2026 | 15 + 2 za tip | 8 až 9 |
| Tajemná otázka | 17. 11. 2026 | 10 + 2 × body | 6 až 15 |

- **Hry i ze dnů před svým spuštěním** (přání hráče 21. 12. 2026, „v archivu vidím jen 4 hry“): Řazení a Skládačka (spuštěné 26. 11.),
  Váhy a obě hry Hádej (spuštěné 20. 12.) mají archiv od 13. 11. 2026 jako Řetězovka. Hra dne se počítá jen z data a dat (semínko dne,
  pořadí podle čísla dne), takže i dřívější den dá platnou hru, kterou jen nikdo nehrál, a od spuštění vychází stejně jako ten den.
  Do starších dnů Vah nejde ani položka vyřazená až od 21. 12. (`PLAYED_FROM` ve `vahy.js`). Od 23. 11. má tak každý den devět her,
  17. až 22. 11. osm (bez Kvízu dne), 13. až 16. 11. šest (bez Dnešních otázek, Kvízu dne a Tajemné otázky). U dne s víc než čtyřmi hrami
  jsou tečky v kalendáři ve dvou řadách (`DOT_COLS` v `dnes-archiv-ui.js`, devět her po pěti), aby se vešly do dlaždice na 360 px.
  Den s devíti a více hrami má zhuštěné dlaždice ve třech sloupcích bez řádku stavu (stav je v tečce v rohu a v popisku pro čtečku)
  a po výběru dne je věta o XP krátce vedle data („Půlka XP, dnes ještě 5 her“), celá věta je vidět před výběrem dne. Okno se tak vejde
  na 360×640 i v měsíci se šesti týdny.
- **Kvíz dne** (přání hráče 21. 12. 2026, „Proč není v archivu kvíz dne?“, při stavbě archivu se zapomněl): minulé dny od **23. 11. 2026**.
  Kvíz dne běží od 8. 11., ale deset otázek dne se skládá z témat dne (`DailyQuiz.slotsFor` nad skupinami témat) a 22. 11. večer přibyla
  témata Technika a Jídlo a pití: pro 22. 11. a dřív by vyšla jiná témata dne. Od 23. 11. jsou skupiny, pořadí témat i pravidla výběru
  (`BALANCED_FROM`, `DAILY_STABLE_FROM`, mapa od `DAILY_MAPS_FROM`, Časové souvislosti od 14. 11.) stejné jako teď.
  - **Otázky toho dne:** nejdřív otázky uložené na serveru (`daily_snapshots_get`, `question_snapshots_get`, jen se čtou), jinak ze semínka
    dne (`mudrlant-kviz-dne-<den>:otazka:<i>`) a dat, jak vypadala ten den (`ctxAsOf`), s pravidly zakrývání a možností podle dne otázky.
    Sestavená otázka se na server neukládá (žádný `question_snapshot_claim`).
  - **Hraje se jako běžný Kvíz dne:** deset otázek s výběrem z možností, čas, nápovědy za bod, parťák jednou za kvíz. Pokus je jen v paměti:
    po návratu do archivu a zpět pokračuje stejnou otázkou, dohraný den jde hrát znovu (už bez XP). Nic se neposílá na server
    (`daily_quiz_start`, `daily_quiz_answer`), nic se nezapíše do `mudrlant.dailyQuiz`, série Kvízu dne, pořadí, statistik, chyb, opakování,
    pasu, Hnízda, odznaků ani cílů.
  - **XP:** polovina z XP za odpovědi (správně 10 + 5 × body, špatně 2, Nevím 0) a 30 za dokončení. XP za sérii ani 20 za kvíz bez chyby
    ne. Strop 5 her a den odehraný v ten den (místní dny Kvízu dne i dny z účtu) jako u ostatních her.
- Vždy do včerejška, dnešek hraje hráč v běžné hře. Obsah minulého dne je stejný jako v ten den (Řetězovka z kalendáře zmrazených řetězů,
  Dnešní otázky přes `dailyPicker(topic, day, { archive: true })`, ostatní hry ze semínka dne).
- **XP:** polovina základu hry (`DnesArchiv.half`, zaokrouhleno, aspoň 1), bez XP za sérii a bez bonusů za všechna témata. Nejvýš
  **5 her z archivu s XP za den** (počítá se podle dnešního data), další jen pro radost. Den, který hráč odehrál v ten den (místní historie
  hry), nebo už v archivu, XP nedá, hrát ho jde. Řetězovka bez bodů se zapíše bez XP a do stropu se nepočítá.
- **Nic jiného se nepočítá:** série dnů, odměny Hnízda (`nestGame`, `Nest.note`), odznaky, cíle týdne, statistiky dne, oblíbenost Her dne,
  pas ani pořadí na serveru (`chain_submit`, `minigame_submit`, `answer_stats` se nevolají). XP jde jen do postupu (`awardArchiveXp`).
  Rozehraná dnešní hra zůstane (archiv neukládá rozehrané kolo).
- **Porovnání:** po dohrání Řetězovky, Řazení, Vah, Skládačky, Kvízu dne a Tajemné otázky se ukáže, jak ten den hráli ostatní (Řetězovka
  `chain_day_stats`, Tajemná otázka `mystery_stats` a `mystery_friends` jen za posledních 30 dní, Kvíz dne `daily_quiz_board`
  a `daily_quiz_friends` také jen za posledních 30 dní a jen přihlášenému, ostatní `minigame_board` a `minigame_friends`), jen ke čtení.
  U Kvízu dne věta, na které místo by výsledek z archivu ten den stačil („Tvůj výsledek by ten den stačil na 3. místo z 41 hráčů.“),
  a pořadí dne a přátel s tímto výsledkem na jeho místě (skutečný řádek hráče z toho dne nahradí, jeho skutečné místo je ve větě).
  Starší den: „Pořadí Kvízu dne je jen za posledních 30 dní.“ Bez změny schématu: starší dny by potřebovaly novou funkci v SQL. Dnešní otázky mají místo statistik dne větu o XP z archivu. Kdo ten den nehrál, vidí „Ten den nikdo
  z hráčů nehrál.“, host výzvu k přihlášení.

### Vstup a okna

- **Všechny hry dne** (záložka Dnes): dlaždice Archiv (`data-all-archiv`, bez `data-game`, takže se nepočítá do oblíbenosti her) otevře okno
  **Archiv denních her**: kalendář měsíce (šipky mezi měsíci jen v rozsahu her), u dne barevné tečky (zelená = hráno v ten den, modrá =
  v archivu, šedá = nehráno), dnešek jen označený. Klepnutí na den ukáže dlaždice her, které ten den existovaly, a větu o XP a stropu.
- **Minulé dny** v každé hře: v okně Dnešní otázky (vedle nadpisu), v úvodu Řazení, Vah a Skládačky, na úvodu Kvízu dne (vedle zaškrtnutí
  Příště úvod nezobrazovat) a na jeho výsledku (vedle Zpět domů), na obrazovce dnešní i včerejší Tajemné otázky. Otevře stejný kalendář jen pro tu hru (`Archiv · Řazení`, `Archiv · Záhada` a podobně).
- Dnešní otázky v archivu: po výběru dne okno s tématy toho dne (`Otázky · 20. 12.`), po odpovědi **Zpět do archivu**.
- Ve hře z archivu je v hlavičce `Archiv · 21. 12.` (u Kvízu dne `Archiv · 21. 12. · 3/10`), výsledek má místo Výběru tlačítko **Archiv**
  a šipka zpět vede do okna archivu. Kvíz dne z archivu začne rovnou první otázkou (úvod je jen u dnešního) a výsledek nemá sdílení ani sérii.

### Kód

- `dnes-archiv.js` (logika, `DnesArchiv`): rozsahy her (`GAMES`), kalendář (`monthGrid`, `monthRange`), stav `mudrlant.archiv`
  (`{ v: 1, days: { den: { 'daily:<téma>' | quiz | chain | sorting | vahy | puzzle | hadej-co | hadej-kde | mystery: { at, xp, note, ok } } }, xp: { day, games } }`),
  `finish` (důvod `xp`, `before`, `again`, `cap`, `zero`, `none`), `xpNote`, `xpLabel`, `marks`.
- `dnes-archiv-ui.js` (okna, `MudrlantDnesArchivUi.create(ctx)`): kalendář, výběr dne, témata Dnešních otázek. `app.js` ho skládá
  (`archiveCtl`, akce `archiv-open` a `archiv-back`) a hrám dává `deps.archive` (`finish`, `open`, `back`, `label`).
- Hry: `chain.js` (`openArchive`), `sorting.js`, `vahy-ui.js`, `puzzle.js` (`startArchive`), Dnešní otázky v `app.js` (`startDailyArchive`),
  Kvíz dne v `daily-quiz-archiv.js` (pokus, XP, místo v pořadí, výsledek) a `app.js` (`startQuizArchive`, pokus s `archive: true`, který
  `storeQuiz` neukládá a `syncQuiz` neposílá), Tajemná otázka v `app.js` (`openMysteryArchive`, pravidla v oddílu 73).
  Pořadí dne (`minigame-rank.js`) má režim archivu: jen čte, nic neposílá.
- Testy: `tests/dnes-archiv.test.js`, `tests/e2e-archiv.test.js`, Kvíz dne `tests/daily-quiz-archiv.test.js`, Tajemná otázka `tests/mystery-archiv.test.js` a `tests/e2e-mystery.test.js`,
  SQL `tests/sql-chain.test.js` a `tests/sql-minigame-rank.test.js`.

### Schéma 88

- `chain_day_stats`, `minigame_board` a `minigame_friends` čtou i dny starší než 30 dní (nejstarší 1. 11. 2026). Data se nemažou, jiná
  změna ve schématu není. `supabase/aktualizace-87-na-88.sql`.
