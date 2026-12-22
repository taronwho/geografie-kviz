## 73. Tajemná otázka: včerejší záhada jen do otevření, minulé dny v archivu (21. 12. 2026), položka bez opakování v tématu (22. 12. 2026, platí od 23. 12.)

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

### Položka dne se v tématu neopakuje (22. 12. 2026, platí od 23. 12.)

Hlášení hráče (22. 12. 2026): Tajemná otázka 22. 12. byl Richard Feynman (Fyzika) a ten samý byl už 7. 12. Položka se dřív vybírala
každý den nezávisle (z kandidátů tématu ta s nejmenším otiskem semínka dne), takže se z pár desítek kandidátů mohla vrátit už po dvou
týdnech. Výpočet ukázal i další opakování: vlajka Děčína 2. 1. 2027 (už 22. 11.), Strakonice 28. 12. a 14. 1., Harry Kane 9. 1. a 15. 1.,
Apatit 20. 12. a 29. 1.

- **Pravidlo** (`NO_REPEAT_FROM` = 23. 12. 2026, `pickItem` v `mystery.js` s historií): z kandidátů dne (`candidatesOf`, beze změny) se
  berou jen ty, které téma od 17. 11. 2026 (`HISTORY_FROM`) ještě nemělo, a z nich ta s nejmenším otiskem jako dřív. Mění se tak jen dny,
  kdy by staré pravidlo vybralo opakování (za rok od 23. 12. 54 dní z 366).
- **Okno:** všechny dny tématu od 17. 11. 2026, prvního dne Tajemné otázky v Archivu denních her, tedy dokud téma nevyčerpá zásobu. Dny
  před 23. 12. se do historie počítají starým pravidlem, jak se hrály. 22. 12. tak zůstává Feynman, ale ve Fyzice znovu nepřijde, dokud se
  nevystřídá všech 99 kandidátů.
- **Vyčerpaná zásoba:** když téma vybralo všechny své kandidáty, přijde ten nejdéle nepoužitý (pak se jde dokola ve stejném pořadí). Za rok
  se to týká jen Vlajek a znaků (13 kandidátů na asi 26 dní, opakování od července 2027, vždy asi po sedmi měsících). Ostatní témata mají
  59 (Film) až 347 (Biologie) kandidátů, víc než za rok potřebují.
- **Stejné pro všechny:** dřívější výběry tématu se počítají z jeho dnů (`topicDays`, v každém bloku témat právě jeden) a z dat, jak
  vypadala v ten den (`itemsAsOf`). Výsledek závisí jen na semínku dne a datech, ne na hráči, pořadí položek (kromě pořadí známosti
  v kategorii, ze kterého `candidatesOf` bere nejznámější čtvrtinu) ani na tom, v jakém pořadí se dny otevírají.
- **Dny před 23. 12. 2026 beze změny** (archiv, uložené výsledky). Bez historie vrací `pickItem` původní výběr jen ze dne.
- **Zapojení:** `app.js` `mysteryPick` předává seznam témat a celá data tématu, takže pravidlo platí pro dnešní otázku i pro kolo
  z Archivu (`composeMysteryRound`). Otázka zamrzlá na serveru (`frozenQuestions`) má dál přednost.
- **Rychlost:** historie se spočítá jednou na data tématu a pak se jen prodlužuje (mezipaměť v `mystery.js`, `itemsAsOf` se po posledním
  dni se změnou úrovní už nevolá). Den za rok dopředu (asi 25 dní tématu) poprvé v čerstvém procesu Node 6 až 25 ms podle tématu, staré
  pravidlo 2 až 13 ms. Další den nebo den v Archivu už z mezipaměti. V telefonu jde o desítky milisekund navíc jen při prvním otevření.
- **Jen v tématu, ne napříč tématy** (rozhodnutí 22. 12. 2026): stejná položka je v kandidátech dvou témat jen u 61 položek (stavby
  v Zeměpisu a Architektuře nebo Umění, osobnosti v Historii a Literatuře nebo Fyzice, plodiny v Biologii a Jídle). Hlídat i je by znamenalo
  stáhnout při otevření Tajemné otázky data všech 16 témat (megabajty, pomalé v telefonu a bez sítě nemožné). Za rok od 23. 12. 2026 taková
  dvojice nevyjde ani jednou, a kdyby vyšla, otázka v jiném tématu má jiné nápovědy.
- **Pozor při změně dat:** nová známá položka bez data `ks` (známá od) nebo jiné pořadí v kategorii může změnit výpočet dřívějších dnů
  (jako u starého pravidla) a položka, která se v takový den opravdu hrála, se pak může jednou vrátit. Nové známé položky proto s `ks`.
- **Testy:** `tests/mystery-opakovani.test.js` (rok dopředu bez opakování, dokud je zásoba, pak nejdéle nepoužitá, hlášená opakování,
  1. 11. – 22. 12. 2026 jako staré pravidlo, jiná kopie dat, pořadí položek i dotazů, vymyšlená data, zapojení v `app.js`, rychlost),
  `tests/denni-sameness.test.js` (stejnost pro dva hráče, pořadí kategorií a dnů).
