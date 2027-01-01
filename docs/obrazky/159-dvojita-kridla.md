## 159. Hnízdo – roztažená křídla bez složeného křídla na boku (1. 1. 2027)

Uživatel si u orla mořského a káně všiml, že na snímku s roztaženými křídly zůstalo na boku i složené křídlo. Kontrola všech
98 okřídlených druhů ve fázích 2–5 (arch těla s vrstvou křídel a maskou scény na zeleném podkladu) našla stejnou chybu ve 13 snímcích:

- orel mořský a káně lesní, fáze 2–5
- alkoun úzkozobý, fáze 3 a 4
- puštík brýlatý, výr virginský a výreček americký, fáze 5

Strakapoud, holub, sokol a poštolka mají bližší křídlo roztažené a jen to vzdálené u těla. To není dvojité křídlo.

**Obrázky:** ElevenLabs, flow `7Wpo6YW0J72Po2aGrZtp`, model `muse-image-2`, 8 obrázků po 61 kreditech, celkem 488. Předlohy jsou hotová těla
(u orla, káně a alkouna dvojice fází vedle sebe). Generace: orel 4+5 `TL4F8l2Y4FGqyWd7wIsJ`, orel 2+3 `JgIexeKsh9yvBNtpL5Xz`,
káně 4+5 `YlLzuAVVL6K0pNIr64qn`, káně 2+3 `yblVVKPkjnAQe8G1xowN`, alkoun 3+4 `CkbRstnIo8a1g2yUGwrD`, puštík `lYFgMIMxCodlduoQaEnD`,
výr `s7dH1UFaE4nP2QSJHcHx`, výreček `wTPLNfsF87L2g1MTfVAy`.

**Prompt (orel 4+5, ostatní stejně s barvami druhu):**

> Edit the attached image with two separate white-tailed eagles. Keep BOTH birds themselves unchanged: the same heads, faces, eyes, bills, bodies, white tails, feet, colors, sizes and positions, both facing right. Change ONLY the wings of both birds: the large folded wing lying on the side of each bird is REMOVED completely and replaced by two wings raised and spread OPEN upwards in a cheerful flapping pose: the near wing grows directly out of the shoulder, fully visible, large and broad with finger-like feather tips, the far wing partly visible behind the back and neck. Where the folded wing was, there is now only the smooth plain dark brown feathered flank of the body, WITHOUT any wing outline, wing shape or long flight feathers on it. Each bird has exactly two wings, both raised. No second folded wing anywhere. The wings do not cover the head, the eye or the bill and the two birds do not touch each other. The same thick dark maroon outline, the same soft cel shading, the same thin cream sticker border around each figure and the same plain solid flat dark grey background #2d3034. No text, no shadow, no ground.

**Zpracování:** snímek se na tělo usadil podle shodných bodů kresby (posun a zvětšení, bez otočení), pozadí je přesně `#2d3034`. Druhy jsou ve
`WING_FOLDS`, `WING_SEATED` a `WING_FINE` (`scripts/hnizdo-art.py`), mezery mezi pery v `scripts/hnizdo-mezery.py`. Těla, výrazy a mrkání
se nezměnily, přegenerovala se jen vrstva křídel a její barvy.

**Kontrola pro příště:** ke každému novému okřídlenému tvorovi patří arch s vrstvou křídel ve všech fázích. Na boku nesmí zůstat obrys
složeného křídla.
