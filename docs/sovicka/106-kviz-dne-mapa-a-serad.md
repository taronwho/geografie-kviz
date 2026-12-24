## 106. Kvíz dne: zaručená Ukaž na mapě a Seřaď (24. 12. 2026)

Do Kvízu dne se dřív Ukaž na mapě dostala jen losem (10 % otázek, které ji umí) a Seřaď vůbec. Od **26. 12. 2026** (`FROM`) platí: v každých
třech dnech po sobě je aspoň jedna Ukaž na mapě a aspoň jedna Seřaď. Dřívější dny se nemění, ani v archivu. Odhadni číslo v Kvízu dne není.

- **Modul `daily-quiz-druhy.js`** (`MudrlantDailyQuizDruhy`): `slotsOf(den, skupiny)` řekne, na kterých pozicích dne zaručené otázky jsou,
  `kindAt` druh pro jednu pozici a `pick` vybere položku. Vše je čistá funkce dne, takže každý hráč, zařízení i archiv dojde ke stejnému.
- **Dny:** každý druh má od `FROM` vlastní řetěz mezer ze semínka (`GAPS`: 1, 2, 2, 3, 3, 3 dny, nikdy víc). Když druh na vylosovaný den
  nejde (žádné vhodné téma), vezme se jiný den ze stejných tří. Oba druhy smí být týž den, každý na jiné pozici.
- **Pozice:** losem mezi otázkami, jejichž téma druh umí (mapa: `TOPICS.map`, Seřaď: `TOPICS.order`). Nikdy ne pozice Časových souvislostí a
  první otázka jen v nouzi. Jídlo se neřadí, má jen 28 kuchařů podle roku narození.
- **Položka:** zůstane ta, která na pozici vyšla normálně, pokud ji druh umí. Jinak jiná známá položka stejného tématu a pokud možno stejné
  obtížnosti. Nebere se nic, co je v plánu včera, dnes nebo zítra. U Seřaď platí totéž pro všechny čtyři položky.
- **Los navíc:** dosavadních 10 % platí dál, nejvýš jsou ale dvě mapy za den (`MAX_MAPS`).
- **Bodování jako ve výzvách:** Seřaď 4 body za celé pořadí, 2 za jednu prohozenou sousední dvojici (počítá se jako správná), jinak 0. Mapa 0 až
  4 body podle vzdálenosti. Bez nápověd a bez parťáka. Server bere 1 až 4 body u správné a 0 u špatné odpovědi, schéma se proto nemění.
- **Čas:** v záhlaví obou druhů běží čas otázky (`timedRound` v `app.js`), protože při shodě bodů rozhoduje.
- **Statistiky:** odpověď zvedá počítadla odznaků a cílů obou druhů. Mapa jde do chyb a opakování jako běžná otázka, Seřaď ne, protože se neptá
  na jednu položku. Tak je to i v tréninku a ve výzvách.
- **Uložené otázky na serveru:** semínko pozice je stejné jako dřív, takže první hráč dne otázku uloží pro všechny. Starší verze aplikace
  uloženou mapu i Seřaď zahraje. Když ale pozici otevře jako první hráč se starší verzí, uloží se pro ten den obyčejná otázka.
- **Bez mapových dat** (výpadek spojení) se místo mapy ukáže Zkusit znovu, ne jiná otázka, aby měli všichni totéž.
- **Simulace 400 dní na skutečných datech:** mapa ve 173 dnech, Seřaď ve 185, aspoň jedna z nich ve 269, největší mezera u obou 3 dny, žádná
  položka ve dvou dnech po sobě.
- **Testy:** `tests/daily-quiz-druhy.test.js` a `tests/e2e-daily-quiz.test.js` (oba druhy na 360×640 a 390×780, světlý i tmavý režim).
