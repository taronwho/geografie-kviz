## 36. Prodej v Tržnici (6. 12. 2026, pro všechny, bez serveru)

Věci ze zásoby jde prodat zpátky za peříčka. Tržnice má záložku **Prodat** (Zboží, Vejce, Sklad, Prodat). Barevné pamlsky jsou od 30. 12. 2026 kategorie na kartě Zboží (do té doby vlastní záložka). Logika
`nest.js` (oddíl „Prodej předmětů v Tržnici“: `itemSellPrice`, `sellList`, `sellItem`), okno `nest-ui.js` (`confirmSellItem`). Testy
`tests/nest-trznice-prodej.test.js` a `tests/e2e-nest-trznice-prodej.test.js`. Burzy (oddíl 34) se netýká.

- **Ceny** (`SELL_RATE = 0.7`): 70 % ceny z Tržnice, zaokrouhleně, aspoň 1 peříčko. Koupit a hned prodat se tak nikdy nevyplatí.
  Příklady: 6 → 4, 8 → 6, 12 → 8, 20 → 14, 25 → 18, 30 → 21. Vzácné věci mají hodnotu `SELL_VALUE`, která má přednost před
  cenou z Tržnice: lékárnička 25 (prodej 18), zlatý pamlsek, vitamíny a teplý kámen 20 (prodej 14), babička sova 40 (prodej 28).
  Lékárnička a posilovače se od 11. 12. 2026 v Tržnici kupují za 80 peříček (oddíl 43), prodávají se dál za 18 a 14.
  Materiál na stavbu (větvičky, mech, vlna) `MAT_SELL` = 2 peříčka za kus.
- **Záložka Prodat**: mřížka po třech, která se posouvá jako zboží (`.hn-list`, oddíl 138), s obrázkem, počtem v zásobě a cenou za kus, pořadí
  jídlo a péče, léky, lepší věci, výbava, výzdoba, materiál. Pod mřížkou věta o cenách. Prázdná zásoba: „Zásoba je prázdná.“
- **Okno prodeje**: kolik mám a cena za kus, krokovač − / + a **Vše (N)** (nejvýš 99 naráz), tlačítko **Prodat za X**. Prodej za
  20 a víc peříček, vzácná věc nebo věc, která se v Tržnici nekoupí, se potvrzuje zaškrtnutím **Opravdu chci prodat**.
- **Ozdoba, která visí** v hnízdě nebo na jiném místě (`state.dz`): v mřížce má špendlík, okno řekne „Ozdoba je teď v hnízdě.
  Prodejem ji sundáš.“ a prodej ji sundá (`takeDown`). Bez toho by `sellItem` prodej odmítl.
- **Bez zdvojení**: prodané kusy ubírá počítadlo spotřeby zařízení `dev.u` (jako použití), peříčka jsou odměna pod jedinečným klíčem
  `trhp|<zařízení>|<čas v base36>` (při shodě času `-1`, `-2`). Sloučení zařízení vezme každou odměnu i každý úbytek jednou.
- **Souběh na dvou zařízeních**: prodá-li (nebo spotřebuje) hráč tentýž poslední kus naráz na dvou zařízeních, po sloučení by
  zásoba klesla pod nulu a dluh by spotřeboval další odměny. Sloučení to vyrovná: co by bylo pod nulou, se zapíše do vyrovnání
  zásoby `state.sf` (`settleStock`; sloučení bere u každé věci větší vyrovnání, takže se nic nevyrovná dvakrát), zásoba se tak
  nezobrazí ani nepočítá pod nulou (`stockOf`, `balance`) a další odměny jsou celé. Peříčka za oba prodeje zůstanou (jde jen o pár
  peříček). Server (`nest_market_wallet`) o vyrovnání neví, počítá tedy přísněji.
- **Burza z Tržnice (10. 12. 2026)**: v záhlaví Tržnice je vedle peříček tlačítko **Burza** (jen se zapnutými výměnami, oddíl 34).
  Otevře Burzu › Nabídky, po zavření okna zůstává Tržnice.
- **Lékárna (11. 12. 2026)**: karta Zboží › Léky se jmenuje **Lékárna** a má i lékárničku a posilovače za 80 peříček (zlatý
  rámeček). Podrobně oddíl 43.
