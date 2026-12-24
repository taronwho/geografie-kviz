## 104. Kontrola výměn mezi hráči: tvor se cestou neztratí ani nezdvojí (24. 12. 2026, schéma 107)

Prověřené bylo všechno, co jde mezi hráči a přes server: dary, výměny tvorů a karet, výměna čehokoliv, Burza, sloučení dvou zařízení a smazání
účtu. Náhodné posloupnosti her tří hráčů se dvěma zařízeními a ztrácenými odpověďmi serveru našly případy, kdy tvor zmizel, nebo byl u dvou
hráčů naráz. Na živém serveru do té doby neproběhl žádný dar, výměna ani prodej mezi hráči, nikdo tedy o tvora nepřišel.

### Čas serveru `tk` (`nest-presuny.js`)

- Každý přesun tvora potvrzuje řádek na serveru (dar, nabídka výměny, nabídka na Burze). Tvor má **`c.tk`** = čas řádku (`created_at` v ms, u
  tvora, kterého hráč dal při přijetí výměny, `done_at`), kterým naposledy odešel, vrátil se nebo přišel.
- **Pravidlo:** řádek se starším časem už pro tvora neplatí, novější ano. Při stejném čase se tvor z té nabídky vrátil. Hodiny zařízení ani
  pořadí, v jakém se zařízení ozvala, na to nemají vliv. Podle toho rozhoduje odchod (`leaves`), návrat (`returns`) i sloučení (`mergePresun`).
- **Tvor bez `tk`** (starší aplikace, nabídky založené před 24. 12. 2026) se posoudí postaru: den příchodu a návratu (`dr`, `tz`), čas posledního
  přesunu (`at`) a klíč nabídky. Klíče starších nabídek na Burze se dál poznají (`marketKeyFits`, `giftKeyFits`).
- `tk` se neposílá v daru, ve výměně, na Burzu ani v dárku od Mudrlanta.
- **Klíč nabídky** (dar, výměna, Burza) se po každém návratu změní (`turnOf`). Stejný zůstává jen při opakování po ztracené odpovědi.
- **Odeslání** jde přes `Nest.sendOnce`: věc odejde, jen když řádek na serveru opravdu drží (`giftAway`, `tradeAway`, `marketAway`). Když server
  vrátí starou vyřízenou nabídku, zapíše se její návrat a pošle se nová. Jinak věc zůstane a hráč uvidí „Nabídka se neodeslala, všechno
  zůstává u tebe. Zkus to znovu.“ nebo „Dárek se neodeslal, zůstává u tebe. Zkus to znovu.“

### Co se opravilo

| Chyba | Co hráč viděl | Oprava |
| --- | --- | --- |
| Dar tvora, který se už jednou vrátil, měl stejný klíč | Tvor zmizel, kamarád nic nedostal | Klíč podle návratu, `sendOnce` |
| První vejce má u každého hráče stejné id | Darovaný první tvor kamaráda splynul se vzpomínkou na vlastního, i s jeho kartami a věkem | Shoda se pozná podle dne, vejce a druhu (`sameOne`), jiný tvor dostane vlastní id |
| Návrat nabídky na zařízení, které o ní nevědělo | Tvor ve Vzpomínkách, i když nabídku nikdo nepřijal | Návrat se zapíše vždy (`tz`, `tk`) a vzpomínku oživí server |
| Třetí nabídka téhož tvora za den měla klíč druhé | Tvor zmizel bez nabídky | Klíč je pro každou nabídku nový |
| Vyřízení nabídky se srovnalo jen v otevřené Burze | Tvor dlouho chyběl, po 60 dnech navždy | Srovnání při vstupu do Hnízda (nejvýš jednou za 10 minut), schéma 107 bez limitu 60 dnů |
| Prodaný tvor z dárku nebo dřív vrácený | Zůstal prodávajícímu i kupujícímu | Rozhoduje `tk`, u starších záznamů den |
| Vejce od páru založené druhým zařízením o pár dní později | Vejce z hnízda skočilo zpátky do skladu | Vejce, které přibylo samo, má čas 1 (`AUTO_AT`), takže přednost má vždy to, co s ním udělal hráč |
| Vejce vychladlé na zapomenutém zařízení | Zmizelo vejce v hnízdě, vylíhnutý tvor i vejce ve výměně | Náhrobek `x` platí jen pro vejce, které ve skladu opravdu dlouho leželo |
| Vejce uklizené starým zařízením do skladu po vylíhnutí | Vylíhnutý tvor ve skladu vajec, nejde ven | Při sloučení zůstane, kde žije. Tvor, který tam už uvázl, se přestěhuje sám |
| Předaný nebo vypuštěný tvor po sloučení | Tvor ožil a druhé předání slíbilo peříčka, která nepřišla | Konce `given` a `wild` jsou konečné, hláška píše jen připsaná peříčka |
| Mladý tvor v úschově na zařízení, které o nabídce nevědělo | „Odletěl“ | Po stažení nabídky se vrátí do hnízda |

### Databáze (blok 107, `supabase/aktualizace-106-na-107.sql`)

- **Tvor nejde dát podruhé:** po ztracené odpovědi mělo Hnízdo v účtu tvora pořád a server dovolil ho darovat, vyměnit nebo prodat znovu.
  `nest_market_busy` teď zná i převzaté dary a přijaté výměny a řekne „Tenhle tvor už odešel k jinému hráči.“ (`nest_left_after`: podle `tk`,
  jinak podle dne `dr` a `tz`).
- **Vlastní první tvor nejde zablokovat cizím:** zákaz dát dál 30 dní i „už je prodaný“ platí jen pro téhož tvora (`nest_same_creature`).
- **Schránky bez limitu 60 dnů:** `nest_gift_inbox`, `nest_trade_inbox`, `nest_card_inbox` a `nest_swap_inbox` vrací vedle posledních 60 dnů i
  všechno, co Hnízdo v účtu ještě nevyřídilo (chybí pevný klíč odměny, u výměny čehokoliv záznam `vb`), nejvýš 200 řádků v seznamu. Řádek
  starší než hranice sečtených jednorázových odměn (`base.u`, kde chybí, `base.before`) se neposílá, protože z klíče už nejde poznat,
  jestli je vyřízený, a peříčka by mohla přijít dvakrát. Tvor a karta mají stejnou pojistku i v aplikaci (`receive`, `cardIn`,
  `maybeFolded`).
- **Smazání účtu** maže dary a výměny i druhé straně. Těsně před ním proto `nest_close_account` uloží druhé straně do `nest_closed`, co z nich
  ještě nevyřídila: otevřená nabídka je zrušená, nepřijatý dar vrácený, hotová výměna dojde. Z údajů smazaného hráče zůstanou jen věci, které k
  druhé straně jdou, bez jeho jména a id. Chyba uložení smazání nezastaví. Dar, který příjemce ještě nepřevzal, zmizí s účtem dárce.
  Nabídka na Burze zmizí s prodávajícím: kdo ji koupil a ještě nepřevzal, má peníze zpátky.
- Aktualizace nese i změny Karetního duelu ze schématu 107 (oddíl [98.28](98-duel-proti-lidem.md)).
- `export_my_data` má navíc `hnizdo_uzavrene`. Aplikace funguje i se schématem 106, jen bez těchto pojistek.

### Pravidla pro další kód

- Co řádek ze serveru s tvorem udělá, rozhodují jen `leaves`, `returns` a `mergePresun`. Nový druh přesunu mezi hráči zapíše `tk` (`stamp`).
- Podle id nejde poznat, že jde o téhož tvora. V aplikaci platí `sameOne`, na serveru `nest_same_creature`.
- Nový klíč, který server posílá bez časového limitu, se nesmí sčítat do základu odměn.
- **Testy:** `tests/nest-vymeny-kontrola.test.js` (každá chyba z tabulky) a `tests/sql-nest-kontrola.test.js`.
