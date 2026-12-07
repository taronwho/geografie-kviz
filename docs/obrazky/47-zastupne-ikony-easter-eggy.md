## 47. Doplnění chybějících obrázků: zástupné ikony a easter eggy (č. 1304–1317)

Obrázky, se kterými kód počítal, ale prompt nikdy nevznikl (hra místo nich ukazovala ikonu z Lucide), a obrázky k odloženým easter eggům
(`docs/EASTER-EGGY.md`). Všechny vznikly 30. 11. v Seedream 5.5 (2048 × 2048, aréna 1536 × 2720) se stejnou hlavičkou promptu jako
sousední oddíly. **Stav: č. 1304–1308 dodané a zapojené, č. 1309–1317 dodané a převedené** (easter eggy samy zůstávají odložené;
zapojené jsou jen vrstvy výrazů, které hra skládá stejně jako ostatní).

### Zástupné ikony ve hře (č. 1304–1308)

Předměty jako u režimů v oddílu 10 (ne sova), převod `python3 scripts/topic-icons.py <název>` do `icons/topics/`, v mezipaměti `sw.js`.

#### 1304. `skladacka.png` – Skládačka – ✅ dodáno, zapojeno

Kam: dlaždice Skládačka v Režimech na záložce Hrát, úvod a výsledek Skládačky a polovina řádku Skládačka dne na záložce Dnes (`puzzle.js` `ART`;
dřív odznak s ikonou Lucide `puzzle`). Přiložit: `branding/sova-original.jpg` (vzor stylu)

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it, readable even as a small 48 px button icon (simple bold shapes, no tiny details). Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl image only as a style reference (line weight, colors, shading); do not draw the owl and do not copy any existing cartoon or game artwork. Subject: Four chunky rounded jigsaw puzzle pieces fitting together into a square picture of one simple bold green country silhouette on a light sky-blue sea: three pieces are already joined, the fourth top-right piece hovers slightly tilted just above its gap, ready to click into place, with one small golden sparkle next to it. No flags with symbols, no small details. Must stay clearly readable as a tiny 28 px icon. Colors: light sky blue, fresh green, a touch of gold. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

#### 1305. `serad-to.png` – Seřaď to a Řazení dne – ✅ dodáno, zapojeno

Kam: dlaždice Seřaď to v Režimech a polovina řádku Řazení dne na záložce Dnes (`app.js` `SORTING_ART`; dřív modré kolečko s ikonou
`list-ordered`). Odznak Seřaď bez chyby (č. 54, kostky) zůstává odznakem. Přiložit: `branding/sova-original.jpg` (vzor stylu)

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it, readable even as a small 48 px button icon (simple bold shapes, no tiny details). Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl image only as a style reference (line weight, colors, shading); do not draw the owl and do not copy any existing cartoon or game artwork. Subject: Three chunky rounded picture cards standing upright side by side in a neat row, each card a bit taller than the one before (teal, sky blue and golden yellow, each with a plain lighter inner panel), and one big bold curved cream arrow sweeping over their tops from the shortest card to the tallest one. No numbers, no letters, no symbols on the cards, no small details. Must stay clearly readable as a tiny 28 px icon. Colors: teal, sky blue, golden yellow, cream. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

#### 1306. `jednohubka.png` – Jednohubka – ✅ dodáno, zapojeno

Kam: čip Jednohubka u nadpisu Režimy na záložce Hrát (20 px) a štítek v hlavičce, než se načte téma otázky (`snack.js` `ART`; dřív ikona
`cookie`). Přiložit: `branding/sova-original.jpg` (vzor stylu)

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it, readable even as a small 48 px button icon (simple bold shapes, no tiny details). Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl image only as a style reference (line weight, colors, shading); do not draw the owl and do not copy any existing cartoon or game artwork. Subject: One single bite-sized party canapé seen slightly from the side: a small round golden cracker topped with a thick slice of yellow cheese, half a red cherry tomato and a tiny green herb leaf, pierced from the top by a short wooden toothpick with a tiny plain teal pennant flag. No plate, no crumbs, no small details. Must stay clearly readable as a tiny 20 px icon. Colors: golden cracker, cheese yellow, tomato red, fresh green, teal. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

#### 1307. `cestovni-pas.png` – Cestovní pas – ✅ dodáno, zapojeno

Kam: dlaždice Pas v Mém postupu (`passport.js` `TILE_ART`; dřív razítko z Lucide na vínovém čtverci). Vínová obálka jako pas ve hře
(a český pas). Přiložit: `branding/sova-original.jpg` (vzor stylu)

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it, readable even as a small 48 px button icon (simple bold shapes, no tiny details). Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl image only as a style reference (line weight, colors, shading); do not draw the owl and do not copy any existing cartoon or game artwork. Subject: A chunky closed travel passport booklet standing slightly tilted, with a deep wine-red cover, a simple embossed golden globe emblem in the middle of the cover (no text) and cream page edges, a round wooden rubber stamp with a golden-yellow handle leaning against its lower corner, and one round teal stamp mark on a cream page sticking out of the booklet. No small details. Must stay clearly readable as a tiny 28 px icon. Colors: deep wine red, gold, cream, wood brown, teal. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

#### 1308. `odznak-sazky-v-rade.png` – Vyhrané sázky v řadě (Šťastná ruka) – ✅ dodáno, zapojeno

Kam: symbol odznaků Vyhrané sázky v řadě (Šťastná ruka, Neomylný sázkař, Sázková smršť, Zlatá ruka, Legenda sázek; app.js a sw.js `BADGE_ART`).
Dřív zástupná hromádka mincí `mince-hromadka` (č. 242). Přiložit: `branding/sova-original.jpg` (vzor stylu)

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl image only as a style reference (line weight, colors, shading); do not draw the owl. Subject: Three shiny gold coins standing on their edges in a rising row like steps, each one a bit bigger and higher than the one before, each embossed with the same simple owl-head silhouette (two ear tufts, two round eyes), and a small lucky green four-leaf clover tucked behind the biggest coin, one tiny golden sparkle above it. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

### Easter eggy (č. 1309–1317, docs/EASTER-EGGY.md)

Samotné easter eggy jsou odložené; obrázky jsou hotové a převedené, aby šly zapojit bez dalšího generování. Robot Šroubek z easter eggu
Utíkající Šroubek se negeneroval znovu: stačí robot Šroubek z Hnízda (`icons/hnizdo/hnizdo-robot-5.webp` a jeho výrazy
`-stastne`, `-zavrene` a další, č. 1025 a 1152–1155), chůzi přes obrazovku a mávání udělá pohyb v kódu (CSS), jak to pro easter eggy počítá
`docs/EASTER-EGGY.md` (vrstvy + pohyb).

#### 1309. `srdicka-vek3.jpg` – Výraz Srdíčka, 3. stupeň stárnutí – ✅ dodáno, převedeno

Kam: vrstva očí `icons/vyrazy/srdicka-vek3[-monokl][-<barva>].webp` (`python3 scripts/owl-expressions.py srdicka`, barvy
`ONLY=srdicka-vek3,srdicka-vek3-monokl python3 scripts/owl-robes.py`); doplňuje srdíčka stupňů 1, 2, 4 a 5. Přiložit: `branding/sova-vek-3.jpg`
(sova, kterou generátor upravuje; uložit jako `branding/vyrazy/srdicka-vek3.jpg`)

```text
Edit the attached image. Keep the owl EXACTLY as it is: same pose, same proportions, same framing and size, same colors, same outline style, same flat dark background. Do not redraw, move, crop or recolor anything: the eyebrows, the feathers around the eyes, the beak, the raised wing, the cap and the robe stay exactly as they are. Change ONLY the two eyes: replace each eye with a big glossy red cartoon heart (love-struck heart eyes), each heart about the size of the eye it replaces, with a small white shine highlight and the same thick dark maroon outline. Do not add anything else. Square image, aspect ratio 1:1.
```

#### 1310. `prekvapeni-vek1.jpg` – Výraz Překvapení, 1. stupeň (nová verze) – ✅ dodáno, převedeno

Kam: vrstva očí `icons/vyrazy/prekvapeni-vek1[-monokl][-<barva>].webp` místo první verze, ve které generátor obarvil obočí na šedo (u sovy
1. stupně je hnědé). Přiložit: `branding/sova-bez-monoklu.jpg` (uložit jako `branding/vyrazy/prekvapeni-vek1.jpg`)

```text
Edit the attached image. Keep the owl EXACTLY as it is: same pose, same proportions, same framing and size, same colors, same outline style, same flat dark background. Do not redraw, move, crop or recolor anything: the feathers around the eyes, the beak, the raised wing, the cap and the robe stay exactly as they are. Change ONLY the two eyes: open them wide in surprise, big perfectly round white eyes with small black pupils in the middle and a small white shine, and raise the eyebrows a little higher in surprise. The eyebrows must keep exactly their current golden-brown color and feather shape: do NOT make them grey or white. Do not add anything else. Square image, aspect ratio 1:1.
```

#### 1311. `lampicka` – Lampička (ruka, Půlnoční sova) – ✅ dodáno, převedeno (v katalogu doplňků zatím není)

Kam: doplněk k easter eggu Půlnoční sova („sova s lampičkou“). Vrstvy `icons/doplnky/lampicka[-<barva>|-zaklad|-ikona].webp`
(`scripts/owl-accessories-sady.py`, nová ruka drží lampu jako u globusu, `scripts/owl-accessory-icons.py`). Do `look.js` se přidá až s easter eggem
(nejspíš s `hidesHand: true, fixed: true`). Přiložit: `branding/sova-original.jpg` (uložit jako `branding/doplnky/lampicka.jpg`)

```text
Edit the attached image. Keep the owl mascot EXACTLY as it is: same pose, same proportions, same colors, same outline style, same flat dark background. Do not redraw, move or recolor the owl. Only ADD the accessory described below, drawn in the same cartoon sticker style with the same thick dark outline and the same lighting, sitting naturally on the owl. The accessory should be mostly one dominant color (not wine red) so it can be recolored later. Do not add anything else. Accessory: A small old-fashioned brass oil lamp with a round glass chimney and a little curved handle, held up in the owl's wing at shoulder height like a night watchman, with a calm yellow-orange flame drawn as one simple solid shape inside the glass (no glow, no light rays and no sparkles around it).
```

#### 1312. `party-klobouk` – Párty klobouček (hlava, narozeniny hráče) – ✅ dodáno, převedeno (v katalogu doplňků zatím není)

Kam: doplněk k easter eggu Narozeniny hráče („párty klobouček místo čepice“). Vrstvy `icons/doplnky/party-klobouk[-<barva>|-zaklad|-ikona].webp`,
klobouček nahrazuje čepici (v `look.js` pak `hidesHat: true, fixed: true`). Přiložit: `branding/sova-original.jpg` (uložit jako `branding/doplnky/party-klobouk.jpg`)

```text
Edit the attached image. Keep the owl mascot EXACTLY as it is: same pose, same proportions, same colors, same outline style, same flat dark background. Do not redraw, move or recolor the owl. Only ADD the accessory described below, drawn in the same cartoon sticker style with the same thick dark outline and the same lighting, sitting naturally on the owl. The accessory should be mostly one dominant color (not wine red) so it can be recolored later. Do not add anything else. Accessory: A cone-shaped paper birthday party hat in bright sky blue with a few white polka dots and a fluffy white pompom on its tip, worn slightly tilted on the owl's head instead of its cap (the wine-red cap is not visible at all, the hat sits directly on the head feathers).
```

#### 1313. `zlaty-monokl` – Zlatý monokl (obličej, Lovec tajemství) – ✅ dodáno, převedeno (v katalogu doplňků zatím není)

Kam: odměna za všechna tajemství (skrytý odznak Lovec tajemství). Vrstvy `icons/doplnky/zlaty-monokl[-<barva>|-ikona].webp` nad sovou
bez monoklu (logo-bez-monoklu), jako ostatní doplňky v obličeji. Přiložit: `branding/sova-bez-monoklu.jpg` (uložit jako `branding/doplnky/zlaty-monokl.jpg`)

```text
Edit the attached image. Keep the owl mascot EXACTLY as it is: same pose, same proportions, same colors, same outline style, same flat dark background. Do not redraw, move or recolor the owl. Only ADD the accessory described below, drawn in the same cartoon sticker style with the same thick dark outline and the same lighting, sitting naturally on the owl. The accessory should be mostly one dominant color (not wine red) so it can be recolored later. Do not add anything else. Accessory: A magnificent golden monocle over the owl's left eye (the eye on the right side of the image): a thick polished gold rim with a few tiny engraved swirls, one small sparkling cyan gem set at the top of the rim, clear glass with a small white shine through which the eye stays visible, and a fine golden chain hanging from the rim down to the robe.
```

#### 1314. `boss-stinovy.png` – Stínový Mudrlant (17. boss), portrét – ✅ dodáno, převedeno (do rotace bossů se nepřidává)

Kam: tajný 17. boss (po poražení všech 16 bossů jednou ročně, ptá se na dřív pokažené otázky). Jen portrét; fáze Zraněný, V koncích a Poražený
udělá filtr (jako `boss-standin-*` v `src/input.css`). Převod `python3 scripts/boss-art.py boss-stinovy` → `icons/topics/boss-stinovy.webp`;
v `boss.js` (ROSTER) není, `scripts/boss-zapoj.mjs` ho proto nezařadí. Přiložit: `branding/sova-original.jpg` (postava)

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 90 % of the frame, readable even as a small 64 px picture (simple bold shapes, no tiny details). Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl mascot as the character: keep the shapes of its face, monocle with chain, eyebrows, whiskers, feathers, academic robe and cap exactly as they are. This is a secret BOSS, the Shadow Mudrlant: the mascot's own mysterious shadow twin who remembers every question the player ever got wrong. This image will not be recolored, so the rule about wine red only on the robe and cap does not apply: draw the whole owl, its robe, cap, monocle and props strictly in black and white like a living ink drawing, only in shades of charcoal, ink grey, silver grey and white (no gold, no brown, no wine red, no other colors), with a bright silver-white rim light along its edges so it stands out from the dark background, and only its two eyes glowing a soft pale violet. Props: an open ancient book with blank grey pages held in one wing, a few loose blank pages floating close around it (no writing on them) and a few curls of grey ink smoke rising from the hem of its robe, everything inside the sticker border. Stage 1 of 4, FULL STRENGTH: a dramatic but funny video-game boss pose, dynamic, leaning toward the viewer with a big theatrical gesture and a slightly menacing, playful grin; keep the head and chest in the central circle of the image so it can also be cropped into a round emblem. It points its other wing tip straight at the viewer as if it remembers exactly which question they got wrong, a knowing, mysterious smile. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

#### 1315. `arena-stinovy.jpg` – Aréna: Stínový Mudrlant (síň vzpomínek) – ✅ dodáno, převedeno

Kam: aréna souboje se Stínovým Mudrlantem, `branding/areny/arena-stinovy.jpg` → `icons/topics/arena-stinovy.webp` (`python3 scripts/boss-art.py arena-stinovy`).
Na jedné létající kartě je drobný otazník (kartička s otázkou), jinak bez písma. Přiložit: `branding/sova-original.jpg` (vzor stylu, jen kvůli barvám)

```text
Tall background illustration for a mobile game screen, in painterly hand-painted game-UI quality. Use the attached owl mascot image only as a loose color reference; do not draw the owl and do not copy its outline or sticker style. NOT a sticker: no outline, no border, no frame. Scene: an empty, mysterious hall of memories inside an old library at midnight, drawn almost entirely in black, white and shades of grey like an ink drawing: tall dark bookshelves fading into shadow on both sides, a few blank grey pages and blank question cards (no writing) floating slowly in the air, a big round window with a pale full moon high above, thin wisps of grey ink mist drifting along the floor, a cold silver moonbeam making a bright, empty round pool of light on the stone floor slightly below the middle of the image, where a character will be placed later, a few faint pale violet sparks in the air. Colors: charcoal, ink grey and silver close to #2d3034, with soft silver moonlight and a few tiny pale violet accents. No characters, no people, no animals, no audience, nothing standing in the empty spot in the middle. Overall dark and calm so white text stays readable; keep the top third and the bottom third low in contrast, because the game places text, a health bar and answer buttons there and the image will be used as a background behind them. Keep the important parts near the middle, the top and bottom may be cropped on shorter phones. No text, no letters, no numbers, no logo, no watermark. Tall portrait image, aspect ratio 9:16 (for example 1080 × 1920 px). --ar 9:16
```

#### 1316. `odznak-lovec-tajemstvi.png` – Odznak Lovec tajemství – ✅ dodáno, převedeno

Kam: symbol skrytého odznaku Lovec tajemství („??? (zbývá najít 17)“), `icons/topics/odznak-lovec-tajemstvi.webp`. Odznak v `quiz-core.js`
ani v `badge_catalog()` zatím není; s ním se přidá do `BADGE_ART` v app.js a sw.js. Přiložit: `branding/sova-original.jpg` (vzor stylu)

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl image only as a style reference (line weight, colors, shading); do not draw the owl. Subject: An antique golden skeleton key whose ornate bow is shaped like a simple owl-head silhouette (two ear tufts, two round holes as eyes), lying diagonally across a small rolled cream parchment treasure map tied with a teal ribbon, a few tiny golden sparkles around the key. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

#### 1317. `odznak-nocni-sova.png` – Odznak Noční sova – ✅ dodáno, převedeno

Kam: symbol jednorázového odznaku Noční sova z easter eggu Půlnoční sova (0:00–0:05), `icons/topics/odznak-nocni-sova.webp`; zapojí se spolu
s odznakem. Přiložit: `branding/sova-original.jpg` (vzor stylu)

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl image only as a style reference (line weight, colors, shading); do not draw the owl. Subject: A pale golden crescent moon with a small round brass pocket watch hanging from its lower tip on a short chain, the plain cream watch face showing only small tick marks (no numbers) and both hands pointing straight up to midnight, two small twinkling cream stars beside the moon. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```
