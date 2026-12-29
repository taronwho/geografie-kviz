## 176. Obrázky otázek se ukážou hned s otázkou (29. 12. 2026)

Hlášení uživatele 29. 12. 2026: „na chvíli tam skočí ikonka o fotku a až pak obrázek sám, i při otázce i při odpovědi, je to otravné“.

### Příčiny

1. **Otázky uložené na serveru se ukázaly bez obrázku.** Dnešní otázky, Kvíz dne, Víkendový kvíz, výzvy a Boss týdne přijdou hotové
   ze serveru, když je už někdo hrál. Obrázek se začal stahovat až po vykreslení. Jen otázka sestavená v telefonu ho měla předem.
2. **Každé překreslení ukázalo zástupnou ikonu.** Pozadí prvku se dekóduje až po vykreslení, takže i stažený obrázek na okamžik chyběl.
3. **Po odpovědi se obrázek někdy stáhl znovu.** Úklid pustil obrázek z paměti, jakmile jeho prvek zmizel, i když ho výsledek hned potřeboval.

### Řešení (`photo-blob.js`, `app.js`)

- `preload(data)` načte a dekóduje obrázky, jakmile je otázka známá (`upgradeRoundData`), i u otázky připravované dopředu. Před ukázáním otázky
  se na obrázek otázky a miniatury možností čeká nejdéle 2,5 s (`PHOTO_FIRST`). Fotka nápovědy, vlajka, mapa rozšíření a fotka výsledku se
  načítají na pozadí po nich.
- Dekódovaný obrázek se drží v paměti, takže se pozadí vykreslí rovnou.
- Bez použití zůstává v paměti 24 obrázků (dřív 12 a už jednou ukázané se pouštěly hned).
- Ikona fotky zmizela. Místo ní je klidná plocha, která se až po 0,6 s začne jemně rozsvěcet (`.photo-wait`).
- Okno s popisem použije fotku, která už je načtená z otázky.

Testy: `tests/photo-blob.test.js`, `tests/e2e-daily-quiz.test.js`.
