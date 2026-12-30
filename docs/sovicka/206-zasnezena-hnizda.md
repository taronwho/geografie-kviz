## 206. Zasněžený dub, lípa a skála (30. 12. 2026)

Přání uživatele: v zimním období se sníh může objevit i v některých obyčejných hnízdech.

- **Kde:** hnízdo v dubu, v lípě a ve skále. Speciální domovy mají vlastní podnebí a zůstávají, krmítko je zasněžené samo.
- **Kdy:** od prosince do února po čtyřdenních obdobích, asi dvě ze tří se sněhem. Od 20. prosince do 6. ledna leží vždycky. Rozhoduje jen pražský den, takže to mají všichni hráči stejně.
- **Padající sníh:** zhruba obden, jen když leží (`nest-snih.js`, vrstva `[data-nest-snezi]`).
- **Co je jinak:** jen obrázek pozadí `zima-<hnizdo|lipa|skala>-<den|soumrak|noc>.webp`, kompozice je stejná, takže místa tvora, ozdob a světýlek platí dál. Mech v dutině zůstává suchý. V zimě nesvítí lampička v dubu a nelétají světlušky.
- **Kód:** `nest-zima.js` (`lezi`, `pada`, `zasnezeno`, `snezi`), obrázek vybírá `Nest.sceneArt`, den dodá `nest-ui.js` přes `Zima.napoj`. Pravidla sílu ani péči nemění.
- Testy: `tests/nest-zima.test.js`.
