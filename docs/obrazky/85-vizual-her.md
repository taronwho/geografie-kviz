## 85. Vizuál starších her: scény v úvodech, medaile pořadí a sova na chybových obrazovkách (č. 2500–2517)

Obrázky k návrhu vizuálního vylepšení starších her (balík O): sedm scén s Mudrlantem do pruhu nahoře v úvodech her (vzor je trh ve Vahách,
č. 2419), tři medaile pro 1. až 3. místo v pořadích (místo emoji 🏆 a čísel) a dvě nové pózy sovy pro chybové obrazovky (chyba spojení
a „Něco se pokazilo“, místo ikon `wifi-off` a `search-x`). Vše vzniklo 20. 12. 2026 v Gemini, model Nano Banana 2 Lite (`lite`), 1K.

**Stav: všechny dodané a převedené, část zapojená** (20. 12. 2026, `docs/sovicka/66-vizual-her.md`): scény Seřaď to a Skládačky v úvodu
(třída `hra-hero`), medaile ve všech pořadích mimo `app.js` (`medaile.js`: minihry dne, Řetězovka, Kvíz dne, Víkendový kvíz, skupiny) a obě
sovy na chybových obrazovkách Seřaď to, Skládačky a Jednohubky. Zbývá: scény uvítání, Kvízu dne, Víkendu, Bleskovky a Přežití, medaile
v pořadí výzvy a turnaje v `app.js` a sovy na chybových obrazovkách v `app.js` a ve Vahách.

**Zdroj a cena:** Gemini, Nano Banana 2 Lite, 1K. Scény a pózy sovy jednotlivě přes `generate_image` s předlohou (batch obrázky nebere),
celkem 15 obrázků po asi 0,034 $ (7 prvních scén, 3 úpravy, 3 nové prompty scén, 2 pózy sovy), asi 0,51 $. Medaile jednou dávkou
`submit_image_batch` jen podle textu (3 × asi 0,017 $, asi 0,05 $, hotovo do 5 minut). Celkem asi 0,56 $. ElevenLabs kredity se nepoužily.
Předlohy z větve přes `raw.githubusercontent.com` s číslem commitu (`8c99f48134b52a48a5c86163b242e904cbb21d5b`):
`branding/sova-original.jpg` (postava) a `branding/vahy/trh.jpg` (vzor stylu scény). Úpravy vlastního výsledku přes dočasnou adresu,
kterou vrátil nástroj. Zdroje scén v `branding/uvody/`, zdroje medailí a sov v `branding/ikony/`.

Úpravy přes `generate_image` s přiloženým výsledkem (č. 2502, 2507, 2511) Lite nezvládl: počet předmětů (karty, srdíčka) ani velikost
a polohu sovy nezměnil, obrázek se lišil jen šumem. Pomohl až nový, přesněji napsaný prompt (č. 2503, 2508, 2512).

### Převod

- **Scény:** zmenšení na šířku 960 px (960 × 407, poměr zdroje 1584 × 672 zůstává) → `icons/uvody/<název>.webp` (WEBP kvalita 82).
  Scény se nepřebarvují (stejně jako trh ve Vahách).
- **Medaile:** `python3 scripts/topic-icons.py medaile-zlato medaile-stribro medaile-bronz` → `icons/topics/<název>.webp` (192 × 192).
- **Pózy sovy:** `python3 scripts/topic-icons.py sova-bez-signalu sova-oprava` → `icons/topics/<název>.webp` (320 × 320), pak barvy obleku
  `ONLY=sova-bez-signalu,sova-oprava python3 scripts/owl-robes.py` → `icons/topics/sova-bez-signalu-<barva>.webp` a
  `icons/topics/sova-oprava-<barva>.webp` (7 barev: zelená, modrá, růžová, fialová, černá, zlatá, bílá, celkem 14 souborů).

### Pruh scény v úvodu: kam se ořízne

Pruh je jako `.vahy-hero`: šířka karty, výška 7 rem (112 px), `object-fit: cover`. Karta je na telefonu 390 px široká 366 px (poměr 3,3 : 1),
na 412 px 388 px a v nejširší aplikaci (`max-w-md`, 448 px) 424 px (3,8 : 1). Ořezává se tedy jen výška. Změřené polohy (podíl výšky obrázku):

| Scéna | Mudrlant (vršek čepice až spodek) | Ostatní důležité |
|---|---|---|
| `uvitani` | 27 až 88 % (mává ve dveřích) | glóbus 50 až 80 %, dalekohled 39 až 75 % |
| `kviz-dne` | 31 až 65 % nad pultíkem | kartičky 31 až 68 %, nohy tabule a pultíku až 91 % |
| `vikend` | 29 až 90 % | praporky 8 až 31 %, stan 6 až 85 %, tabule 31 až 92 % |
| `bleskovka` | 13 až 80 % (velký, běží) | stopky 30 až 55 % |
| `preziti` | 22 až 66 % | tři srdíčka 31 až 43 %, most 44 až 71 % |
| `serad-to` | 15 až 69 % | řada knih 22 až 68 % |
| `skladacka` | 13 až 58 % | skládačka na stole 52 až 69 % |

**Doporučení pro zapojení:** `object-position: 50% 35%` (ne 42 % jako u trhu Vah). Při 35 % je na šířce 448 px vidět 13 až 75 % výšky,
na 390 px 10 až 82 %, takže čepice Mudrlanta zůstane celá u všech sedmi scén. Při 42 % (kopie `.vahy-hero`) by na 448 px uřízl horní okraj
čepice ve Skládačce a v Bleskovce. Nohy sovy v Uvítání a Víkendu jsou pod pruhem, to je v pořádku (sova je vidět od čepice po pás nebo kolena).

### Scény do úvodů her (21 : 9, č. 2500–2512)

Všechny mají společný začátek a konec promptu (styl trhu Vah, sova ve vínovém taláru, vše důležité ve středním pásu 30 až 70 % výšky,
vínová jen na taláru a čepici, bez nápisů a čísel). Přiložit: `branding/sova-original.jpg` a `branding/vahy/trh.jpg`.

#### 2500. `uvitani.jpg` – Mudrlant mává ve dveřích staré knihovny – ✅ dodáno

Kam: úvod při prvním spuštění (`renderVariantWelcome`). Mudrlant stojí uprostřed otevřených oblouků dveří, za ním police s knihami, vlevo glóbus,
vpravo mosazný dalekohled u kulatého okna.

```text
Cartoon illustration in exactly the same art style as the attached owl mascot image and the attached market stall illustration: thick dark maroon outline, flat bold colors with simple cel shading. Use the attached market stall illustration only as a reference for the scene style (line weight, warm colors, soft daylight, softly blurred background), do not copy the market stall itself. Wide panoramic scene: the wide open arched wooden double door of a cozy old library, seen straight from the front. Inside, behind the doorway, tall wooden bookshelves full of books with teal, sky blue, ochre, sage green and cream spines, a big antique globe on a wooden stand at the left side and a brass telescope on a tripod pointing out of a round window at the right side, two warm hanging lamps. The attached owl mascot (same owl character: wine-red scholar robe and cap with the small golden knob on top, same golden-brown face and feathers, same eyes, monocle with a golden chain) stands in the doorway in the center of the image, shown whole from the cap down to the feet, waving hello with one wing raised high and a big warm welcoming smile, the other wing gesturing inward as an invitation to come in. Keep the owl and all important objects inside the middle horizontal band of the image (between 30 % and 70 % of the height): the owl is small enough that its whole body fits in that band, calm plain wall and wooden beam at the top, calm wooden floor and doorstep at the bottom (the image will be cropped to a thin strip). The wine-red color appears only on the owl's robe and cap, the rest of the scene uses warm wood browns, cream, teal, sky blue, sage green and golden brass. Warm soft daylight, cozy and inviting, softly blurred background. No text, no letters, no numbers, no signs with writing, no logo, no watermark, no frame. Aspect ratio 21:9.
```

#### 2501. `kviz-dne-v1.jpg` – Kvíz dne, první verze – ❌ nepoužito

Sova převzala z trhu krémovou zástěru a na tabuli bylo jen 8 kartiček místo 10 (kvíz má 10 otázek). Úprava č. 2502 nepomohla, použit
nový prompt č. 2503.

```text
Cartoon illustration in exactly the same art style as the attached owl mascot image and the attached market stall illustration: thick dark maroon outline, flat bold colors with simple cel shading. Use the attached market stall illustration only as a reference for the scene style (line weight, warm colors, soft daylight, softly blurred background), do not copy the market stall itself. Wide panoramic scene: a small sunny old-town square in the morning. In the center stands a big wooden quiz board on two sturdy legs with ten blank cream cards pinned on it in two neat rows of five (the cards are completely empty). At the left of the board a small wooden lectern (host podium) with a brass edge. Softly blurred in the background: pastel old-town houses and a slim clock tower whose clock face has only two hands and no numbers or marks. The attached owl mascot (same owl character: wine-red scholar robe and cap with the small golden knob on top, same golden-brown face and feathers, same eyes, monocle with a golden chain) stands behind the lectern as a cheerful quiz show host, seen from the waist up above the lectern, one wing pointing proudly toward the board of cards, a confident friendly smile. Keep the owl, the lectern and the board inside the middle horizontal band of the image (between 30 % and 70 % of the height), calm sky and rooftops at the top, calm cobblestone square at the bottom (the image will be cropped to a thin strip). The wine-red color appears only on the owl's robe and cap, the rest of the scene uses warm wood browns, cream, teal, sky blue, sage green and golden brass. Warm soft daylight, cozy and inviting, softly blurred background. No text, no letters, no numbers, no signs with writing, no logo, no watermark, no frame. Aspect ratio 21:9.
```

#### 2502. `kviz-dne-v2.jpg` – úprava č. 2501 – ❌ nepoužito

Úprava nezměnila počet kartiček (dál 8) a zástěra zůstala jako krémový šátek. Přiložit: č. 2501 a `branding/sova-original.jpg`.

```text
Edit the first attached image. 1) Remove the cream apron from the owl: the owl wears only its wine-red scholar robe with the golden collar and the golden band down the front, exactly like the owl in the second attached image. 2) The wooden board must hold exactly ten blank cream cards in two neat rows of five cards each (add one more card to each row and space all cards evenly across the board). Keep everything else exactly identical: the square, the houses, the clock tower, the lectern, the owl's pose, face, cap and monocle, the colors, the framing and the composition. No text, no letters, no numbers, no watermark.
```

#### 2503. `kviz-dne.jpg` – Mudrlant jako moderátor u tabule s deseti kartičkami – ✅ dodáno

Kam: úvod Kvízu dne (`daily-quiz.js`, `introHtml`). Sova za pultíkem vlevo ukazuje na tabuli s deseti prázdnými kartičkami (5 + 5), za ní
náměstí a věž s hodinami bez číslic.

```text
Cartoon illustration in exactly the same art style as the attached owl mascot image and the attached market stall illustration: thick dark maroon outline, flat bold colors with simple cel shading. Use the attached market stall illustration only as a reference for the scene style (line weight, warm colors, soft daylight, softly blurred background), do not copy the market stall itself and do not copy the apron. Wide panoramic scene: a small sunny old-town square in the morning, seen from a little distance. In the middle of the image stands a wide low wooden quiz board on two short sturdy legs, and on the board hang ten blank cream cards in two neat rows: five cards in the upper row and five cards in the lower row, ten cards in total, all completely empty. At the left of the board a small wooden lectern (host podium) with a brass edge. Softly blurred in the background: pastel old-town houses and a slim clock tower whose clock face has only two hands and no numbers or marks. The attached owl mascot (same owl character: wine-red scholar robe and cap with the small golden knob on top, same golden-brown face and feathers, same eyes, monocle with a golden chain, wearing only its usual robe, no apron) stands behind the lectern as a cheerful quiz show host, seen from the waist up above the lectern, one wing pointing proudly toward the board of cards, a confident friendly smile. Keep the owl, the lectern and the board inside the middle horizontal band of the image (between 30 % and 70 % of the height), calm sky and rooftops at the top, calm cobblestone square at the bottom (the image will be cropped to a thin strip). The wine-red color appears only on the owl's robe and cap, the rest of the scene uses warm wood browns, cream, teal, sky blue, sage green and golden brass. Warm soft daylight, cozy and inviting, softly blurred background. No text, no letters, no numbers, no signs with writing, no logo, no watermark, no frame. Aspect ratio 21:9.
```

#### 2504. `vikend.jpg` – Mudrlant zvoní na víkendové pouti – ✅ dodáno

Kam: úvod Víkendového kvízu (`weekend-quiz.js`). Tyrkysovo-krémový stan, praporky bez nápisů, lampiony, prázdná tabule na stojanu,
podvečerní zlaté světlo, sova zvedá mosazný zvonek.

```text
Cartoon illustration in exactly the same art style as the attached owl mascot image and the attached market stall illustration: thick dark maroon outline, flat bold colors with simple cel shading. Use the attached market stall illustration only as a reference for the scene style (line weight, warm colors, soft light, softly blurred background), do not copy the market stall itself. Wide panoramic scene: a cheerful small weekend village fair in the warm golden light of late afternoon. A big round striped fair tent in teal and cream at the left, strings of small triangular bunting flags in teal, sky blue, golden yellow and cream (plain flags, no writing) stretched across the scene, a few glowing round paper lanterns, an empty dark green chalkboard on a wooden easel at the right (the chalkboard is completely empty), softly blurred stalls and trees in the background. The attached owl mascot (same owl character: wine-red scholar robe and cap with the small golden knob on top, same golden-brown face and feathers, same eyes, monocle with a golden chain) stands in front of the tent near the center, shown whole from the cap down to the feet, happily announcing the start of the game: one wing raised high ringing a small polished brass hand bell, a big joyful smile. Keep the owl and all important objects inside the middle horizontal band of the image (between 30 % and 70 % of the height): the owl is small enough that its whole body fits in that band, calm evening sky at the top, calm trodden grass at the bottom (the image will be cropped to a thin strip). The wine-red color appears only on the owl's robe and cap, the rest of the scene uses warm wood browns, cream, teal, sky blue, sage green and golden brass. Warm soft golden light, cozy and inviting, softly blurred background. No text, no letters, no numbers, no signs with writing, no logo, no watermark, no frame. Aspect ratio 21:9.
```

#### 2505. `bleskovka.jpg` – Mudrlant běží po dráze se zlatými stopkami – ✅ dodáno

Kam: úvod Bleskovky (`renderModeIntro`). Sova v plném běhu, jedním křídlem drží čepici, v druhém zlaté stopky s ciferníkem bez číslic,
čáry rychlosti a tři malé žluté blesky. Sova je velká, proto pruh potřebuje `object-position` 35 % (viz výš).

```text
Cartoon illustration in exactly the same art style as the attached owl mascot image and the attached market stall illustration: thick dark maroon outline, flat bold colors with simple cel shading. Use the attached market stall illustration only as a reference for the scene style (line weight, warm colors, soft daylight, softly blurred background), do not copy the market stall itself. Wide panoramic scene: a sunny sports stadium running track seen from the side, the warm terracotta track with plain white lane lines (no lane numbers) running horizontally across the image, a bright green field and softly blurred low stands with tiny abstract spectators in the background. The attached owl mascot (same owl character: wine-red scholar robe and cap with the small golden knob on top, same golden-brown face and feathers, same eyes, monocle with a golden chain) sprints along the track from left to right near the center, shown whole from the cap down to the feet, in a dynamic mid-stride running pose, the robe flowing behind, one wing stretched forward holding a big shiny golden stopwatch (plain dial with one hand, no numbers), the other wing holding the cap on its head, an excited determined grin. A few simple white speed lines behind the owl and two or three small bright yellow lightning bolts in the air around it. Keep the owl and all important objects inside the middle horizontal band of the image (between 30 % and 70 % of the height): the owl is small enough that its whole body fits in that band, calm blue sky and blurred stands at the top, calm plain track at the bottom (the image will be cropped to a thin strip). The wine-red color appears only on the owl's robe and cap, the rest of the scene uses terracotta, sage and bright green, cream, teal, sky blue and golden yellow. Warm soft daylight, energetic and cheerful, softly blurred background. No text, no letters, no numbers, no signs with writing, no logo, no watermark, no frame. Aspect ratio 21:9.
```

#### 2506. `preziti-v1.jpg` – Přežití, první verze – ❌ nepoužito

Na laně visela čtyři srdíčka místo tří (Přežití má 3 životy) a vedle levé nohy sovy zůstala malá tmavě červená skvrna. Úprava č. 2507
nepomohla, použit nový prompt č. 2508.

```text
Cartoon illustration in exactly the same art style as the attached owl mascot image and the attached market stall illustration: thick dark maroon outline, flat bold colors with simple cel shading. Use the attached market stall illustration only as a reference for the scene style (line weight, warm colors, soft daylight, softly blurred background), do not copy the market stall itself. Wide panoramic scene: a long wooden rope bridge with plank steps and two thick rope handrails stretches horizontally across a deep lush green gorge, from a grassy cliff at the left to a grassy cliff at the right, softly blurred green forested hills and a faint waterfall in the background, soft mist deep down in the gorge. Three small glowing heart-shaped lanterns in glossy coral red hang from the upper rope at even spacing. The attached owl mascot (same owl character: wine-red scholar robe and cap with the small golden knob on top, same golden-brown face and feathers, same eyes, monocle with a golden chain) carefully walks across the middle of the bridge, shown whole from the cap down to the feet, stepping cautiously with both wings spread out for balance, a brave determined expression with a tiny nervous smile. Keep the owl, the bridge and the lanterns inside the middle horizontal band of the image (between 30 % and 70 % of the height): the owl is small enough that its whole body fits in that band, calm blue sky with soft clouds at the top, calm misty green depth of the gorge at the bottom (the image will be cropped to a thin strip). The wine-red color appears only on the owl's robe and cap, the rest of the scene uses warm wood browns, sage and fresh green, cream, teal, sky blue and the coral red lanterns. Warm soft daylight, adventurous yet friendly, softly blurred background. No text, no letters, no numbers, no signs with writing, no logo, no watermark, no frame. Aspect ratio 21:9.
```

#### 2507. `preziti-v2.jpg` – úprava č. 2506 – ❌ nepoužito

Úprava nechala čtyři srdíčka i skvrnu. Přiložit: č. 2506.

```text
Edit the attached image. 1) There must be exactly three glowing heart-shaped lanterns hanging from the upper rope, not four: keep three heart lanterns, evenly spaced along the rope (one above the left part of the bridge, one above the owl in the center, one above the right part of the bridge). 2) Remove the small dark red smudge next to the owl's left foot and draw both feet standing clearly on the wooden planks. Keep everything else exactly identical: the bridge, the ropes, the gorge, the waterfall, the owl's pose, face, cap, monocle and wings, the colors, the framing and the composition. No text, no letters, no numbers, no watermark.
```

#### 2508. `preziti.jpg` – Mudrlant přechází lanový most se třemi srdíčky – ✅ dodáno

Kam: úvod Přežití (`renderModeIntro`). Sova uprostřed lanového mostu nad zelenou soutěskou s roztaženými křídly, na laně tři svítící
srdíčka (jedno vlevo, dvě vpravo), v pozadí vodopád.

```text
Cartoon illustration in exactly the same art style as the attached owl mascot image and the attached market stall illustration: thick dark maroon outline, flat bold colors with simple cel shading. Use the attached market stall illustration only as a reference for the scene style (line weight, warm colors, soft daylight, softly blurred background), do not copy the market stall itself. Wide panoramic scene: a long wooden rope bridge with plank steps and two thick rope handrails stretches horizontally across a deep lush green gorge, from a grassy cliff at the left to a grassy cliff at the right, softly blurred green forested hills and a faint waterfall in the background, soft mist deep down in the gorge. Exactly three small glowing heart-shaped lanterns in glossy coral red hang from the upper rope: one above the left half of the bridge, one directly above the owl, one above the right half of the bridge (three hearts in total, like three lives). The attached owl mascot (same owl character: wine-red scholar robe and cap with the small golden knob on top, same golden-brown face and feathers, same eyes, monocle with a golden chain) carefully walks across the middle of the bridge, shown whole from the cap down to the feet, both feet standing on the planks, stepping cautiously with both wings spread out for balance, a brave determined expression with a tiny nervous smile. Keep the owl, the bridge and the lanterns inside the middle horizontal band of the image (between 30 % and 70 % of the height): the owl is small enough that its whole body fits in that band, calm blue sky with soft clouds at the top, calm misty green depth of the gorge at the bottom (the image will be cropped to a thin strip). The wine-red color appears only on the owl's robe and cap, the rest of the scene uses warm wood browns, sage and fresh green, cream, teal, sky blue and the coral red lanterns. Warm soft daylight, adventurous yet friendly, softly blurred background. No text, no letters, no numbers, no signs with writing, no logo, no watermark, no frame. Aspect ratio 21:9.
```

#### 2509. `serad-to.jpg` – Mudrlant na žebříku zasouvá poslední knihu do seřazené řady – ✅ dodáno, zapojeno (karta Řazení dne v úvodu Seřaď to)

Kam: úvod Seřaď to (`sorting.js`, `introHtml`). Řada knih na polici od nejmenší vlevo po největší vpravo, sova na knihovnickém žebříku
vpravo zasouvá poslední tyrkysovou knihu. Hřbety bez nápisů.

```text
Cartoon illustration in exactly the same art style as the attached owl mascot image and the attached market stall illustration: thick dark maroon outline, flat bold colors with simple cel shading. Use the attached market stall illustration only as a reference for the scene style (line weight, warm colors, soft daylight, softly blurred background), do not copy the market stall itself. Wide panoramic scene inside a cozy old library: one long wooden bookshelf board runs horizontally across the middle of the image, and on it stands one neat row of books with spines in teal, sky blue, ochre, sage green, cream and golden yellow, arranged strictly by height from the smallest little book at the far left to the tallest big book at the right, rising like a gentle staircase. At the right end of the row there is one last empty gap. A wooden rolling library ladder leans against the shelf at the right side. The attached owl mascot (same owl character: wine-red scholar robe and cap with the small golden knob on top, same golden-brown face and feathers, same eyes, monocle with a golden chain) stands on a rung of the ladder, shown whole from the cap down to the feet, carefully sliding the last and tallest teal book into the empty gap at the right end of the row, a satisfied focused smile. Keep the owl, the ladder and the whole row of books inside the middle horizontal band of the image (between 30 % and 70 % of the height): the owl is small enough that its whole body fits in that band, calm plain wood paneling at the top, calm lower shelf in soft shadow at the bottom (the image will be cropped to a thin strip). The wine-red color appears only on the owl's robe and cap, the rest of the scene uses warm wood browns, cream, teal, sky blue, sage green and golden brass. Warm soft daylight from a window, cozy and calm, softly blurred background. No text, no letters, no numbers, no titles on the book spines, no signs with writing, no logo, no watermark, no frame. Aspect ratio 21:9.
```

#### 2510. `skladacka-v1.jpg` – Skládačka, první verze – ❌ nepoužito

Sova byla moc velká a vysoko (vršek čepice v 6 % výšky), v pruhu by zmizela čepice. Úprava č. 2511 nepomohla, použit nový prompt č. 2512.

```text
Cartoon illustration in exactly the same art style as the attached owl mascot image and the attached market stall illustration: thick dark maroon outline, flat bold colors with simple cel shading. Use the attached market stall illustration only as a reference for the scene style (line weight, warm colors, soft daylight, softly blurred background), do not copy the market stall itself. Wide panoramic scene in a cozy study room: a long sturdy wooden table seen from the front and slightly from above, on its top a big almost finished jigsaw puzzle of a simple colorful world map (light blue sea, sage green and ochre continents, no lines of text), with just one piece missing near the right, a round brass magnifying glass lying on the table beside the puzzle and a small teal teacup. Softly blurred in the background: a window with warm daylight, a bookshelf and a potted plant. The attached owl mascot (same owl character: wine-red scholar robe and cap with the small golden knob on top, same golden-brown face and feathers, same eyes, monocle with a golden chain) sits behind the table at the right side, seen from the waist up, holding the last puzzle piece in one wing just above its empty spot, about to press it in, a happy concentrated smile. Keep the owl and the puzzle inside the middle horizontal band of the image (between 30 % and 70 % of the height), calm plain wall at the top, calm front edge of the table at the bottom (the image will be cropped to a thin strip). The wine-red color appears only on the owl's robe and cap, the rest of the scene uses warm wood browns, cream, teal, sky blue, sage green and golden brass. Warm soft daylight, cozy and calm, softly blurred background. No text, no letters, no numbers, no signs with writing, no logo, no watermark, no frame. Aspect ratio 21:9.
```

#### 2511. `skladacka-v2.jpg` – úprava č. 2510 – ❌ nepoužito

Úprava sovu nezmenšila ani neposunula. Přiložit: č. 2510.

```text
Edit the attached image. The owl is too big and too high in the picture: redraw the owl about 75 % of its current size and sitting lower behind the table, so that the top of its cap is at about one third of the image height from the top edge and there is plain calm wall above the cap. Keep the same owl character and the same pose: sitting on the chair at the right, holding the last puzzle piece in one wing just above its empty spot in the puzzle, the other wing resting on the table, the happy concentrated smile, the cap and the monocle with its chain. Keep everything else exactly identical: the table, the world map puzzle, the magnifying glass, the teacup, the window, the plants, the bookshelf, the colors and the framing. No text, no letters, no numbers, no watermark.
```

#### 2512. `skladacka.jpg` – Mudrlant skládá poslední dílek mapy světa – ✅ dodáno, zapojeno (karta Skládačka dne v úvodu Skládačky)

Kam: úvod Skládačky (`puzzle.js`). Dlouhý stůl se skládačkou mapy světa, sova vpravo za stolem drží poslední dílek nad prázdným místem,
vedle lupa a tyrkysový hrnek. Sova je menší a níž než u č. 2510 (čepice od 13 % výšky), pruh potřebuje `object-position` 35 %.

```text
Cartoon illustration in exactly the same art style as the attached owl mascot image and the attached market stall illustration: thick dark maroon outline, flat bold colors with simple cel shading. Use the attached market stall illustration only as a reference for the scene style (line weight, warm colors, soft daylight, softly blurred background), do not copy the market stall itself. Wide panoramic scene in a cozy study room, seen from a little distance so that everything looks small and fits in the middle of the picture. A calm plain cream wall fills the top third of the image. A long sturdy wooden table runs across the whole width of the image, its tabletop seen slightly from above in the middle band of the image, the front of the table and the floor fill the bottom quarter. On the tabletop lies a big almost finished jigsaw puzzle of a simple colorful world map (light blue sea, sage green and ochre continents, no lines of text) with just one piece missing near its right edge, a round brass magnifying glass and a small teal teacup lie beside it. Softly blurred in the background: a window with warm daylight, a bookshelf and a potted plant. The attached owl mascot (same owl character: wine-red scholar robe and cap with the small golden knob on top, same golden-brown face and feathers, same eyes, monocle with a golden chain) sits on a chair behind the table at the right side, small in the picture, only its head, shoulders and wings showing above the tabletop, the top of its cap clearly below the top third of the image, holding the last puzzle piece in one wing just above its empty spot, about to press it in, a happy concentrated smile. Keep the owl and the puzzle inside the middle horizontal band of the image (between 30 % and 70 % of the height), calm plain wall at the top, calm front of the table at the bottom (the image will be cropped to a thin strip). The wine-red color appears only on the owl's robe and cap, the rest of the scene uses warm wood browns, cream, teal, sky blue, sage green and golden brass. Warm soft daylight, cozy and calm, softly blurred background. No text, no letters, no numbers, no signs with writing, no logo, no watermark, no frame. Aspect ratio 21:9.
```

### Medaile pro 1. až 3. místo (1 : 1, č. 2513–2515)

Jedna dávka `submit_image_batch` (`medaile-zlato-stribro-bronz`), jen podle textu, bez předlohy. Všechny tři byly použitelné napoprvé:
kulatá medaile s tlustým lemem, vyražené pírko uprostřed, krátká tyrkysová stuha, bez čísel. Čitelné i ve 28 px na světlém i tmavém pozadí.

Kam: pořadí ve všech minihrách a soutěžích místo emoji 🏆 a čísel 1 až 3 (Kvíz dne, Řetězovka, Řazení, Váhy, Skládačka, výzvy, turnaje),
pomocník `medal(místo, třída)` v novém `medaile.js` (balík H).

Společná část promptu (před `Subject`): `Cartoon sticker illustration: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it, readable even as a small 48 px button icon (simple bold shapes, no tiny details). Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark.`

#### 2513. `medaile-zlato.png` – zlatá medaile (1. místo) – ✅ dodáno, zapojeno (`medaile.js`, pořadí mimo `app.js`)

```text
Subject: one single round shiny GOLD medal hanging from a short teal ribbon on top (the ribbon is a short V-shaped band folded at the top, only its lower part visible), front view, flat and perfectly symmetric, chunky and simple, with a thick raised rim. In the center of the medal one small simple embossed owl feather in a slightly darker gold. One bright simple highlight on the upper left of the medal. No number on the medal, no star, no laurel wreath, no engraving other than the feather. Must stay clearly readable as a tiny 20 px icon. Colors: warm shiny gold (light gold #efc55c with deeper gold #d69725 shading), teal ribbon, cream highlight. Square image, aspect ratio 1:1.
```

#### 2514. `medaile-stribro.png` – stříbrná medaile (2. místo) – ✅ dodáno, zapojeno (`medaile.js`, pořadí mimo `app.js`)

```text
Subject: one single round shiny SILVER medal hanging from a short teal ribbon on top (the ribbon is a short V-shaped band folded at the top, only its lower part visible), front view, flat and perfectly symmetric, chunky and simple, with a thick raised rim. In the center of the medal one small simple embossed owl feather in a slightly darker silver grey. One bright simple highlight on the upper left of the medal. No number on the medal, no star, no laurel wreath, no engraving other than the feather. Must stay clearly readable as a tiny 20 px icon. Colors: cool shiny silver (very light grey with soft blue-grey shading), teal ribbon, white highlight. Square image, aspect ratio 1:1.
```

#### 2515. `medaile-bronz.png` – bronzová medaile (3. místo) – ✅ dodáno, zapojeno (`medaile.js`, pořadí mimo `app.js`)

```text
Subject: one single round shiny BRONZE medal hanging from a short teal ribbon on top (the ribbon is a short V-shaped band folded at the top, only its lower part visible), front view, flat and perfectly symmetric, chunky and simple, with a thick raised rim. In the center of the medal one small simple embossed owl feather in a slightly darker bronze. One bright simple highlight on the upper left of the medal. No number on the medal, no star, no laurel wreath, no engraving other than the feather. Must stay clearly readable as a tiny 20 px icon. Colors: warm shiny bronze (copper brown with warm orange-brown highlights and deeper brown shading), teal ribbon, pale peach highlight. Square image, aspect ratio 1:1.
```

### Sova na chybových obrazovkách (1 : 1, č. 2516–2517)

Pózy podle šablony oddílu 10 (vínová jen na taláru a čepici, rekvizity v jiných barvách). Přiložit: `branding/sova-original.jpg`.
Obě vyšly napoprvé, barvy obleku vyrobil `scripts/owl-robes.py` (obrys se přebarvuje s talárem jako u ostatních póz).

#### 2516. `sova-bez-signalu.png` – sova s vytaženým kabelem a mráčkem – ✅ dodáno, zapojeno (Seřaď to, Skládačka, Jednohubka)

Kam: chyba spojení (místo ikony `wifi-off`) v `app.js`, Seřaď to, Skládačce, Jednohubce a Vahách. Sova drží tyrkysový kabel s mosaznou
vidlicí a zkoumá ji, vedle hlavy malý šedý mráček.

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl mascot as the character: keep its face, monocle with chain, white eyebrows and whiskers, golden-brown feathers and wine-red academic robe with cap exactly as they are; change only the pose and props described here. The wine-red color must appear only on the robe and cap: all props must be in other colors (no red, pink or wine-colored props). Subject: The owl mascot, shown from the cap down to the feet, holding up the loose end of a thick teal cable with an unplugged simple brass plug in one wing and looking at the plug with a curious, slightly puzzled expression, one eyebrow raised, the cable curling down in a loose loop beside it. A small soft light grey cloud floats next to the owl's head at the upper side, plain and calm (no rain, no lightning). Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

#### 2517. `sova-oprava.png` – sova opravuje klíčem dřevěné ozubené kolo – ✅ dodáno, zapojeno (Skládačka, Jednohubka)

Kam: „Něco se pokazilo“ (místo ikony `search-x`) na stejných místech. Sova drží oběma křídly stříbrný klíč u dřevěného ozubeného kola
s mosazným šroubem.

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl mascot as the character: keep its face, monocle with chain, white eyebrows and whiskers, golden-brown feathers and wine-red academic robe with cap exactly as they are; change only the pose and props described here. The wine-red color must appear only on the robe and cap: all props must be in other colors (no red, pink or wine-colored props). Subject: The owl mascot, shown from the cap down to the feet, repairing a big chunky wooden cogwheel that stands upright beside it: the owl tightens the brass bolt in the center of the cogwheel with a big shiny silver wrench held in both wings, a focused, determined and cheerful expression, two or three small simple motion lines next to the wrench. Simple bold shapes, the cogwheel in warm light wood with a brass center bolt. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```
