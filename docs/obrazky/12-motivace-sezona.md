## 12. Motivace: Sezóna Mudrlanta, série, ligové sezóny, album a vitrína

Obrázky k novým odměnám. Funkce fungují i bez nich (dočasně se použijí stávající obrázky), po dodání je zapojím.

### 133. `sezona.png` – Sezóna Mudrlanta (karta a okno cesty odměn) – ✅ dodáno, zapojeno (karta, okno sezóny, tip)

Od 14. 12. 2026 má karta, okno cesty a čip na úvodu obrázek podle měsíce (č. 2056–2067, oddíl 69); tenhle zůstává v tipu, v Profilu a jako náhrada, když se obrázek měsíce nenačte.

Přiložit: `branding/sova-original.jpg` (vzor stylu)

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it, readable even as a small 48 px icon (simple bold shapes, no tiny details). Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl image only as a style reference (line weight, colors, shading); do not draw the owl and do not copy any existing cartoon or game artwork. Subject: A winding path of golden stepping stones climbing a small green hill, little colorful pennant flags along the way, and a glowing treasure chest with sparkles waiting at the top. Colors: gold, fresh green, teal and orange flags. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

### Měsíční doplňky – hlavní odměna sezóny (č. 134–145)

Každý měsíc jeden exkluzivní doplněk Mudrlanta za poslední stupeň sezóny, jen v daném měsíci. Postup jako u ostatních doplňků (`scripts/owl-accessories.py`, viz `docs/DOPLNKY-TEMAT.md`): přiložit `branding/sova-original.jpg`, soubor `branding/doplnky/<id>.jpg`.

**Stav: všech dvanáct je dodaných a zapojených do hry.** Dodané byly jako průhledná PNG 1024 × 1024 se sovou bez monoklu; zdroje jsou v `branding/doplnky/<id>.png` (zmrzlina i s tmavou plochou kolem sovy, kterou skript zahodí jako pozadí). Vrstvy, barvy a ikony dělá `python3 scripts/owl-accessories.py <id>` a `python3 scripts/owl-accessory-icons.py <id>`: rozdíl se počítá proti „sezónní sově“ (medián všech dvanácti obrázků, sova je na nich kromě deštníku pixel po pixelu stejná), zarovnané na sovu bez monoklu. V katalogu jsou jako `SEASON_ACCESSORIES` v `look.js` (`exclusive`, `month`, `source: 'season'`): dá je jen Sezónní truhla na 20. stupni sezóny svého měsíce (s rámečkem měsíce a titulem), Truhla Mudrlanta, úrovně ani odznaky ne. V Albu sbírky jsou mezi sezónními věcmi (budoucí měsíce skryté, skončené šedé) a ve výběru doplňků v Nastavení → Mudrlant jen ty, které hráč má. Přebarvují se (8 barev) všechny kromě tří s pevnými barvami (`noColors`: věneček, konvalinky, dýně – více barev je jejich podstata, výběr barvy se u nich skryje).

#### 134. `cepice-zimni` – leden (hlava)

Dodáno a zapojeno: nahrazuje čepici (`hidesHat`); přebarví se pletená čepice (pastelové tóny), bambule a vločka zůstanou bílé.

```text
Edit the attached image. Keep the owl mascot EXACTLY as it is: same pose, same proportions, same colors, same outline style, same flat dark background. Do not redraw, move or recolor the owl. Only ADD the accessory described below, drawn in the same cartoon sticker style with the same thick dark outline and the same lighting, sitting naturally on the owl. The accessory should be mostly one dominant color (not wine red) so it can be recolored later. Do not add anything else. Accessory: A cozy knitted winter beanie in icy light blue with a big fluffy white pom-pom and a small white snowflake pattern, worn on the owl's head over its cap.
```

#### 135. `karneval` – únor (obličej)

Dodáno a zapojeno: nahrazuje monokl; přebarví se maska, flitry i pera do jednoho odstínu.

```text
Edit the attached image. Keep the owl mascot EXACTLY as it is: same pose, same proportions, same colors, same outline style, same flat dark background. Do not redraw, move or recolor the owl. Only ADD the accessory described below, drawn in the same cartoon sticker style with the same thick dark outline and the same lighting, sitting naturally on the owl. The accessory should be mostly one dominant color (not wine red) so it can be recolored later. Do not add anything else. Accessory: A shiny carnival eye mask in purple with small golden sequins and three colorful feathers on one side, worn over the owl's eyes (the monocle may be hidden under it).
```

#### 136. `jarni-venecek` – březen (hlava)

Dodáno a zapojeno: sedí na čepici (ta je pod ním vidět v barvě obleku); pevné barvy (`noColors`).

```text
Edit the attached image. Keep the owl mascot EXACTLY as it is: same pose, same proportions, same colors, same outline style, same flat dark background. Do not redraw, move or recolor the owl. Only ADD the accessory described below, drawn in the same cartoon sticker style with the same thick dark outline and the same lighting, sitting naturally on the owl. The accessory should be mostly one dominant color (not wine red) so it can be recolored later. Do not add anything else. Accessory: A delicate spring flower crown of white snowdrops, yellow primroses and small green leaves, resting on top of the owl's cap.
```

#### 137. `destnik` – duben (ruka)

Dodáno a zapojeno: nová ruka drží rukojeť (`hidesHand`), stříška je nad čepicí; přebarví se stříška, dřevěná tyčka, ruka a modré kapky zůstanou. Generátor sovu na obrázku zmenšil a posunul, zarovná se podle shodných bodů.

```text
Edit the attached image. Keep the owl mascot EXACTLY as it is: same pose, same proportions, same colors, same outline style, same flat dark background. Do not redraw, move or recolor the owl. Only ADD the accessory described below, drawn in the same cartoon sticker style with the same thick dark outline and the same lighting, sitting naturally on the owl. The accessory should be mostly one dominant color (not wine red) so it can be recolored later. Do not add anything else. Accessory: An open round umbrella in bright yellow with a curved wooden handle, held above the owl's head in its wing, a few blue raindrops bouncing off it.
```

#### 138. `konvalinky` – květen (ruka)

Dodáno a zapojeno: kytička v nové ruce (`hidesHand`); pevné barvy (`noColors`).

```text
Edit the attached image. Keep the owl mascot EXACTLY as it is: same pose, same proportions, same colors, same outline style, same flat dark background. Do not redraw, move or recolor the owl. Only ADD the accessory described below, drawn in the same cartoon sticker style with the same thick dark outline and the same lighting, sitting naturally on the owl. The accessory should be mostly one dominant color (not wine red) so it can be recolored later. Do not add anything else. Accessory: A small bouquet of white lily-of-the-valley flowers with green leaves tied with a thin ribbon, held in the owl's wing.
```

#### 139. `slamak` – červen (hlava)

Dodáno a zapojeno: nahrazuje čepici (`hidesHat`); mezera mezi krempou a hlavou je vyplněná stínem pod krempou. Přebarví se jen stuha, sláma zůstane.

```text
Edit the attached image. Keep the owl mascot EXACTLY as it is: same pose, same proportions, same colors, same outline style, same flat dark background. Do not redraw, move or recolor the owl. Only ADD the accessory described below, drawn in the same cartoon sticker style with the same thick dark outline and the same lighting, sitting naturally on the owl. The accessory should be mostly one dominant color (not wine red) so it can be recolored later. Do not add anything else. Accessory: A wide-brimmed summer straw hat with a sky-blue ribbon band, worn on the owl's head over its cap, a small sun glint on the brim.
```

#### 140. `snorchl` – červenec (obličej)

Dodáno a zapojeno: nahrazuje monokl; přebarví se rámeček masky a šnorchl.

```text
Edit the attached image. Keep the owl mascot EXACTLY as it is: same pose, same proportions, same colors, same outline style, same flat dark background. Do not redraw, move or recolor the owl. Only ADD the accessory described below, drawn in the same cartoon sticker style with the same thick dark outline and the same lighting, sitting naturally on the owl. The accessory should be mostly one dominant color (not wine red) so it can be recolored later. Do not add anything else. Accessory: A diving mask with a turquoise frame and a matching snorkel tube on the side, worn over the owl's eyes, two tiny bubbles.
```

#### 141. `zmrzlina` – srpen (ruka)

Dodáno a zapojeno: kornout v nové ruce (`hidesHand`); přebarví se kopečky (příchuť), kornout zůstane.

```text
Edit the attached image. Keep the owl mascot EXACTLY as it is: same pose, same proportions, same colors, same outline style, same flat dark background. Do not redraw, move or recolor the owl. Only ADD the accessory described below, drawn in the same cartoon sticker style with the same thick dark outline and the same lighting, sitting naturally on the owl. The accessory should be mostly one dominant color (not wine red) so it can be recolored later. Do not add anything else. Accessory: A crunchy waffle ice-cream cone with two scoops (pink strawberry and white vanilla) and a small drip, held in the owl's wing.
```

#### 142. `tuzka` – září (ruka)

Dodáno a zapojeno: tužka v nové ruce (`hidesHand`); přebarví se tělo tužky (pastelky), růžová guma a ruka zůstanou.

```text
Edit the attached image. Keep the owl mascot EXACTLY as it is: same pose, same proportions, same colors, same outline style, same flat dark background. Do not redraw, move or recolor the owl. Only ADD the accessory described below, drawn in the same cartoon sticker style with the same thick dark outline and the same lighting, sitting naturally on the owl. The accessory should be mostly one dominant color (not wine red) so it can be recolored later. Do not add anything else. Accessory: A big sharpened yellow school pencil with a pink eraser, held in the owl's wing like a scholar ready for the new school year.
```

#### 143. `dyne` – říjen (hlava)

Dodáno a zapojeno: sedí na čepici (ta je kolem dýně vidět v barvě obleku); pevné barvy (`noColors`).

```text
Edit the attached image. Keep the owl mascot EXACTLY as it is: same pose, same proportions, same colors, same outline style, same flat dark background. Do not redraw, move or recolor the owl. Only ADD the accessory described below, drawn in the same cartoon sticker style with the same thick dark outline and the same lighting, sitting naturally on the owl. The accessory should be mostly one dominant color (not wine red) so it can be recolored later. Do not add anything else. Accessory: A funny small carved orange pumpkin worn as a hat on the owl's head over its cap, with a curly green stem and a friendly carved smile.
```

#### 144. `lampion` – listopad (ruka)

Dodáno a zapojeno: lampion na tyčce v nové ruce (`hidesHand`); záře je poloprůhledná barva, přebarví se papír lampionu i se září.

```text
Edit the attached image. Keep the owl mascot EXACTLY as it is: same pose, same proportions, same colors, same outline style, same flat dark background. Do not redraw, move or recolor the owl. Only ADD the accessory described below, drawn in the same cartoon sticker style with the same thick dark outline and the same lighting, sitting naturally on the owl. The accessory should be mostly one dominant color (not wine red) so it can be recolored later. Do not add anything else. Accessory: A round glowing paper lantern in warm orange on a short wooden stick, held in the owl's wing, soft light around it.
```

#### 145. `sala-zimni` – prosinec (krk)

Dodáno a zapojeno: přebarví se šála, bílé vločky zůstanou.

```text
Edit the attached image. Keep the owl mascot EXACTLY as it is: same pose, same proportions, same colors, same outline style, same flat dark background. Do not redraw, move or recolor the owl. Only ADD the accessory described below, drawn in the same cartoon sticker style with the same thick dark outline and the same lighting, sitting naturally on the owl. The accessory should be mostly one dominant color (not wine red) so it can be recolored later. Do not add anything else. Accessory: A cozy knitted winter scarf in emerald green with a white snowflake pattern and a tiny golden bell, wrapped around the owl's neck with ends hanging down.
```

### Série dní

Za 100 dní série připadne doplněk **Hrdinský plášť** (prompt č. 103). Za 365 dní legendární rámeček:

#### 146. `ramecek-vecny-ohen.png` – Věčný oheň (série 365 dní) – ✅ dodáno, zapojeno (obrázkový rámeček)

Přiložit: `branding/sova-original.jpg` (vzor stylu)

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading. A circular decorative frame (a ring) seen straight from the front, perfectly round and centered, filling about 92 % of the image; the ring band is about 13 % of the image width thick and may have ornaments sticking out a little on the outside, never inside. The inside of the ring is an EMPTY perfect circle showing only the plain flat dark grey background, color #2d3034: nothing drawn inside, no character, no face, no text. A thin cream-colored sticker border runs along BOTH the outer edge and the inner edge of the ring. Plain solid flat dark grey background #2d3034 everywhere outside the ring, no gradient, no shadow. No text, no letters, no numbers, no logo, no watermark. Use the attached owl image only as a style reference; do not draw the owl. Ring design: a majestic ring of eternal blue-and-gold fire, flames rising outward like a phoenix's feathers, small golden sparks and a tiny phoenix-wing motif at the top. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

### Ligové sezóny, album a vitrína

#### 147. `ligova-sezona.png` – Ligová sezóna (karta ligy a výsledky sezón) – ✅ dodáno, zapojeno (tip a okno Ligové sezóny)

Přiložit: `branding/sova-original.jpg` (vzor stylu)

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it, readable even as a small 48 px icon (simple bold shapes, no tiny details). Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl image only as a style reference (line weight, colors, shading); do not draw the owl and do not copy any existing cartoon or game artwork. Subject: A golden league trophy cup with laurel leaves standing on a small podium with three steps, a ribbon banner without text and confetti around it. Colors: gold, royal blue, cream. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

#### 148. `album.png` – Album sbírky (dlaždice a okno) – ✅ dodáno, zapojeno (dlaždice, okno, tip)

Přiložit: `branding/sova-original.jpg` (vzor stylu)

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it, readable even as a small 48 px icon (simple bold shapes, no tiny details). Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl image only as a style reference (line weight, colors, shading); do not draw the owl and do not copy any existing cartoon or game artwork. Subject: A thick open collector's album with colorful round stickers and small cards peeking out of its pages, a few stickers flying out with sparkles. Colors: teal cover, cream pages, colorful stickers. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

#### 149. `odznak-sberatel.png` – Odznak Sběratel – ✅ dodáno, zapojeno (symbol odznaků alba)

Přiložit: `branding/sova-original.jpg` (vzor stylu)

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it, readable even as a small 48 px icon (simple bold shapes, no tiny details). Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl image only as a style reference (line weight, colors, shading); do not draw the owl and do not copy any existing cartoon or game artwork. Subject: A round golden badge medal with a ribbon, showing an embossed stack of three collectible cards with a small star, sparkling. Colors: gold, teal ribbon. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

#### 150. `vitrina.png` – Vitrína v profilu – ✅ dodáno, zapojeno (okno Vitrína, tip)

Přiložit: `branding/sova-original.jpg` (vzor stylu)

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it, readable even as a small 48 px icon (simple bold shapes, no tiny details). Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl image only as a style reference (line weight, colors, shading); do not draw the owl and do not copy any existing cartoon or game artwork. Subject: A small elegant glass display case on a dark wooden pedestal with three little velvet stands inside holding a gold medal, a ribbon rosette and a tiny trophy, soft light reflections on the glass. Colors: wood brown, gold, royal blue velvet, light blue glass. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

### Sezónní balík – postavičky, rámečky a Sezónní truhla (č. 151–176)

Za poslední stupeň sezóny hráč dostane **balík**: měsíční doplněk Mudrlanta (č. 134–145), sezónní rámeček a podivnou sezónní postavičku do profilovky. Postavička není zvíře, je to oživlý předmět nebo jídlo. Balík se otevírá ze speciální **Sezónní truhly**. Stačí začít aktuálním měsícem (listopad, prosinec), ostatní můžeš dodávat průběžně.

**Stav postaviček: všech dvanáct (č. 151–162) je dodaných a zapojených do hry.** Zdroje jsou v `branding/ikony/avatar-<id>.png` (dodané s průhledným pozadím jsou uložené položené na #2d3034; tmavý kruh nebo dlaždice za postavičkou má skoro barvu pozadí a vyřízne se s ním), `python3 scripts/avatar-icons.py <id>` z nich vyrobí `icons/avatars/<id>.webp` a vrstvy dvou přebarvitelných částí v devíti barvách. V katalogu jsou jako `SEASON_AVATARS` v `look.js` (jen dárek, `month` = měsíc sezóny), do Sezónní truhly jdou podle `SEASON_BUNDLES`; Truhla Mudrlanta, úrovně ani odznaky je nedají. Ve výběru obrázku (Nastavení → Profil → Postavičky) jsou jen vlastněné (víc než tři řádky se posouvají uvnitř mřížky), cizí profil je ukáže vždy a Album sbírky je má jako sezónní věci. Service worker ukládá jejich obrázky předem (`AVATAR_ART` v `sw.js`).

**Rámečky sezóny (č. 163–174): ✅ dodané všechny, každý měsíc ve dvou variantách, obě jsou na cestě sezóny.** Zdobnější kresba je `sezona-MM` (jméno = přídavné jméno měsíce, „Lednový“): má stejné id jako dřívější kroužek z CSS, takže kdo ho už má, má teď obrázek, a dává ho **Sezónní truhla na 20. stupni** spolu s doplňkem, postavičkou a titulem. Jednodušší kresba je `sezona-MM-b` s vlastním jménem („Lednové rampouchy“) a dává ji **Truhla v půli sezóny na 10. stupni**: jedna z jejích dvou věcí je tenhle rámeček (dokud ho hráč nemá, jinak dvě běžné věci jako dřív), druhá věc jiného druhu. Na cestě je to vidět dopředu (popis stupně 10 a 20, dlaždice 20. stupně ukazuje zdobnější rámeček). Oba jsou exkluzivní: jen ze Sezóny svého měsíce (každý rok znovu), Truhla Mudrlanta, úrovně ani odznaky je nedají; v řadě rámečků v Profilu jsou, až když je hráč má, v Albu sbírky jsou oba mezi sezónními věcmi. Zdroje: průhledná PNG složená na tmavé pozadí `#2d3034` (s úklidem okraje, tmavého čtverce z generátoru a záře lampionů v díře) v `branding/ramecky/sezona-MM[-b].jpg`, obrázky `icons/frames/sezona-MM[-b].webp` ze `scripts/frame-images.py` (rozměry v `branding/ramecky/rozmery.json`), třída `.frame-art .frame-sezona-…` v `src/input.css`, předem uložené v `sw.js` (`FRAME_ART`). Znak sezóny (logo Mudrlanta v rámečku měsíce: pruh na úvodu, 20. stupeň, odkaz na minulou sezónu) teď ukazuje zdobnější obrázkový rámeček.

#### 151. `avatar-ramp.png` – Rampouch (leden)

Odemkne: Sezónní truhla v lednu (20. stupeň Sezóny Mudrlanta; id `ramp`, přebarvitelné části Šála a Led). Dodáno a zapojeno.

Přiložit: `branding/sova-original.jpg` (vzor stylu)

```text
Cartoon sticker character portrait in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole character. A single funny, delightfully weird, original seasonal character (an object or food brought to life, NOT an animal and NOT a person), shown from the chest up or as a whole small figure, big expressive face looking at the viewer, centered and filling about 85 % of the frame, readable even as a tiny 40 px profile picture (simple bold shapes, no tiny details). Plain solid flat dark grey background, color #2d3034, no gradient, no shadow, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl image only as a style reference (line weight, shading); do not draw the owl and do not copy any existing cartoon character. Character: A living icicle with a frosty grumpy-but-cute face, bushy frost eyebrows, wearing a tiny red knitted scarf, a single drip hanging from its pointy tip, tiny snowflakes around. Colors: icy blue and white, red scarf. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

#### 152. `avatar-kobliz.png` – Masopustní koblížek (únor)

Odemkne: Sezónní truhla v únoru (20. stupeň Sezóny Mudrlanta; id `kobliz`, přebarvitelné části Maska a Serpentina). Dodáno a zapojeno. Dodaný koblížek má uprostřed díru (spíš americká kobliha); případná nová verze může být plný český koblížek bez díry.

Přiložit: `branding/sova-original.jpg` (vzor stylu)

```text
Cartoon sticker character portrait in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole character. A single funny, delightfully weird, original seasonal character (an object or food brought to life, NOT an animal and NOT a person), shown from the chest up or as a whole small figure, big expressive face looking at the viewer, centered and filling about 85 % of the frame, readable even as a tiny 40 px profile picture (simple bold shapes, no tiny details). Plain solid flat dark grey background, color #2d3034, no gradient, no shadow, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl image only as a style reference (line weight, shading); do not draw the owl and do not copy any existing cartoon character. Character: A round sugar-dusted doughnut with jam peeking out, wearing a small sparkly carnival eye mask and a party streamer, cheeky grin. Colors: golden brown, powdered white, raspberry red jam, purple mask. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

#### 153. `avatar-snezen.png` – Sněženka (březen)

Odemkne: Sezónní truhla ve březnu (20. stupeň Sezóny Mudrlanta; id `snezen`, přebarvitelné části Květ a Listy). Dodáno a zapojeno.
**Nová verze (30. 11.):** první dodaný květ připomínal poupě tulipánu a paprsek slunce neměl krémový okraj, proto je ve hře nová kresba
podle upraveného promptu níž (převislý bílý zvonek sněženky na zahnutém stonku, slunce uvnitř okraje samolepky); části Květ a Listy
jsou v `scripts/avatar-icons.py` upravené pro novou kresbu.

Přiložit: `branding/sova-original.jpg` (vzor stylu)

```text
Cartoon sticker character portrait in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole character. A single funny, delightfully weird, original seasonal character (an object or food brought to life, NOT an animal and NOT a person), shown from the chest up or as a whole small figure, big expressive face looking at the viewer, centered and filling about 85 % of the frame, readable even as a tiny 40 px profile picture (simple bold shapes, no tiny details). Plain solid flat dark grey background, color #2d3034, no gradient, no shadow, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl image only as a style reference (line weight, shading); do not draw the owl and do not copy any existing cartoon character. Character: A sleepy snowdrop flower waking up: one drooping white bell-shaped snowdrop blossom hanging down from the top of a curved green stem like a little lamp (three long white outer petals around a small white inner cup with a tiny green tip), a sleepy yawning face on the white blossom, two long narrow green leaves at the base stretching like arms, a little patch of melting snow at its base and one small round pale-yellow sun with short rays peeking from behind the stem; everything inside the cream sticker border, no loose parts floating outside it. Colors: white petals, fresh green, pale yellow sun. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

#### 154. `avatar-kapka.png` – Aprílová kapka (duben)

Odemkne: Sezónní truhla v dubnu (20. stupeň Sezóny Mudrlanta; id `kapka`, přebarvitelné části Kapka a Deštník). Dodáno a zapojeno.

Přiložit: `branding/sova-original.jpg` (vzor stylu)

```text
Cartoon sticker character portrait in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole character. A single funny, delightfully weird, original seasonal character (an object or food brought to life, NOT an animal and NOT a person), shown from the chest up or as a whole small figure, big expressive face looking at the viewer, centered and filling about 85 % of the frame, readable even as a tiny 40 px profile picture (simple bold shapes, no tiny details). Plain solid flat dark grey background, color #2d3034, no gradient, no shadow, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl image only as a style reference (line weight, shading); do not draw the owl and do not copy any existing cartoon character. Character: A mischievous blue raindrop with a prankster grin holding a tiny polka-dot umbrella upside down, a little rainbow arching behind it. Colors: bright blue, yellow umbrella, rainbow. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

#### 155. `avatar-pampel.png` – Pampeliška (květen)

Odemkne: Sezónní truhla v květnu (20. stupeň Sezóny Mudrlanta; id `pampel`, přebarvitelné části Chmýří a Listy). Dodáno a zapojeno. Šedý oblouk (chyba generátoru) vpravo nahoře je ze zdroje smazaný.

Přiložit: `branding/sova-original.jpg` (vzor stylu)

```text
Cartoon sticker character portrait in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole character. A single funny, delightfully weird, original seasonal character (an object or food brought to life, NOT an animal and NOT a person), shown from the chest up or as a whole small figure, big expressive face looking at the viewer, centered and filling about 85 % of the frame, readable even as a tiny 40 px profile picture (simple bold shapes, no tiny details). Plain solid flat dark grey background, color #2d3034, no gradient, no shadow, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl image only as a style reference (line weight, shading); do not draw the owl and do not copy any existing cartoon character. Character: A dandelion seed head with a wild fluffy white 'hairdo' of seeds blowing away in the wind, a happy face, green stem body with two leaf arms. Colors: fluffy white, fresh green, sunny yellow. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

#### 156. `avatar-vysved.png` – Vysvědčení (červen)

Odemkne: Sezónní truhla v červnu (20. stupeň Sezóny Mudrlanta; id `vysved`, přebarvitelné části Mašle a Brýle). Dodáno a zapojeno.

Přiložit: `branding/sova-original.jpg` (vzor stylu)

```text
Cartoon sticker character portrait in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole character. A single funny, delightfully weird, original seasonal character (an object or food brought to life, NOT an animal and NOT a person), shown from the chest up or as a whole small figure, big expressive face looking at the viewer, centered and filling about 85 % of the frame, readable even as a tiny 40 px profile picture (simple bold shapes, no tiny details). Plain solid flat dark grey background, color #2d3034, no gradient, no shadow, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl image only as a style reference (line weight, shading); do not draw the owl and do not copy any existing cartoon character. Character: A rolled school report card scroll tied with a red ribbon bow, wearing cool sunglasses and cheering with tiny arms, confetti around — the joy of the last school day. Colors: cream paper, red ribbon, black sunglasses, colorful confetti. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

#### 157. `avatar-meloun.png` – Meloun (červenec)

Odemkne: Sezónní truhla v červenci (20. stupeň Sezóny Mudrlanta; id `meloun`, přebarvitelné části Dužina a Brýle). Dodáno a zapojeno.

Přiložit: `branding/sova-original.jpg` (vzor stylu)

```text
Cartoon sticker character portrait in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole character. A single funny, delightfully weird, original seasonal character (an object or food brought to life, NOT an animal and NOT a person), shown from the chest up or as a whole small figure, big expressive face looking at the viewer, centered and filling about 85 % of the frame, readable even as a tiny 40 px profile picture (simple bold shapes, no tiny details). Plain solid flat dark grey background, color #2d3034, no gradient, no shadow, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl image only as a style reference (line weight, shading); do not draw the owl and do not copy any existing cartoon character. Character: A juicy watermelon slice with a big smiling face, black seeds like freckles, wearing tiny heart sunglasses, a drop of juice. Colors: watermelon red-pink, green rind, black seeds. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

#### 158. `avatar-hvezda.png` – Padající hvězda (srpen)

Odemkne: Sezónní truhla v srpnu (20. stupeň Sezóny Mudrlanta; id `hvezda`, přebarvitelné části Hvězda a Ohon). Dodáno a zapojeno.

Přiložit: `branding/sova-original.jpg` (vzor stylu)

```text
Cartoon sticker character portrait in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole character. A single funny, delightfully weird, original seasonal character (an object or food brought to life, NOT an animal and NOT a person), shown from the chest up or as a whole small figure, big expressive face looking at the viewer, centered and filling about 85 % of the frame, readable even as a tiny 40 px profile picture (simple bold shapes, no tiny details). Plain solid flat dark grey background, color #2d3034, no gradient, no shadow, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl image only as a style reference (line weight, shading); do not draw the owl and do not copy any existing cartoon character. Character: A cheerful golden shooting star zooming with a sparkly rainbow tail, winking, tiny stars around — the August night sky. Colors: gold, deep night blue tail, rainbow sparkles. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

#### 159. `avatar-aktovk.png` – Školní aktovka (září)

Odemkne: Sezónní truhla v září (20. stupeň Sezóny Mudrlanta; id `aktovk`, přebarvitelné části Aktovka a Kapsa). Dodáno a zapojeno.

Přiložit: `branding/sova-original.jpg` (vzor stylu)

```text
Cartoon sticker character portrait in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole character. A single funny, delightfully weird, original seasonal character (an object or food brought to life, NOT an animal and NOT a person), shown from the chest up or as a whole small figure, big expressive face looking at the viewer, centered and filling about 85 % of the frame, readable even as a tiny 40 px profile picture (simple bold shapes, no tiny details). Plain solid flat dark grey background, color #2d3034, no gradient, no shadow, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl image only as a style reference (line weight, shading); do not draw the owl and do not copy any existing cartoon character. Character: A school backpack brought to life with a big grin, colored pencils sticking out of the top like spiky hair, two strap arms waving, a ruler sticking out. Colors: bright orange backpack, colorful pencils. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

#### 160. `avatar-drakpa.png` – Papírový drak (říjen)

Odemkne: Sezónní truhla v říjnu (20. stupeň Sezóny Mudrlanta; id `drakpa`, přebarvitelné části Drak a Mašličky). Dodáno a zapojeno.

Přiložit: `branding/sova-original.jpg` (vzor stylu)

```text
Cartoon sticker character portrait in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole character. A single funny, delightfully weird, original seasonal character (an object or food brought to life, NOT an animal and NOT a person), shown from the chest up or as a whole small figure, big expressive face looking at the viewer, centered and filling about 85 % of the frame, readable even as a tiny 40 px profile picture (simple bold shapes, no tiny details). Plain solid flat dark grey background, color #2d3034, no gradient, no shadow, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl image only as a style reference (line weight, shading); do not draw the owl and do not copy any existing cartoon character. Character: A diamond-shaped paper kite with a happy face soaring in the wind, its long tail made of little bows fluttering behind, a few autumn leaves around. Colors: red and yellow kite, orange and brown leaves. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

#### 161. `avatar-caj.png` – Hrnek čaje (listopad)

Odemkne: Sezónní truhla v listopadu (20. stupeň Sezóny Mudrlanta; id `caj`, přebarvitelné části Hrnek a Citron). Dodáno a zapojeno.

Přiložit: `branding/sova-original.jpg` (vzor stylu)

```text
Cartoon sticker character portrait in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole character. A single funny, delightfully weird, original seasonal character (an object or food brought to life, NOT an animal and NOT a person), shown from the chest up or as a whole small figure, big expressive face looking at the viewer, centered and filling about 85 % of the frame, readable even as a tiny 40 px profile picture (simple bold shapes, no tiny details). Plain solid flat dark grey background, color #2d3034, no gradient, no shadow, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl image only as a style reference (line weight, shading); do not draw the owl and do not copy any existing cartoon character. Character: A cozy steaming mug of tea with a sleepy content smile, a lemon slice on the rim like a hat, a tea-bag tag hanging over the side, curly steam. Colors: warm teal mug, amber tea, yellow lemon. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

#### 162. `avatar-pernik.png` – Perníček (prosinec)

Odemkne: Sezónní truhla v prosinci (20. stupeň Sezóny Mudrlanta; id `pernik`, přebarvitelné části Poleva a Knoflíky). Dodáno a zapojeno.

Přiložit: `branding/sova-original.jpg` (vzor stylu)

```text
Cartoon sticker character portrait in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole character. A single funny, delightfully weird, original seasonal character (an object or food brought to life, NOT an animal and NOT a person), shown from the chest up or as a whole small figure, big expressive face looking at the viewer, centered and filling about 85 % of the frame, readable even as a tiny 40 px profile picture (simple bold shapes, no tiny details). Plain solid flat dark grey background, color #2d3034, no gradient, no shadow, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl image only as a style reference (line weight, shading); do not draw the owl and do not copy any existing cartoon character. Character: A gingerbread cookie figure with white icing decorations, gumdrop buttons and a mischievous grin, one bite missing from its ear. Colors: warm gingerbread brown, white icing, red and green gumdrops. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

#### 163. `ramecek-sezona-01.png` – sezónní rámeček (leden) – ✅ dodáno ve dvou variantách, zapojeno

Zapojeno: `sezona-01` Lednový – ledový krystalový prsten s velkými vločkami a rampouchy (Sezónní truhla, 20. stupeň); `sezona-01-b` Lednové rampouchy – šedý prsten s vločkami, krystaly a rampouchy (Truhla v půli sezóny, 10. stupeň).

Přiložit: `branding/sova-original.jpg` (vzor stylu)

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading. A circular decorative frame (a ring) seen straight from the front, perfectly round and centered, filling about 92 % of the image; the ring band is about 13 % of the image width thick and may have ornaments sticking out a little on the outside, never inside. The inside of the ring is an EMPTY perfect circle showing only the plain flat dark grey background, color #2d3034: nothing drawn inside, no character, no face, no text. A thin cream-colored sticker border runs along BOTH the outer edge and the inner edge of the ring. Plain solid flat dark grey background #2d3034 everywhere outside the ring, no gradient, no shadow. No text, no letters, no numbers, no logo, no watermark. Use the attached owl image only as a style reference; do not draw the owl. Ring design: a ring of sparkling snowflakes and frosty ice crystals with small icicles hanging from the bottom edge. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

#### 164. `ramecek-sezona-02.png` – sezónní rámeček (únor) – ✅ dodáno ve dvou variantách, zapojeno

Zapojeno: `sezona-02` Únorový – hustý karnevalový věnec z konfet, serpentin a dvou masek (Sezónní truhla, 20. stupeň); `sezona-02-b` Únorové masky – tmavý prsten s konfetami a dvěma maskami (Truhla v půli sezóny, 10. stupeň).

Přiložit: `branding/sova-original.jpg` (vzor stylu)

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading. A circular decorative frame (a ring) seen straight from the front, perfectly round and centered, filling about 92 % of the image; the ring band is about 13 % of the image width thick and may have ornaments sticking out a little on the outside, never inside. The inside of the ring is an EMPTY perfect circle showing only the plain flat dark grey background, color #2d3034: nothing drawn inside, no character, no face, no text. A thin cream-colored sticker border runs along BOTH the outer edge and the inner edge of the ring. Plain solid flat dark grey background #2d3034 everywhere outside the ring, no gradient, no shadow. No text, no letters, no numbers, no logo, no watermark. Use the attached owl image only as a style reference; do not draw the owl. Ring design: a festive carnival ring of colorful confetti, streamers and small feathered masks. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

#### 165. `ramecek-sezona-03.png` – sezónní rámeček (březen) – ✅ dodáno ve dvou variantách, zapojeno

Zapojeno: `sezona-03` Březnový – věneček z růžových, žlutých a bílých petrklíčů a sněženek (Sezónní truhla, 20. stupeň); `sezona-03-b` Březnové sněženky – zelený věneček se sněženkami a žlutými petrklíči (Truhla v půli sezóny, 10. stupeň).

Přiložit: `branding/sova-original.jpg` (vzor stylu)

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading. A circular decorative frame (a ring) seen straight from the front, perfectly round and centered, filling about 92 % of the image; the ring band is about 13 % of the image width thick and may have ornaments sticking out a little on the outside, never inside. The inside of the ring is an EMPTY perfect circle showing only the plain flat dark grey background, color #2d3034: nothing drawn inside, no character, no face, no text. A thin cream-colored sticker border runs along BOTH the outer edge and the inner edge of the ring. Plain solid flat dark grey background #2d3034 everywhere outside the ring, no gradient, no shadow. No text, no letters, no numbers, no logo, no watermark. Use the attached owl image only as a style reference; do not draw the owl. Ring design: a ring of fresh spring flowers: snowdrops, primroses, small green leaves and buds. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

#### 166. `ramecek-sezona-04.png` – sezónní rámeček (duben) – ✅ dodáno ve dvou variantách, zapojeno

Zapojeno: `sezona-04` Dubnový – tmavý prsten s velkou duhou nahoře, mráčky a kapkami (Sezónní truhla, 20. stupeň); `sezona-04-b` Dubnové kapky – modrý prsten plný kapek s malou duhou a mráčky (Truhla v půli sezóny, 10. stupeň).

Přiložit: `branding/sova-original.jpg` (vzor stylu)

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading. A circular decorative frame (a ring) seen straight from the front, perfectly round and centered, filling about 92 % of the image; the ring band is about 13 % of the image width thick and may have ornaments sticking out a little on the outside, never inside. The inside of the ring is an EMPTY perfect circle showing only the plain flat dark grey background, color #2d3034: nothing drawn inside, no character, no face, no text. A thin cream-colored sticker border runs along BOTH the outer edge and the inner edge of the ring. Plain solid flat dark grey background #2d3034 everywhere outside the ring, no gradient, no shadow. No text, no letters, no numbers, no logo, no watermark. Use the attached owl image only as a style reference; do not draw the owl. Ring design: a ring of playful blue raindrops and small clouds with a rainbow arching over the top. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

#### 167. `ramecek-sezona-05.png` – sezónní rámeček (květen) – ✅ dodáno ve dvou variantách, zapojeno

Zapojeno: `sezona-05` Květnový – hustě rozkvetlé třešňové květy s chmýřím (Sezónní truhla, 20. stupeň); `sezona-05-b` Májové květy – tmavý prsten s několika trsy třešňových květů a chmýřím (Truhla v půli sezóny, 10. stupeň).

Přiložit: `branding/sova-original.jpg` (vzor stylu)

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading. A circular decorative frame (a ring) seen straight from the front, perfectly round and centered, filling about 92 % of the image; the ring band is about 13 % of the image width thick and may have ornaments sticking out a little on the outside, never inside. The inside of the ring is an EMPTY perfect circle showing only the plain flat dark grey background, color #2d3034: nothing drawn inside, no character, no face, no text. A thin cream-colored sticker border runs along BOTH the outer edge and the inner edge of the ring. Plain solid flat dark grey background #2d3034 everywhere outside the ring, no gradient, no shadow. No text, no letters, no numbers, no logo, no watermark. Use the attached owl image only as a style reference; do not draw the owl. Ring design: a ring of blooming apple blossoms in pink and white with fluttering petals and dandelion seeds. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

#### 168. `ramecek-sezona-06.png` – sezónní rámeček (červen) – ✅ dodáno ve dvou variantách, zapojeno

Zapojeno: `sezona-06` Červnový – hustý věnec slunečnic se sluncem nahoře a konfetami (Sezónní truhla, 20. stupeň); `sezona-06-b` Červnové slunečnice – žlutý prsten se slunečnicemi, sluncem a konfetami (Truhla v půli sezóny, 10. stupeň).

Přiložit: `branding/sova-original.jpg` (vzor stylu)

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading. A circular decorative frame (a ring) seen straight from the front, perfectly round and centered, filling about 92 % of the image; the ring band is about 13 % of the image width thick and may have ornaments sticking out a little on the outside, never inside. The inside of the ring is an EMPTY perfect circle showing only the plain flat dark grey background, color #2d3034: nothing drawn inside, no character, no face, no text. A thin cream-colored sticker border runs along BOTH the outer edge and the inner edge of the ring. Plain solid flat dark grey background #2d3034 everywhere outside the ring, no gradient, no shadow. No text, no letters, no numbers, no logo, no watermark. Use the attached owl image only as a style reference; do not draw the owl. Ring design: a ring of bright summer sunflowers with school-end confetti and a small sun at the top. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

#### 169. `ramecek-sezona-07.png` – sezónní rámeček (červenec) – ✅ dodáno ve dvou variantách, zapojeno

Zapojeno: `sezona-07` Červencový – moře a pláž se dvěma vlnami, třemi mušlemi, hvězdicí a slunečníkem (Sezónní truhla, 20. stupeň); `sezona-07-b` Červencová pláž – písečný prsten s vlnou, mušlemi, hvězdicí a slunečníkem (Truhla v půli sezóny, 10. stupeň).

Přiložit: `branding/sova-original.jpg` (vzor stylu)

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading. A circular decorative frame (a ring) seen straight from the front, perfectly round and centered, filling about 92 % of the image; the ring band is about 13 % of the image width thick and may have ornaments sticking out a little on the outside, never inside. The inside of the ring is an EMPTY perfect circle showing only the plain flat dark grey background, color #2d3034: nothing drawn inside, no character, no face, no text. A thin cream-colored sticker border runs along BOTH the outer edge and the inner edge of the ring. Plain solid flat dark grey background #2d3034 everywhere outside the ring, no gradient, no shadow. No text, no letters, no numbers, no logo, no watermark. Use the attached owl image only as a style reference; do not draw the owl. Ring design: a beach ring made of a curling turquoise wave, seashells, a starfish and a tiny beach umbrella. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

#### 170. `ramecek-sezona-08.png` – sezónní rámeček (srpen) – ✅ dodáno ve dvou variantách, zapojeno

Zapojeno: `sezona-08` Srpnový – noční nebe se zlatými padajícími hvězdami (Sezónní truhla, 20. stupeň); `sezona-08-b` Srpnová noc – noční nebe s fialovými kometami a hvězdami (Truhla v půli sezóny, 10. stupeň).

Přiložit: `branding/sova-original.jpg` (vzor stylu)

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading. A circular decorative frame (a ring) seen straight from the front, perfectly round and centered, filling about 92 % of the image; the ring band is about 13 % of the image width thick and may have ornaments sticking out a little on the outside, never inside. The inside of the ring is an EMPTY perfect circle showing only the plain flat dark grey background, color #2d3034: nothing drawn inside, no character, no face, no text. A thin cream-colored sticker border runs along BOTH the outer edge and the inner edge of the ring. Plain solid flat dark grey background #2d3034 everywhere outside the ring, no gradient, no shadow. No text, no letters, no numbers, no logo, no watermark. Use the attached owl image only as a style reference; do not draw the owl. Ring design: a ring of deep night sky with shooting stars streaking around it and twinkling golden stars. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

#### 171. `ramecek-sezona-09.png` – sezónní rámeček (září) – ✅ dodáno ve dvou variantách, zapojeno

Zapojeno: `sezona-09` Zářijový – tmavý prsten plný pastelek s pravítkem a listím (Sezónní truhla, 20. stupeň); `sezona-09-b` Zářijové pastelky – tmavý prsten s několika pastelkami, pravítkem a listím (Truhla v půli sezóny, 10. stupeň).

Přiložit: `branding/sova-original.jpg` (vzor stylu)

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading. A circular decorative frame (a ring) seen straight from the front, perfectly round and centered, filling about 92 % of the image; the ring band is about 13 % of the image width thick and may have ornaments sticking out a little on the outside, never inside. The inside of the ring is an EMPTY perfect circle showing only the plain flat dark grey background, color #2d3034: nothing drawn inside, no character, no face, no text. A thin cream-colored sticker border runs along BOTH the outer edge and the inner edge of the ring. Plain solid flat dark grey background #2d3034 everywhere outside the ring, no gradient, no shadow. No text, no letters, no numbers, no logo, no watermark. Use the attached owl image only as a style reference; do not draw the owl. Ring design: a ring of colored pencils, a ruler and a few early autumn leaves around a school theme. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

#### 172. `ramecek-sezona-10.png` – sezónní rámeček (říjen) – ✅ dodáno ve dvou variantách, zapojeno

Zapojeno: `sezona-10` Říjnový – hustý věnec podzimního listí se dvěma malými draky (Sezónní truhla, 20. stupeň); `sezona-10-b` Říjnoví draci – tmavý prsten s listím a dvěma velkými draky (Truhla v půli sezóny, 10. stupeň).

Přiložit: `branding/sova-original.jpg` (vzor stylu)

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading. A circular decorative frame (a ring) seen straight from the front, perfectly round and centered, filling about 92 % of the image; the ring band is about 13 % of the image width thick and may have ornaments sticking out a little on the outside, never inside. The inside of the ring is an EMPTY perfect circle showing only the plain flat dark grey background, color #2d3034: nothing drawn inside, no character, no face, no text. A thin cream-colored sticker border runs along BOTH the outer edge and the inner edge of the ring. Plain solid flat dark grey background #2d3034 everywhere outside the ring, no gradient, no shadow. No text, no letters, no numbers, no logo, no watermark. Use the attached owl image only as a style reference; do not draw the owl. Ring design: a ring of swirling orange, red and brown autumn leaves with two small paper kites flying along it. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

#### 173. `ramecek-sezona-11.png` – sezónní rámeček (listopad) – ✅ dodáno ve dvou variantách, zapojeno

Zapojeno: `sezona-11` Listopadový – tmavý prsten s mnoha svítícími lampiony, listím a mlhou (Sezónní truhla, 20. stupeň); `sezona-11-b` Listopadové lampiony – tmavý prsten se sedmi velkými lampiony a mlhou (Truhla v půli sezóny, 10. stupeň).

Přiložit: `branding/sova-original.jpg` (vzor stylu)

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading. A circular decorative frame (a ring) seen straight from the front, perfectly round and centered, filling about 92 % of the image; the ring band is about 13 % of the image width thick and may have ornaments sticking out a little on the outside, never inside. The inside of the ring is an EMPTY perfect circle showing only the plain flat dark grey background, color #2d3034: nothing drawn inside, no character, no face, no text. A thin cream-colored sticker border runs along BOTH the outer edge and the inner edge of the ring. Plain solid flat dark grey background #2d3034 everywhere outside the ring, no gradient, no shadow. No text, no letters, no numbers, no logo, no watermark. Use the attached owl image only as a style reference; do not draw the owl. Ring design: a ring of glowing paper lanterns on a string with soft mist and falling autumn leaves. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

#### 174. `ramecek-sezona-12.png` – sezónní rámeček (prosinec) – ✅ dodáno ve dvou variantách, zapojeno

Zapojeno: `sezona-12` Prosincový – jehličnatý věnec s mnoha baňkami, perníčky a světýlky (Sezónní truhla, 20. stupeň); `sezona-12-b` Prosincové perníčky – jehličnatý věnec se dvěma velkými perníčky, baňkami a světýlky (Truhla v půli sezóny, 10. stupeň).

Přiložit: `branding/sova-original.jpg` (vzor stylu)

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading. A circular decorative frame (a ring) seen straight from the front, perfectly round and centered, filling about 92 % of the image; the ring band is about 13 % of the image width thick and may have ornaments sticking out a little on the outside, never inside. The inside of the ring is an EMPTY perfect circle showing only the plain flat dark grey background, color #2d3034: nothing drawn inside, no character, no face, no text. A thin cream-colored sticker border runs along BOTH the outer edge and the inner edge of the ring. Plain solid flat dark grey background #2d3034 everywhere outside the ring, no gradient, no shadow. No text, no letters, no numbers, no logo, no watermark. Use the attached owl image only as a style reference; do not draw the owl. Ring design: a festive ring of evergreen garland with red and gold baubles, gingerbread cookies and small twinkling lights. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

#### 175–176. Sezónní truhly podle ročních období (zavřená a otevřená) – ✅ dodáno, zapojeno (všechna čtyři období)

Sezónní truhla na 20. stupni sezóny má čtyři podoby podle ročního období měsíce: **zima** (prosinec–únor), **jaro** (březen–květen), **léto** (červen–srpen), **podzim** (září–listopad). Každá je zavřená (č. 175) a otevřená (č. 176). Soubory pojmenuj `branding/ikony/truhla-<období>.png` a `truhla-<období>-otevrena.png` (období: `zima`, `jaro`, `leto`, `podzim`). Dokud obrázky období nejsou, ukáže se obyčejná truhla. Dodat jde po jednom období.

Postup: nejdřív zavřenou truhlu (přiložit `branding/sova-original.jpg` jako vzor stylu), pak otevřenou (přiložit **vygenerovanou zavřenou truhlu stejného období**, ať sedí tvar i pohled). Aby truhly k sobě ladily, je dobré pro další období přiložit i první hotovou truhlu jako vzor tvaru.

##### 175-zima. `truhla-zima.png` – Zimní truhla (prosinec, leden, únor), zavřená

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl image only as a style reference (line weight, colors, shading); do not draw the owl. Subject: A special festive treasure chest, more precious than an ordinary one, seen from a slight three-quarter front view, lid firmly closed, a big sparkling gem lock in the front, simple bold shapes readable even as a small 64 px icon. Season: WINTER. Frosty pale-blue wood with polished silver bands and corners, a thick cap of fluffy white snow on the lid with a few small icicles hanging from its edge, a round silver medallion with a snowflake on the lid, an ice-blue crystal gem lock, a few tiny floating snowflakes. Colors: icy blue, white, silver. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

##### 176-zima. `truhla-zima-otevrena.png` – Zimní truhla, otevřená

```text
Edit the attached image. Keep the chest EXACTLY the same size, position, perspective, colors and style. Only open the lid (tilted back) and fill the opening with a bright icy-blue and white glow, with small snowflakes and sparkles rising out of the chest. Do not add anything else, no items inside. Keep the plain flat dark grey background #2d3034 and the thin cream sticker border.
```

##### 175-jaro. `truhla-jaro.png` – Jarní truhla (březen, duben, květen), zavřená

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl image only as a style reference (line weight, colors, shading); do not draw the owl. Subject: A special festive treasure chest, more precious than an ordinary one, seen from a slight three-quarter front view, lid firmly closed, a big sparkling gem lock in the front, simple bold shapes readable even as a small 64 px icon. Season: SPRING. Light honey-colored wood with polished gold bands and corners, wrapped in a fresh green vine with small white snowdrops and yellow primroses blooming on the lid, a round gold medallion with a blossom on the lid, a pink gem lock, a few floating pink petals. Colors: fresh green, soft pink, warm gold. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

##### 176-jaro. `truhla-jaro-otevrena.png` – Jarní truhla, otevřená

```text
Edit the attached image. Keep the chest EXACTLY the same size, position, perspective, colors and style. Only open the lid (tilted back) and fill the opening with a soft warm golden-green glow, with pink petals, tiny flowers and sparkles rising out of the chest. Do not add anything else, no items inside. Keep the plain flat dark grey background #2d3034 and the thin cream sticker border.
```

##### 175-leto. `truhla-leto.png` – Letní truhla (červen, červenec, srpen), zavřená

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl image only as a style reference (line weight, colors, shading); do not draw the owl. Subject: A special festive treasure chest, more precious than an ordinary one, seen from a slight three-quarter front view, lid firmly closed, a big sparkling gem lock in the front, simple bold shapes readable even as a small 64 px icon. Season: SUMMER. Sun-bleached turquoise wood with polished gold bands and corners, a few seashells and a small starfish stuck to the lid, a round gold medallion with a simple sun symbol (no face) on the lid, a bright orange gem lock, a few sun sparkles. Colors: turquoise, sunny yellow, warm orange, gold. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

##### 176-leto. `truhla-leto-otevrena.png` – Letní truhla, otevřená

```text
Edit the attached image. Keep the chest EXACTLY the same size, position, perspective, colors and style. Only open the lid (tilted back) and fill the opening with a bright sunny yellow-orange glow, with sun sparkles and little golden rays rising out of the chest. Do not add anything else, no items inside. Keep the plain flat dark grey background #2d3034 and the thin cream sticker border.
```

##### 175-podzim. `truhla-podzim.png` – Podzimní truhla (září, říjen, listopad), zavřená

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl image only as a style reference (line weight, colors, shading); do not draw the owl. Subject: A special festive treasure chest, more precious than an ordinary one, seen from a slight three-quarter front view, lid firmly closed, a big sparkling gem lock in the front, simple bold shapes readable even as a small 64 px icon. Season: AUTUMN. Warm dark-brown wood with polished copper bands and corners, a few red, orange and yellow maple leaves and two acorns lying on the lid, a round copper medallion with a maple leaf on the lid, an amber gem lock, a few floating leaves. Colors: warm brown, orange, red, copper, amber. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

##### 176-podzim. `truhla-podzim-otevrena.png` – Podzimní truhla, otevřená

```text
Edit the attached image. Keep the chest EXACTLY the same size, position, perspective, colors and style. Only open the lid (tilted back) and fill the opening with a warm amber-orange glow, with small autumn leaves and sparkles swirling up out of the chest. Do not add anything else, no items inside. Keep the plain flat dark grey background #2d3034 and the thin cream sticker border.
```
