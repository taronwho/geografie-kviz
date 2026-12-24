## 102. Vejce ze skladu, které v hnízdě hned zchladlo (24. 12. 2026)

Hráčka nahlásila, že jí po vložení do hnízda zchladla dvě vzácná vejce, i když jim ve skladu zbývalo přes 40 dní. Chyba se týkala každého
vejce, které před vložením leželo ve skladu aspoň 14 dní (`END_AFTER`).

- **Příčina:** vložení do hnízda (`moveToNest`) zapsalo začátek zahřívání do `got` (den, kdy hráč vejce dostal), tedy den posunulo na
  včerejšek. Sloučení s účtem ale u `got` bere dřívější den, takže se při nejbližší synchronizaci vrátil původní. `settle` pak viděl vejce,
  které nikdo nezahřál 14 dní a víc, a hned ho nechal zchladnout. Super vzácné vejce se místo toho vracelo do skladu.
- **Oprava:** den vložení má vlastní pole **`vl`** (jen u nevylíhnutého vejce) a sloučení u něj bere pozdější den. `got` se vložením nemění.
  Od oddílu [103](103-kontrola-hnizda.md) je `vl` dnešek (dřív včerejšek, takže vejce zchladlo už 13. den po vložení).
  Zahřívání se počítá od pozdějšího z dnů `got`, `hatched`, `vl` a poslední péče (`startOf`, `lastCare`), stejně to berou i upozornění
  (oddíl [38](38-upozorneni.md)). Pole `vl` se neposílá v dárku, výměně ani na Burzu.
- **Vejce v hnízdě od starší verze** (bez `vl`): `fixColdEgg` v `settle` doplní den vložení z času posledního přesunu (`at`).
- **Vejce zchladlá starší verzí** (vzpomínka `cooled` bez `vl`) se do 15. 1. 2027 (`COLD_FIX_UNTIL`) sama vrátí do skladu. Náhradní vejce od
  Mudrlanta hráči zůstane, karta vejce se vrátí s vejcem a podruhé se nelosuje. Jestli takové vejce zchladlo chybou, nebo po
  právu, se už nepozná, proto se vrátí každé. Co zchladne v nové verzi, `vl` má a vzpomínkou zůstane.
- **Okno:** „Vejce je zpátky“ nebo „Vejce jsou zpátky“ (událost `egg-back`, `nest-pece-ui.js`), jednou.
- **Pravidlo pro další pole:** hodnota, kterou akce posouvá dopředu, se nesmí slučovat na dřívější den. Kdo přidá do tvora nový den, napíše
  test, který po akci sloučí nový stav se starým z účtu v obou směrech.
- **Testy:** `tests/nest-zchladla-vejce.test.js` a `tests/e2e-nest-zchladla.test.js`.
