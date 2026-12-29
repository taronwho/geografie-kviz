## 42. Tipy od Mudrlanta o Hnízdě a novinka Burza (10. 12. 2026)

Přání správce: tip o Burze (v Tipech od Mudrlanta žádný nebyl), současným hráčům až od 11. 12. 2026. Logika `tips.js`, kontext
`app.js` (`tipNest`, `nextTip`), akce `TIP_ACTIONS.burza` a `nest-ui.js` (`nest-burza`), touch při otevření Burzy
`nest-burza-ui.js` (`openBurza`). Testy `tests/tips-hnizdo.test.js` a `tests/tips.test.js`.

- **Oprava: tipy o Hnízdě se dřív nenabízely vůbec.** `app.js` posílal `nest`, `nestForest`, `nestXmas` a `midnight`, ale `pick`
  je nepředal do podmínek (`u`), takže `ready` všech tipů o Hnízdě i Půlnoční výzvy vycházelo vždy nepravdivě. Teď `u` tyto
  hodnoty má, tipy o Hnízdě se nabízejí podle pořadí v poli (za většinou ostatních tipů) a podle denního rozpočtu.
- **Novinka (`news: true`)**: `pick` ji nabídne před ostatními vhodnými tipy (mezi novinkami platí pořadí pole) a projde
  i pravidlem „po 60 spuštěních jen jeden tip za 3 dny“. Denní rozpočet (`dailyBudget`) a odstup 20 minut (`MIN_GAP_MS`) platí
  dál. Obecně použitelné pro další novinky. **`from: 'RRRR-MM-DD'`**: tip se nabídne nejdřív v ten den (`ctx.today`).
- **Tip Burza v Hnízdě** (`burza`, novinka od 11. 12. 2026, `account`, po 3 odpovědích): „Burzu otevřeš tlačítkem s košíkem
  a cenovkou nahoře v Hnízdě i v Tržnici. Vystavíš tam vejce, tvora nebo kartu za peříčka, s pevnou cenou nebo v dražbě, a koupíš, co nabízejí ostatní hráči i Mudrlant.
  Pomůže hledání a Jen co si můžu dovolit.“ Tlačítko **Na Burzu** otevře Hnízdo a nad ním Burzu › Nabídky. Jen s vejcem nebo
  tvorem v Hnízdě (`nest`) a se zapnutými výměnami (`nestTrade`: přihlášený a `Nest.TRADE_ON`, schéma aspoň `TRADE_SCHEMA` nebo
  vývojářská zkouška). Kdo okno Burza otevřel, tip nedostane (`VISITED` `burza`, `deps.touch('burza')` v `openBurza`).
- **Nové tipy o Hnízdě** (bez `news`, v poli za dosavadními tipy o Hnízdě; žádná procenta ani skryté odměny):
  - *Pár v Sovím lese* (`hnizdo-par`, oddíl 37): jen když jsou v lese aspoň dva dospělí stejného druhu, který pár tvoří
    (`nestPairable`, `Nest.pairSp`); kdo pár má (`nestPaired`, `Nest.pairs`), tip nedostane.
  - *Nové jméno pro dospělého* (`hnizdo-jmeno`, oddíl 41): s dospělým v lese.
  - *Balíčky karet* (`hnizdo-balicky`, oddíl 32): s Hnízdem, dokud hráč žádný balíček neotevřel (`nestPackOpened`, `state.bal[…].o`).
  - *Prodej v Tržnici* (`hnizdo-prodej`, oddíl 36): s Hnízdem.
  - *Upozornění z Hnízda* (`hnizdo-upozorneni`, oddíl 38, `account`): jen když aplikace ví, že upozornění na tomhle zařízení
    jsou vypnutá (`nestPush: 'off'` z `pushState`); zapnutá nebo neznámý stav tip nenabídne.
  - *Dárky a výměny s kamarády* (`hnizdo-kamaradi`, oddíly 33 a 33b, `multi`, `account`): se zapnutými výměnami a aspoň jedním přítelem.
- **Oprava textu**: tip Styly karet už neříká „35 stylů“ (stylů je teď víc), ale „jeden z mnoha stylů“.
- **Posilovače (10. 12. 2026)**: tip *Posilovače* (`hnizdo-posilovace`, bez `news`, za ostatními tipy o Hnízdě, po 8 odpovědích):
  „Teplý kámen vylíhne vejce o den dřív. Vitamíny a zlatý pamlsek přidají mláděti den růstu, takže dospěje o den dřív. Dát jde
  jeden posilovač za den. Najdeš je v Hnízdě pod obrázkem v záložce Posilovače, koupit je jde v Tržnici v Lékárně.“ (konec od
  11. 12. 2026, oddíl 43) S Hnízdem (`nest`); kdo už posilovač dal
  (`nestBoosted` v `tipNest`: některý tvor má `c.boost`, v dospělosti se seznam maže), tip nedostane.
- **Výchova do duelu (27. 12. 2026)**: tip *Výchova do duelu* (`hnizdo-vychova`, bez `news`, za ostatními tipy o Hnízdě, po
  9 odpovědích): „Jídlo a hraní rozhodnou, jaký bude tvor v Karetním duelu. Maso, ryby a hmyz mu zvýší útok, rostliny, semínka a sušenky výdrž. Hračky ho učí schopnost. Dostane to, co bude mít nejvíc dní, než vyroste. Jak na tom je, uvidíš v jeho profilu pod Duel.“ S Hnízdem (`nest`). Výchovu popisuje oddíl 135.
- **Tutoriál**: prohlídka má krok **Hnízdo** (`tutorial.js` `nest`, cíl `#nest-row`, na nízké obrazovce čip `[data-nest-chip]`). Kdo vejce
  nemá, tomu se krok vynechá a nepočítá. Nový hráč vejce ze začátku nemá, Mudrlant mu ho nabídne po 15 odpovězených otázkách (oddíl 151).
- **Průvodce při první návštěvě Hnízda** (přání hráče 11. 12. 2026, podrobnější a s cestou zpátky od 28. 12. 2026: „zavede mě to do hnízda,
  řekne ať zahřeju vejce a pak to tady skončí“). Krátké bubliny postupně, jednou za život (`nest-pruvodce-ui.js`, stavová podmínka
  `Nest.guideFor` v `nest-napovedy.js`, testy `tests/nest-pruvodce.test.js` a `tests/e2e-nest-pruvodce.test.js`). Vzhled jako tutoriál
  aplikace: zbytek obrazovky ztlumený (SVG maska s dírami, bez inline stylů), cíl ve zlatém rámečku, bublina s Mudrlantem, „Krok N z M“,
  **Přeskočit** a **Dál** (v posledním kroku **Hotovo**). Klepnutí na zvýrazněný cíl je jako Dál, v posledním kroku ale věc v rámečku rovnou
  použije. Klepnutí mimo bublinu, Přeskočit i Escape průvodce ukončí natrvalo. Co na obrazovce není, se vynechá a nepočítá.

  | Část | Krok | Text |
  |---|---|---|
  | u vejce | Kdy se vylíhne | Tady vidíš, za kolik dní se z vejce vylíhne tvor. Počítají se jen dny, kdy vejce zahřeješ. |
  | | Tržnice (a Burza) | V Tržnici kupuješ věci za peříčka, která dostáváš za hraní. (Na Burze obchoduješ s ostatními hráči.) |
  | | Stavba dalšího hnízda | Z větviček, mechu a vlny postavíš hnízdo pro dalšího tvora. Dostáváš je za hraní a péči. |
  | | Soví les | Sem můžeš poslat dospělé tvory. Budou ti odtud nosit dárky. |
  | | Zásoba a album | Ve Víc najdeš svoje věci, sklad vajec a album svých tvorů a karet. |
  | | Když nemáš čas | Když pár dní nebudeš hrát, zapni hlídání. O hnízdo se postará babička sova. |
  | | Zpátky ke hrám | Ke hrám se vrátíš klepnutím dole na Dnes. Hnízdu stačí jedna krátká návštěva denně. |
  | | Teď zahřej vejce | Klepni na věc v rámečku, nebo ji přetáhni na vejce. Stačí jednou za den. |
  | po vylíhnutí | Jak roste | Tvor povyroste každý den, kdy dostane všechno, co potřebuje. Klepnutím na jméno otevřeš jeho profil. |
  | | Mazlení | Podrž na tvorovi prst a pohladíš ho. Když ho hladíš každý den, sílí vaše Pouto. |
  | | Co dnes potřebuje | V každé horní záložce klepni na jednu věc, nebo ji přetáhni na tvora. Zelená fajfka znamená, že je na dnes hotovo. |

  - **Po vylíhnutí** přijde druhá část tomu, kdo první viděl u vejce (`nap.pruvodceMlade`), nejvýš tři dny od vylíhnutí. Kdo v Hnízdě začne
    rovnou s tvorem, dostane obojí najednou: růst, mazlení, celé Hnízdo a péči.
  - **Komu**: novým hráčům. Stav Hnízda: na místě (hnízdo či krmítko) je vejce nebo tvor, hráč **nemá žádného dospělého tvora**
    a **nikdy se s žádným tvorem nemazlil** (`c.pet` prázdné u všech), nehlídá babička sova a průvodce ještě neviděl. Dlouholetí
    hráči ho tak nedostanou.
  - **Kdy ne**: vypnuté tipy Mudrlanta, běží tutoriál aplikace, zkušební (vývojářský) stav Hnízda (`deps.devTrial`), otevřené
    okno či jiná vrstva (stejný seznam jako u nabídky upozornění), běží proměna tvora. Spouští se 1,3 s po příchodu do Hnízda;
    když mu něco brání, zkusí to při další návštěvě.
  - **Jednou za život**: při ukázání se zapíše `nap.pruvodce` = den do stavu Hnízda (`Nest.seeHint`), který jde do účtu
    a sloučení dvou zařízení bere dřívější den, takže se neukáže ani na druhém zařízení. V den průvodce se bublina „Podrž na mně
    prst.“ ani naučená věta neukážou (průvodce je nahradí; `nest-ui.js` `paint`). Při „omezit pohyb“ rámeček nepulzuje.
  - V testech Hnízda jsou tipy vypnuté, takže se tam průvodce neukáže.
- **Karta K čemu jsou jednou (přání hráče 11. 12. 2026)**: karta K čemu jsou v záložce Posilovače je vidět jen do prvního
  klepnutí; klepnutí ukáže vysvětlení a zapíše `nap.posilovace` (stejně jako průvodce, přes účet), karta pak natrvalo zmizí.
  Prázdná záložka Posilovače vysvětlení dál ukazuje textem a tip *Posilovače* zůstává.
- **Burza v záhlaví jen obrázkem (přání hráče 11. 12. 2026)**: „Nechci, aby pod tlačítkem Burzy byl text.“ Tlačítko má jen
  obrázek košíku s vejci a cenovkou (jako Tržnice vedle), název nese `aria-label` a `title` „Burza“. Tip *Burza v Hnízdě* proto
  říká „tlačítkem s košíkem a cenovkou“.
- **Okno Novinka: Burza (přání správce 11. 12. 2026)**: tip *Burza v Hnízdě* v žárovce skoro nikdo neviděl (jen po faktu dne
  a jen ten, kdo Burzu ještě neotevřel), proto se po příchodu do Hnízda samo ukáže jednorázové okno **Novinka: Burza**
  (`nest-ohlaseni-ui.js`, stavová podmínka `nest-napovedy.js` `Nest.burzaNewsFor`, testy `tests/nest-ohlaseni.test.js`
  a `tests/e2e-nest-ohlaseni.test.js`). Obrázek košíku s cenovkou (stejný jako tlačítko Burzy) a tři řádky: „Vystavíš vejce, tvora
  nebo kartu za peříčka, s pevnou cenou nebo v dražbě.“, „Koupíš, co nabízejí ostatní hráči i Mudrlant.“ a „Burzu otevřeš
  tlačítkem s košíkem nahoře v Hnízdě i v Tržnici.“ Tlačítka **Rozumím** (zavře) a **Na Burzu** (stejně jako tlačítko Burzy
  otevře Burzu › Nabídky, `openBurza('buy')`). Vzhled jako ostatní okna Hnízda (`dialog` v `nest-ui.js`), vejde se na 360 × 640
  světle i tmavě.
  - **Komu**: všem hráčům, kterým se v Hnízdě ukazuje tlačítko Burzy v záhlaví (`[data-nest-burza-chip]`, zapnuté výměny
    `tradeApi()`), i těm, kdo Burzu už otevřeli, a i s vypnutými tipy Mudrlanta.
  - **Jednou za život**: při ukázání se zapíše `nap.novinkaBurza` = den do stavu Hnízda (`Nest.seeHint`, jde do účtu, sloučení
    bere dřívější den), takže se neukáže znovu ani na druhém zařízení. Zároveň se tip *Burza v Hnízdě* zapíše jako viděný
    (`Tips.markSeen` přes `deps.tipSeen`, bez započítání do denního rozpočtu tipů), ať ho žárovka neopakuje.
  - **Kdy ne**: průvodce Hnízdem se v této návštěvě chystá nebo běží (`pending()` v `nest-pruvodce-ui.js`): dvě okna se nevrší,
    novinka počká na další příchod do Hnízda. Dál běží tutoriál aplikace, zkušební (vývojářský) stav Hnízda, otevřené okno či
    jiná vrstva (stejný seznam jako u průvodce), proměna tvora. Spouští se 1,6 s po příchodu do Hnízda či krmítka (průvodce za
    1,3 s se rozhoduje první); když mu něco brání, zkusí to při další návštěvě.
  - Prohlížečové testy Hnízda se zapnutými výměnami mají v zasetém stavu `nap.novinkaBurza`, ať jim okno nepřekáží.
- **Lekce Karetního duelu (23. 12. 2026)**: stejnou značku mají i hrané lekce duelu, `nap.duelZaklady` a `nap.duelTaktika`. Zapíšou se
  při ukázání (`Nest.seeHint` přes `seeHint` v `app.js`), popis v `85-karetni-duel.md` oddíl 85.24.
- **Okno Novinka: Karetní duel (23. 12. 2026)**: `nap.novinkaDuel`. Není v Hnízdě, ale na hlavní obrazovce chvíli po otevření aplikace, i hráči bez
  Hnízda (`openNews` v `app.js`), popis v `85-karetni-duel.md` oddíl 85.39.
- **Fakt od Mudrlanta po použití věci jen poprvé (přání hráče 13. 12. 2026)**: „Tohle se nemůže objevovat pokaždé.“ Bublina
  Mudrlanta s dlouhým faktem po podání barevného pamlsku (`Nest.treatFact`, např. Řasová kulička: „Spirulina je drobná
  modrozelená sinice…“) a po misce s vodou u druhů se zvláštní vodou (`Nest.waterOf(sp).fact`) se ukáže jen poprvé pro každý druh
  věci. Klíč `Nest.factKey(věc, druh)`: `fakt:<id věci>`, u sov `fakt:sova` (fakt o genech), u pohádkově barevných ptáků
  `fakt:barva-plamenak` / `fakt:barva-ptak`, u vody `fakt:voda-<druh>`. Viděno se zapíše do `nap` (`Nest.seeHint`, `factOnce`
  v `nest-pece-ui.js`), jde do účtu a sloučení bere oba klíče s dřívějším dnem; klíčů nejvýš 150. Krátké reakce (animace, srdíčka,
  peříčka, okno Objev!, Na dnes je vše hotovo) zůstávají; Na dnes je vše hotovo přijde po zavření faktu, nebo hned, když fakt už
  nevyskočí. Od 14. 12. 2026 říká fakt i Na dnes je vše hotovo Mudrlant v bublině nahoře ve scéně nad tvorem, s křížkem, po
  částech, fakt zůstane do zavření (oddíl 48, `nest-bublina-ui.js`). Fakt věci je pak v Zásobě (Víc › Zásoba, klepnutí na věc, `[data-zasoba-fact]`, `detail().fact` z `ITEMS.fact`)
  u všech barevných pamlsků. Testy `tests/nest-fakt-jednou.test.js` a `tests/e2e-nest-barvy.test.js`.
