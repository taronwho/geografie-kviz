## 139. Hnízdo – tři božská vejce: Pchan-ku, Kejhal Velký, Cheprer a domov Hvězdný kruh (30. 12. 2026)

**Stav: obrázky vygenerované a zpracované 30. 12. 2026.** Postup je stejný jako u oddílu 137, zdroje jsou v `branding/hnizdo/`, `branding/hnizdo/domovy/` a `branding/duel/`.

- **Pchan-ku** (`pchanku`, 5 fází, bez křídel), **Kejhal Velký** (`kejhal`, 5 fází, křídla ve fázích 2 až 5) a **Cheprer** (`cheprer`, larva, ponrava, kukla, mladý brouk, dospělý, křídla jen ve fázích 4 a 5).
- Všichni tři mají **jediný vzhled** (`puvodni`): žádné barevné varianty, v `scripts/hnizdo-barvy.py` záznam nemají.
- Vejce `bozske1` (chaos), `bozske2` (slunce nad pravodami) a `bozske3` (lazurit).
- Domov `hvezdnykruh` (den, soumrak, noc) a tři karty do duelu (`zrod`, `svitani`, `cesta`). Tvorové sami v duelu nebojují, `duel-portrety.js` se kvůli nim nemění.
- Výrazy a mrknutí se negenerovaly, skládá je `scripts/hnizdo-vyrazy.py`. Zážitek a nepořádek domova se také negenerovaly, dělá je `scripts/hvezdny-kruh.py`.

### Archy

| Zdroj | Co na něm je | Poměr | Uzel | Kredity |
|---|---|---|---|---|
| pchanku-12, pchanku-34 | fáze 1 a 2, 3 a 4 | 1 : 1 | | |
| pchanku-5 | dospělý | 1 : 1 | | |
| kejhal-12, kejhal-34 | fáze 1 a 2, 3 a 4 | 1 : 1 | | |
| kejhal-5 | dospělý | 1 : 1 | | |
| kejhal-12-kridla, kejhal-34-kridla, kejhal-5-kridla | roztažená křídla | 1 : 1 | | |
| cheprer-12, cheprer-34 | fáze 1 a 2, 3 a 4 | 1 : 1 | | |
| cheprer-5 | dospělý | 1 : 1 | | |
| cheprer-34-kridla, cheprer-5-kridla | roztažená křídla | 1 : 1 | | |
| vejce-chaos, vejce-slunce, vejce-lazurit | vejce `bozske1` až `bozske3` | 1 : 1 | | |
| kruh-den, kruh-soumrak, kruh-noc | domov | 9 : 16 | | |
| karta-zrod, karta-svitani, karta-cesta | karty do duelu | 1 : 1 | | |

### Postup

1. `scripts/rozrez-faze.py` (fáze a křídla). Velikost se nově bere podle hotového dospělého i u archu křídel, na kterém dospělý není.
2. `scripts/bozska-odstin.py`: barva s věkem plynule sílí (Pchan-ku 1 až 3, Kejhal 1 až 3). Pouští se jednou, na čerstvé řezy.
   Vrstvy s roztaženými křídly pak ještě projdou `scripts/bozska-kridla.py` (také jednou, na čerstvé řezy): zahladí na nich složené křídlo a zavřené krovky.
3. `scripts/hnizdo-vyrazy.py pchanku kejhal cheprer` (0 nálezů) a `scripts/hnizdo-art.py` pro fáze, křídla, vejce a domov.
4. `scripts/hnizdo-mezery.py` pro všechny fáze a křídla po každém převodu, který znovu vyrobí masky scény (21 masek, 0 nevyříznutých mezer).
5. `scripts/vejce-obrys.py` (obrysy tří vajec v `nest-lihnuti-ui.js`), `scripts/vejce-nater.py --check`.
6. `scripts/hvezdny-kruh.py`: zážitek (tři kameny se souhvězdími, kreslené skriptem) a pás nepořádku (oblázky, větvička, sedmikráska a stočený list z hotových pásů svatyně, sadu a Ostrovního lesa).
7. `scripts/duel-art.py karta-zrod karta-svitani karta-cesta`.

### Usazení v domově

Přední vrstva je výřez `[133, 1162, 938, 1350]`, hrana kamenů uprostřed je v 1243 px. Kruh je plochý a široký, proto tvor stojí uprostřed něj a ne u kraje: `BED_PX` 96 a `BED_Y` −30 (dospělý v 1213 px, mládě a vejce asi v 1177 px), střed kruhu je na středu scény.

### Ruční opravy zdrojů

- Pchan-ku 3 a 4 byli stejně vysocí, fáze 1 až 3 jsou proto menší.
- Kejhal 3 měl skoro bílá křídla, dostal zlatý odstín jen na křídlech. Mezi nohama zůstala krémová, aby šla vyříznout.
- Kejhal 2 až 5 s roztaženými křídly měl na boku zároveň ovál složeného křídla (všiml si uživatel): bok je zahlazený do hladkého přechodu, křídlo vyrůstá z ramene.
- Cheprer s otevřenými krovkami měl ve fázi 5 kus zavřené krovky vlevo dole a její oblouk prosvítal blankami, ve fázi 4 vypadal zadeček jako zavřená krovka se zlatým lemem. Zadeček má teď články, blanky jsou hladké a lem je pryč.
- Lazuritové vejce: zlatý pás přesahoval obrys asi o 6 px, je zúžený na hladký ovál vejce.
- Dospělý Cheprer měl v okraji mezi tykadly tmavý trojúhelník a Kejhal 4 s křídly tmavou čárku u krku, obojí je přemalované na krémovou.
- Pchan-ku 1 až 4 a Cheprer 1 až 4 mají širší okraj samolepky, maska scény ho proto hledá hlouběji (`SCENE_REACH_OF`).
- Domov: svisle přeskládaný výřez (`DOMOV_ROWS`), aby kruh ležel tam, kde pelíšky ostatních domovů.

### Kontrola okem

Kontaktní archy na světlém i tmavém pozadí: 15 fází a jejich masky, křídla přes tělo, všechny výrazy a mrknutí ve výřezu hlavy (i kukla), tři vejce se skořápkami, karty a dospělí, mláďata a vejce posazení v domově ve dne, za soumraku a v noci.

### Uzly a prompty
