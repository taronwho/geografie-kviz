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
- **Tip Burza v Hnízdě** (`burza`, novinka od 11. 12. 2026, `account`, po 3 odpovědích): „Burzu otevřeš tlačítkem Burza
  nahoře v Hnízdě i v Tržnici. Vystavíš tam vejce, tvora nebo kartu za peříčka, s pevnou cenou nebo v dražbě, a koupíš, co nabízejí ostatní hráči i Mudrlant.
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
  jeden posilovač za den. Najdeš je v Hnízdě pod obrázkem v záložce Posilovače.“ S Hnízdem (`nest`); kdo už posilovač dal
  (`nestBoosted` v `tipNest`: některý tvor má `c.boost`, v dospělosti se seznam maže), tip nedostane.
- **Tutoriál**: prohlídka má za Dnešními otázkami krok **Hnízdo** (`tutorial.js` `nest`, cíl `#nest-row`, na nízké obrazovce čip
  `[data-nest-chip]`): „Tady se staráš o sovičku z vejce. Stačí jedna krátká návštěva denně.“ Nový hráč řádek Hnízda ještě nemá
  (nabídka vejce přijde po pár dnech hraní), krok se pak vynechá a do počítadla „Krok N z M“ se nepočítá (`hidden`); jakmile ho
  tutoriál uvidí, počítá se i mimo záložku Dnes. Testy `tests/tutorial.test.js` a `tests/e2e-tutorial.test.js`.
