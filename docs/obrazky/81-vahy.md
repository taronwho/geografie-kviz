## 81. Hra Váhy a banner Hnízda na záložce Dnes (č. 2416–2426)

Obrázky k nové hře Váhy (trh s Mudrlantem, mosazná váha složená z dílů kvůli animaci náklonu, ikona hry a závaží pro tři zkušební
zvážení) a pozadí banneru Hnízda v novém rozvržení záložky Dnes. Všechny vznikly 20. 12. 2026 v Gemini, model Nano Banana 2 Lite (`lite`),
1K, jednotlivě přes `generate_image` (s předlohou stylu, kterou batch nebere), každý asi 0,034 $, celkem 11 obrázků asi 0,37 $.
ElevenLabs kredity se nepoužily. Zdroje v `branding/vahy/`, ikony v `branding/ikony/`.

**Stav: všechny dodané a převedené, zapojení se hrou Váhy a novou záložkou Dnes.**

### Převod

- Ikony (`vahy`, `vahy-zavazi`): `python3 scripts/topic-icons.py vahy vahy-zavazi` → `icons/topics/<název>.webp` (192 × 192).
- Díly váhy (`stojan`, `rameno`, `miska`): vyříznutí tmavého pozadí #2d3034 podle barvy a odstínu (obrys je tmavě vínový, od pozadí se liší
  odstínem, ne jasem), oříznutí na obsah, zmenšení na šířku 160, 600 a 300 px → `icons/vahy/*.webp`. Otočný bod ramene je střed obrázku,
  kroužky na koncích jsou asi 0,468 šířky ramene od středu, miska visí za kroužek nahoře uprostřed.
- Přední okraj misky (`icons/vahy/miska-okraj.webp`, 20. 12. 2026, bez generování a bez kreditů): z `miska.webp` zůstane jen část
  pod horním obrysem předního okraje (tmavý pruh, po kterém do 6 px přijde světlý lem, jinak elipsa se středem 150/322 a poloosami
  150 a 22 px), hrana vyhlazená. Ve hře se kreslí přes spodek závaží, takže závaží leží v misce.
- Scéna trhu: zmenšení na 960 × 644 → `icons/vahy/trh.webp`. Střed pultu je prázdný pro váhu (pult nahoře asi v 66 % výšky).
- Banner lesa: oříznutí bílých pruhů nahoře a dole, zmenšení na 1100 × 417 → `icons/dnes/banner-les.webp`.

#### 2416. `vahy.png` – ikona hry Váhy – ✅ dodáno

Kam: dlaždice Váhy v Hrách dne, v Režimech a v okně Všechny hry. Přiložit: `branding/sova-original.jpg` (vzor stylu)

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it, readable even as a small 48 px button icon (simple bold shapes, no tiny details). Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl image only as a style reference (line weight, colors, shading); do not draw the owl and do not copy any existing cartoon or game artwork. Subject: A chunky shiny golden brass balance scale (two-pan scale) on a sturdy round base, the beam clearly tilted, the lower left pan holding one big teal ball and the higher right pan holding three small stacked colorful round tokens (coral, sky blue, golden yellow). Simple bold shapes, chains drawn as three thick simple lines per pan. Must stay clearly readable as a tiny 28 px icon. Colors: golden brass, teal, coral, sky blue, cream. Square image, aspect ratio 1:1.
```

#### 2417. `banner-les.jpg` – pozadí banneru Hnízda na záložce Dnes – ✅ dodáno

Kam: banner Hnízda dole na záložce Dnes, na pravý palouček se kreslí hráčův tvor. 21 : 9. Přiložit: `icons/hnizdo/cesta-do-lesa-den.webp`
(vzor stylu)

```text
Wide panoramic banner painting in exactly the same painted storybook art style, palette and lighting as the attached forest image (soft painterly cartoon forest, warm daylight, gentle light rays). A calm sunny forest glade: tall mossy tree trunks at the far left and in the background, soft green ferns and moss on the ground, a few small mushrooms, warm sunbeams. The right third of the image has an open mossy clearing with a soft grassy mound in the foreground, empty, as a place where a small creature can stand (leave it empty, no animals, no birds, no creatures, no characters). The left half is calmer and slightly darker so white text can be placed over it. Low detail in the center, nothing important at the very top and bottom edges (the image will be cropped to a thin strip). No text, no letters, no logo, no watermark, no frame, no border. Aspect ratio 21:9.
```

#### 2418. `trh-v1.jpg` – trh s Mudrlantem, první verze – ❌ nepoužito

Na pultu u sovy zůstala malá váha, i když měl být střed pultu prázdný. Opraveno úpravou v č. 2419. 3 : 2. Přiložit: `branding/sova-original.jpg`

```text
Cartoon illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading. Scene: a cheerful old-town market stall seen from the front, wide landscape composition. A wooden market stall with a striped awning in burgundy and cream across the top, a sturdy wooden counter along the bottom of the image, shelves in the background with jars, sacks of grain, apples, cheese wheels and small brass weights, a few hanging lanterns. The attached owl mascot (same owl character: maroon scholar robe, same face, same feathers, monocle) stands behind the counter at the RIGHT side of the stall as a friendly merchant, wearing a cream apron over the robe, one wing raised in a welcoming gesture, looking toward the center. The CENTER of the counter is completely EMPTY and clear (a big balance scale will be placed there later), nothing on the counter in the middle third. Warm soft daylight, cozy and inviting, soft blurred market background. No text, no letters, no numbers, no signs with writing, no logo, no watermark, no frame. Aspect ratio 3:2.
```

#### 2419. `trh.jpg` – trh s Mudrlantem jako obchodníkem – ✅ dodáno

Kam: pozadí horní části obrazovky Vah, váha se skládá na prázdný střed pultu. Úprava č. 2418 (přiložit ji).

```text
Edit the attached image: remove the small brass balance scale that stands on the counter next to the owl, and leave that part of the counter empty plain wood. Keep everything else exactly identical: same stall, awning, shelves, jars, cheeses, lanterns, same owl merchant with the apron and pose, same colors, same framing and composition. No text, no letters, no watermark.
```

#### 2420. `vaha-stojan.jpg` – stojan váhy – ✅ dodáno

Přiložit č. 2418 (vzor stylu). 2 : 3.

```text
Cartoon game asset in exactly the same art style as the attached market stall illustration: thick dark maroon outline, flat bold colors with simple cel shading. Subject: the STAND of a big antique golden brass two-pan balance scale, shown alone, perfectly front view and symmetric, vertical: a wide round stepped brass base, a slim decorative brass column with a few rings, and at the very top a round brass pivot knob. Only the stand: NO beam, NO arms, NO pans, NO chains. Centered, filling about 85 % of the image height, even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow, no floor, no frame. No text, no letters, no watermark. Aspect ratio 2:3.
```

#### 2421. `vaha-rameno.jpg` – rameno váhy – ✅ dodáno

Přiložit č. 2418 (vzor stylu). 21 : 9.

```text
Cartoon game asset in exactly the same art style as the attached market stall illustration: thick dark maroon outline, flat bold colors with simple cel shading. Subject: the BEAM of a big antique golden brass two-pan balance scale, shown alone: one long straight horizontal brass bar, perfectly horizontal and perfectly symmetric, slightly thicker in the middle with a round decorative brass hub at the exact center, and a small round brass ring at each of the two ends (for hanging pans). Only the beam: NO stand, NO pans, NO chains. Centered, the beam spans about 90 % of the image width, even empty space above and below. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow, no frame. No text, no letters, no watermark. Aspect ratio 21:9.
```

#### 2422. `vaha-miska.jpg` – miska váhy – ✅ dodáno

Přiložit č. 2418 (vzor stylu). 1 : 1. Ve hře se použije dvakrát (levá a pravá miska).

```text
Cartoon game asset in exactly the same art style as the attached market stall illustration: thick dark maroon outline, flat bold colors with simple cel shading. Subject: one hanging PAN of a big antique golden brass balance scale, shown alone, front view, symmetric: a wide shallow round brass dish (seen slightly from above so a little of the inside is visible) hanging from three straight thin brass chains that meet at one small brass ring at the top center. Only this pan: no beam, no stand. Centered, the dish is about 80 % of the image width, the ring near the top edge. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow, no frame. No text, no letters, no watermark. Aspect ratio 1:1.
```

#### 2423. `vahy-zavazi.png` – závaží (tři zkušební zvážení) – ✅ dodáno

Kam: ukazatel zbývajících zkušebních zvážení ve Vahách. Přiložit: `branding/sova-original.jpg` (vzor stylu)

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it, readable even as a small 24 px icon (simple bold shapes, no tiny details). Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl image only as a style reference (line weight, colors, shading); do not draw the owl. Subject: one classic shiny golden brass bell-shaped weight (a market scale weight) with a round knob handle on top, front view, chunky and simple. Square image, aspect ratio 1:1.
```

### Závaží se štítkem (č. 2424–2426)

Hráč si přál místo karet krásná závaží různých vzhledů s nápisem, která se přetahují na misku. Dva archy po šesti závažích s prázdným
krémovým štítkem (jméno se na štítek píše v aplikaci), předlohy stylu `branding/vahy/trh.jpg` a `branding/ikony/vahy-zavazi.png`.
Rámeček karty (č. 2424) vznikl dřív, než se hráč rozhodl pro závaží, a nepoužívá se.

Převod archů: vyříznutí bílého pozadí (i uzavřených bílých otvorů v uších a držadlech), oříznutí na obsah, delší strana 220 px →
`icons/vahy/zavazi-<vzhled>.webp`. Kde je na obrázku štítek, měří střed a šířka štítku v procentech obrázku; podle nich v `src/input.css`
třídy `.vahy-w-<vzhled>` posadí na štítek jméno. Pořadí vzhledů karet kola míchá `vahy-ui.js` (`looksFor`) podle semínka zadání.

| Vzhled | Arch | Popis |
|---|---|---|
| `mosazne` | 1 | mosazný válec s knoflíkem |
| `litinove` | 1 | černý litinový zvon s kroužkem |
| `sudove` | 1 | měděný soudek s mosaznými obručemi |
| `kamenne` | 1 | šedý kámen se železným kruhem |
| `patinove` | 1 | zelený bronz s patinou, tvar kettlebellu |
| `stribrne` | 1 | stříbrný šestiboký s knoflíkem |
| `bronzove` | 2 | zdobená bronzová kopule |
| `cervene` | 2 | vínově červené železné se zlatým lemem |
| `pohary` | 2 | tři vnořené mosazné misky |
| `zelezne` | 2 | tmavý železný kvádr s držadlem |
| `pytel` | 2 | jutový pytlík převázaný zlatou šňůrkou |
| `kralovske` | 2 | zlaté královské s korunkou, jen pro cíl na levé misce |

#### 2424. `karta.jpg` – rámeček karty – ❌ nepoužito

Hráč dal přednost závažím. 3 : 4. Přiložit: `branding/vahy/trh.jpg`

```text
Blank playing card front for a cozy medieval market trading game, in exactly the same flat cartoon illustration style as the reference market stall image (clean dark burgundy outlines, warm cream and burgundy colors, soft gold accents). Portrait card with rounded corners, filling almost the whole image, centered, front view, no perspective, no tilt, no drop shadow. Card design: thick burgundy (#87233f) outer frame with a thin gold inner line, small gold corner flourishes, a tiny brass scale-pan ornament centered on the top edge of the frame and a matching small ornament centered on the bottom edge. The large inner area is plain smooth cream parchment, completely empty: no text, no letters, no numbers, no symbols, no pictures. Pure flat white background outside the card.
```

#### 2425. `zavazi-sada-1.jpg` – šest závaží s prázdným štítkem – ✅ dodáno

Kam: závaží na polici a na misce. 3 : 2. Přiložit: `branding/vahy/trh.jpg`, `branding/ikony/vahy-zavazi.png`

```text
Sprite sheet of 6 different beautiful antique market scale weights for a cozy cartoon market game, in exactly the same flat cartoon illustration style as the reference images (clean dark burgundy outlines, warm colors, soft shading, gold highlights). Arranged in a neat grid of 3 columns and 2 rows, each weight centered in its own cell with generous empty space around it, all weights roughly the same size, front view, no perspective, no shadows on the ground. Every weight has a large blank flat cream-colored enamel name plate (rounded rectangle, empty, no text, no letters, no numbers) on the middle of its front. The 6 weights: 1) polished brass cylinder weight with a round knob on top, 2) black cast-iron bell-shaped weight with a ring handle on top, 3) copper weight shaped like a small barrel with brass bands, 4) grey stone weight with an iron ring on top, 5) dark green patina bronze kettlebell-shaped weight with a curved handle, 6) silver hexagonal weight with a small knob. Pure flat white background, nothing else in the image, no text anywhere.
```

#### 2426. `zavazi-sada-2.jpg` – dalších pět závaží a královské závaží cíle – ✅ dodáno

Kam: závaží na polici a na misce, královské na levé misce s cílem. 3 : 2. Přiložit: `branding/vahy/trh.jpg`, `branding/ikony/vahy-zavazi.png`

```text
Sprite sheet of 6 different beautiful antique market scale weights for a cozy cartoon market game, in exactly the same flat cartoon illustration style as the reference images (clean dark burgundy outlines, warm colors, soft shading, gold highlights). Arranged in a neat grid of 3 columns and 2 rows, each weight centered in its own cell with generous empty space around it, front view, no perspective, no shadows on the ground. Every weight has a large blank flat cream-colored enamel name plate (rounded rectangle, empty, no text, no letters, no numbers) on the middle of its front. The 6 weights: 1) ornate bronze dome weight with engraved swirl decorations and a knob, 2) burgundy-red painted iron weight with gold trim and a ring handle, 3) stack of three nested brass cup weights, 4) rectangular dark iron block weight with a bar handle on top, 5) small rounded jute sack tied with gold string at the top, used as a weight, 6) a noticeably larger, very ornate golden royal weight with a crown-shaped knob, burgundy ribbon and gold filigree, the most precious one. Pure flat white background, nothing else in the image, no text anywhere.
```
