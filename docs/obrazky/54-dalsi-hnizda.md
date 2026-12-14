## 54. Hnízdo – další hnízda ze stavby: lípa u potoka, skalní výklenek a materiál (č. 1570–1578)

**Stav: vygenerováno, zapojeno (30. 11. 2026).** Hráč staví z materiálu další hnízda (`docs/SOVICKA.md` oddíl 25, `nest.js` `SITES`, `STAGES`, `MATERIALS`). Obrázky jsou v `branding/hnizdo/`, `python3 scripts/hnizdo-art.py lipa-den lipa-soumrak lipa-noc skala-den skala-soumrak skala-noc predmet-vetvicky predmet-mech predmet-vlna` z nich udělal `icons/hnizdo/*.webp`: pozadí jako ostatní pozadí Hnízda (neprůhledný WebP šířky 1080, 183–216 kB, `BACKGROUNDS`), ikony materiálu jako ostatní předměty (256 × 256, 14–22 kB).

Vznikly v Seedream 5.5 (ElevenLabs, flow `z9RwWAm8DBjyQtzr0wQv`, uzly pojmenované `<č.> <soubor>`), vždy jedna varianta, neprůhledné pozadí. Pozadí **9 : 16, 2K** jako pozadí hnízda a krmítka (oddíl 48: 127 kreditů), ikony **1 : 1, 1K** (102 kreditů). Postup:

1. **Místo ve dne**: přiložit `icons/hnizdo/hnizdo-den.webp` (uzel `zB0ANGwcSSAtbAP3EaGv`, jen vzor malby, velikost dutiny v záběru a světlo). Mech, resp. vnitřek hnízda je uprostřed šířky v 60 % výšky jako mech v dubu (nohy tvora, `fitScene`), takže se pozadí neořezávají (změřeno mřížkou: střed 0,49, mech 0,56–0,65).
2. **Soumrak a noc** jsou úpravy denního obrázku (přiložen jen ten denní, uzel denní generace), takže kmen, dutina, výklenek i hnízdo leží na stejném místě (změřeno porovnáním hran: posun 0 px).
3. **Ikony materiálu**: přiložit maskota (uzel `E6CZXIk47imj6mPA6iK2`, `branding/sova-original.jpg`), jako ostatní předměty.

Celkem **9 generací = 1 068 kreditů** (6 × 127 + 3 × 102; stav účtu před a po: 96 202 → 97 270 z 121 359), žádná se neopakovala ani neopravovala.

Ve hře: přední okraj mechu (lípa) a spleti větviček (skála) přes nohy tvora je výřez pozadí jako v dubu (`nest-ui.js` `FRONT_AT`, fotka z foťáku `frontAt`), živé prostředí (paprsky, prach, světlušky, měsíční svit, třpyt potoka) `siteSceneHtml`, vánoční světýlka kolem dutiny a výklenku `LIGHTS.lipa` a `LIGHTS.skala`.

### 1570. `lipa-den.png` – Hnízdo v lípě u potoka – den

Kam: pozadí obrazovky Hnízdo v lípě přes den (2. hnízdo ze stavby), výřez v okně Stavba hnízda a výběru hnízda. Přiložit: `icons/hnizdo/hnizdo-den.webp` (jen vzor malby). 9 : 16, 2K. Uzel `VJF4HXtKwzUXj2hbnma0`.

```text
Tall background illustration for a mobile game screen, in painterly hand-painted game-UI quality. Use the attached nest background ONLY as a reference for the painting style, brush work, level of detail, soft lighting and how big the hollow is in the frame; do not copy its oak tree. NOT a sticker: no outline, no border, no frame. Scene: a cozy nest inside the hollow of a huge ancient linden (lime) tree growing on the bank of a small forest brook, seen straight from the front and close up: a large round hollow in the thick, pale grey-brown, deeply furrowed linden bark fills most of the image, framed by heart-shaped light green linden leaves and a few pale yellow linden blossom clusters on thin twigs at the sides. Inside the hollow a soft flat ledge of green moss with a few dry linden leaves, tiny white feathers and thin twigs around its edges; the flat empty mossy ledge is centered horizontally and slightly below the middle of the image, at about 60 % of the image height, and is where a small creature will be placed later, so nothing stands on it. Below the hollow, at the foot of the trunk, the clear little brook flows over round mossy pebbles with a few ferns and forget-me-nots on its bank. Time of day: daytime, the inside of the hollow in soft cool shade, bright sunny green forest softly blurred around the trunk, sunlight glittering on the water, a few gentle rays of sunlight. Colors: soft grey-brown bark, fresh linden greens, mossy greens, clear water blues and charcoal close to #2d3034 in the darker parts. No characters, no owls, no animals, no people. Keep the top fifth and the bottom fifth calm and low in contrast, because the game places a header, need bars and buttons there; keep the important parts near the middle, the top and bottom may be cropped on shorter phones. No text, no letters, no numbers, no logo, no watermark. Tall portrait image, aspect ratio 9:16, 1080 × 1920 px. --ar 9:16
```

### 1571. `lipa-soumrak.png` – Hnízdo v lípě u potoka – soumrak

Kam: pozadí Hnízda v lípě večer a ráno. Úprava denního obrázku: přiložit jen č. 1570. 9 : 16, 2K. Uzel `NgnpUEPdqY7J2jmeahB9`.

```text
Edit the attached background illustration. Keep absolutely everything identical – the same composition and framing, the same huge linden trunk with its large round hollow, the flat mossy ledge with the dry leaves, feathers and twigs inside the hollow, the heart-shaped linden leaves and blossoms at the sides, the little brook with the mossy pebbles, ferns and forget-me-nots at the bottom and the painterly style – and change ONLY the time of day and the light: a warm summer dusk, an orange and pink evening sky glowing between the leaves and the distant trees, warm low golden sunlight touching the bark around the hollow, the inside of the hollow in soft warm shade, the brook reflecting the pink and orange sky. Do not add, move, remove or redraw any object: no lanterns, no lamps, no candles, no fireflies, no animals, no people. No text, no letters, no watermark. Tall portrait image, aspect ratio 9:16, the same framing as the attached image. --ar 9:16
```

### 1572. `lipa-noc.png` – Hnízdo v lípě u potoka – noc

Kam: pozadí Hnízda v lípě v noci. Úprava denního obrázku: přiložit jen č. 1570. 9 : 16, 2K. Uzel `9uVMzfJghItQlaApzpt1`.

```text
Edit the attached background illustration. Keep absolutely everything identical – the same composition and framing, the same huge linden trunk with its large round hollow, the flat mossy ledge with the dry leaves, feathers and twigs inside the hollow, the heart-shaped linden leaves and blossoms at the sides, the little brook with the mossy pebbles, ferns and forget-me-nots at the bottom and the painterly style – and change ONLY the time of day and the light: a calm summer night, a deep blue night sky with a soft round moon and small stars between the leaves, silver-blue moonlight on the bark and the leaves, the inside of the hollow in soft deep blue shade, the moon softly reflected in the brook, the moss still readable in muted night colors. Do not add, move, remove or redraw any object: no lanterns, no lamps, no candles, no fireflies, no animals, no people. No text, no letters, no watermark. Tall portrait image, aspect ratio 9:16, the same framing as the attached image. --ar 9:16
```

### 1573. `skala-den.png` – Hnízdo ve skalním výklenku – den

**Nahrazeno 14. 12. 2026:** skalní sloup s kulatou dírou vypadal jako kamenný strom. Obrázky `skala-den`, `skala-soumrak` a `skala-noc` jsou teď pískovcová stěna s římsou (č. 2076, 2078, 2079 v oddílu 71, `docs/obrazky/71-stavba-hnizd.md`). Prompty níž platí pro původní verzi.

Kam: pozadí obrazovky Hnízdo ve skále přes den (3. hnízdo ze stavby), výřez v okně Stavba hnízda, oslava dokončení. Přiložit: `icons/hnizdo/hnizdo-den.webp` (jen vzor malby). 9 : 16, 2K. Uzel `FDoWxDLixSQFE7uceDIg`.

```text
Tall background illustration for a mobile game screen, in painterly hand-painted game-UI quality. Use the attached nest background ONLY as a reference for the painting style, brush work, level of detail, soft lighting and how big the nest opening is in the frame; do not copy its oak tree. NOT a sticker: no outline, no border, no frame. Scene: a cozy nest in a sheltered rock niche high in a mossy sandstone cliff in an old forest, seen straight from the front and close up: a large deep rounded niche in warm ochre and grey sandstone rock fills most of the image, its rim overgrown with cushions of green moss, small ferns, tufts of grass, a little crooked pine twig and a trail of ivy at the sides. Inside the niche a soft flat ledge with a wide shallow nest of woven twigs lined with green moss, dry grass and a few tiny white feathers; the flat empty middle of the nest is centered horizontally and slightly below the middle of the image, at about 60 % of the image height, and is where a small creature will be placed later, so nothing stands in it. Outside around the cliff, softly blurred: tall pine and beech trees and a misty forest valley far below. Time of day: daytime, the inside of the niche in soft cool shade, bright sunny forest air outside, warm sunlight on the rock face, a few gentle rays of sunlight. Colors: warm sandstone ochres and greys, mossy greens, pine greens and charcoal close to #2d3034 in the darker parts. No characters, no owls, no animals, no people. Keep the top fifth and the bottom fifth calm and low in contrast, because the game places a header, need bars and buttons there; keep the important parts near the middle, the top and bottom may be cropped on shorter phones. No text, no letters, no numbers, no logo, no watermark. Tall portrait image, aspect ratio 9:16, 1080 × 1920 px. --ar 9:16
```

### 1574. `skala-soumrak.png` – Hnízdo ve skalním výklenku – soumrak

Kam: pozadí Hnízda ve skále večer a ráno. Úprava denního obrázku: přiložit jen č. 1573. 9 : 16, 2K. Uzel `40GhX0r9UXH3f7DWDD2K`.

```text
Edit the attached background illustration. Keep absolutely everything identical – the same composition and framing, the same sandstone cliff with its large rounded niche, the wide shallow twig nest lined with moss, grass and feathers inside the niche, the moss cushions, ferns, the crooked pine twig and the ivy on the rock, the pine and beech trees around and the painterly style – and change ONLY the time of day and the light: a warm summer dusk, an orange and pink evening sky glowing between the trees and over the misty valley, warm low golden sunlight on the sandstone around the niche, the inside of the niche and the nest in soft warm shade. Do not add, move, remove or redraw any object: no lanterns, no lamps, no candles, no fireflies, no animals, no people. No text, no letters, no watermark. Tall portrait image, aspect ratio 9:16, the same framing as the attached image. --ar 9:16
```

### 1575. `skala-noc.png` – Hnízdo ve skalním výklenku – noc

Kam: pozadí Hnízda ve skále v noci. Úprava denního obrázku: přiložit jen č. 1573. 9 : 16, 2K. Uzel `C3ubbnkLtKtXqLuWL78d`.

```text
Edit the attached background illustration. Keep absolutely everything identical – the same composition and framing, the same sandstone cliff with its large rounded niche, the wide shallow twig nest lined with moss, grass and feathers inside the niche, the moss cushions, ferns, the crooked pine twig and the ivy on the rock, the pine and beech trees around and the painterly style – and change ONLY the time of day and the light: a calm summer night, a deep blue night sky with a soft round moon and small stars between the trees, silver-blue moonlight on the sandstone and the moss, the inside of the niche and the nest in soft deep blue shade, the nest still readable in muted night colors. Do not add, move, remove or redraw any object: no lanterns, no lamps, no candles, no fireflies, no animals, no people. No text, no letters, no watermark. Tall portrait image, aspect ratio 9:16, the same framing as the attached image. --ar 9:16
```

### 1576. `predmet-vetvicky.png` – Větvičky (materiál na stavbu)

Kam: Hnízdo – materiál (okno Stavba hnízda, Zásoba ve Víc, cedulka Stavba). Přiložit: `branding/sova-original.jpg` (vzor stylu, uzel `E6CZXIk47imj6mPA6iK2`). 1 : 1, 1K. Uzel `N6pU9xxcUEOGJdq9XTbe`.

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Subject: a small neat bundle of thin brown forest twigs for building a bird nest, five or six slightly crooked twigs of different lengths with little side forks and two tiny fresh green leaves, loosely tied together in the middle with a short piece of dry golden grass. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

### 1577. `predmet-mech.png` – Mech (materiál na stavbu)

Kam a přiložit jako č. 1576. Uzel `QlzBQ7WRmMBpLQ3wZKK6`.

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Subject: a soft round cushion of fresh green forest moss for lining a bird nest, fluffy and springy with tiny star-shaped moss tips in two shades of green, a few slender moss stalks with little brown capsules sticking up and a small dark brown clump of earth underneath. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

### 1578. `predmet-vlna.png` – Chomáček vlny (materiál na stavbu)

Kam a přiložit jako č. 1576. Uzel `pwLsitON9V1fKtufVyfV`.

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Subject: a fluffy little tuft of soft white sheep wool for the warm lining of a bird nest, cloud-like and curly with gentle cream shadows, a couple of loose wisps curling out at the sides and one tiny dry grass stem caught in it. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```
