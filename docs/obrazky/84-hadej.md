## 84. Hry Hádej, co jsem a Hádej, kde jsem (č. 2428–2436)

Obrázky k novým hrám Hádej, co jsem (Mudrlant jako detektiv) a Hádej, kde jsem (Mudrlant jako cestovatel): dvě scény do úvodu,
dvě ikony her a předměty do hry a výsledku (kompas se střelkou, lupa, pohlednice, spis). Všechny vznikly 20. 12. 2026 v Gemini,
model Nano Banana 2 Lite (`lite`), 1K, jednotlivě přes `generate_image` (s předlohou stylu, kterou batch nebere), každý asi 0,034 $,
celkem 9 obrázků asi 0,31 $. ElevenLabs kredity se nepoužily. Zdroje v `branding/hadej/`, ikony v `branding/ikony/`.
Předlohy stylu: maskot `branding/sova-original.jpg` a trh z Vah `branding/vahy/trh.jpg` (oba z commitu `e2db3f0d` přes raw.githubusercontent.com).

**Stav: všechny dodané a převedené, zapojené v obou hrách.**

Odchylka od návodu k vizuálu her: scény jsou 16 : 9 místo 21 : 9 (v úvodu se z nich zobrazí pruh, `object-position` v CSS volí výřez
se sovou), aby šlo stejný obrázek později použít i jinde.

### Převod

`python3 scripts/hadej-art.py` (Pillow, numpy, opencv):

- Scény (`detektiv`, `cestovatel`): zmenšení na šířku 960 px → `icons/hadej/*.webp`.
- Předměty na tmavém pozadí #2d3034 se vyříznou stejně jako ikony témat (`scripts/topic-icons.py`, funkce `cut`).
- Kompas: anglická písmena na ciferníku (středy 511/318, 719/527, 510/735, 299/523 v px zdroje) se zalijí okolím (`cv2.inpaint`),
  pak vyříznutí a ořez na obsah, šířka 360 px. Střed ciferníku je v ořezu na 49,85 % / 54,91 % (CSS a `DIAL` v `hadej-kde-ui.js`),
  písmena S, V, J, Z na 49,8/27,9, 81,2/55,6, 49,7/83,2 a 17,9/55,0 % (`LETTERS`).
- Střelka: vyříznutí, šířka 120 px, otáčí se kolem středu ořezu.
- Lupa: vyříznutí, světle krémové sklo uvnitř obruby (jas nad 200, sytost pod 60) dostane průhlednost 70 z 255, odlesk zůstane.
  Šířka 192 px.
- Pohlednice (640 px) a spis (360 px): jen vyříznutí.
- Ikony her: `python3 scripts/topic-icons.py hadej-co hadej-kde` → `icons/topics/<název>.webp` (192 × 192).

#### 2428. `detektiv.jpg` – Mudrlant jako detektiv v pracovně – ✅ dodáno

Kam: pruh se scénou nahoře v úvodu Hádej, co jsem (`icons/hadej/detektiv.webp`, 960 × 536). 16 : 9, sova vpravo, levá polovina klidnější. Přiložit: `branding/sova-original.jpg` a `branding/vahy/trh.jpg` (vzor stylu).

```text
Cartoon illustration in exactly the same art style as the attached images: thick dark maroon outline, flat bold colors with simple cel shading, warm storybook palette. Scene: a cozy old detective's study seen from the front, wide landscape composition. On the left wall a cork pinboard with a few blank paper notes and blank photo cards (plain colored rectangles, no faces, no writing) connected by red strings and pins; a green banker's desk lamp casting warm golden light; tall bookshelves with old leather books; a round window with a calm evening sky. The attached owl mascot (exactly the same owl character: same face, same golden feathers, same monocle with chain, same maroon scholar robe) stands behind a sturdy wooden desk at the RIGHT third of the image as a friendly detective: it wears a burgundy-and-cream checkered deerstalker detective hat instead of the square cap and a cream detective cape over the robe, and holds a big golden magnifying glass up in front of its monocle eye, looking curiously toward the left with a clever smile. On the desk: an open notebook, an inkwell with a quill, a small stack of paper files. The LEFT half of the image is calmer and less detailed (a speech bubble will be placed there later). Warm, cozy and inviting, not scary, not dark. No text, no letters, no numbers, no writing anywhere, no logo, no watermark, no frame, no border. Aspect ratio 16:9.
```

#### 2429. `cestovatel.jpg` – Mudrlant jako cestovatel s mapou – ✅ dodáno

Kam: pruh se scénou nahoře v úvodu Hádej, kde jsem (`icons/hadej/cestovatel.webp`, 960 × 536). 16 : 9, krajina obecná, bez skutečného místa. Přiložit: `branding/sova-original.jpg` a `branding/vahy/trh.jpg`.

```text
Cartoon illustration in exactly the same art style as the attached images: thick dark maroon outline, flat bold colors with simple cel shading, warm storybook palette. Scene: a sunny generic travel landscape seen from the front, wide landscape composition: rolling green hills, a winding dirt road, distant soft blue mountains, a few fluffy clouds, a tiny hot-air balloon far away in the sky, a wooden signpost with three blank arrow boards (completely blank, no writing). The landscape must look generic and must not resemble any real famous place or landmark. The attached owl mascot (exactly the same owl character: same face, same golden feathers, same monocle with chain, same maroon scholar robe, same maroon square cap) stands on the grassy path at the RIGHT third of the image as a cheerful traveler: a big brown leather backpack with a rolled blanket on its back, a brass compass hanging on a strap, holding an unfolded old paper map (the map shows only simple abstract shapes and a dotted line, no writing) in one wing and pointing toward the left with the other wing, looking toward the left with a curious smile. The LEFT half of the image is calmer and less detailed, mostly sky and soft hills (a speech bubble will be placed there later). Warm daylight, inviting. No text, no letters, no numbers, no writing anywhere, no logo, no watermark, no frame, no border. Aspect ratio 16:9.
```

#### 2430. `hadej-co.png` – ikona hry Hádej, co jsem – ✅ dodáno

Kam: dlaždice Co jsem v Hrách dne, v Hrát, v archivu a hlavička úvodu (`icons/topics/hadej-co.webp`, 192 × 192). Zdroj v `branding/ikony/`. Přiložit: `branding/sova-original.jpg`.

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it, readable even as a small 48 px button icon (simple bold shapes, no tiny details). Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl image only as a style reference (line weight, colors, shading); do not draw the owl and do not copy any existing cartoon or game artwork. Subject: a big shiny golden magnifying glass with a dark maroon wooden handle, tilted diagonally, held over a cream paper index card; through the glass lens a large bold maroon question mark symbol is visible, slightly magnified. Simple bold shapes, a small white highlight on the glass. Must stay clearly readable as a tiny 28 px icon. Colors: golden brass, maroon, cream, a little teal reflection in the glass. Square image, aspect ratio 1:1.
```

#### 2431. `hadej-kde.png` – ikona hry Hádej, kde jsem – ✅ dodáno

Kam: dlaždice Kde jsem (`icons/topics/hadej-kde.webp`, 192 × 192) a náhrada fotky na pohlednici. Zdroj v `branding/ikony/`. Přiložit: `branding/sova-original.jpg`.

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it, readable even as a small 48 px button icon (simple bold shapes, no tiny details). Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl image only as a style reference (line weight, colors, shading); do not draw the owl and do not copy any existing cartoon or game artwork. Subject: a round shiny golden brass compass lying on a small folded cream paper map with a dotted travel line, and a bright coral-red map pin stuck in the map next to the compass. The compass has a simple red and cream needle and four small tick marks, no letters. Simple bold shapes. Must stay clearly readable as a tiny 28 px icon. Colors: golden brass, coral red, cream, soft teal and green shapes on the map. Square image, aspect ratio 1:1.
```

#### 2432. `kompas.jpg` – ciferník kompasu bez střelky – ✅ dodáno

Kam: kompas ve hře Hádej, kde jsem (`icons/hadej/kompas.webp`, 360 × 409). Generátor přesto napsal anglická písmena N, E, S, W: převod je vymaže a česká S, V, J, Z kreslí CSS. Přiložit: `branding/sova-original.jpg` a `branding/vahy/trh.jpg`.

```text
Cartoon game asset in exactly the same art style as the attached images: thick dark maroon outline, flat bold colors with simple cel shading. Subject: a round antique golden brass compass seen perfectly from above (top view, perfect circle, no perspective, no tilt), shown alone: a thick polished brass rim with a small ring loop at the top, a cream dial face with a simple decorative eight-pointed compass rose star in soft maroon and gold, small tick marks around the edge, a subtle glass highlight. IMPORTANT: NO needle, NO pointer, NO hands in the middle (the needle will be added separately), NO letters, NO numbers, NO writing on the dial. Centered, filling about 85 % of the image, even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow, no floor, no frame. No text, no watermark. Square image, aspect ratio 1:1.
```

#### 2433. `strelka.jpg` – střelka kompasu – ✅ dodáno

Kam: střelka nad ciferníkem, otáčí se k hledanému místu (`icons/hadej/strelka.webp`, 120 × 470). 2 : 3. Přiložit: `branding/sova-original.jpg` a `branding/vahy/trh.jpg`.

```text
Cartoon game asset in exactly the same art style as the attached images: thick dark maroon outline, flat bold colors with simple cel shading. Subject: a single compass needle shown alone, perfectly vertical and perfectly symmetric left to right, seen from above: a long slim diamond (rhombus) shape, the upper half bright coral red with a lighter highlight on one side, the lower half cream white with a light grey shade on one side, a small round golden brass pivot cap exactly in the center. Only the needle: NO compass body, NO dial, NO ring. Centered, the needle spans about 85 % of the image height, even empty space on both sides. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow, no frame. No text, no letters, no watermark. Aspect ratio 2:3.
```

#### 2434. `lupa.jpg` – lupa – ✅ dodáno

Kam: karta s poslední odpovědí v Hádej, co jsem, při nové odpovědi ji přejede (`icons/hadej/lupa.webp`, 192 × 222). Sklo převod zprůhlední. Přiložit: `branding/sova-original.jpg` a `branding/vahy/trh.jpg`.

```text
Cartoon game asset in exactly the same art style as the attached images: thick dark maroon outline, flat bold colors with simple cel shading. Subject: one big antique magnifying glass shown alone, front view, the round golden brass frame perfectly circular and facing the viewer, the handle (dark maroon polished wood with a brass collar) pointing down to the lower right at about 45 degrees. The glass lens is very light and mostly transparent-looking: a pale cream-white tint with one curved white highlight at the upper left, so the background shows through (the lens area is plain and flat, no objects visible inside it). Centered, the whole object fills about 85 % of the image, even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow, no frame. No text, no letters, no watermark. Square image, aspect ratio 1:1.
```

#### 2435. `pohlednice.jpg` – prázdná pohlednice se známkou – ✅ dodáno

Kam: výsledek Hádej, kde jsem, fotka místa a jméno se kreslí na ni (`icons/hadej/pohlednice.webp`, 640 × 426). 3 : 2. Přiložit: `branding/sova-original.jpg` a `branding/vahy/trh.jpg`.

```text
Cartoon game asset in exactly the same art style as the attached images: thick dark maroon outline, flat bold colors with simple cel shading, warm storybook palette. Subject: one vintage travel postcard shown alone, flat, front view, no perspective, no tilt, landscape orientation with slightly rounded corners, filling about 90 % of the image. The postcard is warm cream paper with a thin maroon decorative border line. In the upper right corner a postage stamp with perforated (zig-zag) edges showing a tiny simple landscape (green hills, a small sun, blue sky), and partly over the stamp a round postmark: two thin concentric circles and three wavy lines, all in dark maroon ink, with NO writing inside. The rest of the postcard is EMPTY plain cream paper (a large free area for a name that will be added later), only two or three very faint thin horizontal guide lines at the lower right. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow, no frame. No text, no letters, no numbers, no writing anywhere, no watermark. Aspect ratio 3:2.
```

#### 2436. `spis.jpg` – spis detektiva – ✅ dodáno

Kam: načítání Hádej, co jsem (`icons/hadej/spis.webp`, 360 × 499). Do 21. 12. 2026 i náhrada fotky na kartičce ve výsledku, od té doby je spis bez fotky jen text (`docs/sovicka/74-hadej-stupne.md`). 3 : 4. Přiložit: `branding/sova-original.jpg` a `branding/vahy/trh.jpg`.

```text
Cartoon game asset in exactly the same art style as the attached images: thick dark maroon outline, flat bold colors with simple cel shading, warm storybook palette. Subject: one closed manila detective case file folder shown alone, flat, front view, no perspective, no tilt, portrait orientation, filling about 85 % of the image height. Warm tan-yellow folder with a small tab at the top, a big blank rectangular cream label in the upper middle (empty, no writing), a shiny silver paperclip at the top edge holding a small blank instant photo card (the photo area is plain soft grey-blue, no picture, no face), and a burgundy string tie wound around a small round button at the right edge. The lower half of the folder is plain and empty. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow, no frame. No text, no letters, no numbers, no writing anywhere, no stamps, no watermark. Aspect ratio 3:4.
```
