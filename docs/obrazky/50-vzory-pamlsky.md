## 50. Hnízdo – výjimečné vzory tvorů a barevné pamlsky (č. 1450–1470)

**Stav: vygenerováno, zapojeno (30. 11. 2026).** Všech 21 obrázků je v `branding/hnizdo/barvy/` (vzory) a `branding/hnizdo/predmet-*.png` (pamlsky), `python3 scripts/hnizdo-art.py` z nich dělá `icons/hnizdo/barvy/hnizdo-<druh>-5[-<výraz>|-kridla]-<vzor>.webp` a `icons/hnizdo/predmet-*.webp`, ve hře jsou vzory zapnuté (`nest.js` `COLORS`, `tier: 'vzor'`). Barvy tvorů (`docs/SOVICKA.md` oddíl 19) vznikají přebarvením hotových obrázků (`scripts/hnizdo-barvy.py`, bez generátoru); výjimečné vzory, které přebarvením udělat nejdou, mají vlastní obrázky: **Kostlivá** (dráček), **Duhová** (fénix) a **Hvězdná** (axolotl). K tomu čtyři barevné pamlsky (dřív zástupné ikony přebarvené ze Zlatého pamlsku).

Vznikly v Seedream 5.5 (ElevenLabs, flow `z9RwWAm8DBjyQtzr0wQv`, uzly pojmenované `<č.> <soubor>`), 1 : 1, 1K, neprůhledné pozadí, vždy jedna varianta, žádná se neopakovala: 21 generací po 102 kreditech (2 142 kreditů). Těla vzorů vyšla ve stejném rámu jako původní tělo (stejný obrys a ohraničení, zarovnání nebylo potřeba), výrazy a křídla jsou úpravy hotového těla vzoru (uzel těla zapojený jako příloha, nic se nemuselo nahrávat). Kostlivý dráček v zavřených očích drobně překreslil kosti na těle; ve hře se z výrazu bere jen okolí očí, takže to není vidět.

Postup (Seedream 5.5, 1 : 1, 1K, neprůhledné pozadí, jedna varianta):

1. **Tělo vzoru (dospělý, fáze 5)**: úprava hotového dospělého tvora, přiložit **jen** to tělo (`hnizdo-<druh>-5.png`). Póza, obrys, oči i velikost zůstávají, mění se jen barvy a vzor, takže sedí maska scény i prolínání výrazů původního tvora.
2. **Výrazy** (`zavrene`, `stastne`, `smutne`, `velke`) a u dráčka a fénixe **křídla**: stejné prompty jako v oddílu 46 (výrazy a protřepání křídel), přiložit **jen** hotové tělo vzoru. Pootevřené oko (`mrk`) dělá skript sám.
3. **Zapojení**: zdroje do `branding/hnizdo/barvy/` jako `hnizdo-<druh>-5-<vzor>.png`, `hnizdo-<druh>-5-<výraz>-<vzor>.png` a `hnizdo-<druh>-5-kridla-<vzor>.png`; `scripts/hnizdo-art.py` (`patterns`) je zpracuje do `icons/hnizdo/barvy/` pod stejnými názvy jako barvy (`hnizdo-dracek-5-stastne-kostliva.webp`): tělo vzoru se zarovná na původní tělo (afinní ECC podle obličeje, jen když pomůže) a dostane jeho průhlednost a posun, takže maska scény zůstává z původního těla (`Nest.maskArt`); výrazy jsou vrstvy jen s očima, pootevřené oko z těla vzoru, křídla vrstva jen s křídly. Nový vzor bez obrázků má v `nest.js` `ready: false`; `tests/nest-barvy.test.js` ověří, že jsou všechny soubory.
4. **Pamlsky**: přiložit maskota (vzor stylu), uložit jako `branding/hnizdo/predmet-<pamlsek>.png` a spustit `python3 scripts/hnizdo-art.py predmet-<pamlsek>`.

### 1450. `hnizdo-dracek-5-kostliva.png` – Dráček – vzor Kostlivá

Kam: dospělý dráček ve výjimečném vzoru (super vzácná barva, jako třpytivá). Přiložit: `branding/hnizdo/hnizdo-dracek-5.png`.

```text
Edit the attached creature image. Keep absolutely everything identical – the same little dragon, pose, size, position, silhouette, outline thickness, eyes and eye color, sticker border and plain dark grey background #2d3034 – and change ONLY the colors and the pattern of its scales, wings and horns into a friendly glow-in-the-dark skeleton costume look: deep charcoal-black scales with a soft blue-violet sheen, a cute simplified skeleton pattern painted on the body in warm bone-white (a gentle rounded rib cage on the belly, little bone stripes along the arms, legs and tail, bone-white tips on the back spikes), pale bone-colored horns, dark violet wing membranes with thin bone-white finger lines, a faint mint-green glow along the bone pattern. It must stay cute and friendly for children, like a Halloween pajama costume: no skull face, no scary teeth, no blood, no cracks, no torn wings. Do not move, resize, crop or redraw the shape; only the colors and the painted pattern change. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

### 1451–1454. `hnizdo-dracek-5-<výraz>-kostliva.png` – výrazy

Přiložit: hotové `hnizdo-dracek-5-kostliva.png` (č. 1450). Prompty výrazů `zavrene`, `stastne`, `smutne`, `velke` z oddílu 46 beze změny (1451 zavrene, 1452 stastne, 1453 smutne, 1454 velke).

### 1455. `hnizdo-dracek-5-kridla-kostliva.png` – křídla

Přiložit: hotové `hnizdo-dracek-5-kostliva.png`. Prompt protřepání křídel z oddílu 46 beze změny. Od 22. 12. 2026 nahrazeno přebarveným původním snímkem křídel (oddíl 93), protože křídla ležela jinde než u původního tvora.

### 1456. `hnizdo-fenix-5-duhova.png` – Fénix – vzor Duhová

Kam: dospělý fénix ve výjimečném vzoru. Přiložit: `branding/hnizdo/hnizdo-fenix-5.png`.

```text
Edit the attached creature image. Keep absolutely everything identical – the same phoenix bird, pose, size, position, silhouette, outline thickness, beak and beak color, eyes and eye color, legs, sticker border and plain dark grey background #2d3034 – and change ONLY the colors of its feathers into a magical rainbow phoenix: the flame-like feathers flow through the rainbow from the head to the tail – a golden-yellow crest, then soft orange, rose pink, violet, sky blue and fresh green tail feathers – every feather keeps its own darker shade and lighter tip in the same cel-shaded style, with a few tiny white star sparkles on the tips of the crest and tail. Smooth harmonious pastel-bright colors, not neon, still clearly made of feathery flames. Do not move, resize, crop or redraw the shape; only the feather colors change. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

### 1457–1460. `hnizdo-fenix-5-<výraz>-duhova.png` – výrazy

Přiložit: hotové `hnizdo-fenix-5-duhova.png` (č. 1456). Prompty výrazů z oddílu 46 (1457 zavrene, 1458 stastne, 1459 smutne, 1460 velke).

### 1461. `hnizdo-fenix-5-kridla-duhova.png` – křídla

Přiložit: hotové `hnizdo-fenix-5-duhova.png`. Prompt protřepání křídel z oddílu 46. Od 22. 12. 2026 nahrazeno přebarveným původním snímkem křídel (oddíl 93), protože křídla ležela jinde než u původního tvora.

### 1462. `hnizdo-axolotl-5-hvezdna.png` – Axolotl – vzor Hvězdná

Kam: dospělý axolotl ve výjimečném vzoru. Přiložit: `branding/hnizdo/hnizdo-axolotl-5.png`.

```text
Edit the attached creature image. Keep absolutely everything identical – the same axolotl, pose, size, position, silhouette, outline thickness, eyes and eye color, mouth, sticker border and plain dark grey background #2d3034 – and change ONLY the colors of its skin and gills into a magical starry-night axolotl: deep midnight-blue skin that softly turns violet towards the tail, sprinkled with tiny white and pale-yellow star dots and two or three small cute constellations, a lighter periwinkle belly, the feathery gills glowing in soft cyan and pink like a little nebula, the tail fin translucent indigo with tiny stars. Gentle cel shading in the same style, friendly and dreamy, not dark or scary. Do not move, resize, crop or redraw the shape; only the colors and the star pattern change. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

### 1463–1466. `hnizdo-axolotl-5-<výraz>-hvezdna.png` – výrazy

Přiložit: hotové `hnizdo-axolotl-5-hvezdna.png` (č. 1462). Prompty výrazů z oddílu 46 (1463 zavrene, 1464 stastne, 1465 smutne, 1466 velke). Axolotl nemá křídla.

### 1467. `predmet-boruvky.png` – Borůvková kulička (pamlsek k modré a fialové)

Kam: Hnízdo – předmět (Tržnice, karta Pamlsky; denní balíček). Přiložit: `branding/sova-original.jpg` (vzor stylu).

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Subject: a round pet treat ball made of pressed blueberries, deep blue-violet with a soft frosty bloom, three whole plump blueberries with their little crowns pressed into its surface and one small green leaf on top, glossy highlight. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

### 1468. `predmet-koprivy.png` – Kopřivová kulička (pamlsek k mechově zelené)

Kam a přiložit jako č. 1467.

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Subject: a round pet treat ball made of pressed fresh nettle leaves, rich moss green with darker green leaf veins on its surface, two small serrated nettle leaves sticking out on top, glossy highlight. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

### 1469. `predmet-krevetky.png` – Krevetková kulička (pamlsek k růžové a korálové)

Kam a přiložit jako č. 1467.

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Subject: a round pet treat ball in coral pink, made of tiny pressed shrimps, with two small cute curled pink shrimps on top and a few tiny orange carrot crumbs on its surface, glossy highlight. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

### 1470. `predmet-orisky.png` – Oříšková kulička (pamlsek, drží přirozenou barvu)

Kam a přiložit jako č. 1467.

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Subject: a round pet treat ball made of crushed hazelnuts and walnuts, warm nut brown with visible nut pieces, two whole hazelnuts with their little caps on top, glossy highlight. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```
