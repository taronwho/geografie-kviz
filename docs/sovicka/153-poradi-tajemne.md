## 153. Pořadí dne v Tajemné otázce, Hlavní hry a Další hry (28. 12. 2026, schéma 122)

Uživatel se 28. 12. 2026 u tutoriálu zeptal, jaký je rozdíl mezi Soutěží dne a Hrami dne, když jsou všechny hry pro všechny stejné
a u všech se tvoří pořadí. Názvy naznačovaly rozdíl, který neexistuje, a Tajemná otázka jako jediná z denních her s výsledkem na serveru
pořadí mezi všemi hráči opravdu neměla (jen kolik hráčů uhodlo a pořadí mezi přáteli).

### Názvy na záložce Dnes

- Soutěž dne se jmenuje **Hlavní hry**, Hry dne **Další hry** (nadpisy na Dnes i v okně Všechny hry, kroky tutoriálu). Rozvržení, pořadí her
  ani počítání hotových her se nemění.
- V kódu zůstávají názvy `soutez` a `hry` (`dnes-ui.js`, `DNES_SOUTEZ` a `DNES_HRY` v `app.js`) i starší dokumentace.

### Pravidla pořadí

- V pořadí je jen ten, kdo uhodl. Víc bodů je výš, při stejném počtu bodů rozhoduje dřívější čas uhodnutí (stejně se řadí přátelé).
- „3. místo z 12 hráčů“: dvanáct je každý, kdo ten den tipoval, i když neuhodl. Kdo neuhodl, místo nemá a vidí jen, kolik hráčů uhodlo.
- Dnešní pořadí se ukáže až po uhodnutí nebo třetím špatném tipu, minulé dny nejvýš 30 dní zpět (`mystery_visible`).

### Server (blok schématu 19)

- `mystery_stats` vrací navíc `rank` (moje místo, `null` = neuhodl/a jsem). Výsledek ani Přehled dne tak nepotřebují další volání.
- `mystery_board(for_day, top_n)`: nejlepší hráči dne (výchozí 50, nejvýš 100), počet hráčů a kolik uhodlo, moje místo i mimo seznam. Jen
  veřejné údaje profilu jako u ostatních pořadí.
- `supabase/aktualizace-121-na-122.sql`, spolu s ní jde pravidlo postavičky Komár v kravatě (oddíl 152), které bylo zatím jen ve `schema.sql`.

### Aplikace (`mystery-poradi.js`)

- Oddíl Jak si vedli ostatní ve výsledku: místo (první tři s medailí), místo mezi přáteli, kolik hráčů uhodlo a tlačítko **Pořadí**.
- Okno Pořadí dne se záložkami Všichni a Přátelé: deset nejlepších a můj řádek, u každého body, s kolikátou nápovědou a v kolik uhodl.
  Pořadí se načte až s otevřením okna, dřív načtené se do 20 s nenačítá znovu a nepovedené obnovení ho nesmaže.
- Seznam přátel dřív ležel přímo ve výsledku, teď je v okně. Dokud server schéma 122 nemá, zůstává dřívější podoba.
- Přehled dne (oddíl 145) má u uhodnuté Tajemné otázky místo a medaili, u neuhodnuté dál „uhodlo 5 z 12 hráčů“.
- Pod nápovědami je věta, jak se pořadí tvoří. Zásady soukromí vyjmenovávají všechny hry dne, u kterých ostatní hráči vidí výsledek.

Boss týdne má dál jen podíl hráčů, kteří ho porazili. Dnešní otázky a Půlnoční výzva pořadí nemají.

Testy: `tests/mystery-poradi.test.js`, `tests/sql-mystery.test.js`, `tests/e2e-mystery.test.js`, `tests/e2e-prehled-dne.test.js`.
