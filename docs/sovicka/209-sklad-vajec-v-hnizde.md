## 209. Sklad vajec přímo v hnízdě (31. 12. 2026)

Uživatel: „Když se hráči objeví nová vejce ve skladu, chtělo by to aby tady byla nějaká kulička nebo něco co jakoby navádí, že tam je najdou, nebo ještě vymyslet speciální místo a ikonu pro sklad vajec možná.“

- Sklad byl jen jako záložka v Tržnici a dlaždice v okně Víc. Kdo dostal vejce darem, hledal ho.
- **Přepravka ve scéně** (`nest-sklad-ui.js`): dokud ve skladu něco leží, je v každém hnízdě vlevo dole nad tlačítkem Soví les nebo Do krajiny přepravka s vejci (`ikona-sklad`, stejná jako ve Víc) a počtem vajec. Klepnutí otevře rovnou Sklad. Prázdný sklad přepravku nemá.
- **Zlatá kulička** na přepravce znamená vejce, které hráč ve skladu ještě neviděl. Kuličku má i záložka Sklad v Tržnici. Zhasne otevřením skladu, tam má nové vejce značku Nové, dokud hráč neodejde.
- Nové je jen vejce, o které se ještě nikdo nestaral. Vejce vrácené z hnízda kuličku nedělá.
- Co hráč viděl, je v telefonu (`mudrlant.nestSklad`), střídá se s účtem a přenáší se na novou adresu.
- Přejetí prstem na sousední hnízdo může začít i na přepravce, sklad se při něm neotevře.
- Bublina s přáním dne začíná až za přepravkou (`nest-prani-dne-ui.js`).
- **Okno Novinka: Sklad vajec** (uživatel: „S tím novým skladem se musí hráčům ukázat jednoduchá informativní obrazovka že od teď je sklad tam“): stejné okno jako Novinka: Burza (`nest-ohlaseni-ui.js`, `nap.novinkaSklad`). Každému se ukáže jednou ve chvíli, kdy v Hnízdě poprvé vidí přepravku, i na jiném zařízení už ne znovu. Tlačítka Rozumím a Otevřít sklad. V jedné návštěvě Hnízda jen jedna novinka, sklad má přednost před Burzou, průvodce Hnízdem před oběma.
- Testy: `tests/nest-ohlaseni.test.js`, `tests/e2e-nest-sklad.test.js`, `tests/nest-prani-dne-ui.test.js`.
