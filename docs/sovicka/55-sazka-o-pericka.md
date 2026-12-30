## 55. Sázka o peříčka ve výzvě (18. 12. 2026, schéma 75)

Ve výzvě konkrétnímu hráči jde vedle XP (Kamarádské sázky, `docs/NOVE-MODY.md` oddíl 5) vsadit i peříčka z Hnízda: 5, 10, 25 nebo 50.

- **Volba** (okno Vyzvat, řádek Sázka): první řada „Bez sázky · 10 · 25 · 50 XP“, druhá „5 · 10 · 25 · 50 peříček“ s ikonou
  peříčka. Vybrat jde jedna sázka (XP, nebo peříčka). Řada peříček je jen u hráče, který má Hnízdo a server ji zná (`limit_f`).
  Hláška pro soupeře funguje stejně.
- **Limit**: vsadit i přijmout jde nejvýš tolik volných peříček, kolik ukazuje zůstatek Hnízda v účtu (`stake_f_available`,
  `nest_market_wallet`) i v zařízení (menší z obou), nejvýš 50. Do XP limitu (`stake_open`) se sázka o peříčka nepočítá.
- **Úschova**: zakladateli vklad drží nabídka (7 dní, pak vyprší), oběma přijetí, dokud si sázku nevyrovnají. Server ho odečte
  ze zůstatku (`stake_f_held`), takže ho hráč nemůže zároveň utratit na Burze nebo ve výměně. Hnízdo stejně:
  `state.vs[<kód výzvy malými písmeny>] = { d, f, l, z }` (`nest-sazky.js`), `stockOf` odečte nevyrovnané vklady a prohry.
- **Vyrovnání** (stejné jako u XP, `challenge_settle_stake`): výhra uvolní vlastní vklad a přidá do Hnízda odměnu
  `sazka|<kód>` s vkladem soupeře; prohra zůstane odečtená natrvalo (`l`); remíza, odmítnutí, vypršení a propadnutí vklad jen
  uvolní (`z`). XP ani součty `bet_won`/`bet_lost` se nemění. Hnízdo bere stav z přehledu sázek (`challenge_stakes`) a z odpovědí
  serveru, druhé zařízení nic nepřidá dvakrát.
- **Propadnutí po 14 dnech**: když oba sázku o peříčka nedohrají do 14 dní od založení výzvy, propadne (`void`) a peříčka se oběma
  vrátí. Sázka dohraná včas platí, i když se vyrovná později. Sázka o XP lhůtu nemá.
- **Texty**: u výzvy „Sázka 25 peříček“, nabídka „Výhra ti dá +25 peříček, prohra vezme −25 peříček.“, výsledek „Peříčka soupeře
  putují k tobě.“ a peříčka místo mincí v animaci. Bilance v profilu a v okně Kamarádské sázky ukazuje XP a peříčka zvlášť
  (`stake_stats.balance_f`). Odznaky Sázkař a Neomylný sázkař počítají všechny sázky.
- **Server** (blok 75, `supabase/aktualizace-74-na-75.sql`): sloupec `challenges.stake_unit` (prázdné = XP, `'f'` = peříčka),
  nabídka `challenge_offer_stake_f`, odpověď a vyrovnání stejnými funkcemi jako u XP; zámky `stake:<uid>` a `nest_market_buy:<uid>`.
- **Testy**: `tests/sql-bets.test.js` (limit, úschova, vyrovnání, propadnutí, bilance), `tests/nest-sazky.test.js` (úschova
  v Hnízdě, výhra jednou, sloučení zařízení), `tests/bets.test.js` (volba, texty) a `tests/e2e-bets.test.js` (okno Vyzvat s peříčky).

### Výzvy o XP a peříčka místo sázek (30. 12. 2026)

Přání uživatele: slovo „sázka“ hráč nikde neuvidí. Okno Vyzvat má řádek „O co se hraje“ (Jen tak, XP, peříčka), nabídka zní „Výzva o 50 XP“
nebo „Výzva o 50 peříček“ s tlačítky „Hrát o 50 peříček“ a „Hrát jen tak“. Okno pravidel, tip a skupina odznaků se jmenují „Výzvy o XP a peříčka“,
bilance v profilu „Vklady“, odznak Sázkař je „Odvážlivec“ (id a obrázek `sazkar` zůstávají). Pravidla, výše vkladů, klíče v zařízení ani server se
nemění. Hlášky ze serveru, které ještě mluví o sázce, převádí `serverText` v `bets.js`. O koupená peříčka se nikdy nehraje.
