## 44. Výměna čehokoliv mezi přáteli (11. 12. 2026)

Přání hráče z 11. 12. 2026: „Ať jde v Burze nabídnout výměnu libovolných předmětů ze zásoby za libovolné předměty v sekci
Kamarádi, plus karty i tvory, prostě cokoliv. A udělej to maximálně přehledně.“

### Co se mění

- **Balíček za balíček**: v Burze › Kamarádi › Výměny je nahoře hlavní tlačítko **Nabídnout výměnu**. Hráč nabídne příteli
  libovolnou kombinaci peříček, předmětů ze zásoby, dospělých tvorů, vajec a karet a za ni chce libovolnou kombinaci peříček,
  předmětů a tvorů, vajec či karet toho přítele. Když nechce nic, je to dárek. Výměna jednoho tvora či jedné karty zůstává pod
  tlačítkem (**Jen tvor**, **Jen karta**) i v profilu tvora a v Albu jako dřív (oddíly 33 a 33b).
- Výměna čehokoliv běží až od schématu 69 (`SWAP_SCHEMA` v `app.js`, `deps.trade.swap`), ve vývojářském režimu i na zkoušku.

### Okno Nabídnout výměnu (`nest-smena-ui.js`)

Čtyři kroky v okně Burza, nahoře číslované kroky **1 Komu, 2 Dávám, 3 Chci, 4 Shrnutí** (právě otevřený je vystouplý, hotové
medové). Zpět, křížek i Escape vedou o krok zpět, z prvního kroku do Burzy.

1. **Komu**: přijatí přátelé.
2. **Dávám**: záložky **Předměty** (zásoba s počtem „Máš N“ a tlačítky − a +), **Karty** (karty ze sbírky a karty tvorů, tvor si
   nechá aspoň jednu), **Tvorové** (dospělí ze Sovího lesa), **Vejce** (ze skladu), **Peříčka** (−10, −1, +1, +10). Vybraná věc má
   medový lem a fajfku, záložka počet vybraných. Pod seznamem slovy „Dáváš: 30 peříček, 2× Mech, Hůhů“. Dál jde až s aspoň jednou
   věcí; kontrola `Nest.swapGiveCheck` (zásoba, poslední karta tvora, tvor a jeho karta zvlášť, denní limit).
3. **Chci**: stejné záložky. Předměty z celého katalogu, peříčka, tvorové a vejce přítele (`nest_trade_items`) a jeho karty
   (`nest_card_items`). Bez výběru „Nic nevybráno: bude to dárek.“
4. **Shrnutí**: bloky **Dáváš** a **Dostaneš od: jméno** s obrázky (dlaždice: peříčka s počtem, předmět s počtem, tvor, karta),
   věta o úschově (nejdéle 7 dní, nabídku jde zrušit), u vzácné věci zaškrtnutí „Dávám i vzácnou věc. Opravdu.“ a **Odeslat**.

Seznam se posouvá uvnitř okna, okno samo se vejde bez posouvání na 360×640 i 390×780, světle i tmavě.

### Nabídky v seznamu Výměn

Výměny čehokoliv jsou v jednom seznamu s výměnami tvorů a karet (nejdřív nabídky pro mě). Řádek: malé obrázky toho, co dáš,
šipky a malé obrázky toho, co dostaneš, Od či Pro, co dostaneš a co dáš slovy. Nabídka pro mě: **Odmítnout** a **Prohlédnout**
(shrnutí Dostaneš a Dáš, **Přijmout** a Odmítnout; když něco z přání chybí, důvod a Přijmout nejde). Moje nabídka: Prohlédnout
a **Zrušit** (věci se vrátí). Počet nabídek pro mě je v odznaku záložky Kamarádi. Historie › Kamarádi ukazuje hotové výměny (co
přišlo) i odmítnuté, zrušené a propadlé nabídky.

### Úschova a srovnání (`nest-smena.js`)

- Balíček v aplikaci `{ f, i, c, k }`. Po potvrzení serveru jde nabídnuté do úschovy (`Nest.swapOut`): tvorové jako vzpomínka
  „Výměna“ (jako u výměny tvorů), karty do úschovy karet (`kx`, `kr.g`), peříčka a předměty do `state.vb[<id výměny>]`
  (`{ d, o, f, i, z }`); zásoba (`stockOf`) je bez nevrácených dílů `vb`.
- Přijetí (`Nest.swapAccepted`): moje strana odejde, nabídka přítele přijde pod pevnými klíči: tvor `vymt|<id>-<pořadí>`, karta
  `vymk|<id>-k<pořadí>` (do Sbírky karet), peříčka a předměty `vymb|<id>`. Návrat nevyřízené nabídky: tvor `vymtz|<id>-<pořadí>`, karta
  `vymkz|<id>-k<pořadí>`, `vb` dostane `z`. Podruhé (druhé zařízení, ztracená odpověď) nic nepřidají ani neuberou; sloučení zařízení
  (`mergeVb`) nic nezdvojí.
- Srovnání se serverem při otevření Burzy a při vstupu do Hnízda (`Nest.reconcileSwaps` z `nest_swap_inbox`, oddíl [104](104-kontrola-vymen.md)): úschova i na zařízení, které o nabídce
  nevědělo, příjem po přijetí přítelem, návrat odmítnuté, zrušené či propadlé nabídky.

### Server (blok 69, `supabase/aktualizace-68-na-69.sql`)

- Tabulka `nest_swaps` (give, want s náhledy, back, stav offered, accepted, declined, cancelled; po 7 dnech propadne), RLS jen pro
  oba hráče, export v `export_my_data` (`hnizdo_vymeny_cehokoliv`).
- `nest_swap_offer(p_to, p_key, p_give, p_want)`: jen přátelé, nejvýš 3 nabídky za den, 5 čekajících, 20 u příjemce; nejvýš
  8 druhů předmětů, 6 tvorů a vajec, 6 karet; vlastnictví tvorů a karet z Hnízda v účtu, peříčka a předměty podle peněženky
  (`nest_market_wallet` odečítá nabídnuté). Stejný klíč vrátí původní nabídku (`dup`).
- `nest_swap_accept(p_id, p_back)`: příjemce dává přesně to, co se chce, ověří se vlastnictví a zásoba, navrhovatel nesmí být
  v minusu; vše naráz pod zámkem `nest_trade:<uid>`. `nest_swap_close` odmítne či zruší, `nest_swap_inbox` vrací in, out, acc.
- Tvorové a karty v otevřené výměně nejdou zároveň darovat, vyměnit jinak ani vystavit na Burze (`nest_market_busy`,
  `nest_card_busy`).
