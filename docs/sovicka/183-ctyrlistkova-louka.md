## 183. Čtyřlístková louka pro želvičku (30. 12. 2026)

Hráč se ptal, jestli má Novoroční vejce vlastní hnízdo, kam se hned přesune, a rychlý vývoj jako hýl. Rozhodnutí: „Vlastní místo i rychlý růst.“

- **Domov** `ctyrlistky` (Čtyřlístková louka, `nest-domovy.js`) je jen pro želvičku. Do 30. 12. 2026 měla domov na Písečné pláži (`laguna`), tam zůstává kareta a hosté. Kdo pláž získal za želvičku, má ji dál (`MOVED`).
- **Louka přijde zadarmo s vejcem.** Novoroční vejce se na ní rovnou zahřívá, neleží v Tajemném hnízdě ani na stromě (`Nest.LUCKY`, `luckyEgg`). Okno novinky mluví jen o místě a vejci, nikdy o tom, kdo se vylíhne.
- **Obsazená louka:** dospělý obyvatel odejde do Sovího lesa, mládě nebo jiné vejce zůstane a nové vejce počká ve skladu s tlačítkem Na louku. Stejně to dělá Vánoční krmítko.
- **Růst jako hýl:** vejce se líhne po 3 dnech a želvička je dospělá 22. den péče (`grow: [0, 3, 7, 12, 17, 22]`), dřív po 70 dnech. Želvičkám, které už rostou, se dny péče neberou.
- **Obyčejné vejce, ve kterém je schovaná želvička** (dárek od Mudrlanta): po třech dnech by líhnutím prozradilo, že v něm není obyčejný tvor. Líhne se proto jako ostatní po 7 dnech a dospělá je také 22. den (`lag`, `hideLag`, `lagLeft`).
- **Prostředí:** ráno se louka zelená, za soumraku se rozsvítí lampiony a v noci je nad kopci ohňostroj. Oblíbená péče je Hledat čtyřlístek. Vlastní animace zážitku přibude s ostatními (oddíl [172](172-animace-zazitku.md)).
- **Server:** schéma 135 (`supabase/aktualizace-134-na-135.sql`): domov v `nest_domov_of` a `nest_domov_ids`, v katalogu dospělost 22 dní. Tabulky ani data se nemění.
- **Obrázky:** `docs/obrazky/142-ctyrlistkova-louka.md`.
- **Testy:** `tests/nest-domovy.test.js`, `tests/midnight.test.js`, `tests/nest-tajne-hnizdo.test.js`, prohlížeč `tests/e2e-midnight.test.js`.
