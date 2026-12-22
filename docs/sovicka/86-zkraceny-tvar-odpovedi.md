## 86. Zkrácený tvar odpovědi v popisu: „tetrachlór“ u Tetrachlormethanu (22. 12. 2026, platí od 23. 12.)

Hlášení hráče 22. 12. 2026: Kvíz dne, Chemie, otázka 8/16, možnosti Xylen, Galaktóza, Hexen a Tetrachlormethan. Popis z Wikipedie
„[***], v technické hantýrce někdy označovaný tetrachlór, je bezbarvá kapalina sladkého éterického zápachu“ odpověď prozradil:
název se zakryl, zkrácený tvar „tetrachlór“ ne.

**Příčina:** kontrola tvarů jména (`maskLeaks`, `keysRelated` v `quiz-core.js`) zakrývá slovo se stejným začátkem jako slovo odpovědi,
jen když je nejvýš o tři písmena kratší (Antimonit – antimon). Delší rozdíl schválně nebere, aby se nezakrylo základní slovo, ze
kterého je název odvozený (Pepřovník – pepř). „Tetrachlór“ je o šest písmen kratší než „Tetrachlormethan“, a tak zůstal vidět.

**Pravidlo (`isShortForm`):** zakryje se i zkrácený tvar slova odpovědi: slovo textu je začátek slova odpovědi aspoň 10 písmen dlouhý
(`SHORT_FORM_MIN`) a aspoň 60 % slova odpovědi (`SHORT_FORM_SHARE`), za ním nejvýš tři písmena koncovky (tetrachlóru, tetrachlórem).
Jen u slova odpovědi velkým písmenem, stejně jako ostatní tvary jména. Platí v popisu, dalších větách i v kontrole faktů a nápověd
(`findLeaks`).

Co zůstává čitelné:
- základní slovo s kratším společným začátkem: kontinent u Kontinentálního podnebí, polymery u Polymerizace, krystaly u Krystalizace,
  elektronem u Elektronegativity, pomeranč u Pomerančovníku, transport, funkcionář, konstanty u Konstantinoviče,
- obecné části chemických názvů: chlor a methan u Chlormethanu i u jiných látek,
- slovo, které za společným začátkem pokračuje jinak (tetrachlorethylen u Tetrachlormethanu je jiná látka).

**Platnost:** od 23. 12. 2026 (`SHORT_FORM_FROM`). Otázky dne do 22. 12. 2026 (denní módy podle dne otázky, archiv, výzvy a turnaj
podle dneška) se sestaví celé jako dřív: `composeRound` s `legacyShort` (app.js `createRoundData`) vypne pravidlo pro text, nápovědy
i výběr možností. Trénink hned. Odehrané otázky dne jsou navíc zamrzlé na serveru, takže se jejich podoba ani pořadí nemění.

**Fotka:** fotka láhve s nápisem Tetrachlorkohlenstoff byla u otázky na název první nápovědou (před odpovědí). OCR (`npm run
audit:photo-text`) nápis nepoznal, protože je to jiný tvar názvu. Položka je ručně v `data/photo-text.json` a v seznamu `MANUAL`
ve `scripts/photo-text.mjs` (zůstane i po novém čtení). Fotka se tak ukáže až po odpovědi.

**Audit:** `node scripts/audit-koren.mjs` sestaví otázku na název u všech položek s popisem (1 129 úvodů článků z
`tests/wiki-intros.json` s úvodem z hlášení a 38 386 krátkých popisů z Wikidat) před pravidlem a po něm a hledá nezakrytá slova se
stejným kořenem jako odpověď (stejná kontrola jako u faktů, `sharesWordRoot`). Zkrácený tvar zůstal před úpravou v jednom úvodu
(tetrachlór), po ní v žádném, jinak se text nezměnil. Zkouška na slovníku všech textů a názvů (38 331 slov): pravidlo by nově zakrylo
26 dvojic s 9 slovy (tetrachlór, Konstantin u Konstantinopole a u otčestva Konstantinovič, Ázerbájdžán u ázerbájdžánštiny,
Zarathustra u Zoroastrismu, Hydrogensíran u Hydrogensiřičitanu sodného, Cykloheptan u Cykloheptatrienu). Volnější mez (8 písmen
a polovina slova) by přidala 336 dvojic, mezi nimi samé základní slovo (pomeranč, krokodýl, kontinent, Argentina u Argentinosaura).

Testy: `tests/zakryti.test.js` (Tetrachlormethan, jiný pád, stav před `SHORT_FORM_FROM`, základní slova a jiné látky, fotka).
