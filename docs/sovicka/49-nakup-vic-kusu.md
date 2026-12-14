## 49. Nákup víc kusů naráz v Tržnici (14. 12. 2026)

Přání hráče: v okně „Koupit: X?“ vybrat počet stejně jako při prodeji (oddíl 36), ne kupovat po jednom kusu.

- **Okno nákupu** (`confirmBuy` v `nest-trznice-ui.js`): pod obrázkem a tím, k čemu věc je, je krokovač **− / +** se stejnými
  třídami, velikostí (kulatá tlačítka 44 px) a chováním na krajích jako v okně prodeje (`stepBtn`, sdílený: na 1 je − vypnuté,
  na maximu +). Výchozí počet je 1. Tlačítko říká počet i cenu celkem s ikonou peříčka, např. **Koupit 3 za 18**; aby se vešlo
  do jednoho řádku i na 360 px, je s krokovačem Zpět jen tak široké, jak musí. Řádek u obrázku zůstává „Máš N× · cena 6 peříček
  (máš 50)“ (cena za kus). Tlačítko Vše jako u prodeje tu není: utratit naráz všechna peříčka jedním klepnutím by bylo snadné
  omylem.
- **Nejvyšší počet** (`Nest.buyLimit(stav, věc, den)` → `{ max, by }`): nejmenší z toho, na kolik kusů jsou peříčka (`peri`), kolik
  se u běžných věcí vejde do stropu zásoby 60 (`strop`, oddíl 40) a 1 u věcí, které se nespotřebují a stačí jednou (šála
  a výzdoba, `keep`; `jednou`), nejvýš 99 naráz (`BUY_MAX`, `max`). Když je počet na maximu, pod krokovačem je krátká věta proč:
  „Víc se do zásoby nevejde (nejvýš 60 běžných věcí).“, „Na víc kusů nemáš dost peříček.“ nebo „Naráz jde koupit nejvýš 99 kusů.“
- **Vejde-li se jen jeden kus** (věc stačí jednou, peříčka na jeden kus, v zásobě místo na jeden) nebo ani ten, okno je jako dřív:
  bez krokovače, „Koupit za X“. Plná zásoba dál otevře okno Zásoba je plná (oddíl 40), na co nejsou peříčka, má tlačítko
  zašedlé a po klepnutí hlášku „Nemáš dost peříček.“
- **Logika** (`Nest.buyItem(stav, věc, den, počet)` v `nest-trznice.js`, veřejné API v `nest.js` beze změny tvaru): počet je
  volitelný, bez něj 1 jako dřív. Peříčka, strop a „stačí jednou“ se hlídají pro celý počet naráz, buď se koupí všechny kusy, nebo
  nic: „Nemáš dost peříček.“, „V zásobě je místo už jen na 3 (57 z 60).“ (bez `full`, plná zásoba dál `full: true`), „Tohle stačí
  mít jednou.“, neplatný počet (0, záporný, nečíslo, víc než 99) „Tolik kusů koupit nejde.“ Výsledek má `n` (kolik kusů).
- **Zápis** jako u jednoho kusu, jen s počtem: útrata zařízení `dev.f` o cenu všech kusů, nákupy `dev.b[věc]` o počet. Sloučení
  zařízení bere u každého zařízení větší počítadlo, takže se nic nezdvojí ani neztratí; zůstatek na serveru (`nest_market_wallet`:
  základ + odměny − `dev.f`, věci + `dev.b` − `dev.u`) počítá víc kusů stejně jako aplikace. **Schéma se nemění.**
- **Hláška po nákupu**: „Koupeno: Žížalky 3×“ (jeden kus dál „Koupeno: Žížalky“), stejně jako „Prodáno: … 3×“ u prodeje.
- Rychlý nákup dečky či lampičky z Hnízda (`buyNow`) a koupě ozdoby z okna Výzdoba kupují dál jeden kus.
- **Testy**: `tests/nest-trznice-nakup.test.js` (výchozí 1, víc kusů, peříčka, strop, věci jen jednou, neplatný počet, `buyLimit`
  sedí s `buyItem`, sloučení zařízení a zůstatek jako na serveru), `tests/sql-nest-trznice-nakup.test.js` (`nest_market_wallet`
  v PostgreSQL po nákupu víc kusů, sloučení a prodeji) a `tests/e2e-nest-trznice-prodej.test.js` (− / +, cena na tlačítku,
  koupě 3 kusů, strop, peříčka, výzdoba bez krokovače na 360 × 640 a 390 × 780, světle i tmavě).
