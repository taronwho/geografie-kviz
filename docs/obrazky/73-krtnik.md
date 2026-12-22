## 73. Hnízdo – legendární tvor krtník a Hrbolaté vejce (č. 2082–2108)

**Stav: vygenerováno, zapojeno (19. 12. 2026).** Třetí legendární tvor (`docs/SOVICKA.md` oddíl 28): **krtník** z románu Borise Viana
Červená tráva (L'Herbe rouge, 1950, ve francouzském originálu *ouapiti*) z **Hrbolatého vejce**. Navazuje na zkoušku v oddílu 72:
předlohu dospělého dodal správce (`branding/navrhy-gemini/krtnik-5-predloha.jpg` = `branding/hnizdo/hnizdo-krtnik-5.png`), návrhy
fáze 2, 3 a zavřených očí dospělého z oddílu 72 šly do hry beze změny (`hnizdo-krtnik-2.png`, `-3.png`, `-5-zavrene.png`).

Celkem **27 nových obrázků** (Gemini-obrazky, model Nano Banana 2 Lite `lite`, 1K, jedna varianta, každý jen jednou, nic se
neopakovalo): vejce (č. 2082), nová fáze 1 a fáze 4 (č. 2083–2084), 19 výrazů (č. 2085–2103) a vzor Vosková: tělo a 4 výrazy
(č. 2104–2108). Pootevřené oko (`mrk`), masky scény, skořápky a přebarvení do 13 barev (300 souborů v `icons/hnizdo/barvy/`,
asi 2,9 MiB; krtník nemá křídla) udělaly skripty `scripts/hnizdo-art.py` a `scripts/hnizdo-barvy.py krtnik`.

**Cena:** vstup 38 819 tokenů, výstup 37 066 tokenů, podle ceníku Googlu (oddíl 72) asi **1,12 $** (nástroj odhaduje 0,034 $ za
obrázek, tedy 0,92 $). Se zkouškou z oddílu 72 stál celý krtník asi 1,3 $. **Batch** (`submit_image_batch`, poloviční cena) nešel
použít: nebere přiložené obrázky a každý obrázek tady předlohu potřeboval (vejce velikost šedého vejce, fáze maskota a dospělého,
výrazy a vzor hotové tělo). Přílohy: maskot `branding/sova-original.jpg`, šedé vejce `branding/hnizdo/vejce-ovalne-hladke.png`
a předloha z větve `ccr-1065f6ff-x6y4mz` přes `raw.githubusercontent.com`; výrazy nové fáze 1 a 4 a vzoru přes dočasnou adresu
výsledku, kterou vrátil nástroj.

**Opravy a odchylky:**
- **Fáze 1** z oddílu 72 byla natočená bokem a měla ocásek. Nová (č. 2083) má v promptu větu „Important: clearly a newborn baby …
  perfectly symmetric … absolutely no tail“ a vyšla souměrná, bez ocasu. Starý návrh zůstal jen v `branding/navrhy-gemini/`.
- Zavřené oči fáze 1 (č. 2085) mají kolem čárek zelené víčko v barvě kůže, vrstva s očima to přenese správně; ponecháno.
- Vejce vyšlo přesně ve velikosti ostatních vajec (obrys 198–826 × 117–904 px jako `vejce-ovalne-hladke`).
- **Krémové zbytky mezi bodlinami ve scéně** (hlášení hráče 19. 12. 2026, fáze 4 a 5): krémový okraj samolepky vyplnil mezery mezi
  dlouhými bodlinami hlouběji, než sahá výplň masky scény od okraje (`SCENE_REACH` 19 px), a v hnízdě zůstal vidět. Opraveno ve skriptu
  bez nového generování: u druhů v `SCENE_CREAM_FLOOD` (`scripts/hnizdo-art.py`, zatím jen krtník) patří k okolí i všechno krémové,
  co s ním souvisí přes krémové pixely. Masky `hnizdo-krtnik-*-scena.webp` jsou nové (platí i pro všechny barvy), těla se nezměnila.

### Vejce podle knihy

Kniha vejce nepopisuje (krtník se v ní jen objeví a schová), proto vejce skládá to, co o něm Vian píše: „Krtník je zelený, má
kulaté bodliny, a když ho hodíš do vody, udělá plop.“ Bydlí pod velkým kamenem, ze tří čtvrtin zahrabaným, s malou dokonale
čtvercovou dírkou nahoře, a vylézá přesně na čtvrté pípnutí časového signálu („strašně citlivý na čas“). Louka kolem je z červené
trávy. Vejce je proto **šedozelený oblázek porostlý mechem** (kámen, pod kterým bydlí), posetý **kulatými zelenými hrbolky** (bodliny,
které teprve rostou), s **čtvercovou dírkou** nahoře a **stébly červené trávy** u spodku. Popis ve hře jen o vejci, bez spoileru:
„Šedozelené s kulatými hrbolky a čtvercovou dírkou.“

### Vzor Vosková

Výjimečný vzor jen pro krtníka (`tier: 'vzor'`, padá s třpytivou), podle květin z Vianovy louky, které jsou „jako koule z voňavého
vosku“: tělo a bodliny lesklý růžově červený vosk jako svíčka, obličej a bříško krémový broskvový vosk, kuličky na koncích bodlin
voskové perličky střídavě krémové, růžové a medové. Proměna „Je z něj Voskový krtník!“.

### Prompty

Výrazy (č. 2085–2103 a 2105–2108) mají prompty z oddílu 46 beze změny (níže pro úplnost), přiložené jen tělo té fáze (u vzoru tělo
vzoru). Dospělý `hnizdo-krtnik-5.png` je předloha správce, výrazy dospělého úprava předlohy.

| č. | Soubor | Co | Přílohy |
|---|---|---|---|
| 2082 | `vejce-hrbolate.png` | Hrbolaté vejce | maskot, šedé vejce |
| 2083 | `hnizdo-krtnik-1.png` | fáze 1 mláďátko | maskot, předloha |
| 2084 | `hnizdo-krtnik-4.png` | fáze 4 dospívající | maskot, předloha |
| 2085–2088 | `hnizdo-krtnik-1-{zavrene,stastne,smutne,velke}.png` | výrazy fáze 1 | č. 2083 |
| 2089–2092 | `hnizdo-krtnik-2-{zavrene,stastne,smutne,velke}.png` | výrazy fáze 2 | `navrhy-gemini/krtnik-2.jpg` |
| 2093–2096 | `hnizdo-krtnik-3-{zavrene,stastne,smutne,velke}.png` | výrazy fáze 3 | `navrhy-gemini/krtnik-3.jpg` |
| 2097–2100 | `hnizdo-krtnik-4-{zavrene,stastne,smutne,velke}.png` | výrazy fáze 4 | č. 2084 |
| 2101–2103 | `hnizdo-krtnik-5-{stastne,smutne,velke}.png` | výrazy dospělého (zavřené z oddílu 72) | předloha |
| 2104 | `barvy/hnizdo-krtnik-5-voskova.png` | vzor Vosková | předloha |
| 2105–2108 | `barvy/hnizdo-krtnik-5-{zavrene,stastne,smutne,velke}-voskova.png` | výrazy vzoru | č. 2104 |

### 2082. `vejce-hrbolate.png` – Hrbolaté vejce

Od 22. 12. 2026 překreslené, nová podoba a prompt jsou v oddílu [105](105-krasna-super-vejce.md).

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl mascot ONLY as a style reference and do NOT draw the owl. Use the attached plain grey egg ONLY for the size, position and outline thickness: draw the new egg at the same size and place, but with its own colors and pattern. Subject: a whimsical fairy-tale egg that looks like a small mossy pebble: a smooth stone-grey shell with a soft moss-green tint, covered all over with small round leaf-green bumps, each bump a tiny short stub with a perfectly round ball tip like a pinhead (like little spikes that are just beginning to grow), spread evenly over the shell; at the very top of the egg one small, perfectly square dark hole, neat and sharp-edged like a tiny window; three or four thin blades of bright red grass leaning against the bottom of the egg; a soft white highlight on the shell. The egg stands upright, slightly turned to the right, its bottom resting on an invisible line at about 88 % of the image height; no nest, no straw, no shadow, and nothing around the egg: no glow, no sparkles, no bubbles floating outside its outline (the game adds its own shimmer). Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

### 2083. `hnizdo-krtnik-1.png` – fáze 1 mláďátko

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl mascot ONLY as a style reference (line thickness, shading, cute cartoon proportions). Do NOT copy the mascot character and do NOT draw an owl: no monocle, no chain, no robe, no cap, no clothes, no accessories, no owl face – this is a cute invented creature from a whimsical fairy tale called the Krtnik (an invented animal: not a mole, not a hedgehog, not a cactus, not a sea urchin, not a frog). Pose (identical in every image of this set): sitting upright on its short hind legs and facing the viewer, the small front paws resting on its round belly, both feet visible, standing on nothing with its feet resting on an invisible line at about 88 % of the image height, eyes wide open, clearly separated and fully visible, looking straight at the viewer, mouth closed (a small gentle smile line), calm content expression. No ground, no water, no nest, no props, no shadow. The second attached image shows the same creature as a grown-up adult: keep its species, colors, markings and eye color, but draw it much younger, at the growth stage described here, with clearly different body proportions than the adult. Creature: a small plump creature with a round, ball-shaped leaf-green body, the head merged with the body without a neck, short spikes radiating around the head, back and sides – every spike a short darker green stub ending in a perfectly round ball tip like a pinhead, a smooth pale mint-green face and belly without spikes, big round friendly dark brown eyes with a white shine, a tiny rounded snout with two small nostrils, no visible ears, short stubby legs with round toes, tiny front paws, no tail. Growth stage 1 of 5 – newly hatched baby: a tiny round chubby body, a very oversized head and huge round eyes in the species' eye color, tiny stubby limbs, only five to seven very short soft spikes with small round tips on the top of the head. Important: clearly a newborn baby and not the adult: the head bigger than the rest of the body, huge eyes filling a large part of the face, the body smaller and rounder than the adult's; the whole body faces the viewer straight on and is perfectly symmetric (not turned to the side), both feet side by side, absolutely no tail. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

### 2084. `hnizdo-krtnik-4.png` – fáze 4 dospívající

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl mascot ONLY as a style reference (line thickness, shading, cute cartoon proportions). Do NOT copy the mascot character and do NOT draw an owl: no monocle, no chain, no robe, no cap, no clothes, no accessories, no owl face – this is a cute invented creature from a whimsical fairy tale called the Krtnik (an invented animal: not a mole, not a hedgehog, not a cactus, not a sea urchin, not a frog). Pose (identical in every image of this set): sitting upright on its short hind legs and facing the viewer, the small front paws resting on its round belly, both feet visible, standing on nothing with its feet resting on an invisible line at about 88 % of the image height, eyes wide open, clearly separated and fully visible, looking straight at the viewer, mouth closed (a small gentle smile line), calm content expression. No ground, no water, no nest, no props, no shadow. The second attached image shows the same creature as a grown-up adult: keep its species, colors, markings and eye color, but draw it a little younger, at the growth stage described here. Creature: a small plump creature with a round, ball-shaped leaf-green body, the head merged with the body without a neck, short spikes radiating around the head, back and sides – every spike a short darker green stub ending in a perfectly round ball tip like a pinhead, a smooth pale mint-green face and belly without spikes, big round friendly dark brown eyes with a white shine, a tiny rounded snout with two small nostrils, no visible ears, short stubby legs with round toes, tiny front paws, no tail. Growth stage 4 of 5 – adolescent: almost adult size and nearly the adult look, a slightly slimmer, taller body than the adult, the head a little bigger in proportion than the adult's, eyes still a bit larger than the adult's, a full ring of spikes with round tips around the head and body but each spike a little shorter than the adult's. Important: the whole body faces the viewer straight on and is symmetric, like the attached adult, no tail. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

### 2104. `barvy/hnizdo-krtnik-5-voskova.png` – vzor Vosková

```text
Edit the attached creature image. Keep absolutely everything identical – the same round spiky creature, pose, size, position, silhouette, outline thickness, every spike and its round ball tip in the same place, face shape, snout, smile, eyes and eye color, paws, feet, sticker border and plain dark grey background #2d3034 – and change ONLY the colors of its body into a magical wax look inspired by a fairy-tale meadow of red grass: the spiky body and the spike stubs in a warm glossy rose-red like polished candle wax, with soft creamy highlights; the smooth face and belly in a pale creamy peach wax color; every round ball tip at the end of the spikes turned into a tiny glossy wax bead in alternating cream-white, pale pink and soft honey-yellow, like little scented wax flowers. Keep the same flat cartoon cel shading and the same dark maroon outline. Do not move, resize, crop or redraw anything else. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

### Výrazy (oddíl 46)

`zavrene`:

```text
Edit the attached creature image. Keep absolutely everything identical – the same creature, pose, size, position, body, colors, markings, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes peacefully closed, drawn as gentle downward-curved lines, the eyelids in the surrounding skin, scale, metal or feather color, a relaxed sleepy face. Do not move, resize, crop or redraw anything else, and keep the eye color of the attached image. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

`stastne`:

```text
Edit the attached creature image. Keep absolutely everything identical – the same creature, pose, size, position, body, colors, markings, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes happily squeezed shut as upward-curved arcs like ^ ^, a joyful smiling face. Do not move, resize, crop or redraw anything else, and keep the eye color of the attached image. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

`smutne`:

```text
Edit the attached creature image. Keep absolutely everything identical – the same creature, pose, size, position, body, colors, markings, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes open but sad: the eyelids drooping halfway down towards the outer corners, the pupils looking slightly down, a small shine in the eyes, a sad face, no tears. Do not move, resize, crop or redraw anything else, and keep the eye color of the attached image. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

`velke`:

```text
Edit the attached creature image. Keep absolutely everything identical – the same creature, pose, size, position, body, colors, markings, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes opened extra wide and round with large pupils and two big white sparkle highlights in each eye, an eager hopeful look. Do not move, resize, crop or redraw anything else, and keep the eye color of the attached image. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```
