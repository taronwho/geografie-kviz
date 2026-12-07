## 14. Zlatá otázka (č. 206–211)

Obrázky k pěti novým módům ze zadání `docs/NOVE-MODY.md` (oddíly 14–20). Funkce fungují i bez nich: do dodání hra ukazuje existující obrázek přes konstantu `ART` na začátku modulu (s komentářem `// č. NNN`) a místo textur kreslí CSS přechody. Po dodání stačí konstantu vyměnit.

**Textury** (č. 210, 231, 232 a 233) nejsou samolepky: nemají obrys ani krémový okraj a pozadí se u nich nevyřezává. Bezešvé dlaždice (všechny kromě arény) zkontrolujte tak, že obrázek položíte 2 × 2 vedle sebe: švy nesmějí být vidět (drobné švy dorovnám). Na konci jejich promptů je kromě `--ar` i `--tile`, parametr Midjourney pro bezešvou dlaždici; jinde ho smažte.

#### 206. `zlata-otazka.png` – Sova s lupou nad zlatým otazníkem – ✅ dodáno, zapojeno

Kam: bublina s pravidly u první zlaté otázky v životě a tip ke Zlaté otázce. Do dodání `sova-tip`. Přiložit: `branding/sova-original.jpg` (postava)

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl mascot as the character: keep its face, monocle with chain, white eyebrows and whiskers, golden-brown feathers and wine-red academic robe with cap exactly as they are; change only the pose and props described here. The wine-red color must appear only on the robe and cap: all props must be in other colors (no red, pink or wine-colored props). Subject: The owl mascot leaning forward with wide amazed eyes, examining through a big brass magnifying glass a large shiny golden question mark that floats in front of it and glows softly, small golden sparkles and glints around the question mark, a delighted expression of discovery. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

#### 207. `zlaty-stripek.png` – Zlatý střípek – ✅ dodáno, zapojeno

Kam: střípek, který po správné odpovědi na zlatou otázku přiletí do počítadla, a počítadlo střípků v Mém postupu. Musí být čitelný i jako malá ikona 24–32 px. Do dodání `odznak-hvezdy`. Přiložit: `branding/sova-original.jpg` (vzor stylu)

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it, readable even as a tiny 24 px icon (one simple bold shape, no tiny details). Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl image only as a style reference (line weight, colors, shading); do not draw the owl and do not copy any existing cartoon or game artwork. Subject: A single golden shard: a small faceted, jagged crystal fragment of shiny gold, like a sharp piece broken off a big golden gem, three or four large flat facets in light and deep gold, a bright glint on one facet and one tiny sparkle beside it. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

#### 208. `zlata-truhla.png` – Zlatá truhla, zavřená – ✅ dodáno, zapojeno

Kam: Zlatá truhla v Mém postupu (otevře ji 5 střípků) a začátek jejího otevírání, které běží stejně jako u Truhly Mudrlanta. Do dodání `truhla`. Přiložit: `branding/sova-original.jpg` (vzor stylu)

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl image only as a style reference (line weight, colors, shading); do not draw the owl. Subject: A special festive treasure chest, more precious than an ordinary one, seen from a slight three-quarter front view, lid firmly closed, a big sparkling gem lock in the front, simple bold shapes readable even as a small 64 px icon. Material: SOLID GOLD. The whole chest is made of shiny polished gold with ornate raised golden bands and corners, set with colorful gems (sapphire blue, emerald green, amethyst violet and ruby red) along the bands, a row of five small faceted golden shard crystals set in an arc on the lid, a big sparkling sapphire-blue gem lock, a soft golden glow and a few cream sparkles around it. The whole lid must be visible. Colors: rich gold, sapphire blue, emerald green, amethyst violet. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

#### 209. `zlata-truhla-otevrena.png` – Zlatá truhla, otevřená – ✅ dodáno, zapojeno

Kam: otevírání Zlaté truhly (zavřená truhla se prolne s otevřenou a vystoupá z ní vzácná věc). Do dodání `truhla-otevrena`. Přiložit: vygenerovanou zavřenou `zlata-truhla.png` (č. 208), ať sedí tvar i pohled.

```text
Edit the attached image. Keep the chest EXACTLY the same size, position, perspective, colors and style. Only open the lid (tilted back) and fill the opening with a brilliant golden glow, with golden sparkles, tiny gem glints and small golden rays rising out of the chest. Do not add anything else, no items inside. Keep the plain flat dark grey background #2d3034 and the thin cream sticker border.
```

#### 210. `textura-zlato.png` – Textura zlaté fólie – ✅ dodáno, zapojeno

Kam: zlatý rámeček a jemný podklad karty zlaté otázky. Do dodání CSS přechod. Přiložit: `branding/sova-original.jpg` (vzor stylu, jen kvůli barvám)

```text
Seamless tileable background texture for a mobile game user interface, in painterly hand-painted game-UI quality. Use the attached owl mascot image only as a loose color reference; do not draw the owl and do not copy its outline or sticker style. NOT a sticker: no outline, no border, no frame, no objects, no characters, no symbols. Texture: shiny gold foil in one warm mid-tone gold, with very soft, gentle crinkles, smooth light reflections and a few tiny faint sparkles spread evenly over the whole surface. Even lighting with no vignette and no central focal point; the left edge must continue seamlessly into the right edge and the top edge into the bottom edge, so the image can be repeated as a tile without visible seams. Subtle and low contrast, because it will be used as a background texture behind the question text and in the golden frame of a quiz card, and the text on top must stay readable. No text, no letters, no numbers, no logo, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1 --tile
```

#### 211. `zlatokop.png` – Sova zlatokop – ✅ dodáno, zapojeno

Kam: symbol odznaků Zlatokop I, II a III (10, 50 a 100 správně zodpovězených zlatých otázek) v Mém postupu; kreslí se bez kolečka medaile jako ostatní symboly odznaků. Do dodání `odznak-odpovedi`. Přiložit: `branding/sova-original.jpg` (postava)

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it, readable even as a small 48 px icon (simple bold shapes, no tiny details). Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl mascot as the character: keep its face, monocle with chain, white eyebrows and whiskers, golden-brown feathers and wine-red academic robe with cap exactly as they are; change only the pose and props described here. The wine-red color must appear only on the robe and cap: all props must be in other colors (no red, pink or wine-colored props). Subject: The owl mascot as a happy gold prospector: a brown leather miner's helmet with a small brass headlamp worn on its head over its cap, kneeling and lifting a shallow tin gold-panning pan full of sparkling golden shards and nuggets with both wings, a small pickaxe with a wooden handle leaning beside it, a beaming proud smile, sparkles above the pan. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

## 15. Řetězovka (č. 212–214)

#### 212. `retezovka.png` – Sova se zlatým řetězem – ✅ dodáno, zapojeno

Kam: dlaždice Řetězovka v řadě Výzvy na úvodu, úvod Řetězovky a tip. Do dodání `serie`. Přiložit: `branding/sova-original.jpg` (postava)

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it, readable even as a small 48 px icon (simple bold shapes, no tiny details). Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl mascot as the character: keep its face, monocle with chain, white eyebrows and whiskers, golden-brown feathers and wine-red academic robe with cap exactly as they are; change only the pose and props described here. The wine-red color must appear only on the robe and cap: all props must be in other colors (no red, pink or wine-colored props). Subject: The owl mascot proudly holding up a long shiny golden chain of big chunky oval links stretched between both wings like a garland, the last link at one end just clicking into place with a small bright sparkle, a satisfied, confident smile. The big golden chain is separate from the thin monocle chain. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

#### 213. `clanek.png` – Zlatý článek řetězu – ✅ dodáno, zapojeno (ve čtyřech pohledech: `clanek`, `clanek-celem`, `clanek-bokem`, `clanek-sikmo`; pás řetězu skládá `scripts/chain-links.py` do `icons/retez`)

Kam: řetěz v Řetězovce, který se skládá článek po článku (nový článek zacvakne), a celý řetěz ve výsledku. Musí být čitelný i jako malá ikona 24–32 px. Do dodání emoji 🔗. Přiložit: `branding/sova-original.jpg` (vzor stylu)

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it, readable even as a tiny 24 px icon (one simple bold shape, no tiny details). Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl image only as a style reference (line weight, colors, shading); do not draw the owl and do not copy any existing cartoon or game artwork. Subject: A single chunky golden chain link: one thick oval ring of polished gold, slightly tilted so it looks three-dimensional, a bright glint on its upper edge. Only one link, nothing else. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

#### 214. `clanek-prasknuty.png` – Prasklý článek – ✅ dodáno, zapojeno

Kam: přetržený řetěz po špatné odpovědi (článek se s krátkým zatřesením rozlomí) a konec řetězu ve výsledku. Musí být čitelný i jako malá ikona 24–32 px. Do dodání emoji 💥. Přiložit: `branding/sova-original.jpg` (vzor stylu) a hotový `clanek.png` (č. 213, vzor tvaru)

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it, readable even as a tiny 24 px icon (one simple bold shape, no tiny details). Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl image only as a style reference (line weight, colors, shading); do not draw the owl and do not copy any existing cartoon or game artwork. Subject: A single chunky golden chain link snapped open: the same thick oval ring of polished gold, slightly tilted, cracked through at one side with the two broken ends bent a little apart, a small orange-and-white snap burst and two tiny golden fragments flying from the break. If a second image of a whole golden chain link is attached, keep exactly its shape, color and angle. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```
