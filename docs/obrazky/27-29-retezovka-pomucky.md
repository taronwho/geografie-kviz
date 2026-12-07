## 27. Odznaky Řetězovky dne (č. 358–359)

Symboly dvou skupin odznaků Řetězovky dne (Můj postup → Všechny odznaky): Řetězovka dne (dohrané dny) a Celý řetěz bez Záchrany. Stejný styl
jako ostatní symboly odznaků (oddíl 3 a 6), bez kolečka medaile. **Stav: ✅ dodáno a zapojeno** (`icons/topics/odznak-retezovka*.webp`, `BADGE_ART` v `app.js` a `sw.js`).

#### 358. `odznak-retezovka.png` – Řetězovka dne – ✅ dodáno, zapojeno

Přiložit: `branding/sova-original.jpg` (vzor stylu)

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl image only as a style reference (line weight, colors, shading); do not draw the owl. Subject: A short shiny golden chain of four big chunky oval links curving in a gentle arc, the last link just clicking into the others with a small bright sparkle, a tiny cream tear-off calendar page hanging from the first link. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

#### 359. `odznak-retezovka-cela.png` – Celý řetěz bez Záchrany – ✅ dodáno, zapojeno

Přiložit: `branding/sova-original.jpg` (vzor stylu) a hotový `odznak-retezovka.png` (č. 358, vzor řetězu)

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl image only as a style reference (line weight, colors, shading); do not draw the owl. Subject: A closed ring of seven big chunky polished golden chain links forming a perfect circle, with a small golden star shining in the middle of the ring and a few tiny sparkles around it. If a second image of a golden chain is attached, keep exactly its link shape and color. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

## 28. Pomůcka Záchrana navíc do Řetězovky (č. 360)

Pečeť pomůcky Záchrana navíc (schéma 37): zachrání řetěz v Řetězovce dne ještě jednou, když už je Záchrana použitá. **Stav: dodáno a zapojeno**
(dříve zástupná tyrkysová pečeť s ikonou štítu s plusem): `branding/ikony/zachrana-navic.png` → `icons/topics/zachrana-navic.webp`
(`python3 scripts/topic-icons.py zachrana-navic`), conquest.js `ITEMS.chain_rescue` má `art: 'zachrana-navic'` a obrázek je v `sw.js`.

#### 360. `zachrana-navic.png` – Pomůcka Záchrana navíc – ✅ dodáno, zapojeno

Kam: pomůcka Záchrana navíc v Řetězovce dne (tlačítko „Použít Záchranu navíc“ v panelu po chybě, oslava „Nová pomůcka: Záchrana navíc“, 12. stupeň Sezóny, Truhla Mudrlanta a Zlatá truhla, okno Pomůcky v rozcestníku Dobývání). Zobrazí se jako kulatá pečeť velká 24–64 px, proto jednoduchý tvar. Do dodání pečeť s ikonou štítu s plusem a „+1“. Přiložit: `branding/sova-original.jpg` (vzor stylu), hotový `tah-navic.png` (č. 309, vzor velikosti a stylu pomůcek) a hotový `odznak-retezovka.png` (č. 358, vzor zlatého řetězu)

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it, readable even as a tiny 28 px icon (simple bold shapes, no tiny details). Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl image only as a style reference (line weight, colors, shading); do not draw the owl and do not copy any existing cartoon or game artwork. If a second image of a game item is attached, match its size and sticker style so the items look like a set; if an image of a golden chain is attached, keep exactly its link shape and color. Subject: A very simple, bold, chunky round life ring (lifebuoy) seen straight from the front, with only four wide alternating teal and cream segments and a big round hole in the middle, NO rope, no handles, no small details. One single large polished golden chain link hangs from the bottom of the ring through the hole. A large round golden coin with a big bold plus-cross shape overlaps the upper right edge of the ring (about a third of the ring's size). Nothing else, no sparkles. Must stay clearly readable as a tiny 24 px icon. Colors: teal, cream, warm gold. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

## 29. Pomůcka Vzkříšení do Dobývání (č. 361)

Pečeť pomůcky Vzkříšení (schéma 39): když hráč v Dobývání přijde o všechna území, vrátí ho do hry na volné nebo neopevněné území.
**Stav: ✅ dodáno a zapojeno** (`icons/topics/vzkriseni.webp`, conquest.js `ITEMS.revive.art`, `sw.js`).

#### 361. `vzkriseni.png` – Pomůcka Vzkříšení – ✅ dodáno, zapojeno

Kam: pomůcka Vzkříšení v Dobývání (okno „Všechna tvá území padla“, štítek Vzkříšení dole na mapě, pruh výběru území, kronika, pruh Pomůcky v rozcestníku a okno Pomůcky, oslava „Nová pomůcka do Dobývání“, 8. stupeň Sezóny, Truhla Mudrlanta a Zlatá truhla). Zobrazí se jako kulatá pečeť velká 24–64 px, proto výrazná jednoduchá silueta. Přiložit: `branding/sova-original.jpg` (vzor stylu); volitelně hotový `zachrana-navic.png` (č. 360, vzor velikosti a stylu pečetí pomůcek)

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it, readable even as a tiny 24 px icon (bold simple silhouette, no tiny details). Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl image only as a style reference (line weight, colors, shading); do not draw the owl and do not copy any existing cartoon or game artwork. Subject: A majestic, very bold golden Egyptian ankh standing upright, polished and glossy with a bright highlight, a large glowing turquoise gem set in the centre of its loop, two short stylized golden falcon wings spreading sideways from the crossbar, and behind it a round radiant burst of soft violet-and-turquoise magical light with a few short golden rays, as if the ankh is bringing something back to life. Keep the shapes chunky and simple. Colors: warm gold, turquoise, soft violet, cream. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```
