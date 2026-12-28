## 152. Bez psaní odpovědí: všude výběr ze čtyř možností (28. 12. 2026)

Nový hráč dřív před první otázkou vybíral, jestli bude odpovědi vybírat, nebo psát. Volba přišla ve chvíli, kdy hru ještě neznal,
a psaní nikdo nepoužíval: na serveru je přes pět tisíc odpovědí z výběru, žádná psaná, a žádná výzva s psaním. Uživatel 28. 12. 2026
rozhodl psaní zrušit.

### Co zmizelo

- Uvítací okno s výběrem varianty (hráč jde z okna s přihlášením rovnou na Dnes a do tutoriálu, oddíl 151) a oddíl Varianta hry
  v Nastavení. Klíč `mudrlant.variant` se už nečte, starý zápis v zařízení ničemu nevadí.
- Pole pro odpověď v otázce a násobek 1,5× za psaní. Otázka má vždy 4, 3, 2 a 1 bod podle nápověd, číselné otázky a otázky na mapě
  nejvýš 4.
- Skupina odznaků Psaní odpovědí, tip Těžší varianta: psaní, řádky o psaní ve Statistikách a věta o psaní v nastavení výzvy.
  Postavička Komár v kravatě se odemyká odznakem Pět víkendů (5 dohraných Víkendových kvízů), pravidlo je v `look.js` i v
  `unlock_catalog_more()`.

### Kde se píše dál

- **Boss týdne**: 4. a 8. otázka jsou schválnost bez možností (`TYPED_SLOTS` v `boss.js`). Patří k souboji, body se u ní nenásobí.
- **Tajemná otázka** a hry **Hádej**: odpověď se píše s nabídkou názvů.

Pravidla pro uznání psané odpovědi (oddíl 67) proto zůstávají. Server dál zná způsob `typed` i skupinu odznaků `psani`, nikdo je
ale neposílá.
