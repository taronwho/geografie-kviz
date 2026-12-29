## 164. Rychlá stavba domova a vejce ve správném prostředí (29. 12. 2026)

Přání uživatele: pták, který na strom nepatří, má mít domov, a jeho stavba má být rychlá. Ani vejce mořského koníka nemá ležet ve stromě.

### Vejce

- Vejce druhu, který na stromě nehnízdí (`offTree`), se zahřívá v **Tajemném hnízdě** na zemi, vodní druhy (`WATER_SP`) v **Tajemné tůňce**. Rozhodnutí uživatele z dotazníku: „Ve správném prostředí“. Nic se předem nestaví.
- Místo se určí jen podle vzhledu vejce, který hráč vidí (`re.s`, tvar super vejce). U kukaččího vejce to tedy skutečného tvora neprozradí. Přijaté vejce bez skutečného vzhledu leží vždy na zemi.
- Tůňka jsou místa `tajne21` až `tajne30` (`TUNKA_IDS`), ostatní `tajne…` jsou Tajemné hnízdo. V účtu se ukládá dál jen číslo `tj`, server ani starší verze nic nového neřeší.
- Vejce, která na stromě ležela dřív, se přestěhují sama i s péčí a hra to napíše (`settleDomovy`, `news`).
- První vejce nového hráče (`e-prvni`) je vždy vejce ptáka ze stromu.

### Mládě

- Mladý pták ze země a od vody (`isGroundBird`, `grounded`) po vylíhnutí počká v Tajemném hnízdě, na strom nejde ani ručně. Nic ho tam netlačí, péče i růst běží normálně.
- Má-li hráč domov, kam se hodí, a je volný, nastěhuje se hned. Dospělý mu ustoupí do Sovího lesa, na mládě počká.
- Po vylíhnutí okno řekne, jaký domov potřebuje a proč. Tvory, které hráč nezná, hra nejmenuje nikde.

### Stavba (`nest-domov-stavba.js`, okno `nest-domov-stavba-ui.js`)

- Deset domovů po **3 krocích, každý 4 kusy** (`STAVBY`). Hotový domov zůstane napořád i pro další ptáky. Kdo domov už má, nestaví nic.
- Nové domovy jsou **Severská tundra** (sovice sněžná, kulík, pustovka) a **Novozélandský les** (kivi). Schéma 126 přidává na server jen jejich id (`nest_domov_ids`).
- Materiál: hlína, oblázky, suchá tráva, spadané listí, orobinec, kapradí (`HOME_MATS`). Neprodává se, nedaruje a nevyměňuje.
- Kusy dává každá hra (Kvíz dne a víkend dva), nejvýš `HOME_DAY_CAP` = 5 denně, k tomu jeden za hotovou péči a jeden za dárek ze Sovího lesa. Přijde vždy jen to, co ještě chybí. Stavba trvá 2 až 3 dny.
- Materiál na hnízdo na stromě se tím nemění, klíče odměn jsou zvlášť (`<den>|mat|domov|…`).
- Vývojář: Hnízdo a Soví les › Stavba hnízd › Postavit domov (`devBuildHome`).

### Testy

`tests/nest-domov-stavba.test.js`, `tests/nest-domovy.test.js`, `tests/nest-tajne-hnizdo.test.js`, `tests/e2e-nest-domov-stavba.test.js` (všech 10 domovů a kroků na 360×640), `tests/sql-nest-domovy.test.js`.
