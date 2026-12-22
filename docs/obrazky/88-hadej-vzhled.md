## 88. Hry Hádej: papíry na stopy a nápovědy, korková nástěnka, pečeti, žetony ceny, razítka a Mudrlant detektiv a cestovatel (č. 2600–2633)

Nový vzhled her Hádej, co jsem a Hádej, kde jsem podle přání uživatele 21. 12. 2026 („vizuální stránka je chudá, nápovědy jako všemožné
svitky, ať to vypadá fakt hezky“, „taky nějaké animace“). Každá stopa a nápověda je na jiném papíru (svitek, pergamen, kartotéka, lísteček,
telegram, deník, výstřižek; pro Kde letenka, štítek, kus mapy, jízdenka, letecká obálka, zápisník), papír se natáhne na text libovolné délky
přes CSS `border-image` (9 částí). Stopy leží na korkové nástěnce, nápovědy na staré mapě, tón odpovědi nese vosková pečeť, cena otázky
je na žetonu (bronz 1, stříbro 2, zlato 4 body), výsledek je v deskách spisu s razítkem se zrnem inkoustu. Hlavička hry má pruh pracovny
nebo cestovatelského stolu a Mudrlanta v medailonu, prázdný spis Mudrlanta detektiva.

**Stav: zapojené ve hře (21. 12. 2026).** Platí pro všechny dny i archiv, pravidla her se nemění. Žetony ceny jsou jen tam, kde otázka
cenu má (hádanky od 22. 12. 2026 a archiv), starší dny a volné hry rozehrané dřív mají štítky jako kartičky bez žetonu. Popis pro hráče
a pohyb je v `docs/sovicka/79-hadej-vzhled.md`, odchylky od návrhu v oddílu Zapojení níž.

**Zdroj a cena:** Gemini, Nano Banana 2 Lite (`lite`), 1K. Obrázky bez předlohy třemi dávkami `submit_image_batch` (asi 0,0168 $ za obrázek,
hotovo do pár minut): 16 papírů a scén 21 : 9 (asi 0,27 $), 15 předmětů 1 : 1 (asi 0,25 $) a mapa 4 : 3 (asi 0,02 $). Obě sovy přes
`generate_image` s předlohou (2 × asi 0,034 $). Celkem 34 obrázků, asi 0,61 $. ElevenLabs se nepoužil (zbývalo jen asi 71 znaků kreditu).
Předlohy sov z větve přes `raw.githubusercontent.com` s číslem commitu (`a3910c8da197366c7e6c29db29b1db8ae1b48690`): `branding/sova-original.jpg`
a `branding/hadej/detektiv.jpg` (u cestovatele `branding/hadej/cestovatel.jpg`). Zdroje jsou v `branding/hadej/vzhled/`.

### Převod

`python3 scripts/hadej-vzhled-art.py` → `icons/hadej/*.webp` (Pillow, numpy, opencv; výsledek je pokaždé stejný).

- **Papíry a předměty:** pozadí #2d3034 se vyřízne podle mediánu okraje (souvislá oblast od okraje). Pixely pásma na rozhraní, které leží
  na přímce mezi pozadím a vínovým obrysem, dostanou barvu obrysu a částečnou průhlednost, ostatní barvu předmětu z okolí, takže nezůstane
  tmavé ani krémové halo. Ořez na obsah, papíry na šířku 720 px (WEBP 86, všechny pod 35 kB), předměty 48 až 128 px.
- **Deník:** vystřižený pruh prázdné stránky (x 540–660) posune záložku k pravému okraji. **Výstřižek a letecká obálka:** do horního
  a dolního pásu se vloží celé periody zoubků a pruhů (fázově bez švu) a střed se roztáhne, papír je pak 1214 a 1219 px široký,
  aby se natažení na dlouhý text nedeformovalo.
- **Korek:** rám zdroje na 256 px s průhledným středem (`korek-ram`, řez 22 px), korek jako dlaždice 320 px zrcadlená 2 × 2 ze středu (`korek`).
- **Scény a mapa:** jen zmenšení (`pas-pracovna`, `pas-cesta` 960 px, `mapa-podklad` 800 px).
- **Razítko:** černý rám na bílé → zelené (`razitko-zelene`) a červené (`razitko-cervene`) s průhledností podle tmavosti, ořez, 360 px.
  Zrno inkoustu `razitko-zrno` je bezešvá maska 128 px ze šumu (bezeztrátově), v CSS `mask-image`.
- **Sovy:** krémový okraj samolepky přes `scripts/topic-icons.py cut()`, 320 px, a čtvercový výřez hlavy 128 px do medailonu (`-hlava`).
  U cestovatele se před vyříznutím zatře klikyhák podobný číslici 3 na mapě (`mapa_bez_cislice`).

### Natažení papíru (border-image)

Řez a okraj obsahu v px obrázku v pořadí nahoře, vpravo, dole, vlevo; k = CSS px na px obrázku. V CSS: `border-image-slice: řez fill`,
`border-image-width: řez × k`, `padding: obsah × k`, `min-height: (řez nahoře + dole) × k`, `border-style: solid; border-width: 0`.
Na nízkém displeji (do 770 px) se k u stop a nápověd násobí 0,86.

| Papír | Soubor | Řez | Obsah | k |
|---|---|---|---|---|
| svitek | `papir-svitek.webp` (720 × 304, 14 kB) | 74, 84, 74, 84 | 56, 92, 56, 92 | 0,21 (karta 0,26) |
| pergamen | `papir-pergamen.webp` (720 × 220, 12 kB) | 40, 40, 40, 40 | 52, 34, 30, 34 | 0,28 |
| kartoteka | `papir-kartoteka.webp` (720 × 270, 6 kB) | 76, 26, 26, 26 | 70, 120, 22, 30 | 0,22 |
| listek | `papir-listek.webp` (720 × 226, 12 kB) | 104, 24, 24, 132 | 86, 28, 22, 50 | 0,26 |
| telegram | `papir-telegram.webp` (720 × 244, 10 kB) | 48, 48, 48, 48 | 44, 44, 40, 44 | 0,24 (karta 0,26) |
| denik | `papir-denik.webp` (588 × 303, 10 kB) | 40, 124, 50, 90 | 30, 128, 40, 82 | 0,2 |
| vystrizek | `papir-vystrizek.webp` (1214 × 229, 34 kB) | 36, 36, 36, 36 | 56, 34, 34, 34 | 0,26 |
| letenka | `papir-letenka.webp` (720 × 244, 8 kB) | 44, 186, 24, 24 | 48, 190, 22, 30 | 0,22 |
| stitek | `papir-stitek.webp` (720 × 203, 9 kB) | 24, 24, 24, 206 | 24, 28, 22, 200 | 0,24 |
| mapa | `papir-mapa.webp` (720 × 237, 18 kB) | 60, 120, 70, 120 | 60, 40, 44, 40 | 0,25 |
| jizdenka | `papir-jizdenka.webp` (720 × 260, 9 kB) | 80, 84, 80, 84 | 50, 90, 50, 90 | 0,21 |
| obalka | `papir-obalka.webp` (1219 × 266, 19 kB) | 26, 26, 26, 26 | 34, 40, 34, 40 | 0,24 |
| zapisnik | `papir-zapisnik.webp` (720 × 270, 12 kB) | 96, 104, 96, 150 | 26, 110, 26, 40 | 0,23 |
| desky | `papir-desky.webp` (720 × 334, 11 kB) | 70, 140, 100, 240 | 60, 30, 40, 30 | 0,4 |

Ostatní soubory: `pas-pracovna` (960 × 407, 18 kB), `pas-cesta` (960 × 407, 34 kB), `mapa-podklad` (800 × 597, 34 kB), `korek` (320 × 320, 10 kB), `korek-ram` (256 × 256, 3 kB), `razitko-zelene` (360 × 209, 21 kB), `razitko-cervene` (360 × 209, 21 kB), `razitko-zrno` (128 × 128, 4 kB), `sova-detektiv` (320 × 483, 37 kB), `sova-detektiv-hlava` (128 × 128, 8 kB), `sova-cestovatel` (320 × 394, 32 kB), `sova-cestovatel-hlava` (128 × 128, 7 kB).

### Papíry a scény (21 : 9, dávka `batches/8hawo6kkpacayaqsw7fu4hwi01z1wdgs95s5`, č. 2600–2615)

Papíry mají společný začátek a konec promptu, mezi ně patří popis předmětu u každého obrázku (`{o}` je paper, card, ticket, tag,
map piece, envelope nebo folder podle druhu).

```text
Flat cartoon game UI asset in a cozy warm storybook style: thick dark maroon outline around every shape, flat bold colors with simple soft cel shading, warm palette.
```

```text
The whole middle of the {o} is EMPTY: plain smooth {o} with only a very subtle even texture, no marks, no stains, no lines, no pictures and no objects in the middle (text will be placed there later). Shown alone, completely flat, perfectly straight front view, no perspective, no tilt, not rotated, horizontally centered. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no writing, no symbols, no logo, no watermark. Wide aspect ratio 21:9.
```

#### 2600. `svitek.jpg` – svitek – ✅ dodáno

Kam: `icons/hadej/papir-svitek.webp`, šestá stopa v Hádej, co jsem a karta poslední odpovědi (co). Slovo `{o}`: paper.

```text
Subject: one wide horizontal unrolled parchment scroll, filling about 90 % of the image width and about 62 % of the image height. A warm cream-beige parchment sheet is stretched between two rolled-up ends: a thick rolled paper cylinder standing upright at the LEFT end and an identical one at the RIGHT end, each a bit taller than the sheet, with small round golden-brown wooden knobs at the top and bottom of each roll. The top and bottom edges of the sheet are straight and slightly darker with age.
```

#### 2601. `pergamen.jpg` – starý pergamen – ✅ dodáno

Kam: `icons/hadej/papir-pergamen.webp`, první stopa (a každá šestá po ní), červený špendlík. Slovo `{o}`: paper.

```text
Subject: one wide horizontal sheet of old aged parchment, filling about 88 % of the image width and about 58 % of the image height. Warm golden-tan parchment with slightly irregular wavy deckled edges, a soft darker burnt-brown tint along all four edges and softly rounded corners. No seal, no ribbon.
```

#### 2602. `kartoteka.jpg` – kartotéční lístek – ✅ dodáno

Kam: `icons/hadej/papir-kartoteka.webp`, druhá stopa se sponkou a kartička v prázdném spisu. Slovo `{o}`: card.

```text
Subject: one wide horizontal library index card, filling about 88 % of the image width and about 55 % of the image height. Crisp light cream card stock with slightly rounded corners and one thin coral-red horizontal line running across the full width of the card near the top edge (at about one fifth of the card height). Nothing else on the card.
```

#### 2603. `listek.jpg` – utržený lísteček s páskou – ✅ dodáno

Kam: `icons/hadej/papir-listek.webp`, špatný tip s přeškrtnutým jménem. Slovo `{o}`: paper.

```text
Subject: one wide horizontal scrap of off-white notebook paper, filling about 88 % of the image width and about 55 % of the image height, with a rough jagged torn edge along the whole TOP side and straight clean edges on the other three sides, plus a short strip of beige masking tape stuck diagonally over the top left corner.
```

#### 2604. `telegram.jpg` – telegram – ✅ dodáno

Kam: `icons/hadej/papir-telegram.webp`, třetí stopa s páskou a strojopisem, karta posledního tipu (kde). Slovo `{o}`: paper.

```text
Subject: one wide horizontal old telegram form, filling about 88 % of the image width and about 55 % of the image height. Pale buttery yellow paper with sharp corners, a thin double maroon border line running around the whole form just inside the edge, and a tiny simple maroon diamond ornament in each of the four corners.
```

#### 2605. `denik.jpg` – stránka deníku se záložkou – ✅ dodáno

Kam: `icons/hadej/papir-denik.webp`, čtvrtá stopa, ruční písmo (záložka posunutá k pravému okraji, scripts/hadej-vzhled-art.py cut_cols). Slovo `{o}`: paper.

```text
Subject: one wide horizontal page from an old diary, filling about 88 % of the image width and about 55 % of the image height. Warm ivory paper with slightly rounded corners, one thin vertical coral-red margin line near the LEFT edge running from the top to the bottom, and a narrow burgundy satin ribbon bookmark lying vertically over the page close to the RIGHT edge, running from the top edge straight down and sticking out a little below the bottom edge with a V-notched end.
```

#### 2606. `vystrizek.jpg` – výstřižek z novin – ✅ dodáno

Kam: `icons/hadej/papir-vystrizek.webp`, pátá stopa se žlutým špendlíkem (zoubky rozšířené o celé periody, widen). Slovo `{o}`: paper.

```text
Subject: one wide horizontal paper clipping cut out with pinking shears, filling about 88 % of the image width and about 55 % of the image height. Light warm grey newsprint paper, all four edges cut with small regular zig-zag teeth, sharp corners. The paper is completely blank: no printed text, no pictures, no columns.
```

#### 2607. `letenka.jpg` – letenka – ✅ dodáno

Kam: `icons/hadej/papir-letenka.webp`, první nápověda v Hádej, kde jsem. Slovo `{o}`: ticket.

```text
Subject: one wide horizontal vintage airline boarding pass ticket, filling about 88 % of the image width and about 55 % of the image height. Light sky-blue paper with rounded corners and a slightly darker blue band along the top edge. Close to the RIGHT end a tear-off stub is separated by a vertical dotted perforation line with a small semicircle notch at the top and at the bottom of the perforation. The main part and the stub are empty: no text, no barcode, no logo.
```

#### 2608. `stitek.jpg` – štítek na zavazadlo – ✅ dodáno

Kam: `icons/hadej/papir-stitek.webp`, druhá nápověda. Slovo `{o}`: tag.

```text
Subject: one wide horizontal luggage tag made of brown kraft paper, filling about 88 % of the image width and about 55 % of the image height. The LEFT end has two cut-off corners forming a blunt point with a round hole reinforced by a golden-tan ring and a short loop of red and white string through the hole; the right end is square with slightly rounded corners.
```

#### 2609. `mapa.jpg` – utržený kus mapy – ✅ dodáno

Kam: `icons/hadej/papir-mapa.webp`, třetí nápověda s modrým špendlíkem. Slovo `{o}`: map piece.

```text
Subject: one wide horizontal torn piece of an old map, filling about 88 % of the image width and about 60 % of the image height. Aged pale parchment with irregular torn edges on all four sides. Only near the edges: a few extremely faint thin wavy coastline lines in soft teal and a tiny faint dotted travel line ending in a small red cross in the lower left corner. The center is empty pale parchment.
```

#### 2610. `jizdenka.jpg` – jízdenka – ✅ dodáno

Kam: `icons/hadej/papir-jizdenka.webp`, čtvrtá nápověda s páskou. Slovo `{o}`: card.

```text
Subject: one wide horizontal vintage train ticket made of thick card, filling about 88 % of the image width and about 55 % of the image height. Soft pale mint-green card with a small quarter-circle notch cut into each of the four corners and a thin dark green double border line running around just inside the edge.
```

#### 2611. `obalka.jpg` – letecká obálka – ✅ dodáno

Kam: `icons/hadej/papir-obalka.webp`, pátá nápověda (pruhy rozšířené o celé periody, widen). Slovo `{o}`: envelope.

```text
Subject: one wide horizontal airmail envelope seen from the front, filling about 88 % of the image width and about 55 % of the image height. White paper envelope with a border of short slanted alternating red and blue stripes running around all four edges (classic airmail border). The inner area is plain white paper: no address, no stamp, no postmark.
```

#### 2612. `zapisnik.jpg` – stránka cestovního zápisníku – ✅ dodáno

Kam: `icons/hadej/papir-zapisnik.webp`, šestá nápověda se sponkou (letadýlko vlevo nahoře zakryje pečeť s číslem). Slovo `{o}`: paper.

```text
Subject: one wide horizontal page of a travel journal, filling about 88 % of the image width and about 55 % of the image height. Warm light kraft-brown paper with softly rounded corners, a small doodled compass rose drawn in thin maroon ink in the bottom RIGHT corner and a small doodled paper airplane with a short dashed flight trail in the top LEFT corner. Nothing else.
```

#### 2613. `desky.jpg` – desky spisu – ✅ dodáno

Kam: `icons/hadej/papir-desky.webp`, výsledek Hádej, co jsem: desky spisu místo kresleného přechodu. Slovo `{o}`: folder.

```text
Subject: one closed manila detective case file folder lying flat, wide horizontal landscape orientation, filling about 90 % of the image width and about 70 % of the image height. Warm tan-yellow folder front with a small tab sticking up at the top LEFT, a slightly darker horizontal band along the bottom edge, and a burgundy string wound around a small round button in the lower RIGHT corner. The rest of the folder front is plain and empty.
```

#### 2614. `pracovna.jpg` – hlavička Hádej, co jsem (pracovna detektiva) – ✅ dodáno

Kam: `icons/hadej/pas-pracovna.webp`, pruh za názvem hry s průsvitným přechodem zleva (levých 45 % je klidných kvůli textu).

```text
Wide cartoon background illustration in a cozy warm storybook style: thick dark maroon outlines, flat bold colors with simple soft cel shading, warm palette. Scene: the back wall of a cozy old detective's study seen straight from the front: warm dusty-rose wallpaper with a subtle vertical stripe pattern above a wooden wainscot panel, a cork pinboard with a few blank paper notes and blank photo cards connected by red strings, a green banker's lamp glowing on a wooden shelf, rows of old leather books on shelves, a round window with a soft evening sky on the far right. The LEFT 45 % of the image is calm: mostly plain wallpaper and the wooden wainscot. All important objects sit in the middle horizontal band (30 to 70 % of the image height). Warm, cozy, inviting, not dark. No characters, no animals, no people. No text, no letters, no numbers, no writing anywhere, no logo, no watermark, no frame, no border. Aspect ratio 21:9.
```

#### 2615. `cesta.jpg` – hlavička Hádej, kde jsem (cestovatelský stůl) – ✅ dodáno

Kam: `icons/hadej/pas-cesta.webp`, pruh za názvem hry s průsvitným přechodem zleva (levých 45 % je klidných kvůli textu).

```text
Wide cartoon background illustration in a cozy warm storybook style: thick dark maroon outlines, flat bold colors with simple soft cel shading, warm palette. Scene: an old wooden travel desk seen straight from the front, close up: an unfolded vintage paper map (simple abstract shapes and a dotted travel line, no writing) spread across the desk, a brass compass, a small globe on a stand, a leather-bound travel journal, two blank old train tickets, a small vintage camera and a potted plant; behind the desk a window with a sunny sky and distant soft green hills. The LEFT 45 % of the image is calm: mostly the plain map surface and the sky. All important objects sit in the middle horizontal band (30 to 70 % of the image height). Warm, cozy, inviting, not dark. No characters, no animals, no people. No text, no letters, no numbers, no writing anywhere, no logo, no watermark, no frame, no border. Aspect ratio 21:9.
```

### Předměty (1 : 1, dávka `batches/1yxkvpy7679nqnhli9yro04u76avzs5me9e0`, č. 2616–2630)

Pečeti, žetony, špendlíky, sponka, páska a zalepená obálka mají společný začátek (styl výš) a konec:

```text
Shown alone. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no writing, no logo, no watermark. Square image, aspect ratio 1:1.
```

#### 2616. `pecet-zelena.jpg` – pečeť tónu ano – ✅ dodáno

Kam: `icons/hadej/pecet-zelena.webp`, pečeť tónu ano (stopa i karta poslední odpovědi).

```text
Subject: one round wax seal seen from directly above, glossy emerald green wax with irregular blobby melted edges around a smooth flat raised round center disc; the center disc is completely blank (no emblem, no letters, no symbol, no picture), with one soft curved highlight. Centered, filling about 78 % of the image, even empty space around it.
```

#### 2617. `pecet-cervena.jpg` – pečeť tónu ne a špatného tipu – ✅ dodáno

Kam: `icons/hadej/pecet-cervena.webp`, pečeť tónu ne a špatného tipu.

```text
Subject: one round wax seal seen from directly above, glossy deep cherry red wax with irregular blobby melted edges around a smooth flat raised round center disc; the center disc is completely blank (no emblem, no letters, no symbol, no picture), with one soft curved highlight. Centered, filling about 78 % of the image, even empty space around it.
```

#### 2618. `pecet-zlata.jpg` – pečeť odpovědi slovem – ✅ dodáno

Kam: `icons/hadej/pecet-zlata.webp`, pečeť odpovědi slovem.

```text
Subject: one round wax seal seen from directly above, glossy golden amber wax with irregular blobby melted edges around a smooth flat raised round center disc; the center disc is completely blank (no emblem, no letters, no symbol, no picture), with one soft curved highlight. Centered, filling about 78 % of the image, even empty space around it.
```

#### 2619. `pecet-modra.jpg` – číslo nápovědy v Hádej, kde jsem – ✅ dodáno

Kam: `icons/hadej/pecet-modra.webp`, číslo nápovědy v Hádej, kde jsem.

```text
Subject: one round wax seal seen from directly above, glossy deep teal blue wax with irregular blobby melted edges around a smooth flat raised round center disc; the center disc is completely blank (no emblem, no letters, no symbol, no picture), with one soft curved highlight. Centered, filling about 78 % of the image, even empty space around it.
```

#### 2620. `zeton-bronz.jpg` – cena otázky za 1 bod – ✅ dodáno

Kam: `icons/hadej/zeton-bronz.webp`, cena otázky za 1 bod.

```text
Subject: one round flat game token coin seen from directly above, warm polished copper-bronze metal, a thick raised rim and a smooth flat empty center (no symbol, no letters, no numbers, no picture), one soft curved highlight on the rim. Centered, filling about 78 % of the image, even empty space around it.
```

#### 2621. `zeton-stribro.jpg` – cena otázky za 2 body – ✅ dodáno

Kam: `icons/hadej/zeton-stribro.webp`, cena otázky za 2 body.

```text
Subject: one round flat game token coin seen from directly above, cool polished silver metal, a thick raised rim and a smooth flat empty center (no symbol, no letters, no numbers, no picture), one soft curved highlight on the rim. Centered, filling about 78 % of the image, even empty space around it.
```

#### 2622. `zeton-zlato.jpg` – cena otázky za 4 body – ✅ dodáno

Kam: `icons/hadej/zeton-zlato.webp`, cena otázky za 4 body.

```text
Subject: one round flat game token coin seen from directly above, bright polished gold metal, a thick raised rim and a smooth flat empty center (no symbol, no letters, no numbers, no picture), one soft curved highlight on the rim. Centered, filling about 78 % of the image, even empty space around it.
```

#### 2623. `spendlik-cerveny.jpg` – špendlík pergamenu a kartičky prázdného spisu – ✅ dodáno

Kam: `icons/hadej/spendlik-cerveny.webp`, špendlík pergamenu a kartičky prázdného spisu.

```text
Subject: one push pin (thumbtack) seen from above at a slight angle: a round glossy coral red plastic head with a white highlight and a short silver needle barely visible below it, pointing down. Centered, filling about 60 % of the image, even empty space around it.
```

#### 2624. `spendlik-zluty.jpg` – špendlík výstřižku – ✅ dodáno

Kam: `icons/hadej/spendlik-zluty.webp`, špendlík výstřižku.

```text
Subject: one push pin (thumbtack) seen from above at a slight angle: a round glossy sunny yellow plastic head with a white highlight and a short silver needle barely visible below it, pointing down. Centered, filling about 60 % of the image, even empty space around it.
```

#### 2625. `spendlik-modry.jpg` – špendlík kusu mapy – ✅ dodáno

Kam: `icons/hadej/spendlik-modry.webp`, špendlík kusu mapy.

```text
Subject: one push pin (thumbtack) seen from above at a slight angle: a round glossy sky blue plastic head with a white highlight and a short silver needle barely visible below it, pointing down. Centered, filling about 60 % of the image, even empty space around it.
```

#### 2626. `sponka.jpg` – sponka kartotéky a zápisníku – ✅ dodáno

Kam: `icons/hadej/sponka.webp`, sponka kartotéky a zápisníku.

```text
Subject: one silver metal paperclip standing vertically, seen flat from the front, simple classic double-loop shape, a slight highlight. Centered, filling about 75 % of the image height, even empty space around it.
```

#### 2627. `paska.jpg` – páska telegramu a jízdenky – ✅ dodáno

Kam: `icons/hadej/paska.webp`, páska telegramu a jízdenky.

```text
Subject: one short strip of beige masking tape lying horizontally, about three times longer than wide, with slightly torn zig-zag short ends and a subtle crepe texture. Centered, filling about 75 % of the image width, even empty space around it.
```

#### 2628. `obalka-zavrena.jpg` – zamčená nápověda místo zámku – ✅ dodáno

Kam: `icons/hadej/obalka-zavrena.webp`, zamčená nápověda místo zámku (písmeno na pečeti zatřené, obalka_bez_pismene).

```text
Subject: one closed cream paper envelope seen from the back, slightly wider than tall, the triangular top flap closed and sealed with a small round red wax seal in the middle. Centered, filling about 80 % of the image, even empty space around it.
```

#### 2629. `korek.jpg` – korková nástěnka – ✅ dodáno

Kam: `icons/hadej/korek-ram.webp` (rám, 9 částí) a `icons/hadej/korek.webp` (dlaždice), nástěnka stop.

```text
Flat cartoon game texture in a cozy warm storybook style, flat colors with soft shading. A square corkboard seen perfectly from the front filling the WHOLE image edge to edge: along all four edges a warm honey-brown wooden frame of even width (about 6 % of the image) with simple flat mitered corners and a thin dark maroon outline, and inside it an empty light brown cork surface with fine natural speckled cork texture, evenly lit, flat, no vignette, no pins, no notes, nothing pinned. No text, no letters, no numbers, no logo, no watermark. Square image, aspect ratio 1:1.
```

#### 2630. `razitko.jpg` – rám razítka – ✅ dodáno

Kam: `icons/hadej/razitko-zelene.webp`, `razitko-cervene.webp` a maska `razitko-zrno.webp`, razítka Vyřešeno, Nevyřešeno, Nalezeno a Nenalezeno.

```text
Subject: the ink imprint of a rubber stamp: an empty wide rectangular frame with rounded corners made of a thick outer line and a thin inner line, in solid black ink with a rough worn grungy texture, small gaps and speckles like a real hand-pressed stamp. The rectangle is about three times wider than tall, centered, filling about 85 % of the image width, completely empty inside. Plain solid pure white background, no paper texture outside the imprint, no shadow. No text, no letters, no numbers, no logo, no watermark. Square image, aspect ratio 1:1.
```

### Mapa (4 : 3, dávka `batches/oqx615y9q99zkejooru8csy3ejkkfzweza7a`, č. 2631)

#### 2631. `mapa-podklad.jpg` – stará mapa pod nápovědami – ✅ dodáno

Kam: `icons/hadej/mapa-podklad.webp`, podklad seznamu nápověd v Hádej, kde jsem (s průsvitným krémovým, v tmavém režimu tmavým závojem).

```text
Flat cartoon illustration in a cozy warm storybook style: thin dark maroon outlines, flat soft colors with gentle shading. An old vintage world map filling the WHOLE image edge to edge, seen flat from the front: pale aged parchment, soft pale teal seas with a few gentle wave marks, simplified continents in soft sand beige and pale green, a decorative compass rose in the lower right corner, a few dotted travel lines and a tiny sailing ship. Very soft and low contrast so that text cards placed on top stay readable. No text, no labels, no letters, no numbers, no logo, no watermark, no frame, no border. Aspect ratio 4:3.
```

### Mudrlant detektiv a cestovatel (3 : 4, `generate_image` s předlohou, č. 2632–2633)

#### 2632. `sova-detektiv.jpg` – Mudrlant detektiv – ✅ dodáno

Kam: `icons/hadej/sova-detektiv.webp` a `icons/hadej/sova-detektiv-hlava.webp`, prázdný spis (Mudrlant nad kartičkou na nástěnce) a hlava v medailonu hlavičky Hádej, co jsem. Přiložit: `branding/sova-original.jpg` a `branding/hadej/detektiv.jpg`.

```text
Cartoon character sticker in exactly the same art style as the attached images: thick dark maroon outline, flat bold colors with simple cel shading, warm storybook palette. Subject: the attached owl mascot dressed as a detective exactly like in the attached study scene (same face, same golden feathers, same monocle with chain, same maroon scholar robe, the burgundy-and-cream checkered deerstalker detective hat and the cream detective cape), full body, standing, three-quarter view turned toward the left, holding a big golden magnifying glass up in front of its eye with one wing and a small open notebook in the other wing, curious clever smile. Shown alone: no desk, no furniture, no background scene. Centered, the whole owl fills about 85 % of the image height with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Aspect ratio 3:4.
```

#### 2633. `sova-cestovatel.jpg` – Mudrlant cestovatel – ✅ dodáno

Kam: `icons/hadej/sova-cestovatel.webp` a `icons/hadej/sova-cestovatel-hlava.webp`, hlava v medailonu hlavičky Hádej, kde jsem; celá postava je v záloze (prázdný stav nebo načítání Kde). Přiložit: `branding/sova-original.jpg` a `branding/hadej/cestovatel.jpg`.

```text
Cartoon character sticker in exactly the same art style as the attached images: thick dark maroon outline, flat bold colors with simple cel shading, warm storybook palette. Subject: the attached owl mascot dressed as a traveler exactly like in the attached landscape scene (same face, same golden feathers, same monocle with chain, same maroon scholar robe, same maroon square cap, the big brown leather backpack with a rolled blanket and the brass compass hanging on a strap), full body, standing, three-quarter view turned toward the left, holding an unfolded old paper map in both wings (the map shows only simple abstract shapes and a dotted line, no writing) and peeking over it with a curious happy smile. Shown alone: no landscape, no signpost, no background scene. Centered, the whole owl fills about 85 % of the image height with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Aspect ratio 3:4.
```

### Tlačítka a počítadlo v hlavičce (22. 12. 2026, `generate_image` lite 1K s předlohou, č. 2850–2853)

Přání hráče 22. 12. 2026: hezčí ikonky v hlavičce her (pravidla, počítadlo, Vzdát), ať zapadají do vzhledu. Předlohy stylu: živé
`icons/hadej/lupa.webp`, `zeton-zlato.webp`, `zeton-bronz.webp`, `pecet-cervena.webp`. Cena asi 0,034 $ za obrázek, celkem asi 0,13 $.
Zpracování `python3 scripts/hadej-vzhled-art.py hlavicka` (vyříznutí z tmavého pozadí jako u žetonů), zapojení jen v CSS (blok
„Tlačítka a počítadlo v hlavičce“ v `src/input.css`): pravidla a Vzdát jsou kulaté mosazné knoflíky, Vzdát je vždy jen ikona, potvrzení
Opravdu? je třešňová pilulka s vlajkou (otazník pravidel se při něm schová), počítadlo je mosazný štítek (border-image, řez 68 px)
s lupou v Hádej, co jsem a modrým špendlíkem v Hádej, kde jsem. Ikony Lucide v HTML zůstaly a CSS je schová.

Všechny prompty začínají: `Flat cartoon game UI asset in exactly the same art style as the attached images: thick dark maroon outline around every shape, flat bold colors with simple soft cel shading, warm storybook palette.`

#### 2850. `otaznik.jpg` – otazník tlačítka pravidel – ✅ dodáno

Kam: `icons/hadej/otaznik.webp` (72 px). Předlohy `lupa`, `zeton-zlato`.

```text
Subject: one big chunky question mark symbol made of polished warm gold-brass metal exactly like the frame of the attached magnifying glass, with a thick dark maroon outline, one soft curved highlight and a round separate dot below, standing upright and slightly tilted, friendly and bold, simple shape that stays readable when very small. Centered, filling about 78 % of the image height, even empty space around it. Shown alone. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. The question mark is the only symbol: no other text, no letters, no numbers, no writing, no logo, no watermark. Square image, aspect ratio 1:1.
```

#### 2851. `vlajka.jpg` – bílá vlajka tlačítka Vzdát – ✅ dodáno

Kam: `icons/hadej/vlajka.webp` (72 px). Předlohy `lupa`, `pecet-cervena`.

```text
Subject: one small white surrender flag: a short dark reddish-brown polished wooden stick with a round golden brass knob on top, held diagonally from the lower left to the upper right, and a cream-white cloth flag waving to the right with two gentle soft folds and a slightly frayed end, simple bold shape that stays readable when very small. Centered, filling about 78 % of the image, even empty space around it. Shown alone. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no writing, no symbol on the cloth, no logo, no watermark. Square image, aspect ratio 1:1.
```

#### 2852. `tlacitko-kulate.jpg` – kulatý mosazný knoflík – ✅ dodáno

Kam: `icons/hadej/tlacitko-kulate.webp` (120 px). Předlohy `zeton-zlato`, `zeton-bronz`.

```text
Subject: one round game button seen from directly above: a thick polished warm gold-brass rim exactly like the attached coin token, and inside it a smooth flat deep dark burgundy-brown leather center that is completely empty (no symbol, no letters, no numbers, no picture, no pattern), one soft curved highlight on the upper left of the rim. Centered, filling about 80 % of the image, even empty space around it. Shown alone. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no writing, no logo, no watermark. Square image, aspect ratio 1:1.
```

#### 2853. `stitek-mosazny.jpg` – mosazný štítek počítadla – ✅ dodáno

Kam: `icons/hadej/stitek-mosazny.webp` (300 px). Předloha `zeton-zlato`.

```text
Subject: one horizontal brass name plaque seen straight from the front in the shape of a pill (stadium shape with fully rounded left and right ends), about 2.6 times wider than tall, a thick polished warm gold-brass rim exactly like the attached coin token and a smooth flat light golden cream center that is completely empty (no symbol, no letters, no numbers, no screws, no picture), one soft highlight along the upper rim. The plaque is perfectly symmetric left to right and lies horizontally. Centered, filling about 85 % of the image width, even empty space around it. Shown alone. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no writing, no logo, no watermark. Aspect ratio 16:9.
```

### Návrh CSS a zapojení do hry

Návrh je ověřený na náhledu (statická stránka se stejným HTML jako hry, snímky 390 × 780 a 360 × 640 ve světlém i tmavém režimu, bez posouvání
okna). CSS patří do `src/input.css` hned za oddíl Hádej (přebíjí starší vzhled pořadím a specifičností), pak `npm run -s build:css`.
Papíry, nástěnka, mapa, pečeti, desky a razítka se chytí stávajících tříd bez změny HTML. Změny HTML jsou potřeba jen na třech místech:

- `hadej-ui.js` `headHtml`: kontejner hlavičky dostane třídy `hadej-head hadej-head-co` (nebo `-kde` podle hry) a jako první prvek medailon
  `<span class="hadej-avatar" aria-hidden="true"><img src="icons/hadej/sova-detektiv-hlava.webp" alt="" draggable="false"></span>`
  (u Kde `sova-cestovatel-hlava`). Tlačítko Vzdát má `data-action` končící `-giveup`: na úzkém displeji z něj CSS nechá jen ikonu.
- `hadej-co-ui.js` čipy otázek: `hadej-chip hadej-chip-t1|t2|t3` podle stupně a na konci `<span class="hadej-cost" aria-hidden="true">1|2|4</span>`
  (cenu říct i v `aria-label`). Při výběru otázky přidat `hadej-cost-glow` na žeton a překreslit asi o 200 ms později (bez pohybu hned).
- Skoro správný tip (zkomolené jméno): na `.hadej-lupa` přidat `hadej-lupa-hmm` (Co), špatný tip dál `hadej-shake` na kartě.

Nové obrázky do `sw.js` (precache nebo mezipaměť obrázků): `papir-*`, `pecet-*`, `zeton-*`, `spendlik-*`, `sponka`, `paska`, `obalka-zavrena`,
`korek`, `korek-ram`, `pas-pracovna`, `pas-cesta`, `mapa-podklad`, `razitko-*`, `sova-detektiv`, `sova-*-hlava` (`sova-cestovatel` zatím
v záloze). Písma `fonts/courier-prime-bold-*.woff2` a `fonts/kalam-bold-*.woff2` přes `@font-face` (stáhnou se, až je papír potřeba).

Pohyb (jen při `prefers-reduced-motion: no-preference`, jen transform a opacity, krátký): stopa dopadne na nástěnku (`hadejPaperIn`, 420 ms)
a špendlík, sponka nebo páska zapadne s odskokem (`hadejPinDrop`, 450 ms); nápověda se rozvine shora dolů (`hadejUnroll`, 360 ms), papír
se zavlní (`hadejWave`) a písmo se objeví po rozvinutí (`hadejInk`); pečeť karty poslední odpovědi se přitiskne (`hadejSeal`); razítko
výsledku dopadne s bouchnutím (`hadejSlam`, 500 ms), inkoust se rozpije (`hadejInkSpread`) a desky nebo pohlednice se otřesou (`hadejJolt`);
Mudrlant v medailonu se jednou za 5,5 s rozhlédne (`hadejLook`), detektiv v prázdném spisu se pohupuje (`hadejBob`); zlatá otázka se jednou
za 4,5 s zaleskne (`hadejShine`); žeton při výběru zazáří (`hadejCostPop`, `hadejCostGlow`); skoro správný tip zakývá lupou (`hadejHmm`).

### Zapojení (21. 12. 2026)

CSS je na konci `src/input.css` (blok „Hádej: nový vzhled“), `styles.css` se z něj sestaví. Odchylky od návrhu níž:

- Žeton ceny zůstal ve stávající třídě `.hadej-cena` (ne `.hadej-cost`), záře při výběru je `hadej-cena-glow`. Stávající pravidla štítků
  (`.hadej-chip`, `-kind`, `-zaco`, `-t1` až `-t3`) jsou přepsaná na místě v oddílu Hádej, i v tmavém režimu (kartička, stříbrná a zlatá).
- Hlavička: kontejner má `data-hadej-head` a třídy `hadej-head hadej-head-co|kde`, medailon bere obrázek z `game.headArt`
  (`sova-detektiv-hlava`, `sova-cestovatel-hlava`) v `hadej-co-ui.js` a `hadej-kde-ui.js`.
- Výběr otázky po stupních: kolo se uloží a zvuk zahraje hned, žeton zazáří a překreslení přijde po 200 ms (`ASK_GLOW_MS`), bez pohybu
  hned. Skoro správný tip (`reject: 'near'`) zakývá lupou karty poslední odpovědi.
- Třídy `.hadej-paper-<druh>` pro ruční použití se nezapojily (druh papíru jde jen podle pořadí). Desky výsledku mají větší vnitřní okraj,
  proto fotka připíchnutá na spisu dostala `.hadej-case.hadej-case-photo { margin-top: 1.4rem }` a `.hadej-case .hadej-pinned { margin-top: -2.1rem }`,
  aby dál přečnívala přes horní okraj desek.
- Mezipaměť: 38 obrázků (asi 417 kB) v precache `sw.js`, `sova-cestovatel.webp` (celá postava) zůstává v záloze.
- Kontrola kontrastu v `tests/e2e-ui-audit.test.js` přeskočí text na papíru s `border-image` stejně jako na přechodu (barvu papíru
  nezná, text by porovnala s pozadím stránky).

Snímky ze skutečné aplikace (360 × 640 světlý i tmavý, Co i Kde, rozehraná hra, výsledek, nízký displej s klávesnicí 360 × 560):
bez posouvání okna i do strany, fotka spisu splňuje geometrii z `tests/e2e-hadej.test.js`.

Níž je původní návrh CSS (platná podoba je v `src/input.css`).

```css
/* ===== Hádej: nový vzhled (návrh 21. 12. 2026; obrázky icons/hadej, docs/obrazky/88-hadej-vzhled.md) =====
   Patří do src/input.css hned za oddíl Hádej (pořadí rozhoduje: pravidla tu přebíjí starší vzhled stejné nebo vyšší specifičnosti).
   Stopy (Hádej, co jsem) a nápovědy (Hádej, kde jsem) jsou papíry natažené přes border-image (9 částí) na libovolnou délku textu:
   proměnné --st --sr --sb --sl = řez v px obrázku, --ct --cr --cb --cl = okraj obsahu v px obrázku, --k = CSS px na px obrázku.
   Druh papíru se střídá podle pořadí položky bez změny HTML: stopy se vypisují od nejnovější, proto :nth-last-child (každá stopa
   si papír ponechá), nápovědy chronologicky, proto :nth-child. Papír zůstává světlý i v tmavém režimu (jen se ztlumí) a písmo na něm
   je vždy tmavé. Odpověď nese pečeť podle tónu (ano zelená, ne a špatný tip červená, slovo zlatá). Stopy leží na korkové nástěnce,
   nápovědy na staré mapě. Pohyb jen přes transform (translate, rotate, scale) a opacity, vše v prefers-reduced-motion: no-preference. */

/* Strojopis (telegram) a ruční písmo (deník) z fonts/, stáhnou se, až je papír potřeba */
@font-face { font-family: 'Hadej Stroj'; src: url(fonts/courier-prime-bold-latin.woff2) format('woff2'); font-weight: 700; font-display: swap; unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD; }
@font-face { font-family: 'Hadej Stroj'; src: url(fonts/courier-prime-bold-latin-ext.woff2) format('woff2'); font-weight: 700; font-display: swap; unicode-range: U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+1E00-1E9F, U+2C60-2C7F, U+A720-A7FF; }
@font-face { font-family: 'Hadej Ruka'; src: url(fonts/kalam-bold-latin.woff2) format('woff2'); font-weight: 700; font-display: swap; unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD; }
@font-face { font-family: 'Hadej Ruka'; src: url(fonts/kalam-bold-latin-ext.woff2) format('woff2'); font-weight: 700; font-display: swap; unicode-range: U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+1E00-1E9F, U+2C60-2C7F, U+A720-A7FF; }

/* --- Papír: společný základ --- */
.hadej-paper,
.hadej-clues > .hadej-clue,
.hadej-hints > .hadej-hint:not(.hadej-hint-locked),
.hadej-note[data-hadej-last] {
    position: relative; flex-shrink: 0;
    border-style: solid; border-width: 0; border-radius: 0;
    border-image-slice: var(--st) var(--sr) var(--sb) var(--sl) fill;
    border-image-width: calc(var(--st) * var(--k, 0.24) * var(--ks, 1) * 1px) calc(var(--sr) * var(--k, 0.24) * var(--ks, 1) * 1px) calc(var(--sb) * var(--k, 0.24) * var(--ks, 1) * 1px) calc(var(--sl) * var(--k, 0.24) * var(--ks, 1) * 1px);
    border-image-repeat: stretch;
    padding: calc(var(--ct) * var(--k, 0.24) * var(--ks, 1) * 1px) calc(var(--cr) * var(--k, 0.24) * var(--ks, 1) * 1px) calc(var(--cb) * var(--k, 0.24) * var(--ks, 1) * 1px) calc(var(--cl) * var(--k, 0.24) * var(--ks, 1) * 1px);
    min-height: calc((var(--st) + var(--sb)) * var(--k, 0.24) * var(--ks, 1) * 1px);
    background: none; box-shadow: none;
    rotate: var(--tilt, 0deg);
    filter: drop-shadow(0 1.5px 1.5px rgb(60 30 10 / 0.3));
}
/* Ozdoba papíru (špendlík, sponka, páska podle druhu níž) v ::after; ::before zůstává pro záři a zalepenou obálku */
.hadej-paper::after, .hadej-clues > .hadej-clue::after, .hadej-hints > .hadej-hint::after, .hadej-note[data-hadej-last]::after {
    position: absolute; z-index: 2; pointer-events: none; background: center / contain no-repeat;
}

/* --- Druhy papíru (třída hadej-paper-<druh> pro ruční použití, jinak podle pořadí v seznamu) ---
   Stopy (od nejstarší): pergamen, kartotéka, telegram, deník, výstřižek, svitek; špatný tip vždy lísteček s přeškrtnutým jménem.
   Nápovědy: letenka, štítek, kus mapy, jízdenka, letecká obálka, zápisník. Karta poslední odpovědi: svitek (co), telegram (kde). */
.hadej-paper-pergamen, .hadej-clues > .hadej-clue:nth-last-child(6n+1) { border-image-source: url(icons/hadej/papir-pergamen.webp); --st: 40; --sr: 40; --sb: 40; --sl: 40; --ct: 52; --cr: 34; --cb: 30; --cl: 34; --k: 0.28; --tilt: -0.7deg; }
.hadej-paper-kartoteka, .hadej-clues > .hadej-clue:nth-last-child(6n+2) { border-image-source: url(icons/hadej/papir-kartoteka.webp); --st: 76; --sr: 26; --sb: 26; --sl: 26; --ct: 70; --cr: 120; --cb: 22; --cl: 30; --k: 0.22; --tilt: 0.5deg; }
.hadej-paper-telegram, .hadej-clues > .hadej-clue:nth-last-child(6n+3) { border-image-source: url(icons/hadej/papir-telegram.webp); --st: 48; --sr: 48; --sb: 48; --sl: 48; --ct: 44; --cr: 44; --cb: 40; --cl: 44; --k: 0.24; --tilt: -0.4deg; }
.hadej-paper-denik, .hadej-clues > .hadej-clue:nth-last-child(6n+4) { border-image-source: url(icons/hadej/papir-denik.webp); --st: 40; --sr: 124; --sb: 50; --sl: 90; --ct: 30; --cr: 128; --cb: 40; --cl: 82; --k: 0.2; --tilt: 0.6deg; }
.hadej-paper-vystrizek, .hadej-clues > .hadej-clue:nth-last-child(6n+5) { border-image-source: url(icons/hadej/papir-vystrizek.webp); --st: 36; --sr: 36; --sb: 36; --sl: 36; --ct: 56; --cr: 34; --cb: 34; --cl: 34; --k: 0.26; --tilt: -0.5deg; }
.hadej-paper-svitek, .hadej-clues > .hadej-clue:nth-last-child(6n) { border-image-source: url(icons/hadej/papir-svitek.webp); --st: 74; --sr: 84; --sb: 74; --sl: 84; --ct: 56; --cr: 92; --cb: 56; --cl: 92; --k: 0.21; --tilt: 0.3deg; }
.hadej-paper-listek, .hadej-clues > .hadej-clue.hadej-tone-miss { border-image-source: url(icons/hadej/papir-listek.webp); --st: 104; --sr: 24; --sb: 24; --sl: 132; --ct: 86; --cr: 28; --cb: 22; --cl: 50; --k: 0.26; --tilt: -0.8deg; }
.hadej-paper-letenka, .hadej-hints > .hadej-hint:not(.hadej-hint-locked):nth-child(6n+1) { border-image-source: url(icons/hadej/papir-letenka.webp); --st: 44; --sr: 186; --sb: 24; --sl: 24; --ct: 48; --cr: 190; --cb: 22; --cl: 30; --k: 0.22; --tilt: -0.4deg; }
.hadej-paper-stitek, .hadej-hints > .hadej-hint:not(.hadej-hint-locked):nth-child(6n+2) { border-image-source: url(icons/hadej/papir-stitek.webp); --st: 24; --sr: 24; --sb: 24; --sl: 206; --ct: 24; --cr: 28; --cb: 22; --cl: 200; --k: 0.24; --tilt: 0.5deg; }
.hadej-paper-mapa, .hadej-hints > .hadej-hint:not(.hadej-hint-locked):nth-child(6n+3) { border-image-source: url(icons/hadej/papir-mapa.webp); --st: 60; --sr: 120; --sb: 70; --sl: 120; --ct: 60; --cr: 40; --cb: 44; --cl: 40; --k: 0.25; --tilt: -0.6deg; }
.hadej-paper-jizdenka, .hadej-hints > .hadej-hint:not(.hadej-hint-locked):nth-child(6n+4) { border-image-source: url(icons/hadej/papir-jizdenka.webp); --st: 80; --sr: 84; --sb: 80; --sl: 84; --ct: 50; --cr: 90; --cb: 50; --cl: 90; --k: 0.21; --tilt: 0.4deg; }
.hadej-paper-obalka, .hadej-hints > .hadej-hint:not(.hadej-hint-locked):nth-child(6n+5) { border-image-source: url(icons/hadej/papir-obalka.webp); --st: 26; --sr: 26; --sb: 26; --sl: 26; --ct: 34; --cr: 40; --cb: 34; --cl: 40; --k: 0.24; --tilt: -0.3deg; }
.hadej-paper-zapisnik, .hadej-hints > .hadej-hint:not(.hadej-hint-locked):nth-child(6n) { border-image-source: url(icons/hadej/papir-zapisnik.webp); --st: 96; --sr: 104; --sb: 96; --sl: 150; --ct: 26; --cr: 110; --cb: 26; --cl: 40; --k: 0.23; --tilt: 0.6deg; }
/* Ozdoby podle druhu */
.hadej-clues > .hadej-clue:nth-last-child(6n+1)::after, .hadej-paper-pergamen::after { content: ''; top: -0.6rem; left: calc(50% - 0.35rem); width: 1.05rem; height: 1.35rem; transform-origin: 25% 95%; background-image: url(icons/hadej/spendlik-cerveny.webp); }
.hadej-clues > .hadej-clue:nth-last-child(6n+5)::after, .hadej-paper-vystrizek::after { content: ''; top: -0.6rem; left: calc(50% - 0.35rem); width: 1.05rem; height: 1.35rem; transform-origin: 25% 95%; background-image: url(icons/hadej/spendlik-zluty.webp); }
.hadej-hints > .hadej-hint:not(.hadej-hint-locked):nth-child(6n+3)::after, .hadej-paper-mapa::after { content: ''; top: -0.6rem; left: calc(50% - 0.35rem); width: 1.05rem; height: 1.35rem; transform-origin: 25% 95%; background-image: url(icons/hadej/spendlik-modry.webp); }
.hadej-clues > .hadej-clue:nth-last-child(6n+2)::after, .hadej-hints > .hadej-hint:not(.hadej-hint-locked):nth-child(6n)::after, .hadej-paper-kartoteka::after, .hadej-paper-zapisnik::after { content: ''; top: -0.55rem; left: auto; right: 0.9rem; width: 0.62rem; height: 1.6rem; rotate: 8deg; transform-origin: 50% 0; background-image: url(icons/hadej/sponka.webp); }
.hadej-clues > .hadej-clue:nth-last-child(6n+3)::after, .hadej-hints > .hadej-hint:not(.hadej-hint-locked):nth-child(6n+4)::after, .hadej-paper-telegram::after, .hadej-paper-jizdenka::after { content: ''; top: -0.32rem; left: calc(50% - 1.3rem); width: 2.6rem; height: 0.78rem; rotate: -3deg; opacity: 0.92; background-image: url(icons/hadej/paska.webp); }
.hadej-clues > .hadej-clue.hadej-tone-miss::after, .hadej-paper-listek::after { content: none; }
/* Písmo na papíru: vždy tmavé, i v tmavém režimu (papír zůstává světlý) */
.hadej-clues > .hadej-clue small { font-size: 11.5px; font-weight: 700; color: #6b4f3a; }
.hadej-clues > .hadej-clue b { font-size: 14px; color: #2b1a10; }
.hadej-clues > .hadej-clue:nth-last-child(6n+3):not(.hadej-tone-miss) b { font-family: 'Hadej Stroj', 'Courier New', monospace; font-size: 14px; letter-spacing: 0.01em; text-transform: uppercase; }
.hadej-clues > .hadej-clue:nth-last-child(6n+4):not(.hadej-tone-miss) b { font-family: 'Hadej Ruka', 'Segoe Print', cursive; font-size: 16px; line-height: 1.15; color: #1e2b55; }
.hadej-clues > .hadej-clue.hadej-tone-miss b { text-decoration: line-through; text-decoration-color: rgb(190 18 60 / 0.75); text-decoration-thickness: 2px; }
.hadej-hints > .hadej-hint:not(.hadej-hint-locked) { font-size: 13.5px; font-weight: 700; line-height: 1.3; color: #3b2a1e; }
/* Pečeť s ikonou tónu u stopy (ikona Lucide uvnitř, barva vosku podle tónu) */
.hadej-clues > .hadej-clue .hadej-clue-icon, .hadej-paper .hadej-clue-icon { width: 1.75rem; height: 1.75rem; margin: -0.15rem 0 -0.15rem -0.15rem; padding: 0.44rem; background: url(icons/hadej/pecet-zelena.webp) center / contain no-repeat; color: #fff8e6; stroke-width: 3.5; filter: drop-shadow(0 1px 1px rgb(60 30 10 / 0.35)); }
.hadej-clues > .hadej-tone-no .hadej-clue-icon, .hadej-clues > .hadej-tone-miss .hadej-clue-icon { background-image: url(icons/hadej/pecet-cervena.webp); color: #fff8e6; }
.hadej-clues > .hadej-tone-word .hadej-clue-icon { background-image: url(icons/hadej/pecet-zlata.webp); color: #5b3208; }
.hadej-clues > .hadej-clue { align-items: center; gap: 0.45rem; }
/* Číslo nápovědy na modré pečeti */
.hadej-hints > .hadej-hint .hadej-hint-no, .hadej-paper .hadej-hint-no { width: 1.7rem; height: 1.7rem; margin: -0.2rem 0 -0.2rem -0.1rem; border-radius: 0; background: url(icons/hadej/pecet-modra.webp) center / contain no-repeat; box-shadow: none; font-size: 12.5px; color: #fff8e6; text-shadow: 0 1px 0 rgb(10 40 60 / 0.6); filter: drop-shadow(0 1px 1px rgb(60 30 10 / 0.35)); }
.hadej-hints > .hadej-hint { align-items: center; gap: 0.5rem; }
/* Zamčená nápověda: zalepená obálka místo zámku */
.hadej-hints > .hadej-hint-locked { gap: 0.5rem; border-radius: 0.6rem; border: 1.5px dashed rgb(150 110 70 / 0.6); background: rgb(255 250 238 / 0.82); color: #5c4330; }
.hadej-hints > .hadej-hint-locked svg { display: none; }
.hadej-hints > .hadej-hint-locked::before { content: ''; flex: none; width: 1.75rem; height: 1.2rem; background: url(icons/hadej/obalka-zavrena.webp) center / contain no-repeat; }

/* Nízký displej: papíry na nástěnce a mapě o něco menší, ať je vidět víc stop */
@media (max-height: 770px) { .hadej-clues, .hadej-hints { --ks: 0.86; gap: 0.4rem; } }
.fit-short .hadej-clues, .fit-short .hadej-hints { --ks: 0.86; gap: 0.4rem; }

/* --- Karta poslední odpovědi: svitek (co) a telegram (kde), pečeť tónu vpravo dole --- */
.hadej-note[data-hadej-last] { border-image-source: url(icons/hadej/papir-svitek.webp); --st: 74; --sr: 84; --sb: 74; --sl: 84; --ct: 56; --cr: 92; --cb: 56; --cl: 92; --k: 0.26; }
[data-hadej-game="hadej-kde"] .hadej-note[data-hadej-last] { border-image-source: url(icons/hadej/papir-telegram.webp); --st: 48; --sr: 48; --sb: 48; --sl: 48; --ct: 40; --cr: 44; --cb: 38; --cl: 48; --k: 0.26; }
@media (max-height: 770px) { .hadej-note[data-hadej-last] { --k: 0.22; } [data-hadej-game="hadej-kde"] .hadej-note[data-hadej-last] { --k: 0.24; } }
/* Otevřená klávesnice (do 620 px výšky): karta i papíry ještě menší, ať zůstane místo pro nápovědy a stopy */
@media (max-height: 620px) {
    .hadej-note[data-hadej-last] { --k: 0.19; }
    [data-hadej-game="hadej-kde"] .hadej-note[data-hadej-last] { --k: 0.2; }
    .hadej-clues, .hadej-hints { --ks: 0.78; }
    .hadej-head { padding-top: 0.15rem; padding-bottom: 0.15rem; }
}
.hadej-note[data-hadej-last] p { color: #6b4f3a; }
.hadej-note[data-hadej-last] p + p, .hadej-note[data-hadej-last] p:only-child { color: #2b1a10; }
.hadej-note[data-hadej-last] p + p + p { color: #6b4f3a; }
.hadej-note[data-hadej-last].hadej-tone-yes p + p { color: #065f46; }
[data-hadej-game="hadej-co"] .hadej-note[data-hadej-last].hadej-tone-miss p + p, [data-hadej-game="hadej-co"] .hadej-note[data-hadej-last].hadej-tone-no p + p { color: #9f1239; }
.hadej-note[data-hadej-last].hadej-tone-yes::after, .hadej-note[data-hadej-last].hadej-tone-no::after, .hadej-note[data-hadej-last].hadej-tone-miss::after, .hadej-note[data-hadej-last].hadej-tone-word::after {
    content: ''; right: 1.15rem; bottom: 0.2rem; width: 1.85rem; height: 1.85rem; rotate: -8deg; background-image: url(icons/hadej/pecet-zelena.webp);
}
.hadej-note[data-hadej-last].hadej-tone-no::after, .hadej-note[data-hadej-last].hadej-tone-miss::after { background-image: url(icons/hadej/pecet-cervena.webp); }
.hadej-note[data-hadej-last].hadej-tone-word::after { background-image: url(icons/hadej/pecet-zlata.webp); }
[data-hadej-game="hadej-kde"] .hadej-note[data-hadej-last].hadej-tone-miss::after { content: none; }

/* --- Korková nástěnka se stopami (co) --- */
.hadej-clues { border: 0.55rem solid transparent; border-image: url(icons/hadej/korek-ram.webp) 22 / 0.55rem stretch; border-radius: 0.4rem; padding: 0.75rem 0.55rem 0.55rem; gap: 0.5rem;
    background: url(icons/hadej/korek.webp) 0 0 / 10rem repeat local, #c8955f; background-clip: padding-box; background-origin: padding-box;
    box-shadow: inset 0 2px 6px rgb(60 30 10 / 0.45); }
/* Prázdný spis: Mudrlant detektiv a připíchnutá kartička */
.hadej-clues.hadej-clues-empty { flex-direction: column; justify-content: center; gap: 0.35rem; padding: 0.6rem; }
.hadej-clues.hadej-clues-empty::before { content: ''; flex: 0 1 7rem; min-height: 3.25rem; width: 100%; background: url(icons/hadej/sova-detektiv.webp) center bottom / contain no-repeat; filter: drop-shadow(0 3px 3px rgb(60 30 10 / 0.45)); }
.hadej-clues.hadej-clues-empty > p { flex: none; max-width: 15.5rem; border-image-source: url(icons/hadej/papir-kartoteka.webp); --st: 76; --sr: 26; --sb: 26; --sl: 26; --ct: 74; --cr: 34; --cb: 26; --cl: 34; --k: 0.22; --tilt: -1.2deg;
    position: relative; border-style: solid; border-width: 0;
    border-image-slice: var(--st) var(--sr) var(--sb) var(--sl) fill;
    border-image-width: calc(var(--st) * var(--k) * 1px) calc(var(--sr) * var(--k) * 1px) calc(var(--sb) * var(--k) * 1px) calc(var(--sl) * var(--k) * 1px);
    padding: calc(var(--ct) * var(--k) * 1px) calc(var(--cr) * var(--k) * 1px) calc(var(--cb) * var(--k) * 1px) calc(var(--cl) * var(--k) * 1px);
    rotate: var(--tilt); filter: drop-shadow(0 2px 2px rgb(60 30 10 / 0.4));
    font-family: 'Hadej Ruka', 'Segoe Print', cursive; font-size: 14.5px; font-weight: 700; line-height: 1.2; color: #3b2a1e; }
.hadej-clues.hadej-clues-empty > p::after { content: ''; position: absolute; top: -0.6rem; left: calc(50% - 0.35rem); width: 1.05rem; height: 1.35rem; background: url(icons/hadej/spendlik-cerveny.webp) center / contain no-repeat; }
@media (max-height: 640px) { .hadej-clues.hadej-clues-empty::before { flex-basis: 4.5rem; } }

/* --- Nápovědy na staré mapě (kde) --- */
.hadej-hints { gap: 0.6rem; padding: 0.75rem 0.55rem 0.55rem;
    background: linear-gradient(rgb(247 246 243 / 0.45), rgb(247 246 243 / 0.45)), url(icons/hadej/mapa-podklad.webp) center / cover no-repeat, #e9d6a8;
    box-shadow: inset 0 0 0 1.5px rgb(150 110 70 / 0.55), inset 0 2px 8px rgb(60 30 10 / 0.3); }

/* --- Hlavička hry: pruh pracovny (co) nebo cestovatelského stolu (kde), Mudrlant v medailonu ---
   Do kontejneru z hadej-ui.js headHtml přidat třídy hadej-head a hadej-head-co | hadej-head-kde a jako první prvek medailon:
   <span class="hadej-avatar" aria-hidden="true"><img src="icons/hadej/sova-detektiv-hlava.webp" alt="" draggable="false"></span> */
.hadej-head { position: relative; border-radius: 1rem; padding: 0.3rem 0.4rem 0.3rem 0.3rem;
    background: linear-gradient(90deg, rgb(247 246 243 / 0.96) 0%, rgb(247 246 243 / 0.9) 42%, rgb(247 246 243 / 0.25) 100%), url(icons/hadej/pas-pracovna.webp) 70% 45% / cover no-repeat;
    box-shadow: 0 0 0 1px rgb(201 198 192 / 0.8), inset 0 -2px 0 rgb(185 119 27 / 0.25); }
.hadej-head-kde { background-image: linear-gradient(90deg, rgb(247 246 243 / 0.96) 0%, rgb(247 246 243 / 0.9) 42%, rgb(247 246 243 / 0.25) 100%), url(icons/hadej/pas-cesta.webp); }
.hadej-head button:not(.bg-rose-600) { background-color: rgb(255 255 255 / 0.88); }
.hadej-head [data-hadej-tag] { text-wrap: balance; }
.hadej-avatar { position: relative; display: block; flex: none; width: 2.6rem; height: 2.6rem; overflow: hidden; border-radius: 999px; background: radial-gradient(circle at 50% 35%, #fff7df, #efd08c); box-shadow: 0 0 0 2px #b9771b, 0 2px 4px rgb(60 30 10 / 0.35); }
/* Úzký displej: menší medailon a Vzdát jen jako ikona (popis zůstává v aria-label), ať se název vejde na jeden řádek */
@media (max-width: 380px) {
    .hadej-avatar { width: 2.25rem; height: 2.25rem; }
    .hadej-head [data-hadej-tag] { font-size: 12px; }
    .hadej-head [data-action$="-giveup"]:not(.bg-rose-600) { width: 2.25rem; justify-content: center; gap: 0; padding: 0; font-size: 0; }
}
.hadej-avatar img { display: block; width: 100%; height: 100%; object-fit: cover; object-position: 50% 15%; transform-origin: 50% 95%; }

/* --- Otázky ve třech stupních s cenou (1, 2 a 4 body): kartička, stříbrná a zlatá, cena na žetonu ---
   <button class="hadej-chip hadej-chip-t1">Otázka<span class="hadej-cost" aria-hidden="true">1</span></button> (t2 = 2 body, t3 = 4 body) */
.hadej-chip.hadej-chip-t1, .hadej-chip.hadej-chip-t2, .hadej-chip.hadej-chip-t3 { position: relative; gap: 0.4rem; min-height: 2.35rem; border-radius: 0.6rem; padding: 0 0.3rem 0 0.7rem; font-weight: 800; }
.hadej-chip.hadej-chip-t1 { background: linear-gradient(180deg, #fffdf6, #f6e9cc); color: #5b3a1a; box-shadow: 0 0 0 1.5px #d8b67a, 0 2.5px 0 #c39a55; }
.hadej-chip.hadej-chip-t2 { background: linear-gradient(180deg, #f5f8fc, #d9e4f0); color: #23364b; box-shadow: 0 0 0 1.5px #a9bdd2, 0 2.5px 0 #7f97b0; }
.hadej-chip.hadej-chip-t3 { overflow: hidden; background: linear-gradient(180deg, #fff4c8, #f1c55a); color: #4a2a08; font-weight: 900; box-shadow: 0 0 0 1.5px #c48f22, 0 2.5px 0 #94571a; }
@media (max-height: 770px) { .hadej-chip.hadej-chip-t1, .hadej-chip.hadej-chip-t2, .hadej-chip.hadej-chip-t3 { min-height: 2.15rem; } }
.hadej-chip.hadej-chip-t1:active, .hadej-chip.hadej-chip-t2:active, .hadej-chip.hadej-chip-t3:active { transform: translateY(2px); box-shadow: 0 0 0 1.5px rgb(150 110 70 / 0.6); }
.hadej-cost { position: relative; isolation: isolate; display: inline-flex; flex: none; width: 1.5rem; height: 1.5rem; align-items: center; justify-content: center; background: url(icons/hadej/zeton-bronz.webp) center / contain no-repeat; font-size: 12px; font-weight: 900; line-height: 1; color: #fff8ec; text-shadow: 0 1px 0 rgb(90 40 10 / 0.7); font-variant-numeric: tabular-nums; }
.hadej-chip-t2 .hadej-cost { background-image: url(icons/hadej/zeton-stribro.webp); color: #24344a; text-shadow: 0 1px 0 rgb(255 255 255 / 0.7); }
.hadej-chip-t3 .hadej-cost { background-image: url(icons/hadej/zeton-zlato.webp); color: #5b3208; text-shadow: 0 1px 0 rgb(255 240 190 / 0.8); }
.hadej-cost::after { content: ''; position: absolute; inset: -0.65rem; z-index: -1; border-radius: 999px; background: radial-gradient(closest-side, rgb(255 246 190), rgb(255 214 90 / 0.85) 45%, rgb(255 190 40 / 0)); opacity: 0; pointer-events: none; }
/* Lesk zlaté otázky (smyčka, jen při no-preference níž) */
.hadej-chip.hadej-chip-t3::before { content: ''; position: absolute; top: 0; bottom: 0; left: 0; width: 35%; background: linear-gradient(100deg, rgb(255 255 255 / 0), rgb(255 255 255 / 0.6), rgb(255 255 255 / 0)); translate: -150% 0; pointer-events: none; }

/* --- Výsledek: desky spisu s razítkem --- */
.hadej-case { margin-top: 0.25rem; border-style: solid; border-width: 0; border-radius: 0; border-image: url(icons/hadej/papir-desky.webp) 70 140 100 240 fill / 28px 56px 40px 96px stretch;
    padding: 24px 12px 16px; min-height: 68px; background: none; box-shadow: none; filter: drop-shadow(0 4px 5px rgb(60 30 10 / 0.35)); }
.hadej-case::before { content: none; }
.hadej-case .hadej-stamp { right: 2.6rem; bottom: -0.35rem; }
.hadej-stamp.hadej-stamp-ok, .hadej-stamp.hadej-stamp-no { border-style: solid; border-width: 0; border-radius: 0; border-image: url(icons/hadej/razitko-zelene.webp) 46 / 0.6rem stretch;
    padding: 0.34rem 0.8rem 0.3rem; background: none; box-shadow: none; font-size: 14px; letter-spacing: 0.14em; opacity: 0.92;
    -webkit-mask: url(icons/hadej/razitko-zrno.webp) 0 0 / 4rem repeat; mask: url(icons/hadej/razitko-zrno.webp) 0 0 / 4rem repeat; }
.hadej-stamp.hadej-stamp-no { border-image-source: url(icons/hadej/razitko-cervene.webp); }
.hadej-stamp.hadej-stamp-card { border-image-width: 0.45rem; padding: 0.24rem 0.55rem 0.2rem; font-size: 11.5px; }
@media (max-height: 770px) { .hadej-stamp.hadej-stamp-card { font-size: 10px; } }

/* --- Tmavý režim: papír a kartičky zůstanou světlé, jen se ztlumí; korek a mapa ztmavnou --- */
@media (prefers-color-scheme: dark) {
    .hadej-paper, .hadej-clues > .hadej-clue, .hadej-hints > .hadej-hint:not(.hadej-hint-locked), .hadej-note[data-hadej-last], .hadej-clues.hadej-clues-empty > p { filter: brightness(0.86) saturate(0.95) drop-shadow(0 2px 2px rgb(0 0 0 / 0.55)); }
    .hadej-case { filter: brightness(0.88) drop-shadow(0 4px 5px rgb(0 0 0 / 0.5)); }
    .hadej-clues { background: linear-gradient(rgb(20 14 8 / 0.32), rgb(20 14 8 / 0.32)) 0 0 / 100% 100% local, url(icons/hadej/korek.webp) 0 0 / 10rem repeat local, #8a6440; background-clip: padding-box; background-origin: padding-box; box-shadow: inset 0 2px 8px rgb(0 0 0 / 0.6); }
    .hadej-hints { background: linear-gradient(rgb(33 35 38 / 0.5), rgb(33 35 38 / 0.5)), url(icons/hadej/mapa-podklad.webp) center / cover no-repeat, #3b3326; box-shadow: inset 0 0 0 1.5px rgb(120 90 60 / 0.6), inset 0 2px 8px rgb(0 0 0 / 0.5); }
    .hadej-hints > .hadej-hint-locked { background: rgb(45 48 52 / 0.85); border-color: rgb(201 160 110 / 0.55); color: #d9cbb5; }
    .hadej-head { background-image: linear-gradient(90deg, rgb(33 35 38 / 0.96) 0%, rgb(33 35 38 / 0.88) 42%, rgb(33 35 38 / 0.3) 100%), url(icons/hadej/pas-pracovna.webp); box-shadow: 0 0 0 1px #41454a, inset 0 -2px 0 rgb(232 174 56 / 0.25); }
    .hadej-head-kde { background-image: linear-gradient(90deg, rgb(33 35 38 / 0.96) 0%, rgb(33 35 38 / 0.88) 42%, rgb(33 35 38 / 0.3) 100%), url(icons/hadej/pas-cesta.webp); }
    .hadej-head button:not(.bg-rose-600) { background-color: rgb(45 48 52 / 0.9); }
    .hadej-avatar { box-shadow: 0 0 0 2px #94571a, 0 2px 4px rgb(0 0 0 / 0.5); }
    .hadej-chip.hadej-chip-t1 { background: linear-gradient(180deg, #f1e6cd, #dcc9a2); color: #4a2f14; box-shadow: 0 0 0 1.5px #a98650, 0 2.5px 0 #6e5330; }
    .hadej-chip.hadej-chip-t2 { background: linear-gradient(180deg, #dfe7f0, #b9c9da); color: #1c2c3e; box-shadow: 0 0 0 1.5px #7f97b0, 0 2.5px 0 #4e637a; }
    .hadej-chip.hadej-chip-t3 { background: linear-gradient(180deg, #f6dc8c, #d9a63c); color: #3e2306; box-shadow: 0 0 0 1.5px #a5741a, 0 2.5px 0 #673b1a; }
}

/* --- Pohyb (vše jen při prefers-reduced-motion: no-preference) ---
   Papír stopy dopadne na nástěnku a špendlík (sponka, páska) zapadne s odskokem; nápověda se rozvine shora dolů a papír se zavlní,
   písmo se objeví po rozvinutí; razítko výsledku dopadne s bouchnutím, inkoust se rozpije a spis se otřese; Mudrlant v medailonu
   se jednou za pár sekund rozhlédne; zlatá otázka se občas zaleskne; žeton při výběru zazáří (třída hadej-cost-glow nebo :active);
   pečeť poslední odpovědi se přitiskne; skoro správný tip: lupa se zakývá (hadej-lupa-hmm), špatný tip zatřese kartou (hadej-shake). */
@media (prefers-reduced-motion: no-preference) {
    .hadej-clues > .hadej-clue.hadej-clue-in, .hadej-paper.hadej-paper-in { animation: hadejPaperIn 0.42s cubic-bezier(0.2, 1.25, 0.4, 1) both; }
    .hadej-clues > .hadej-clue.hadej-clue-in::before, .hadej-hints > .hadej-hint.hadej-hint-in::before { content: none; }
    .hadej-clues > .hadej-clue.hadej-clue-in::after, .hadej-paper.hadej-paper-in::after { animation: hadejPinDrop 0.45s ease-out 0.28s both; }
    .hadej-hints > .hadej-hint.hadej-hint-in, .hadej-paper.hadej-unroll { transform-origin: 50% 0; animation: hadejUnroll 0.36s cubic-bezier(0.25, 1.2, 0.4, 1) both, hadejWave 0.36s ease-in-out 0.22s; }
    .hadej-hints > .hadej-hint.hadej-hint-in > *, .hadej-paper.hadej-unroll > * { animation: hadejInk 0.3s ease-out 0.2s both; }
    .hadej-hints > .hadej-hint.hadej-hint-in::after, .hadej-paper.hadej-unroll::after { animation: hadejPinDrop 0.45s ease-out 0.3s both; }
    .hadej-note[data-hadej-last].hadej-flip::after { animation: hadejSeal 0.42s cubic-bezier(0.3, 1.4, 0.5, 1) 0.2s both; }
    .hadej-stamp.hadej-stamp-in { animation: hadejSlam 0.5s linear 0.3s both; }
    .hadej-stamp.hadej-stamp-in::after { content: ''; position: absolute; inset: 0; background: currentColor; opacity: 0; animation: hadejInkSpread 0.55s ease-out 0.57s both; }
    .hadej-case:has(.hadej-stamp-in) { animation: hadejJolt 0.32s ease-out 0.57s; }
    .hadej-postcard.hadej-postcard-in:has(.hadej-stamp-in) { animation: hadejPostcard 0.55s cubic-bezier(0.2, 1.3, 0.4, 1) both, hadejJolt 0.32s ease-out 0.57s; }
    .hadej-avatar img { animation: hadejLook 5.5s ease-in-out 1.5s infinite; }
    .hadej-clues.hadej-clues-empty::before { animation: hadejBob 4s ease-in-out infinite; }
    .hadej-chip.hadej-chip-t3::before { animation: hadejShine 4.5s ease-in-out 1s infinite; }
    .hadej-chip:active .hadej-cost, .hadej-cost.hadej-cost-glow { animation: hadejCostPop 0.4s cubic-bezier(0.3, 1.6, 0.5, 1); }
    .hadej-chip:active .hadej-cost::after, .hadej-cost.hadej-cost-glow::after { animation: hadejCostGlow 0.5s ease-out; }
    .hadej-lupa.hadej-lupa-hmm { animation: hadejHmm 0.56s ease-in-out; }
}
@keyframes hadejPaperIn { 0% { opacity: 0; translate: 0 -0.9rem; scale: 1.08; rotate: calc(var(--tilt, 0deg) - 5deg); } 60% { opacity: 1; translate: 0 0.08rem; scale: 0.99; } 100% { opacity: 1; translate: 0 0; scale: 1; rotate: var(--tilt, 0deg); } }
@keyframes hadejPinDrop { 0% { opacity: 0; translate: 0.35rem -0.85rem; scale: 1.35; } 55% { opacity: 1; translate: 0 0.06rem; scale: 0.94; } 78% { translate: 0 -0.1rem; scale: 1.03; } 100% { opacity: 1; translate: 0 0; scale: 1; } }
@keyframes hadejUnroll { 0% { opacity: 0; scale: 1 0.08; } 30% { opacity: 1; } 75% { scale: 1 1.04; } 100% { opacity: 1; scale: 1 1; } }
@keyframes hadejWave { 0%, 100% { transform: none; } 25% { transform: skewX(1.6deg); } 55% { transform: skewX(-1.1deg); } 80% { transform: skewX(0.4deg); } }
@keyframes hadejInk { from { opacity: 0; } to { opacity: 1; } }
@keyframes hadejSeal { 0% { opacity: 0; scale: 1.9; } 60% { opacity: 1; scale: 0.9; } 100% { opacity: 1; scale: 1; } }
@keyframes hadejSlam { 0% { opacity: 0; scale: 2.6; translate: 0.5rem -0.9rem; animation-timing-function: cubic-bezier(0.55, 0, 0.9, 0.45); } 55% { opacity: 1; scale: 0.9; translate: 0 0; animation-timing-function: ease-out; } 78% { scale: 1.05; } 100% { opacity: 0.92; scale: 1; translate: 0 0; } }
@keyframes hadejInkSpread { 0% { opacity: 0.4; scale: 0.85; } 100% { opacity: 0; scale: 1.08; } }
@keyframes hadejJolt { 0%, 100% { translate: 0 0; } 20% { translate: 0 0.2rem; } 45% { translate: -0.12rem -0.06rem; } 70% { translate: 0.08rem 0.04rem; } }
@keyframes hadejLook { 0%, 60%, 100% { rotate: 0deg; translate: 0 0; } 68%, 77% { rotate: -9deg; translate: -0.1rem 0; } 86%, 93% { rotate: 8deg; translate: 0.1rem 0; } }
@keyframes hadejBob { 0%, 100% { translate: 0 0; } 50% { translate: 0 -0.22rem; } }
@keyframes hadejShine { 0% { translate: -150% 0; } 16%, 100% { translate: 330% 0; } }
@keyframes hadejCostPop { 0%, 100% { scale: 1; } 40% { scale: 1.32; } }
@keyframes hadejCostGlow { 0% { opacity: 0.95; scale: 0.5; } 100% { opacity: 0; scale: 1.7; } }
@keyframes hadejHmm { 0%, 100% { rotate: 0deg; scale: 1; } 25% { rotate: -20deg; scale: 1.12; } 55% { rotate: 14deg; scale: 1.12; } 80% { rotate: -6deg; scale: 1; } }
```
