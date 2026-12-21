## 73. Tajemná otázka: včerejší záhada jen do otevření, minulé dny v archivu (21. 12. 2026)

Přání hráče (21. 12. 2026): štítek Záhada s včerejší odpovědí na záložce Dnes se má ukazovat jen do chvíle, než ho hráč otevře. Jakmile se
jednou podívá, zmizí. K minulým záhadám se má jít dostat z dnešní tajemné otázky přes archiv.

### Včerejší záhada na úvodu

- Štítek Záhada (čekající odměny na záložce Dnes, `mystery-reveal`) se ukáže druhý den, když hráč tajemnou otázku hrál nebo aspoň otevřel.
- Po prvním otevření (`openMystery({ past: true })` v `app.js`) se záznamu dne zapíše `dismissed` (`seenMysteryReveal`) a štítek zmizí.
  Skrýt ho jde i bez otevření křížkem v okně Co dnes čeká (`mystery-dismiss`).
- Obrazovka včerejší záhady má místo tlačítek Skrýt z úvodu a Dnešní otázka tlačítka Minulé dny a Dnešní otázka.
- Test: `tests/e2e-mystery.test.js` (druhý den: po otevření je `dismissed` a štítek na úvodu není).

### Minulé dny v archivu

- **Vstup:** odkaz **Minulé dny** na obrazovce dnešní záhady (vedle Zpět domů) i včerejší (vedle Dnešní otázka), jakmile má Tajemná otázka
  aspoň jeden minulý den (`archiveApi.has('mystery')`). Otevře kalendář jen Tajemné otázky (`Archiv · Záhada`). Dlaždice Záhada je i
  v okně Archiv denních her (oddíl 65).
- **Rozsah:** od 17. 11. 2026 do včerejška. Tajemná otázka běží od 13. 11., ale až od 17. 11. (`DAILY_STABLE_FROM`) se možnosti poslední
  nápovědy skládají jen z dat (`stableChoices`). Dřív závisely na načtení Wikipedie a otázku toho dne by nešlo spolehlivě sestavit znovu
  (stejná hranice jako u Dnešních otázek). Otázka uložená na serveru (zamrzlé denní módy, `daily_snapshots_get`, čte i host) má přednost,
  jinak se sestaví ze semínka dne a dat, jak vypadala ten den (`composeMysteryRound(day, { claim: false })`, nic se neukládá).
- **Den odehraný v ten den** (záznam v `mudrlant.mystery`, drží se 40 dní): výsledek jako u včerejší záhady (odpověď, tipy, všechny
  nápovědy, jak si vedli ostatní), hrát ani XP ne. Otevření zapíše `dismissed`, štítek Záhada pak zmizí i z úvodu. Když otázka sestavená
  znovu nesedí na položku ze záznamu dne, nápovědy se neukážou (odpověď a popis jsou ze záznamu).
- **Nehraný den se hraje:** začíná 1. nápovědou, další odkryje tlačítko **Další nápověda** (`mystery-archiv-clue`). 3 tipy a body jako
  v běžné hře: 10 s 1. nápovědou, s každou další nápovědou a za každý špatný tip o bod méně, aspoň 1. Skoro správný tip se nepočítá.
  Po vyřešení nebo třetím špatném tipu odpověď a všechny nápovědy.
- **XP:** polovina základu `Mystery.xpFor(body)` = 10 + 2 × body, tedy 6 až 15 XP, přes `archiveFinish('mystery', …)` se stropem 5 her
  s XP za den jako u ostatních her. Nevyřešené kolo XP nedá. Výsledek jde do `mudrlant.archiv` (`days[den].mystery`), ne do
  `mudrlant.mystery`. Rozehrané kolo se neukládá (otázka i tipy jsou jen v paměti).
- **Na server nic:** žádný tip (`mystery_guess`), uložení otázky (`settleSnapshot`), série, Hnízdo (`nestGame`, `Nest.note`), odznaky,
  cíle týdne ani statistiky dne. Výsledek z archivu se nesdílí.
- **Porovnání:** po dohrání a u odehraného dne `mystery_stats` a `mystery_friends`, jen ke čtení. Server je dává jen za posledních 30 dní
  (`mystery_visible`), u staršího dne je věta „Výsledky ostatních jsou jen za posledních 30 dní.“ (`Mystery.statsOpen`, `STATS_DAYS`).
  Den, kdy nikdo nehrál: „Ten den nikdo z hráčů nehrál.“ Host vidí výzvu k přihlášení.
- **Okno hry:** v hlavičce `Archiv · 19. 11.`, nahoře `Archiv · Tajemná otázka · 19. 11.`, dole tlačítka **Archiv** a **Zpět domů**,
  šipka zpět vede do okna archivu.
- **Meze:** den starší než 40 dní nebo hraný na jiném zařízení archiv nepozná jako odehraný (jako u ostatních her) a nabídne ho hrát.
  XP z archivu dá jen poprvé.
- **Kód:** `mystery.js` (`archiveRound`, `archiveClue`, `archiveTip`, `archiveDone`, `archiveBase`, `archiveNote`, `statsOpen`,
  `screenHtml` s `view.archive`, `pastLink`, `statsOld` a `xpNote`), `app.js` (`composeMysteryRound`, `openMysteryArchive`,
  `nextArchiveMysteryClue`, `submitArchiveMysteryTip`, `judgeMysteryTip` společný s dnešní záhadou, `archivePlayed`), `dnes-archiv.js`
  (`GAMES`: `mystery`).
- **Testy:** `tests/mystery-archiv.test.js` (body, XP, obrazovka, 30 dní, v archivu žádné volání serveru ani Hnízda), `tests/dnes-archiv.test.js`
  (rozsah od 17. 11., XP), `tests/e2e-mystery.test.js` (Minulé dny z dnešní záhady, hraní s Další nápovědou, půlka XP, odehraný den,
  žádný `mystery_guess`, 360×640 světlý a 390×780 tmavý), `tests/e2e-archiv.test.js` (dlaždice Záhada v kalendáři).
