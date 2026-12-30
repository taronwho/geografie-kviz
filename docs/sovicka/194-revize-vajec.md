## 194. Přírodní vejce podle skutečnosti, Tržnice s opravdovými vejci a hezčí skořápka (30. 12. 2026)

- **Pravidlo uživatele:** přírodní vejce má odpovídat skutečnému (tvar, barva, skvrny, lesk), ale zůstává malované. Hráč podle něj má poznat vejce v přírodě. Platí pro každé nové vejce, ke každému se dohledá ověřený popis.
- **Tvar** se počítá z naměřené délky a šířky, plazi mají oba konce stejné, ptáci užší konec nahoře. Skvrny jsou nahuštěné u tupého konce, tedy dole.
- **Stíny:** všechna vejce mají malované světlo a stín, ať jsou trojrozměrná. Postup je v `docs/obrazky/146-revize-vajec.md`.
- **Tržnice** (rozhodnutí uživatele 30. 12. 2026): nabídka ukazuje přesně to vejce, které si hráč odnese, ne obecné barevné. `marketEggs` vrací `look` (`realAttach` se stejným semínkem a id jako nákup), kreslí ho `Nest.eggLook`. Druh ani jméno hra neříká, jen kdo se vejce naučil poznávat, může hádat. Překvapení při líhnutí zůstává.
- **Prasklá skořápka** po vylíhnutí má nerovnou zubatou hranu, je vidět tloušťka, vnitřní blána a drobné úlomky (`LOM` v `nest-nater.js`). Karetní duel má vlastní lom.
