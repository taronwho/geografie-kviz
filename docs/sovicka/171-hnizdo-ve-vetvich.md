## 171. Hnízdo ve větvích pro vejce i ptáky (29. 12. 2026)

Přání uživatele: ptáci, kteří si staví klasické hnízdo ve větvích, ho mají mít i ve hře, a to dřív, než se vejce vylíhne.

### Pro koho

Domov `koruna`: kos, stehlík, sojka, straka, holub hřivnáč, havran, krkavec, drozd stěhovavý, kolibřík a cetie. Všichni dál smějí bydlet i v dubu, v lípě a ve skále a kdo měl jiný domov (stehlík louku, kolibřík prales, cetie jezírko), má ho dál.

### Vejce

- Je to jediný domov, který si žádá už **vejce** (`crownEgg`, `homeWanted`). Pozná se podle vzhledu, který hráč vidí (`re.s`), takže ani kukaččí vejce nic neprozradí. Hra řekne jen to, že vejce patří do hnízda ve větvích, druh nejmenuje.
- Hnízdo nestojí: vejce leží v dubu nebo tam, kam by přišlo dřív, a normálně se o něj pečuje. Okno převzetí ukáže řádek „Patří do hnízda ve větvích“ s tlačítkem Postavit, ve scéně je cedulka Domov.
- Po dostavění se vejce samo přestěhuje a péče mu zůstane. Přednost má vejce, které už někde leží, pak mládě a naposled vejce ze skladu (`homeKids`).
- Vylíhne-li se dřív, nic se neděje: mládě zůstane v dubu a po dostavění se přestěhuje.
- Hnízdo stojí a je volné: vejce jde při vložení rovnou tam (`eggPlace`, `placeFor`) a dub zůstane volný. Je-li obsazené, jde vejce do dubu jako dřív. Uvolní-li se, vejce z dubu se přestěhuje samo (`settleDomovy`).
- Vylíhne-li se z vejce v hnízdě někdo jiný (kukaččí vejce), jde do svého domova nebo do volného hnízda na stromě, a není-li kam, počká v Tajemném hnízdě (`hatchHome`).
- První vejce nového hráče (`e-prvni`) nikdy není vejce ptáka z větví, aby začátek nic nebrzdilo. Už rozdaná první vejce se nemění.

### Stavba

Tři kroky po čtyřech kusech jako u ostatních domovů (oddíl 164): vrbové proutky na základ, hlína na zpevnění, suchá tráva jako výstelka. Proutky (`proutky`) jsou zvláštní materiál jen pro tohle hnízdo. Větvičky by si stavba přetahovala s lípou a skálou. Čeká-li vejce, má hnízdo ve větvích přednost před ostatními domovy, jen rozestavěný domov se dokončí dřív. Kdo má proutky, tomu stavba zůstane otevřená, i kdyby z vejce vylezl někdo jiný.

### Server a starší aplikace

Schéma 127 přidává jen id domova (`nest_domov_ids`). Starší aplikace místo nezná a tvora v něm čte jako čekajícího, novější verze ho při sloučení vrátí do hnízda.

### Testy

`tests/nest-hnizdo-vetve.test.js`, `tests/nest-domov-stavba.test.js`, `tests/nest-domovy.test.js`, `tests/e2e-nest-domov-stavba.test.js`, `tests/sql-nest-domovy.test.js`.
