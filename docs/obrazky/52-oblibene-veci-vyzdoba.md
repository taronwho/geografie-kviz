## 52. Hnízdo – oblíbené jídlo, hračky, péče podle druhu, výzdoba a foťák (č. 1530–1553)

**Stav: vygenerováno, zapojeno (30. 11. 2026).** Všech 24 obrázků je v `branding/hnizdo/` pod názvy z nadpisů, `python3 scripts/hnizdo-art.py` z nich udělal `icons/hnizdo/*.webp`: předměty a ikona foťáku jako ostatní předměty (čtverec 256 × 256), vlaječky a nepořádek jako široké obrázky oříznuté na obsah, šířka 640 px (`WIDE`, aby ve scéně vyplnily širokou pozici nahoře přes dutinu, resp. řadu na mechu). U papričky a otazníku nad knihou zmizí plamínek, záře a jiskry mimo krémový okraj (`STICKER`). Zástupné obrázky jsou pryč: v `nest.js` žádné `ITEMS[…].ph` (`itemArt` = `predmet-<id>.webp`), karty Navíc mají misku s vodou, otázku z kvízu a koště (`nest-ui.js` `EXTRA_CARD.art`), cedulka Foťáku `ikona-fotak.webp` a nepořádek je jeden obrázek `hnizdo-neporadek.webp` na mechu za tvorem (`MESS_AT`, místo stébel z CSS a pírek). Testy ověřují vlastní obrázky (`tests/nest-novinky.test.js`, `tests/hnizdo-art.test.js`, `tests/e2e-nest-novinky.test.js`). `icons/hnizdo` vyrostlo o 24 souborů a 0,41 MB (16,17 → 16,58 MB, 1 273 → 1 297 souborů; limit testu 18 MB, průměr asi 17 kB na ikonu).

Vznikly v Seedream 5.5 (ElevenLabs, flow `z9RwWAm8DBjyQtzr0wQv`, uzly pojmenované `<č.> <soubor>`), vždy jedna varianta, neprůhledné pozadí, 1K, 1 : 1 (vlaječky a nepořádek 16 : 9, generátor vrací 1360 × 768). Příloha: jen maskot (uzel `E6CZXIk47imj6mPA6iK2`, `sova-original (oddíl 52)`), stejný uzel pro všechny. Celkem **25 generací po 102 kreditech = 2 550 kreditů** (stav účtu před a po: 93 040 → 95 590). Jednou se opakoval nepořádek (č. 1548): první návrh dal stébla, větvičky a pírka na jednu společnou krémovou plochu (ve hře by to byla světlá deska na mechu), uzel má v názvu „(zamítnuto: kousky na společné krémové ploše)“; oprava promptu (sedm samostatných kousků, každý s vlastním okrajem, mezi nimi pozadí) je níž. Ostatních 23 obrázků prošlo napoprvé (olejnička vypadá spíš jako konvička s kapkou oleje na hubičce, pro ikonu stačí).

Postup jako u předmětů v oddílech 45 a 50: Seedream 5.5, přiložit **jen** maskota `branding/sova-original.jpg` (vzor stylu), neprůhledné tmavě šedé pozadí #2d3034 (skript ho vyřízne), jedna varianta. Čtverec 1 : 1 (1K), jen vlaječky a nepořádek 16 : 9 (široké pozice ve scéně). Celkem 24 obrázků.

### 1530. `predmet-rybicka.png` – Rybička (oblíbené jídlo tučňáka, albatrosa a pterodaktyla)

Kam: Hnízdo – jídlo (karta Nakrmit, Tržnice › Jídlo). Přiložit: `branding/sova-original.jpg` (vzor stylu).

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Subject: one small plump cartoon silver sardine fish with a soft blue back, shiny silver belly and a little forked tail, lying on a single green leaf, fresh and appetizing, simple friendly shape, the fish has a plain round dot eye and no smile. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

### 1531. `predmet-seminka.png` – Semínka (oblíbené jídlo hýla, slepice a pštrosa)

Kam: Hnízdo – jídlo. Přiložit: `branding/sova-original.jpg` (vzor stylu).

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Subject: a small open burlap sack pouring a little heap of mixed bird seeds: striped sunflower seeds, round golden millet and a few pumpkin seeds spilling in front of it, warm natural colors. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

### 1532. `predmet-olejnicka.png` – Olejnička (oblíbené „jídlo“ robota Šroubka)

Kam: Hnízdo – jídlo jen pro robota. Přiložit: `branding/sova-original.jpg` (vzor stylu).

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Subject: a cute small vintage oil can made of polished brass and teal-painted metal, round body, long thin curved spout with one shiny golden oil drop at its tip, a little thumb pump lever on the handle, friendly toy-like look. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

### 1533. `predmet-papricka.png` – Pálivá paprička (oblíbené jídlo dráčka)

Kam: Hnízdo – jídlo. Přiložit: `branding/sova-original.jpg` (vzor stylu).

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Subject: one glossy bright red chili pepper with a curly green stem, slightly curved, with a tiny cartoon warm glow around its tip suggesting it is hot, appetizing and cute, no face. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

### 1534. `predmet-datle.png` – Datle (oblíbené jídlo fénixe)

Kam: Hnízdo – jídlo. Přiložit: `branding/sova-original.jpg` (vzor stylu).

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Subject: a small bunch of five shiny amber-brown dates on a short golden stalk lying on a green palm leaf, glossy highlights, warm and appetizing. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

### 1535. `predmet-maso.png` – Masíčko (oblíbené jídlo raptora)

Kam: Hnízdo – jídlo. Přiložit: `branding/sova-original.jpg` (vzor stylu).

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Subject: a small cartoon chunk of meat on a little white bone like in old cartoons, pink-red with a light marbling, sitting on a small wooden board, clean and friendly for children, no blood. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

### 1536. `predmet-siska.png` – Šiška (hračka)

Kam: Hnízdo – hračka (karta Pohrát, Tržnice › Hračky). Přiložit: `branding/sova-original.jpg` (vzor stylu).

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Subject: one brown spruce cone with neatly overlapping scales, a tiny sprig of green needles attached at the top, warm brown shades, a toy for a little bird. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

### 1537. `predmet-zrcatko.png` – Zrcátko (hračka)

Kam: Hnízdo – hračka. Přiložit: `branding/sova-original.jpg` (vzor stylu).

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Subject: a small round hand mirror with a carved light wooden frame and short handle, the glass shows a soft blue sky reflection with two white sparkle highlights, nothing reflected inside. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

### 1538. `predmet-bubliny.png` – Bubliny (hračka)

Kam: Hnízdo – hračka. Přiložit: `branding/sova-original.jpg` (vzor stylu).

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Subject: a small bottle of soap bubble liquid with a round bubble wand, and four floating soap bubbles of different sizes with rainbow iridescent shine and white highlights. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

### 1539. `predmet-micek-z-peri.png` – Míček z peří (hračka)

Kam: Hnízdo – hračka. Přiložit: `branding/sova-original.jpg` (vzor stylu).

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Subject: a small round woven wicker ball with a little jingle bell inside, three colorful soft feathers sticking out of it – orange, teal and pink – a playful pet toy. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

### 1540. `predmet-piskova-koupel.png` – Písková koupel (péče slepice a pštrosa)

Kam: Hnízdo – péče (karta Vykoupat, jen slepice a pštros). Přiložit: `branding/sova-original.jpg` (vzor stylu).

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Subject: a shallow round wooden tray filled with fine golden sand, a small heap in the middle, a few grains flying up like a tiny dust puff, simple and clean. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

### 1541. `predmet-snehova-koupel.png` – Sněhová koupel (péče tučňáka)

Kam: Hnízdo – péče (karta Vykoupat, jen tučňák). Přiložit: `branding/sova-original.jpg` (vzor stylu).

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Subject: a small round light-blue tub full of fluffy white snow piled into a little mound, a few big snowflakes and tiny ice crystals around it, cold and sparkly. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

### 1542. `predmet-lestidlo.png` – Leštidlo (péče robota Šroubka)

Kam: Hnízdo – péče (karta Vykoupat, jen robot). Přiložit: `branding/sova-original.jpg` (vzor stylu).

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Subject: a small round tin of metal polish with a teal lid and a folded soft yellow polishing cloth leaning on it, two bright star-shaped shine sparkles. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

### 1543. `predmet-sala.png` – Pletená šála (teplo v zimě)

Kam: Hnízdo – teplo v zimě (karta Navíc, Tržnice › Spánek). Přiložit: `branding/sova-original.jpg` (vzor stylu).

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Subject: a cozy hand-knitted scarf in warm red and cream stripes, loosely coiled, with little fringes at both ends and a visible knit texture, soft and warm. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

### 1544. `predmet-venecek.png` – Věneček (výzdoba hnízda)

Kam: Hnízdo – ozdoba na stěně dutiny (Víc › Výzdoba, Tržnice › Výzdoba); obrázek je i ve scéně, proto čistý obrys bez stínu. Přiložit: `branding/sova-original.jpg` (vzor stylu).

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Subject: a small round wreath woven from green grass and twigs with little meadow flowers – daisies, blue cornflowers and yellow buttercups – and a small pink ribbon bow at the bottom. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

### 1545. `predmet-kaminky.png` – Kamínky (výzdoba hnízda)

Kam: Hnízdo – ozdoba na mechu (vlevo či vpravo dole v dutině). Přiložit: `branding/sova-original.jpg` (vzor stylu).

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Subject: a small group of five smooth polished river pebbles of different sizes, grey, sandy, rusty and one white with a thin stripe, lying close together, shiny wet highlights. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

### 1546. `predmet-lucernicka.png` – Lucernička (výzdoba hnízda)

Kam: Hnízdo – ozdoba na stěně dutiny. Přiložit: `branding/sova-original.jpg` (vzor stylu).

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Subject: a small hanging lantern with a dark bronze frame, a little ring on top and warm glass windows, a soft yellow candle glow inside, cozy fairy-tale look. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

### 1547. `predmet-vlajecka.png` – Vlaječky (výzdoba hnízda, široký obrázek)

Kam: Hnízdo – ozdoba nahoře přes dutinu (pozice „nahore“ je široká, proto 16 : 9). Přiložit: `branding/sova-original.jpg` (vzor stylu).

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Subject: a festive bunting garland: a gently sagging thin string across the whole width with nine small triangular pennant flags in red, yellow, teal, pink and white, some with tiny dots, both string ends finish in a small knot. Wide image, aspect ratio 16:9, 1344 × 768 px. --ar 16:9
```

### 1548. `hnizdo-neporadek.png` – Nepořádek v hnízdě (úklid čeká)

**Nahrazeno 22. 12. 2026** pásy podle místa a tvora (`docs/obrazky/94-neporadek.md`), zdroj i WebP jsou odstraněné, prompt zůstává pro srovnání stylu.

Kam: Hnízdo – vrstva na mechu, když čeká úklid (`nest-ui.js` `messLayer`). Široký obrázek, ve hře leží v řadě na mechu kolem nohou za tvorem (ve Vánočním krmítku na prkénku) a po vymetení zmizí. Přiložit: `branding/sova-original.jpg` (vzor stylu).

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Subject: a loose scattered mess of a few dry yellow straws, small twigs, two little fluffy grey feathers and a few seed husks, spread thinly in one horizontal row with gaps between the pieces, as if lying on a nest floor seen from the front, every piece clearly separated. Wide image, aspect ratio 16:9, 1344 × 768 px. --ar 16:9
```

Použitá oprava (první návrh měl kousky na společné krémové ploše):

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl image only as a style reference; do not draw the owl. Subject: seven small separate pieces of nest mess lying loosely in one horizontal row across the middle of the image, the row spanning about 80 % of the image width: three short dry yellow straws, two small brown twigs and two little fluffy grey feathers, some pieces slightly tilted. Each piece is its own tiny separate sticker with its own thin cream-colored border. The pieces do not touch or overlap each other, there are wide gaps of the plain dark grey background between all of them. No shared base, no cream patch, no plate, no pile and no nest under the pieces. Wide image, aspect ratio 16:9, 1344 × 768 px. --ar 16:9
```

### 1549. `predmet-miska-vody.png` – Miska s vodou (žízeň)

Kam: Hnízdo – karta Navíc (napojit). Přiložit: `branding/sova-original.jpg` (vzor stylu).

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Subject: a small shallow ceramic bowl in light blue with clear fresh water, a little ripple and a shiny reflection, one water drop splashing above it. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

### 1550. `predmet-kostet.png` – Koště (úklid hnízda)

Kam: Hnízdo – karta Navíc (vymést hnízdo). Přiložit: `branding/sova-original.jpg` (vzor stylu).

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Subject: a small handmade twig broom with a light wooden handle and golden straw bristles tied with a red string, with a tiny puff of dust and two straws flying next to it. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

### 1551. `predmet-otazka.png` – Otázka z kvízu (učení)

Kam: Hnízdo – karta Navíc (učení). Přiložit: `branding/sova-original.jpg` (vzor stylu).

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Subject: a small open book with cream pages and a dark red cover, a big friendly golden question mark shape floating above the pages made of light, and three tiny golden sparkles; the pages show only simple wavy lines, no readable letters. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

### 1552. `ikona-fotak.png` – Foťák (cedulka na scéně)

Kam: Hnízdo – cedulka Foťák vpravo dole na scéně. Přiložit: `branding/sova-original.jpg` (vzor stylu).

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Subject: a cute small retro instant camera in warm brown leather and cream plastic with a big round lens and a little flash, a printed photo with a tiny owl silhouette sliding out of its front slot. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

### 1553. `predmet-pampeliska.png` – Pampeliška (oblíbené jídlo želvičky)

Kam: Hnízdo – jídlo (karta Nakrmit, Tržnice › Jídlo). Přiložit: `branding/sova-original.jpg` (vzor stylu).

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Subject: a small fresh bunch of dandelion greens – three jagged green dandelion leaves and two bright yellow dandelion flowers on short stems, with one small red wild strawberry tucked in front, fresh and appetizing for a tortoise. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```
