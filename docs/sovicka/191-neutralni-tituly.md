## 191. Neutrální tituly a názvy odznaků (30. 12. 2026)

Přání uživatele: tituly mají sedět na každého, ale pořád musí znít jako titul.

- **Pravidlo:** titul označuje osobu, ne událost ani předmět, a stojí na slově, které nemění rod podle hráče: hvězda, legenda, eso, duše, hlava, oko, mozek, autorita, postrach. Nový odznak se pojmenuje stejně. Číselné milníky („Stovka“) a výkony („Bronz z turnaje“) zůstávají.
- **Co se změnilo:** 266 názvů odznaků (`BADGES` v `quiz-core.js`), 28 z 31 titulů za úroveň (`LEVEL_TITLES`), tituly za bosse („Postrach Kapitána“) a titul sezóny („Hvězda sezóny“, id `sampion-sezony` zůstává). Skupiny odznaků se jmenují podle hry (Tajemná otázka dne, Zlaté otázky, Vyhrané hry Dobývání, Album sbírky).
- **Id odznaků se nemění**, takže nikdo o nic nepřijde a databáze se nemění.
- Názvy obleků Mudrlanta, rámečků, profilových obrázků a diplomů zůstávají, popisují obrázek nebo věc. Diplomy se budou předělávat zvlášť.
- Žádný název se neopakuje mezi odznaky ani tituly úrovní (hlídá `tests/quiz-core.test.js`).
- **Tituly Kroniky týdne** (`chronicle.js`) jsou taky neutrální: Cestovatelská duše, Vlajková hvězda, Mlsný jazýček a podobně.
