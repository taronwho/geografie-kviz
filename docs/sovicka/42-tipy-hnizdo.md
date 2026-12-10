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
- **Tip Burza v Hnízdě** (`burza`, novinka od 11. 12. 2026, `account`, po 3 odpovědích): „V Hnízdě klepni na Víc a pak na Burzu.
  Vystavíš tam vejce, tvora nebo kartu za peříčka, s pevnou cenou nebo v dražbě, a koupíš, co nabízejí ostatní hráči i Mudrlant.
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
