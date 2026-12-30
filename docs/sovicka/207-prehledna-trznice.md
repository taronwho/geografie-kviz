## 207. Přehlednější Tržnice (30. 12. 2026)

Přání uživatele: zkontrolovat, jestli je Tržnice pro hráče přehledná, a upravit ji ve stejném stylu.

- **Cena** je na zlatém štítku a je na dlaždici nejvýraznější. Na co peříčka nestačí, má šedý štítek a vybledlý obrázek, název zůstává čitelný.
- **Počet v zásobě** je slovy „máš 6“ pod obrázkem, dřív to bylo číslo v hnědém kolečku bez vysvětlení.
- **Co věc posílí nebo učí** má stejnou ikonu a barvu jako v péči a v profilu tvora (`VychovaUi.icon`, třídy `vy-*`).
- **Druhy zboží** jsou obrázky s popiskem a zvolený je podtržený. Neplete se to se záložkami Zboží, Vejce, Sklad a Prodat nad nimi.
- **Prodat** má stejné dlaždice, cena začíná znaménkem plus.
- Podtitul je krátký, aby se v hlavičce nelámal. Posuvný seznam, nabídka dne a košík Burzy bez nápisu zůstaly.
- Kód: `nest-trznice-ui.js`, `nest-album.js` (`shopBits`, pamlsky), `MARKET_CATS` v `nest-ui.js`, styly `.hn-shop-*`. Testy: `tests/e2e-nest-predmety.test.js`, `tests/e2e-nest-trznice-prodej.test.js`.
