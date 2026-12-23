## 48. Hnízdo – Vánoční hýlek a Vánoční krmítko (č. 1400–1435) a dub z panoramatu (č. 1436–1438)

**Stav: dodáno, zapojeno (30. 11. 2026).** Všech 33 obrázků je v `branding/hnizdo/`, `python3 scripts/hnizdo-art.py` z nich dělá `icons/hnizdo/*.webp`, hra je v `nest.js` (druh `hyl`, místo `krmitko`) a `nest-ui.js` (obrazovka Vánoční krmítko, vánoční ozdoby), pravidla v `docs/SOVICKA.md` (oddíl 16).

Vánoční tvor **Hýlek** (hýl obecný, sameček s červeným bříškem) se líhne z **Vánočního vejce** (od Vánoc 2026 místo tučňáka) a bydlí ve **Vánočním krmítku**, hnízdě navíc vedle hnízda. Obrázky: nové Vánoční vejce (č. 1400, nahrazuje č. 998; skořápky na líhnutí z něj vyřízne skript), 5 fází těla (č. 1401–1405), 4 výrazy ke každé fázi (č. 1406–1425, ukládají se jako vrstva jen s očima), snímek protřepání křídel ve fázích 2–5 (č. 1426–1429) a pozadí krmítka ve dne, za soumraku a v noci (č. 1430–1432). Vánoční ozdoby (padající sníh, řetězy světýlek v Hnízdě, v krmítku a v Sovím lese) jsou kód (`nest-ui.js` `decorHtml`, `src/input.css` `.hn-flake`, `.hn-bulb`), ne obrázky, takže scény zůstávají beze změny.

Vznikly v Seedream 5.5 (ElevenLabs, flow `z9RwWAm8DBjyQtzr0wQv`, uzly pojmenované `<č.> <soubor>`), vždy jedna varianta, neprůhledné pozadí. Tvor a vejce 1 : 1 v rozlišení 1K (102 kreditů s jednou přílohou, 131 se dvěma), pozadí krmítka 9 : 16 v rozlišení 2K (127 kreditů). Postup jako u super vzácných tvorů (oddíl 46):

1. **Vánoční vejce**: přiložit maskota (`branding/sova-original.jpg`, vzor stylu, uzel `Ra3nDZeNpTCBKUB93PBy`) a šedé oválné vejce `branding/hnizdo/vejce-ovalne-hladke.png` (jen velikost, poloha a tloušťka obrysu).
2. **Dospělý hýlek (fáze 5)**: přiložit jen maskota.
3. **Fáze 1–4**: přiložit maskota a hotového dospělého (č. 1405).
4. **Výrazy a křídla**: úprava hotového těla, přiložit **jen** to tělo.
5. **Krmítko ve dne**: přiložit `icons/hnizdo/hnizdo-den.webp` (jen vzor malby, ať krmítko ladí s Hnízdem). **Soumrak a noc** jsou úpravy denního obrázku (přiložit jen č. 1430), takže krmítko, větve i prkénko leží na stejném místě (změřeno: posun pod 0,3 px).

Žádné spuštění se neopakovalo (33 obrázků = 33 generací, celkem 3 586 kreditů). Pozadí krmítka vyšlo s krmítkem menším, než scéna potřebuje (otvor asi 19 % výšky obrázku), proto ho skript ořízne: ze všech tří denních dob stejný výřez 80 % × 80 % (`scripts/hnizdo-art.py` `CROPS`, x 6 %, y 9,56 %, přiblížení 1,25×, pořád víc než 1080 px zdroje na šířku), vnitřek ptačího hnízda těsně za jeho předním okrajem je pak v 60 % výšky jako mech v Hnízdě. Hýlek je malý ptáček: jeho box ve scéně krmítka má 85 % velikosti boxu sovy (`src/input.css` `[data-nest-place="krmitko"] .hn-spot`).

Zpracování (`scripts/hnizdo-art.py`): tělo, výrazy (vrstva jen s očima), křídla (vrstva s křídly a vlastní maska scény) a vejce se skořápkami stejně jako u super vzácných tvorů (oddíl 46); druh `hyl` se bere ze zdrojů sám. Pozadí krmítka jako ostatní pozadí (WebP šířky 1080 do 250 kB) po oříznutí; navíc vrstva předního okraje ptačího hnízda `krmitko-<doba>-predek.webp` (výřez pozadí průhledný nad horní hranou sena, `front`), kterou hra klade přes tvora.

### Vejce (č. 1400)

### 1400. `vejce-vanocni.png` – Vánoční vejce (hýlek) (nahrazeno č. 3723, oddíl 105)

Kam: Hnízdo – sváteční super vzácné vejce (jen o Vánocích 1. 12.–6. 1. za Kvíz dne), vylíhne se z něj hýlek; ve Vánočním krmítku, ve skladu a v oslavě. Nahrazuje č. 998 (dřívější Vánoční vejce s tučňákem; vejce, která už vznikla, si tučňáka nechají). Přiložit: `branding/sova-original.jpg` (vzor stylu) a `branding/hnizdo/vejce-ovalne-hladke.png` (velikost a poloha).

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached plain grey egg ONLY for the size, position and outline thickness: draw the new egg at the same size and place, but with its own colors and pattern. Subject: a festive Christmas egg that looks like a real bullfinch egg: a pale blue-green shell with small dark purple-brown speckles and spots, a little denser near the wider top end, a shiny golden ribbon band around the middle with a small golden bow on the front, a soft white highlight; bold, simple and clearly readable even as a small 48 px icon. The egg stands upright, slightly turned to the right, its bottom resting on an invisible line at about 88 % of the image height; no nest, no straw, no shadow, and nothing around the egg: no glow, no sparkles, no flames, no snowflakes, no bubbles floating outside its outline (the game adds its own shimmer). Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

### Hýlek – těla (č. 1401–1405)

Šablona těla je stejná jako v oddíle 46 (KIND, POSE, MOUTH = beak, DESC níže; YOUNGER pro fázi 5, ADULT pro fáze 1–4, STAGE 1–5 beze změny), k fázím 1–4 je doplněný popis mláděte (mladý hýl nemá černou čepičku ani červené bříško, je hnědavý). Plné prompty:

- KIND: `a cute real Eurasian Bullfinch (Pyrrhula pyrrhula), a male, drawn as a friendly cartoon songbird`
- POSE: `standing upright on its two feet and facing the viewer, the wings folded at its sides, the short black tail hanging down behind it, both feet visible`
- DESC: `a male Eurasian Bullfinch: a round plump body, a glossy black cap on top of the head and a small black patch around the base of the beak, bright rose-red to orange-red cheeks, throat, breast and belly, a soft blue-grey nape and back, black wings with one broad pale grey-white wing bar, a white rump and white feathers under the tail, a short black tail, a short thick rounded black beak, round dark eyes with a white shine (drawn bigger than in reality for a friendly look), short pinkish-brown legs and feet`

### 1405. `hnizdo-hyl-5.png` – Hýlek – dospělý

Kam: Hnízdo – Vánoční tvor (hýl obecný, fáze dospělý); tělo pro výrazy, křídla a animace, ve Vánočním krmítku, v Sovím lese a ve vzpomínkách. Přiložit: `branding/sova-original.jpg` (vzor stylu).

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl mascot ONLY as a style reference (line thickness, shading, cute cartoon proportions). Do NOT copy the mascot character and do NOT draw an owl: no monocle, no chain, no robe, no cap, no clothes, no accessories, no owl face – this is a cute real Eurasian Bullfinch (Pyrrhula pyrrhula), a male, drawn as a friendly cartoon songbird. Pose (identical in every image of this set): standing upright on its two feet and facing the viewer, the wings folded at its sides, the short black tail hanging down behind it, both feet visible, standing on nothing with its feet resting on an invisible line at about 88 % of the image height, eyes wide open, clearly separated and fully visible, looking straight at the viewer, beak closed, calm content expression. No ground, no water, no nest, no props, no shadow. If a second image is attached, it is the same individual creature one growth stage younger: keep the same species, colors, markings and eye color so it is clearly the same creature growing up. Creature: a male Eurasian Bullfinch: a round plump body, a glossy black cap on top of the head and a small black patch around the base of the beak, bright rose-red to orange-red cheeks, throat, breast and belly, a soft blue-grey nape and back, black wings with one broad pale grey-white wing bar, a white rump and white feathers under the tail, a short black tail, a short thick rounded black beak, round dark eyes with a white shine (drawn bigger than in reality for a friendly look), short pinkish-brown legs and feet. Growth stage 5 of 5 – adult: the full adult look with accurate features, proud calm posture, eyes slightly larger than in reality for a friendly cartoon look. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

### 1401. `hnizdo-hyl-1.png` – Hýlek – mláďátko

Kam: Hnízdo – Vánoční tvor (hýl obecný, fáze mláďátko); tělo pro výrazy, křídla a animace, ve Vánočním krmítku, v Sovím lese a ve vzpomínkách. Přiložit: `branding/sova-original.jpg` (vzor stylu) a hotového dospělého `hnizdo-hyl-5.png` (č. 1405).

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl mascot ONLY as a style reference (line thickness, shading, cute cartoon proportions). Do NOT copy the mascot character and do NOT draw an owl: no monocle, no chain, no robe, no cap, no clothes, no accessories, no owl face – this is a cute real Eurasian Bullfinch (Pyrrhula pyrrhula), a male, drawn as a friendly cartoon songbird. Pose (identical in every image of this set): standing upright on its two feet and facing the viewer, the wings folded at its sides, the short black tail hanging down behind it, both feet visible, standing on nothing with its feet resting on an invisible line at about 88 % of the image height, eyes wide open, clearly separated and fully visible, looking straight at the viewer, beak closed, calm content expression. No ground, no water, no nest, no props, no shadow. If a second image is attached, it shows the same creature as a grown-up adult: keep its species, colors, markings and eye color, but draw it much younger, at the growth stage described here, with clearly different body proportions than the adult. Creature: a male Eurasian Bullfinch: a round plump body, a glossy black cap on top of the head and a small black patch around the base of the beak, bright rose-red to orange-red cheeks, throat, breast and belly, a soft blue-grey nape and back, black wings with one broad pale grey-white wing bar, a white rump and white feathers under the tail, a short black tail, a short thick rounded black beak, round dark eyes with a white shine (drawn bigger than in reality for a friendly look), short pinkish-brown legs and feet. Growth stage 1 of 5 – newly hatched baby: a tiny round chubby body, a very oversized head and huge round eyes in the species' eye color, tiny stubby limbs, a tiny round nestling covered in fluffy soft grey down, a big wide beak with pale yellow edges at the corners, the first tiny dark wing feathers, no black cap and no red breast yet. Important: a newly hatched nestling is a fluffy grey ball of down with a big wide beak, NO black cap and NO red breast yet. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

### 1402. `hnizdo-hyl-2.png` – Hýlek – mládě

Kam: Hnízdo – Vánoční tvor (hýl obecný, fáze mládě); tělo pro výrazy, křídla a animace, ve Vánočním krmítku, v Sovím lese a ve vzpomínkách. Přiložit: `branding/sova-original.jpg` (vzor stylu) a hotového dospělého `hnizdo-hyl-5.png` (č. 1405).

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl mascot ONLY as a style reference (line thickness, shading, cute cartoon proportions). Do NOT copy the mascot character and do NOT draw an owl: no monocle, no chain, no robe, no cap, no clothes, no accessories, no owl face – this is a cute real Eurasian Bullfinch (Pyrrhula pyrrhula), a male, drawn as a friendly cartoon songbird. Pose (identical in every image of this set): standing upright on its two feet and facing the viewer, the wings folded at its sides, the short black tail hanging down behind it, both feet visible, standing on nothing with its feet resting on an invisible line at about 88 % of the image height, eyes wide open, clearly separated and fully visible, looking straight at the viewer, beak closed, calm content expression. No ground, no water, no nest, no props, no shadow. If a second image is attached, it shows the same creature as a grown-up adult: keep its species, colors, markings and eye color, but draw it much younger, at the growth stage described here, with clearly different body proportions than the adult. Creature: a male Eurasian Bullfinch: a round plump body, a glossy black cap on top of the head and a small black patch around the base of the beak, bright rose-red to orange-red cheeks, throat, breast and belly, a soft blue-grey nape and back, black wings with one broad pale grey-white wing bar, a white rump and white feathers under the tail, a short black tail, a short thick rounded black beak, round dark eyes with a white shine (drawn bigger than in reality for a friendly look), short pinkish-brown legs and feet. Growth stage 2 of 5 – small baby: a round chubby body, a big head and big eyes in the species' eye color, still very young but clearly a little older than a newly hatched baby (a slightly longer body, limbs and tail), a fluffy fledgling in soft grey-brown down and the first brownish feathers, black wings with a pale wing bar starting to show, a short stubby tail, still no black cap and no red breast. Important: still a fluffy grey-brown chick, NO black cap and NO red breast yet. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

### 1403. `hnizdo-hyl-3.png` – Hýlek – odrostlé mládě

Kam: Hnízdo – Vánoční tvor (hýl obecný, fáze odrostlé mládě); tělo pro výrazy, křídla a animace, ve Vánočním krmítku, v Sovím lese a ve vzpomínkách. Přiložit: `branding/sova-original.jpg` (vzor stylu) a hotového dospělého `hnizdo-hyl-5.png` (č. 1405).

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl mascot ONLY as a style reference (line thickness, shading, cute cartoon proportions). Do NOT copy the mascot character and do NOT draw an owl: no monocle, no chain, no robe, no cap, no clothes, no accessories, no owl face – this is a cute real Eurasian Bullfinch (Pyrrhula pyrrhula), a male, drawn as a friendly cartoon songbird. Pose (identical in every image of this set): standing upright on its two feet and facing the viewer, the wings folded at its sides, the short black tail hanging down behind it, both feet visible, standing on nothing with its feet resting on an invisible line at about 88 % of the image height, eyes wide open, clearly separated and fully visible, looking straight at the viewer, beak closed, calm content expression. No ground, no water, no nest, no props, no shadow. If a second image is attached, it shows the same creature as a grown-up adult: keep its species, colors, markings and eye color, but draw it much younger, at the growth stage described here, with clearly different body proportions than the adult. Creature: a male Eurasian Bullfinch: a round plump body, a glossy black cap on top of the head and a small black patch around the base of the beak, bright rose-red to orange-red cheeks, throat, breast and belly, a soft blue-grey nape and back, black wings with one broad pale grey-white wing bar, a white rump and white feathers under the tail, a short black tail, a short thick rounded black beak, round dark eyes with a white shine (drawn bigger than in reality for a friendly look), short pinkish-brown legs and feet. Growth stage 3 of 5 – chubby clumsy youngster, clearly still a baby: a round plump body, an oversized head about half of the body height, huge eyes, short legs, endearingly clumsy, in plain warm grey-brown juvenile plumage like a real young bullfinch: no black cap yet (a brownish head), a buff-brown breast, black wings with a buff wing bar, a black tail, a few tufts of fluffy down left. Important: young bullfinches have NO black cap and NO red breast yet, the head and breast are plain warm brown. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

### 1404. `hnizdo-hyl-4.png` – Hýlek – dospívající

Kam: Hnízdo – Vánoční tvor (hýl obecný, fáze dospívající); tělo pro výrazy, křídla a animace, ve Vánočním krmítku, v Sovím lese a ve vzpomínkách. Přiložit: `branding/sova-original.jpg` (vzor stylu) a hotového dospělého `hnizdo-hyl-5.png` (č. 1405).

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl mascot ONLY as a style reference (line thickness, shading, cute cartoon proportions). Do NOT copy the mascot character and do NOT draw an owl: no monocle, no chain, no robe, no cap, no clothes, no accessories, no owl face – this is a cute real Eurasian Bullfinch (Pyrrhula pyrrhula), a male, drawn as a friendly cartoon songbird. Pose (identical in every image of this set): standing upright on its two feet and facing the viewer, the wings folded at its sides, the short black tail hanging down behind it, both feet visible, standing on nothing with its feet resting on an invisible line at about 88 % of the image height, eyes wide open, clearly separated and fully visible, looking straight at the viewer, beak closed, calm content expression. No ground, no water, no nest, no props, no shadow. If a second image is attached, it shows the same creature as a grown-up adult: keep its species, colors, markings and eye color, but draw it much younger, at the growth stage described here, with clearly different body proportions than the adult. Creature: a male Eurasian Bullfinch: a round plump body, a glossy black cap on top of the head and a small black patch around the base of the beak, bright rose-red to orange-red cheeks, throat, breast and belly, a soft blue-grey nape and back, black wings with one broad pale grey-white wing bar, a white rump and white feathers under the tail, a short black tail, a short thick rounded black beak, round dark eyes with a white shine (drawn bigger than in reality for a friendly look), short pinkish-brown legs and feet. Growth stage 4 of 5 – gangly teenager: taller and noticeably slimmer than a youngster, a bit awkward, long legs, almost the full adult look and markings, the head slightly larger than an adult's, a curious, slightly unsure look, changing into adult plumage: the black cap is growing in on the head, the breast and cheeks are turning rose-red with a few brown patches left, a blue-grey back, black wings with the pale wing bar. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

### Hýlek – výrazy (č. 1406–1425)

Každé tělo dostane 4 výrazy jako úpravu hotového obrázku: přiložit **jen** dané tělo. Prompty jsou stejné jako v oddíle 46:

**Výraz `zavrene` – zavřené oči (spánek, mrknutí)** (soubor `<tělo>-zavrene.png`)

```text
Edit the attached creature image. Keep absolutely everything identical – the same creature, pose, size, position, body, colors, markings, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes peacefully closed, drawn as gentle downward-curved lines, the eyelids in the surrounding skin, scale, metal or feather color, a relaxed sleepy face. Do not move, resize, crop or redraw anything else, and keep the eye color of the attached image. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

**Výraz `stastne` – šťastné oči** (soubor `<tělo>-stastne.png`)

```text
Edit the attached creature image. Keep absolutely everything identical – the same creature, pose, size, position, body, colors, markings, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes happily squeezed shut as upward-curved arcs like ^ ^, a joyful smiling face. Do not move, resize, crop or redraw anything else, and keep the eye color of the attached image. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

**Výraz `smutne` – smutné oči** (soubor `<tělo>-smutne.png`)

```text
Edit the attached creature image. Keep absolutely everything identical – the same creature, pose, size, position, body, colors, markings, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes open but sad: the eyelids drooping halfway down towards the outer corners, the pupils looking slightly down, a small shine in the eyes, a sad face, no tears. Do not move, resize, crop or redraw anything else, and keep the eye color of the attached image. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

**Výraz `velke` – velké lesklé oči (hlad, překvapení)** (soubor `<tělo>-velke.png`)

```text
Edit the attached creature image. Keep absolutely everything identical – the same creature, pose, size, position, body, colors, markings, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes opened extra wide and round with large pupils and two big white sparkle highlights in each eye, an eager hopeful look. Do not move, resize, crop or redraw anything else, and keep the eye color of the attached image. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

| č. | Soubor | Přiložit |
|---|---|---|
| 1406 | `hnizdo-hyl-1-zavrene.png` | `hnizdo-hyl-1.png` (Hýlek – mláďátko) |
| 1407 | `hnizdo-hyl-1-stastne.png` | `hnizdo-hyl-1.png` (Hýlek – mláďátko) |
| 1408 | `hnizdo-hyl-1-smutne.png` | `hnizdo-hyl-1.png` (Hýlek – mláďátko) |
| 1409 | `hnizdo-hyl-1-velke.png` | `hnizdo-hyl-1.png` (Hýlek – mláďátko) |
| 1410 | `hnizdo-hyl-2-zavrene.png` | `hnizdo-hyl-2.png` (Hýlek – mládě) |
| 1411 | `hnizdo-hyl-2-stastne.png` | `hnizdo-hyl-2.png` (Hýlek – mládě) |
| 1412 | `hnizdo-hyl-2-smutne.png` | `hnizdo-hyl-2.png` (Hýlek – mládě) |
| 1413 | `hnizdo-hyl-2-velke.png` | `hnizdo-hyl-2.png` (Hýlek – mládě) |
| 1414 | `hnizdo-hyl-3-zavrene.png` | `hnizdo-hyl-3.png` (Hýlek – odrostlé mládě) |
| 1415 | `hnizdo-hyl-3-stastne.png` | `hnizdo-hyl-3.png` (Hýlek – odrostlé mládě) |
| 1416 | `hnizdo-hyl-3-smutne.png` | `hnizdo-hyl-3.png` (Hýlek – odrostlé mládě) |
| 1417 | `hnizdo-hyl-3-velke.png` | `hnizdo-hyl-3.png` (Hýlek – odrostlé mládě) |
| 1418 | `hnizdo-hyl-4-zavrene.png` | `hnizdo-hyl-4.png` (Hýlek – dospívající) |
| 1419 | `hnizdo-hyl-4-stastne.png` | `hnizdo-hyl-4.png` (Hýlek – dospívající) |
| 1420 | `hnizdo-hyl-4-smutne.png` | `hnizdo-hyl-4.png` (Hýlek – dospívající) |
| 1421 | `hnizdo-hyl-4-velke.png` | `hnizdo-hyl-4.png` (Hýlek – dospívající) |
| 1422 | `hnizdo-hyl-5-zavrene.png` | `hnizdo-hyl-5.png` (Hýlek – dospělý) |
| 1423 | `hnizdo-hyl-5-stastne.png` | `hnizdo-hyl-5.png` (Hýlek – dospělý) |
| 1424 | `hnizdo-hyl-5-smutne.png` | `hnizdo-hyl-5.png` (Hýlek – dospělý) |
| 1425 | `hnizdo-hyl-5-velke.png` | `hnizdo-hyl-5.png` (Hýlek – dospělý) |

### Hýlek – křídla, protřepání (č. 1426–1429)

Fáze 2–5 (mláďátko křídla skoro nemá, načepýří se kódem); přiložit **jen** dané tělo. Prompt stejný jako v oddíle 46:

```text
Edit the attached creature image. Keep absolutely everything identical – the same creature, pose, size, position, head, face, eyes, beak or mouth, body, legs, feet, tail, colors, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the wings: both wings slightly lifted away from the body and spread a little outward, as in the middle of a quick happy shake. The wings stay attached at the same shoulders and keep their colors and markings; the thick dark outline and the thin cream sticker border follow the new wing outline. Do not move, resize, crop or redraw anything else: the head, face, eyes, chest, legs, feet and tail stay exactly in place, pixel for pixel. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

| č. | Soubor | Přiložit |
|---|---|---|
| 1426 | `hnizdo-hyl-2-kridla.png` | `hnizdo-hyl-2.png` (Hýlek – mládě) |
| 1427 | `hnizdo-hyl-3-kridla.png` | `hnizdo-hyl-3.png` (Hýlek – odrostlé mládě) |
| 1428 | `hnizdo-hyl-4-kridla.png` | `hnizdo-hyl-4.png` (Hýlek – dospívající) |
| 1429 | `hnizdo-hyl-5-kridla.png` | `hnizdo-hyl-5.png` (Hýlek – dospělý) |

### Vánoční krmítko – pozadí (č. 1430–1432)

### 1430. `krmitko-den.png` – Vánoční krmítko – den *(nahrazeno č. 1433: krmítko s ptačím hnízdem)*

Kam: pozadí obrazovky Vánoční krmítko přes den (hýlek stojí na prkénku). Přiložit: `icons/hnizdo/hnizdo-den.webp` (jen vzor malby). 9 : 16, 2K.

```text
Tall background illustration for a mobile game screen, in painterly hand-painted game-UI quality. Use the attached nest background ONLY as a reference for the painting style, brush work, level of detail and soft lighting; do not copy its tree, hollow or moss. NOT a sticker: no outline, no border, no frame. Scene: a cozy decorated Christmas bird feeder in a snowy winter garden, seen straight from the front and close up, filling most of the image: a small wooden bird feeder house hanging from a snowy spruce branch, with a pitched wooden roof covered in a thick soft layer of white snow, a short garland of red rowan berries along the roof edge, a red ribbon bow and a small golden bell hanging under the front of the roof, a few spruce twigs tucked in at the sides. The feeder is open at the front: a tall wide opening between the roof and a wide flat wooden tray floor with a low front rim; the opening spans about 70 % of the image width and goes from about 20 % to 60 % of the image height. On the tray floor a few sunflower seeds and grains are scattered near the sides and half a red apple lies at the right side; the wide flat empty middle of the tray floor, at about 60 % of the image height, is where a small bird will be placed later, so nothing stands there. Around the feeder: snowy spruce branches, below it a softly blurred snowy garden. Time of day: bright winter daytime, soft cool daylight, a pale blue sky, gentle sunshine sparkling on the snow, the inside of the feeder in soft light shade. Colors: warm wood browns, snowy whites, spruce greens, festive red and gold accents and charcoal close to #2d3034 in the darker parts. No falling snowflakes in the air (the game adds its own snow), no string lights. No characters, no birds, no animals, no people. Keep the top fifth and the bottom fifth calm and low in contrast, because the game places a header, need bars and buttons there; keep the important parts near the middle, the top and bottom may be cropped on shorter phones. No text, no letters, no numbers, no logo, no watermark. Tall portrait image, aspect ratio 9:16, 1080 × 1920 px. --ar 9:16
```

### 1431. `krmitko-soumrak.png` – Vánoční krmítko – soumrak *(nahrazeno č. 1434: krmítko s ptačím hnízdem)*

Kam: pozadí krmítka večer a ráno. Úprava denního obrázku: přiložit jen `krmitko-den.png` (č. 1430). 9 : 16, 2K.

```text
Edit the attached background illustration. Keep absolutely everything identical – the same composition and framing, the same wooden bird feeder, snowy roof, red berry garland, red bow and golden bell, spruce branches and twigs, the tray with the seeds and the apple, the snowy garden and the painterly style – and change ONLY the time of day and the light: winter dusk, a warm orange and pink evening sky glowing between the snowy branches, the snow tinted soft pink and lilac, warm low golden sunlight on the wooden feeder and its roof, the inside of the feeder in soft warm shade. Do not add, move, remove or redraw any object: no lights, no lanterns, no candles, no falling snowflakes, no birds or animals, no people. No text, no letters, no watermark. Tall portrait image, aspect ratio 9:16, the same framing as the attached image. --ar 9:16
```

### 1432. `krmitko-noc.png` – Vánoční krmítko – noc *(nahrazeno č. 1435: krmítko s ptačím hnízdem)*

Kam: pozadí krmítka v noci. Úprava denního obrázku: přiložit jen `krmitko-den.png` (č. 1430). 9 : 16, 2K.

```text
Edit the attached background illustration. Keep absolutely everything identical – the same composition and framing, the same wooden bird feeder, snowy roof, red berry garland, red bow and golden bell, spruce branches and twigs, the tray with the seeds and the apple, the snowy garden and the painterly style – and change ONLY the time of day and the light: a calm winter night, a deep blue night sky with a soft round moon and small stars between the snowy branches, silver-blue moonlight on the snow, the roof and the wood, the inside of the feeder in soft deep blue shade, the red bow, the berries and the apple still readable in muted night colors. Do not add, move, remove or redraw any object: no lights, no lanterns, no candles, no falling snowflakes, no birds or animals, no people. No text, no letters, no watermark. Tall portrait image, aspect ratio 9:16, the same framing as the attached image. --ar 9:16
```

### 1433. `krmitko-den.png` – Vánoční krmítko s ptačím hnízdem – den

Kam: pozadí obrazovky Vánoční krmítko přes den (nahrazuje č. 1430; hýlek a vejce sedí v ptačím hnízdě na prkénku, přední okraj hnízda je ve hře výřez z pozadí přes ně). Úprava č. 1430: přiložit jen původní `krmitko-den.png` (č. 1430). 9 : 16, 2K. `scripts/hnizdo-art.py` krmítko ořízne (`CROPS`, od 30. 11. s posunem doleva, aby hnízdo bylo uprostřed výřezu).

```text
Edit the attached background illustration. Keep absolutely everything identical – the same composition and framing, the same wooden bird feeder, snowy roof, red berry garland, red bow and golden bell, spruce branches and twigs, the sunflower seeds on the left of the tray, the red apple on the right of the tray, the snowy garden, the daylight and the painterly style – and change ONLY this: ADD a cozy round cup-shaped songbird nest sitting in the empty middle of the wooden tray floor, between the seeds and the apple, centered horizontally in the image. The nest is woven from thin brown twigs and dry golden grass, lined with soft green moss, with a few tiny white downy feathers and two or three short spruce twigs tucked into its rim; it is about one third as wide as the feeder opening and low (its rim about as high as the apple), seen slightly from above so the shallow, soft, empty hollow inside the cup is visible. Painted in exactly the same painterly style, brush work and lighting as the rest of the image, sitting naturally on the tray with a soft contact shadow. The nest is empty: no eggs, no birds, no animals. Do not move, resize, crop or redraw anything else. No falling snowflakes, no lights. No text, no letters, no watermark. Tall portrait image, aspect ratio 9:16, the same framing as the attached image. --ar 9:16
```

### 1434. `krmitko-soumrak.png` – Vánoční krmítko s ptačím hnízdem – soumrak

Kam: pozadí krmítka večer a ráno (nahrazuje č. 1431). Úprava denního obrázku: přiložit jen č. 1433. 9 : 16, 2K.

```text
Edit the attached background illustration. Keep absolutely everything identical – the same composition and framing, the same wooden bird feeder, snowy roof, red berry garland, red bow and golden bell, spruce branches and twigs, the cup-shaped bird nest of twigs, grass, moss and feathers in the middle of the tray, the seeds and the apple on the tray, the snowy garden and the painterly style – and change ONLY the time of day and the light: winter dusk, a warm orange and pink evening sky glowing between the snowy branches, the snow tinted soft pink and lilac, warm low golden sunlight on the wooden feeder and its roof, the inside of the feeder and the nest in soft warm shade. Do not add, move, remove or redraw any object: no lights, no lanterns, no candles, no falling snowflakes, no birds or animals, no eggs, no people. No text, no letters, no watermark. Tall portrait image, aspect ratio 9:16, the same framing as the attached image. --ar 9:16
```

### 1435. `krmitko-noc.png` – Vánoční krmítko s ptačím hnízdem – noc

Kam: pozadí krmítka v noci (nahrazuje č. 1432). Úprava denního obrázku: přiložit jen č. 1433. 9 : 16, 2K.

```text
Edit the attached background illustration. Keep absolutely everything identical – the same composition and framing, the same wooden bird feeder, snowy roof, red berry garland, red bow and golden bell, spruce branches and twigs, the cup-shaped bird nest of twigs, grass, moss and feathers in the middle of the tray, the seeds and the apple on the tray, the snowy garden and the painterly style – and change ONLY the time of day and the light: a calm winter night, a deep blue night sky with a soft round moon and small stars between the snowy branches, silver-blue moonlight on the snow, the roof and the wood, the inside of the feeder and the nest in soft deep blue shade, the red bow, the berries, the nest and the apple still readable in muted night colors. Do not add, move, remove or redraw any object: no lights, no lanterns, no candles, no falling snowflakes, no birds or animals, no eggs, no people. No text, no letters, no watermark. Tall portrait image, aspect ratio 9:16, the same framing as the attached image. --ar 9:16
```

### 1436. `hnizdo-strom-den.png` – Dub do přechodu z panoramatu – den

Kam: obrázek dubu v přechodu Hnízdo ↔ Soví les (nahrazuje dřívější `hnizdo-strom-den`, který byl jiná malba: při prolnutí z panoramatu se strom měnil, chyběla větev). Je to zostřený výřez panoramatu `cesta-do-lesa-den` (levý okraj, 867 × 1536 px zdroje, zvětšený na 1536 × 2720: `branding/hnizdo-vyrezy/dub-z-panoramatu-den.jpg`), takže tvar kmene, dutina i větve jsou přesně jako v panoramatu. Přiložit jen ten výřez. 9 : 16, 2K. Ve hře `WORLD.oak` = výřez (x 0, y 0), poloha obrázku hnízda v dubu `NEST_IN_OAK` změřená šablonovým porovnáním.

```text
Edit the attached image. It is an enlarged crop of a painted forest background and looks a little soft. Redraw it as a crisp, high-resolution version of exactly the same painting: keep absolutely everything identical – the same composition and framing, the same oak tree with exactly the same trunk shape, width and outline, the same tree hollow with the moss and feathers inside it, exactly the same branches, twigs and leaves in the same places, sizes and directions, the same background trees, ferns, light and colors – and only add fine painterly detail and sharpness (bark texture, leaf edges, moss, soft light) in the same hand-painted storybook style. Do not add, remove, move, rotate, lengthen or reshape anything: no new branches, no new leaves, no animals, no birds, no nest objects. No text, no letters, no watermark. Tall portrait image, aspect ratio 9:16, the same framing as the attached image. --ar 9:16
```

### 1437. `hnizdo-strom-soumrak.png` – Dub do přechodu z panoramatu – soumrak

Kam: obrázek dubu v přechodu Hnízdo ↔ Soví les (nahrazuje dřívější `hnizdo-strom-soumrak`, který byl jiná malba: při prolnutí z panoramatu se strom měnil, chyběla větev). Je to zostřený výřez panoramatu `cesta-do-lesa` (levý okraj, 867 × 1536 px zdroje, zvětšený na 1536 × 2720: `branding/hnizdo-vyrezy/dub-z-panoramatu-soumrak.jpg`), takže tvar kmene, dutina i větve jsou přesně jako v panoramatu. Přiložit jen ten výřez. 9 : 16, 2K. Ve hře `WORLD.oak` = výřez (x 0, y 0), poloha obrázku hnízda v dubu `NEST_IN_OAK` změřená šablonovým porovnáním.

```text
Edit the attached image. It is an enlarged crop of a painted forest background at dusk and looks a little soft. Redraw it as a crisp, high-resolution version of exactly the same painting: keep absolutely everything identical – the same composition and framing, the same oak tree with exactly the same trunk shape, width and outline, the same tree hollow with the moss and feathers inside it, exactly the same branches, twigs and leaves in the same places, sizes and directions, the same background trees, ferns, the same warm dusk light and colors – and only add fine painterly detail and sharpness (bark texture, leaf edges, moss, soft light) in the same hand-painted storybook style. Do not add, remove, move, rotate, lengthen or reshape anything: no new branches, no new leaves, no animals, no birds, no nest objects, no lanterns or lights. No text, no letters, no watermark. Tall portrait image, aspect ratio 9:16, the same framing as the attached image. --ar 9:16
```

### 1438. `hnizdo-strom-noc.png` – Dub do přechodu z panoramatu – noc

Kam: obrázek dubu v přechodu Hnízdo ↔ Soví les (nahrazuje dřívější `hnizdo-strom-noc`, který byl jiná malba: při prolnutí z panoramatu se strom měnil, chyběla větev). Je to zostřený výřez panoramatu `cesta-do-lesa-noc` (levý okraj, 867 × 1536 px zdroje, zvětšený na 1536 × 2720: `branding/hnizdo-vyrezy/dub-z-panoramatu-noc.jpg`), takže tvar kmene, dutina i větve jsou přesně jako v panoramatu. Přiložit jen ten výřez. 9 : 16, 2K. Ve hře `WORLD.oak` = výřez (x 0, y 0), poloha obrázku hnízda v dubu `NEST_IN_OAK` změřená šablonovým porovnáním.

```text
Edit the attached image. It is an enlarged crop of a painted forest background at night and looks a little soft. Redraw it as a crisp, high-resolution version of exactly the same painting: keep absolutely everything identical – the same composition and framing, the same oak tree with exactly the same trunk shape, width and outline, the same tree hollow with the moss and feathers inside it, exactly the same branches, twigs and leaves in the same places, sizes and directions, the same background trees, ferns, the same moonlit night light and colors – and only add fine painterly detail and sharpness (bark texture, leaf edges, moss, soft moonlight) in the same hand-painted storybook style. Do not add, remove, move, rotate, lengthen or reshape anything: no new branches, no new leaves, no animals, no birds, no nest objects, no moon or lights that are not in the attached image. No text, no letters, no watermark. Tall portrait image, aspect ratio 9:16, the same framing as the attached image. --ar 9:16
