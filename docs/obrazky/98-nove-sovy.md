## 98. Hnízdo – čtyři běžné sovy ze světa: sýček králičí, výr virginský, puštík brýlatý a výreček americký přes Gemini (č. 3460–3579)

**Stav: vytvořeno, převedeno a zapojeno (22. 12. 2026, schéma 99).** Popis ve hře je v `docs/sovicka/91-nove-sovy.md`. Každá sova má pět
fází, u každé fáze čtyři výrazy (zavřené, šťastné, smutné a velké oči), od fáze 2 křídla a jedno přírodní vejce, dohromady 120 obrázků
v `branding/hnizdo/`. Pootevřené oko (`-mrk`) skládá `scripts/hnizdo-art.py` z těla a zavřených očí. Čísla 3454 až 3459 zůstala volná.

**Zdroj a cena:** Gemini, Nano Banana 2 Lite (`lite`), 1K, 1 : 1. ElevenLabs ani Higgsfield se nepoužily.

- Dávka `batches/0pnpbzx9homanowqmh3c6mchvo93r3jd5s62` (`mudrlant-nove-sovy-faze-a-vejce`): 16 těl fází 1 až 4 a 4 vejce jen podle textu,
  20 z 20 hotových, 19 použitých (výr virginský 1 se později nahradil), asi 0,34 $.
- `generate_image`: 118 obrázků po asi 0,034 $ (4 dospělí, 80 výrazů, 16 křídel, opravy vadných a 5 obrázků nové hlavy výra 1), asi 4,01 $.
- **Celkem asi 4,4 $.** Skutečnou cenu nástroj nevrací, odhad je podle ceníku Lite.

### Co se povedlo a co ne

- **Dospělí** vyšli všichni čtyři na první pokus a od dnešních 15 sov se poznají na první pohled: sýček králičí dlouhýma nohama, výr
  virginský oušky daleko od sebe a bílou náprsenkou, puštík brýlatý bílými brýlemi na tmavé hlavě, výreček americký rezavým peřím.
- **Křídla** u sýčka králičího a výra virginského se opakovala: generátor nechal na těle složené křídlo a přidal další dvě. Pomohlo do
  zadání napsat, že sova má přesně dvě křídla a žádné složené na těle nezůstává.
- **Výr virginský 1 má novou hlavu.** Zadání dávky chtělo hlavu nahoře plochou a tělo vyšlo hranaté se zářezy po stranách, jako by mělo
  čepici. Nové tělo vzniklo přes `generate_image` s kulatou hlavou a dvěma malými chomáčky prachového peří, k němu znovu všechny
  výrazy. Předlohou je puštík vousatý 1 (stejný postoj): původní tělo už server Gemini nedržel a v repozitáři na GitHubu ještě nebylo.
- **Směr:** část obrázků z dávky měla bližší křídlo vlevo. Fáze sýčka 1, 3 a 4, výra 2, puštíka 1 a výrečka 2 se zrcadlí (tělo, výrazy
  i křídla), takže všechny fáze stojí stejně.
- **Ruční opravy zdrojů skriptem bez generování:**
  - Výrazy, ve kterých se změnilo víc než oči (sýček 3 a 4 šťastný, výr 2 až 4 šťastný, výr 4 zavřený, výreček 2 a 4 šťastný): na otevřené oko
    těla se položila barva obličeje a na ni jen čára oka z výrazu. Podobně výr 5 šťastný.
  - Výr virginský 1: odlesk oka na zavřeném víčku a tmavý klínek v krémové mezeře mezi nohama pryč.
  - Puštík brýlatý 5: tenká čárka uprostřed břicha pryč ve všech vrstvách.
  - Chomáčky prachového peří přes obrys hlavy (puštík brýlatý 4, výr 4, výreček 4) se nahradily hladkým obrysem temene, u sýčka 3 a výrečka 3
    se přerušený obrys doplnil a zbytky chomáčků za ním zmizely. Jinak by vyříznutí krémového okraje vykouslo kus hlavy.
  - Uzavřená krémová mezera mezi nohama (puštík brýlatý 5, výreček 4) má uprostřed barvu pozadí, takže ji převod vyřízne.

### Převod a kontrola

- `scripts/hnizdo-art.py`: všechny čtyři druhy jsou v `SCENE_CREAM_FLOOD` (krémový okraj samolepky zmizí i mezi nohama a pod křídly),
  dospělý výr virginský v `DARK_OUTLINE` (obrys má skoro černý místo vínového).
- `scripts/vejce-obrys.py`: obrysy čtyř vajec v `nest-lihnuti-ui.js`. Vejce jsou oblá, nic přes obrys nevyčnívá.
- **Přebarvení** (`scripts/hnizdo-barvy.py`, sovy mají jen skutečné formy a dospělá Měsíční):
  - *Sýček králičí a výr virginský*: jen Měsíční podle stejného pravidla jako dnešní sovy. Výr má navíc strop sytosti (`ctop` 0,045),
    protože rezavý závoj by na šedém peří zářil sytě modře.
  - *Puštík brýlatý*: jen Měsíční. Tmavě hnědé peří se barví jako tmavé (`dark`), okrové břicho k tomu zbělá do stříbřita (nový klíč
    `pale`: od které výšky, které odstíny, od jaké sytosti) a světlé čáry zavřených a šťastných očí ztmavnou na barvu obrysu (nový klíč
    `lids`), jinak by na světlé hlavě nebyly vidět.
  - *Výreček americký*: Šedá a Měsíční. Rezavé peří je sytější než u jiných sov, proto má vyšší `cmax` (0,4). Nový klíč `whole` barví
    mladší fáze po celém těle, protože s odezníváním shora dolů měla šedá hlava rezavá křídla. V Měsíční má výreček
    slabší nádech (`over`), protože ze sytého rezavého peří vycházel moc modrý.
  - Klíč `eyeline` (sýček králičí, výr virginský a výreček americký): vínové čáry kolem očí zůstanou tmavé, jen ztratí barvu, a jejich
    měkký kraj přejde do nové barvy peří. Bez něj zůstal kolem očí rezavý proužek.
- Kontrola archy ve zvětšení 2×: pět fází × tělo, čtyři výrazy, pootevřené oko a křídla, na světlém i tmavém pozadí s maskou scény.

### Prompty

#### Dospělí (`generate_image` s předlohami)

Předlohy: `branding/sova-original.jpg` a dospělá sova z téže sady (`hnizdo-trpaslici-5.png`, `hnizdo-vyr-5.png`, `hnizdo-pustik-5.png`,
`hnizdo-vyrecek-5.png`) z commitu `b713a535`. Společný začátek:

```text
Cartoon sticker illustration in exactly the same art style as the attached images: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. The first attached image (an owl mascot) and the second attached image (a small owl from the same sticker set) are ONLY style references: match their line thickness, shading, sticker border and cute cartoon proportions. Do NOT copy either character: no monocle, no chain, no robe, no cap, no clothes, no accessories. This is a natural wild owl of a different species. Pose (identical in every owl image of this set): standing upright and facing the viewer, the body turned slightly to the right, wings folded at its sides, both feet visible, standing on nothing with its feet resting on an invisible line at about 88 % of the image height, both eyes wide open, clearly separated and fully visible, looking straight at the viewer, beak closed, calm content expression. No ground, no burrow, no branch, no nest, no props, no shadow.
```

**Sýček králičí**

```text
Species: a Burrowing Owl (Athene cunicularia), a small ground-dwelling owl of the American prairies. Its most important feature: VERY LONG, slim, almost bare pale grey-beige legs, clearly visible and taking about one third of the whole height of the bird, so the small body stands high above the ground like on stilts. A round flat-topped head with absolutely no ear tufts, thick bold snow-white eyebrows, a broad snow-white chin and throat patch like a white scarf with a dark brown collar line under it, big bright lemon-yellow eyes with black pupils, a small pale greenish-yellow beak. Warm sandy-brown back, head and wings with many round white spots, creamy white breast and belly with neat sandy-brown horizontal bars, a very short tail. Growth stage 5 of 5 – adult: full adult plumage with accurate species markings, proud calm posture, eyes slightly larger than in reality for a friendly cartoon look. Square image, aspect ratio 1:1, 1024 × 1024 px.
```

**Výr virginský**

```text
Species: a Great Horned Owl (Bubo virginianus) of North America, a big strong barrel-shaped owl. Most important features: two WIDE, big, upright ear tufts set far apart at the outer corners of the head like two horns, dark brown with grey; a rusty-cinnamon facial disc with a thick black border on both sides; a large bright snow-white throat patch like a wide white bib across the upper chest; cool grey-brown plumage, not orange; the breast and belly pale greyish-white with many fine dark brown HORIZONTAL bars; mottled grey, brown and black wings; bright yellow eyes with black pupils, thin white V-shaped lines above the beak, a dark grey beak, thick fluffy buff-white feathered legs and feet with dark talons. Growth stage 5 of 5 – adult: full adult plumage with accurate species markings, proud calm posture, eyes slightly larger than in reality for a friendly cartoon look. Square image, aspect ratio 1:1, 1024 × 1024 px.
```

**Puštík brýlatý**

```text
Species: a Spectacled Owl (Pulsatrix perspicillata) from the rainforests of Central and South America. Most important features: a big smooth round head with no ear tufts, the whole head and face in dark chocolate brown, and on the dark face two bold snow-white feather markings that look like a pair of white spectacles: thick white crescent eyebrows that continue down along the inner side of each eye and curve below it towards the beak. Big round eyes with golden-orange irises and black pupils, a pale cream-yellow beak, a white half-collar patch under the chin. Back, wings and a broad band across the upper chest are plain dark chocolate brown without spots, the breast and belly below the band are plain warm golden-buff yellow without any streaks, the feathered legs are buff, pale toes with dark claws. Growth stage 5 of 5 – adult: full adult plumage with accurate species markings, proud calm posture, eyes slightly larger than in reality for a friendly cartoon look. Square image, aspect ratio 1:1, 1024 × 1024 px.
```

**Výreček americký**

```text
Species: an Eastern Screech Owl (Megascops asio) of North America in its famous red (rufous) form, a small stocky owl with a big head and almost no neck. Most important features: bright fox-red, brick-rust plumage on the head, back and wings; two short pointed upright ear tufts, fox-red; a rusty-red face with a thin black line on each side of the facial disc and white eyebrows and white feathers around the beak; the breast and belly white with bold fox-red streaks and a few thin dark streaks; a row of clear white spots along the shoulder; bright yellow eyes with black pupils; a pale greenish-yellow beak; whitish-buff feathered legs, yellowish-grey toes with dark claws. Growth stage 5 of 5 – adult: full adult plumage with accurate species markings, calm friendly posture, eyes slightly larger than in reality for a friendly cartoon look. Square image, aspect ratio 1:1, 1024 × 1024 px.
```

#### Fáze 1 až 4 a vejce (dávka jen podle textu)

Společný začátek fází:

```text
Cartoon sticker illustration, cute mobile game style: thick dark maroon outline, flat bold colors with simple clean cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 75 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no logo, no watermark. Natural wild owl, no clothes, no accessories. Pose: standing upright and facing the viewer, the body turned slightly to the right, both feet visible, standing on nothing with its feet on an invisible line at about 88 % of the image height, two big eyes wide open, clearly separated and fully visible, looking straight at the viewer, beak closed, calm friendly expression. No ground, no burrow, no egg, no nest, no props, no shadow.
```

**Sýček králičí, fáze 1**

```text
Subject: a newly hatched chick of a Burrowing Owl (Athene cunicularia), growth stage 1 of 5: a tiny round body completely covered from head to toe in soft fluffy plain off-white down with a light grey tint, no real feathers yet, no spots, no markings, a very oversized round head with no ear tufts, huge round lemon-yellow eyes with black pupils, a small pale greenish-yellow beak, tiny stubby fluffy wing nubs pressed to the sides, and two noticeably long thin bare pale grey-beige legs for such a small chick. Only two wings and two legs. Square image, 1:1.
```

**Sýček králičí, fáze 2**

```text
Subject: a fluffy nestling of a Burrowing Owl (Athene cunicularia), growth stage 2 of 5, clearly a baby: a round ball of thick fluffy pale grey-beige down, the first sandy-brown feathers with a few white dots appearing only on the small wings and on top of the head, thin white eyebrows just starting to show, a white chin, a big round head with no ear tufts, big round lemon-yellow eyes with black pupils, a small pale greenish-yellow beak, plain buff-white belly without any bars, long thin bare pale grey-beige legs clearly visible under the fluffy body. Square image, 1:1.
```

**Sýček králičí, fáze 3**

```text
Subject: a chubby scruffy fledgling of a Burrowing Owl (Athene cunicularia), growth stage 3 of 5, still a baby: a round plump body, an oversized round head with no ear tufts, sandy-brown back, head and wings with a few white spots, small tufts of pale down sticking out on the cheeks and flanks, white eyebrows, a white chin patch, a plain warm buff breast and belly WITHOUT any bars or streaks, big round lemon-yellow eyes with black pupils, a small pale greenish-yellow beak, a very short tail, long thin bare pale grey-beige legs clearly visible, endearingly clumsy. Square image, 1:1.
```

**Sýček králičí, fáze 4**

```text
Subject: a gangly teenage Burrowing Owl (Athene cunicularia), growth stage 4 of 5, almost grown up: a slim body and very long, slim, almost bare pale grey-beige legs, about one third of its whole height, like on stilts; a round head slightly too big for the body with no ear tufts and one or two small wisps of down on top, bold white eyebrows, a white chin and throat patch, sandy-brown back, head and wings with round white spots, a creamy breast with only a few faint sandy-brown horizontal bars, bright lemon-yellow eyes with black pupils, a small pale greenish-yellow beak, a very short tail, a curious, slightly unsure look. Square image, 1:1.
```

**Výr virginský, fáze 1**

```text
Subject: a newly hatched chick of a Great Horned Owl (Bubo virginianus), growth stage 1 of 5: a chubby round body completely covered from head to toe in soft fluffy plain off-white down, no real feathers yet, no spots, no markings, a very oversized head with a flat top and no ear tufts yet, huge round bright yellow eyes with black pupils, a small dark grey beak, tiny stubby fluffy wing nubs pressed to the sides, short thick fluffy white legs with big dark claws. Only two wings and two legs. Square image, 1:1.
```

**Výr virginský, fáze 2**

```text
Subject: a fluffy nestling of a Great Horned Owl (Bubo virginianus), growth stage 2 of 5, clearly a baby: a round ball of thick fluffy pale grey-buff down with very faint thin darker horizontal bars, two tiny fluffy stubs far apart at the outer corners of the head where the ear tufts will grow, a soft pale cinnamon face with a thin dark edge on both sides, a big head, big round bright yellow eyes with black pupils, a small dark grey beak, the first grey-brown feathers only on the small wings, thick fluffy pale legs with dark claws. Square image, 1:1.
```

**Výr virginský, fáze 3**

```text
Subject: a chubby scruffy fledgling of a Great Horned Owl (Bubo virginianus), growth stage 3 of 5, still a baby: a round plump body with big messy tufts of fluffy grey-buff down on the head, cheeks and belly, two short fuzzy ear tufts set far apart at the outer corners of the oversized head, a rusty-cinnamon face with a black border on both sides, a small white throat patch, fine brown horizontal bars on the fluffy pale belly, mottled grey-brown wings, big round bright yellow eyes with black pupils, a small dark grey beak, thick fluffy buff-white legs with dark claws, a very short tail, endearingly clumsy. Square image, 1:1.
```

**Výr virginský, fáze 4**

```text
Subject: a gangly teenage Great Horned Owl (Bubo virginianus), growth stage 4 of 5, almost grown up: taller and slimmer than a fledgling, a head slightly too big for the body, two wide upright ear tufts set far apart like two small horns, dark brown and a little shorter than an adult's, one or two small wisps of pale down between them, a rusty-cinnamon facial disc with a black border on both sides, thin white V-shaped lines above the beak, a bright white throat patch like a bib, cool grey-brown plumage, not orange, a pale greyish-white breast and belly with fine dark brown HORIZONTAL bars, mottled grey-brown wings, bright yellow eyes with black pupils, a dark grey beak, thick fluffy buff-white feathered legs with dark claws, a curious, slightly unsure look. Square image, 1:1.
```

**Puštík brýlatý, fáze 1**

```text
Subject: a newly hatched chick of a Spectacled Owl (Pulsatrix perspicillata), growth stage 1 of 5: a chubby round body completely covered from head to toe in soft fluffy plain snow-white down, no real feathers yet, no spots, a very oversized round head with no ear tufts, around the eyes only a soft pale brown shadow in the down where the dark mask will grow, huge round golden-orange eyes with black pupils, a small pale cream-yellow beak, tiny stubby fluffy white wing nubs pressed to the sides, short pale legs with dark claws. Only two wings and two legs. Square image, 1:1.
```

**Puštík brýlatý, fáze 2**

```text
Subject: a fluffy nestling of a Spectacled Owl (Pulsatrix perspicillata), growth stage 2 of 5, clearly a baby, with the famous baby look of this species: a round ball of thick fluffy pure white down on the head and body, and in the middle of the white head a dark chocolate-brown heart-shaped face mask around both eyes and the beak. Big round golden-orange eyes with black pupils inside the dark mask, a small pale cream-yellow beak, a big round head with no ear tufts, the first plain dark brown feathers only on the small wings, short pale legs with dark claws. Square image, 1:1.
```

**Puštík brýlatý, fáze 3**

```text
Subject: a chubby scruffy fledgling of a Spectacled Owl (Pulsatrix perspicillata), growth stage 3 of 5, still a baby: a round plump body, an oversized round head with no ear tufts covered in messy fluffy white down, in the middle of it a dark chocolate-brown heart-shaped face mask around both eyes and the beak, plain dark chocolate-brown wings, back and short tail, fluffy white and pale cream-buff breast and belly, big round golden-orange eyes with black pupils, a small pale cream-yellow beak, short pale legs with dark claws, endearingly clumsy. Square image, 1:1.
```

**Puštík brýlatý, fáze 4**

```text
Subject: a gangly teenage Spectacled Owl (Pulsatrix perspicillata), growth stage 4 of 5, almost grown up: taller and slimmer than a fledgling, a round head slightly too big for the body with no ear tufts, the head and face dark chocolate brown with a few small wisps of white baby down left on top of the head, two bold white crescent eyebrows that continue down along the inner side of the eyes like a pair of white spectacles, a white patch under the chin, a dark chocolate-brown band across the upper chest, plain warm golden-buff yellow breast and belly without streaks, plain dark chocolate-brown wings, big round golden-orange eyes with black pupils, a pale cream-yellow beak, pale feet with dark claws, a curious, slightly unsure look. Square image, 1:1.
```

**Výreček americký, fáze 1**

```text
Subject: a newly hatched chick of an Eastern Screech Owl (Megascops asio), growth stage 1 of 5: a tiny round body completely covered from head to toe in soft fluffy plain white down with a faint warm pinkish-cream tint, no real feathers yet, no spots, no markings, a very oversized round head without ear tufts, huge round bright yellow eyes with black pupils, a small pale greenish-yellow beak, tiny stubby fluffy wing nubs pressed to the sides, short pale legs with small dark claws. Only two wings and two legs. Square image, 1:1.
```

**Výreček americký, fáze 2**

```text
Subject: a fluffy nestling of an Eastern Screech Owl (Megascops asio) of the red form, growth stage 2 of 5, clearly a baby: a round ball of thick fluffy pale cream down with soft rusty-peach horizontal bars, two tiny fluffy stubs of ear tufts, a light rusty face with white around the beak, a big round head, big round bright yellow eyes with black pupils, a small pale greenish-yellow beak, the first fox-red feathers only on the small wings, short pale legs with small dark claws. Square image, 1:1.
```

**Výreček americký, fáze 3**

```text
Subject: a chubby scruffy fledgling of an Eastern Screech Owl (Megascops asio) of the red form, growth stage 3 of 5, still a baby: a round plump body with messy tufts of pale cream down on the head, cheeks and belly, fox-red head and wings, two short fuzzy fox-red ear tufts, white eyebrows, a thin dark line on each side of the rusty face, a fluffy whitish breast and belly with soft rusty horizontal bars, big round bright yellow eyes with black pupils, a small pale greenish-yellow beak, short pale legs with small dark claws, a very short tail, endearingly clumsy. Square image, 1:1.
```

**Výreček americký, fáze 4**

```text
Subject: a gangly teenage Eastern Screech Owl (Megascops asio) of the red form, growth stage 4 of 5, almost grown up: slimmer than a fledgling, a head slightly too big for the body, two pointed upright fox-red ear tufts, one or two small wisps of pale down on top of the head, bright fox-red, brick-rust plumage on the head, back and wings, white eyebrows, a thin black line on each side of the rusty-red face, a white breast and belly with fox-red streaks, a row of white spots along the shoulder, bright yellow eyes with black pupils, a pale greenish-yellow beak, short whitish-buff legs with dark claws, a curious, slightly unsure look. Square image, 1:1.
```

**Výr virginský, fáze 1, použitá verze s kulatou hlavou** (`generate_image`, předloha `hnizdo-bradaty-1.png` z commitu `b713a535`)

```text
Cartoon sticker illustration in exactly the same art style as the attached image: thick dark maroon outline, flat bold colors with simple clean cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 75 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no logo, no watermark. The attached owl chick from the same sticker set is the reference for the pose, the size, the round head and the proportions: standing upright, the body turned slightly to the right, one folded wing on the right side of the picture, both feet visible on an invisible line at about 88 % of the image height, two big eyes wide open, clearly separated and fully visible, looking straight at the viewer, beak closed, calm friendly expression. Draw a DIFFERENT species: a newly hatched chick of a Great Horned Owl (Bubo virginianus), growth stage 1 of 5: a chubby round body completely covered from head to toe in soft plain off-white down with pale warm grey shading, no real feathers yet, no spots, no markings, no dark face. A very oversized, perfectly ROUND, dome-shaped head, curved like a ball at the top, never flat, never square, no corners, with only two tiny soft tufts of down as a small hint of the future ear tufts, set wide apart at the upper left and upper right of the round head. Huge round bright yellow eyes with black pupils and one white shine each, a small DARK GREY beak (not yellow), a tiny stubby fluffy white wing pressed to the side, a very short fluffy white tail, short thick fluffy white feathered legs and white feet with big dark grey claws. Only two wings and two legs. No ground, no branch, no egg, no nest, no props, no shadow. Square image, 1:1.
```

Společný začátek vajec:

```text
Cartoon sticker illustration of a single real egg, drawn as a detailed natural-history illustration, not a photo: thick dark maroon outline, a thin cream-colored sticker border around the whole egg, soft realistic shading with one gentle highlight and fine true-to-life shell texture. Single centered egg on a plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark.
```

**Sýček králičí, přírodní vejce**

```text
Subject: the egg of a Burrowing Owl (Athene cunicularia): a small, almost round short oval egg, smooth white shell with a gentle gloss, no markings, two or three very faint sandy-beige smudges of soil from the burrow. Draw only the egg, true to the real egg of this species in color, markings, gloss and shape. The egg stands upright, slightly turned to the right, its bottom resting on an invisible line at about 88 % of the image height; whatever its real size, draw it large: its height is about 72 % of the image and its width follows the true proportions of this egg. The silhouette is one clean, smooth, rounded egg outline with nothing sticking out of it; the cream sticker border follows the egg outline all around, also at the bottom, with no flat base, no stand and no ground ellipse under the egg. No nest, no straw, no feathers, no bird, no chick, no cracks, no shadow, and nothing around the egg: no glow, no sparkles. Square image 1:1.
```

**Výr virginský, přírodní vejce**

```text
Subject: the egg of a Great Horned Owl (Bubo virginianus): a big, broad oval, nearly round egg, plain dull white shell with a slightly rough granular matte texture, no markings. Draw only the egg, true to the real egg of this species in color, markings, gloss and shape. The egg stands upright, slightly turned to the right, its bottom resting on an invisible line at about 88 % of the image height; whatever its real size, draw it large: its height is about 72 % of the image and its width follows the true proportions of this egg. The silhouette is one clean, smooth, rounded egg outline with nothing sticking out of it; the cream sticker border follows the egg outline all around, also at the bottom, with no flat base, no stand and no ground ellipse under the egg. No nest, no straw, no feathers, no bird, no chick, no cracks, no shadow, and nothing around the egg: no glow, no sparkles. Square image 1:1.
```

**Puštík brýlatý, přírodní vejce**

```text
Subject: the egg of a Spectacled Owl (Pulsatrix perspicillata): a large oval egg, plain warm white smooth shell with a light satin sheen, no markings. Draw only the egg, true to the real egg of this species in color, markings, gloss and shape. The egg stands upright, slightly turned to the right, its bottom resting on an invisible line at about 88 % of the image height; whatever its real size, draw it large: its height is about 72 % of the image and its width follows the true proportions of this egg. The silhouette is one clean, smooth, rounded egg outline with nothing sticking out of it; the cream sticker border follows the egg outline all around, also at the bottom, with no flat base, no stand and no ground ellipse under the egg. No nest, no straw, no feathers, no bird, no chick, no cracks, no shadow, and nothing around the egg: no glow, no sparkles. Square image 1:1.
```

**Výreček americký, přírodní vejce**

```text
Subject: the egg of an Eastern Screech Owl (Megascops asio): a small, almost perfectly round egg, pure white shell with a moderate gloss and very fine pores, no markings. Draw only the egg, true to the real egg of this species in color, markings, gloss and shape. The egg stands upright, slightly turned to the right, its bottom resting on an invisible line at about 88 % of the image height; whatever its real size, draw it large: its height is about 72 % of the image and its width follows the true proportions of this egg. The silhouette is one clean, smooth, rounded egg outline with nothing sticking out of it; the cream sticker border follows the egg outline all around, also at the bottom, with no flat base, no stand and no ground ellipse under the egg. No nest, no straw, no feathers, no bird, no chick, no cracks, no shadow, and nothing around the egg: no glow, no sparkles. Square image 1:1.
```

#### Výrazy a křídla (`generate_image` s tělem fáze jako předlohou)

Vzor pro sýčka králičího. U ostatních druhů se mění jen popis částí, které mají zůstat (ouška, bílé brýle, závoj), barva víček a barva
očí. U puštíka brýlatého je čára zavřených a šťastných očí světle béžová (#d9b48c), protože vínová na tmavém obličeji není vidět.

**Zavřené oči**

```text
Edit the attached image of a cartoon owl. Keep absolutely everything identical – the same owl, pose, size, position, long legs, feathers, white eyebrows, colors, beak, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes peacefully closed, each drawn as one gentle downward-curved dark maroon line, the eyelids in exactly the sandy-brown color of the surrounding face feathers, no yellow, no white disc, no ring, no circle left from the open eye, a relaxed sleepy face. Do not move, resize, crop or redraw anything else. No text, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image.
```

**Šťastné oči**

```text
Edit the attached image of a cartoon owl. Keep absolutely everything identical – the same owl, pose, size, position, long legs, feathers, white eyebrows, colors, beak, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes happily squeezed shut as upward-curved arcs like ^ ^ in a dark maroon line, the feathers around them in exactly the sandy-brown color of the face, no yellow, no white disc, no ring, no circle left from the open eye, a joyful face. Do not move, resize, crop or redraw anything else. No text, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image.
```

**Smutné oči**

```text
Edit the attached image of a cartoon owl. Keep absolutely everything identical – the same owl, pose, size, position, long legs, feathers, white eyebrows, colors, beak, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes open but sad: sandy-brown upper eyelids drooping halfway down towards the outer corners, the black pupils looking slightly down, a small white shine in the eyes, a sad face, no tears. Do not move, resize, crop or redraw anything else, and keep the yellow eye color of the attached image. No text, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image.
```

**Velké oči**

```text
Edit the attached image of a cartoon owl. Keep absolutely everything identical – the same owl, pose, size, position, long legs, feathers, white eyebrows, colors, beak, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes opened extra wide and round, a little bigger than now, with large black pupils, a yellow ring around them and two big white sparkle highlights drawn INSIDE each pupil, an eager hopeful look. The eyes stay in the same place. No stars on the feathers. Do not move, resize, crop or redraw anything else, and keep the yellow eye color of the attached image. No text, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image.
```

**Křídla**

```text
Edit the FIRST attached image, the sandy-brown owl with long legs. Keep absolutely everything identical – the same owl, size, position, head, face, eyes, beak, chest, long legs, feet, tail, colors, thick dark maroon outline, thin cream sticker border and plain dark grey background #2d3034 – and change ONLY the wings: the owl opens its two wings in a quick happy shake, in the same way as the owl in the second image. The owl has exactly TWO wings. The folded wing on the right side of the picture is itself lifted and opened out to the right, so NO folded wing stays lying on the body: where it used to be, the plain side of the body and the tail are visible. The left wing is lifted a little to the left. The wings keep the sandy-brown color with round white spots. The second image is ONLY a reference for the wing pose, do not copy its owl or its colors. No text, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the first image.
```

### Seznam obrázků

| Číslo | Soubor v `branding/hnizdo/` | ID souboru Gemini |
| --- | --- | --- |
| 3460 | `hnizdo-kralici-1.png` | `d9177623b59a4c4498516f47e9b17099` |
| 3461 | `hnizdo-kralici-1-zavrene.png` | `2b102cce8e42412eb8c13d303c8e8872` |
| 3462 | `hnizdo-kralici-1-stastne.png` | `f04a8aa7028145f4a39e0e4e3f796efc` |
| 3463 | `hnizdo-kralici-1-smutne.png` | `a686bb207a5347db8dfe1560cfeca8dc` |
| 3464 | `hnizdo-kralici-1-velke.png` | `842a1014da0a48e68b31a8f6a7c02929` |
| 3465 | `hnizdo-kralici-2.png` | `07768bc26f944b359eaaf2b916d934cb` |
| 3466 | `hnizdo-kralici-2-zavrene.png` | `ce4b8db679cf458b8fae30393260e9ff` |
| 3467 | `hnizdo-kralici-2-stastne.png` | `5bf4f5a6f3e04ac3a4dd467f44bfe26e` |
| 3468 | `hnizdo-kralici-2-smutne.png` | `0374f6781e684d90bc025da0de0c8158` |
| 3469 | `hnizdo-kralici-2-velke.png` | `3340c3f7de4340488acc3a62262bc024` |
| 3470 | `hnizdo-kralici-2-kridla.png` | `af9967dbfac04aab89f58a91f7a7ce95` |
| 3471 | `hnizdo-kralici-3.png` | `122b203108d94dd1b7d349a0dc3c2ab1` |
| 3472 | `hnizdo-kralici-3-zavrene.png` | `5569dd9ad1df480795b65893f0bb6dae` |
| 3473 | `hnizdo-kralici-3-stastne.png` | `fcfd706a99cd4343a6a73dbaef5d21d1` |
| 3474 | `hnizdo-kralici-3-smutne.png` | `bd0197c189cc42a2a43baa7a2bc6fa2e` |
| 3475 | `hnizdo-kralici-3-velke.png` | `7f47aa319ee241f2be61c5e0bb267f42` |
| 3476 | `hnizdo-kralici-3-kridla.png` | `82790bddc805444ebc3f3feacbe5cc73` |
| 3477 | `hnizdo-kralici-4.png` | `70faa1ab063d4fab842c8bcdb661d250` |
| 3478 | `hnizdo-kralici-4-zavrene.png` | `9565c6921f074558a97c448f488b6e2a` |
| 3479 | `hnizdo-kralici-4-stastne.png` | `31c79a24c99b49ef90b8251a37d9126d` |
| 3480 | `hnizdo-kralici-4-smutne.png` | `5a81cbf628494b3b847d735779cbcc1f` |
| 3481 | `hnizdo-kralici-4-velke.png` | `ae9555976d4747028ad82c3e74e62ca6` |
| 3482 | `hnizdo-kralici-4-kridla.png` | `3ac11e2152aa45a5837029b112dd933e` |
| 3483 | `hnizdo-kralici-5.png` | `0bea41de268d40a69261f1b160d3e4dd` |
| 3484 | `hnizdo-kralici-5-zavrene.png` | `b73d48b97b9a45bf8247e87b1027386e` |
| 3485 | `hnizdo-kralici-5-stastne.png` | `ee86b1301b9a4bf28b1c1b6ad7b16d00` |
| 3486 | `hnizdo-kralici-5-smutne.png` | `dcd8400abfba4ce09f633351e79410e4` |
| 3487 | `hnizdo-kralici-5-velke.png` | `4e0b7633977c4207808d6524e5195f95` |
| 3488 | `hnizdo-kralici-5-kridla.png` | `f1621351d21049fdb8dc107637810fc7` |
| 3489 | `hnizdo-virginsky-1.png` | `9ac770260975455ea829be72df4718d5` |
| 3490 | `hnizdo-virginsky-1-zavrene.png` | `7daf1790a14e41a09b401706dd2c7789` |
| 3491 | `hnizdo-virginsky-1-stastne.png` | `a5bafbee6dc246f6b9d3d1f8e1d6e494` |
| 3492 | `hnizdo-virginsky-1-smutne.png` | `4acabf0626874303b32721d9249a3c11` |
| 3493 | `hnizdo-virginsky-1-velke.png` | `77cda1bc92f24937af86ec211e9c24c9` |
| 3494 | `hnizdo-virginsky-2.png` | `40316707173e42b98f85aba516119774` |
| 3495 | `hnizdo-virginsky-2-zavrene.png` | `eff21abca9cf4d3185c97c623eae47b7` |
| 3496 | `hnizdo-virginsky-2-stastne.png` | `0539866237864c6a90395c6470e59b0c` |
| 3497 | `hnizdo-virginsky-2-smutne.png` | `935d1a1b9a2a4c69b609b9290024da45` |
| 3498 | `hnizdo-virginsky-2-velke.png` | `5e1dd89814274431adb8b0c9cbaafa93` |
| 3499 | `hnizdo-virginsky-2-kridla.png` | `35aaaef4c7ad4a7b9d6e196db309344b` |
| 3500 | `hnizdo-virginsky-3.png` | `8e801eded1d34094a9811ef96479d022` |
| 3501 | `hnizdo-virginsky-3-zavrene.png` | `053afa5ab4e148e59a7acfab982e787b` |
| 3502 | `hnizdo-virginsky-3-stastne.png` | `d676a07a4bf24a0cb3758ce2c217eac1` |
| 3503 | `hnizdo-virginsky-3-smutne.png` | `64c9f1a709a74fddab1d6407bb7d6a54` |
| 3504 | `hnizdo-virginsky-3-velke.png` | `ee09d1ac49034a1bbe1ec38f76154cca` |
| 3505 | `hnizdo-virginsky-3-kridla.png` | `c7f798ca858e4ac1a3d3537c203fbce5` |
| 3506 | `hnizdo-virginsky-4.png` | `24306a9aedb74d1382e4444d0893a62a` |
| 3507 | `hnizdo-virginsky-4-zavrene.png` | `acf24d12fe9f4a3480dbc4e800c5b052` |
| 3508 | `hnizdo-virginsky-4-stastne.png` | `abcfc134fabc489d9a60d027e8520ca0` |
| 3509 | `hnizdo-virginsky-4-smutne.png` | `0a89d3105fe74826a0aa8ed0fcc51602` |
| 3510 | `hnizdo-virginsky-4-velke.png` | `a2ef4624ca294fca897f2e57be3b9172` |
| 3511 | `hnizdo-virginsky-4-kridla.png` | `64e19e257dc2465d942146d76d9c9d4a` |
| 3512 | `hnizdo-virginsky-5.png` | `b76dee15593c4920a7a82ade60222b11` |
| 3513 | `hnizdo-virginsky-5-zavrene.png` | `9316e4a42a6244159e890ee44e265f21` |
| 3514 | `hnizdo-virginsky-5-stastne.png` | `74bc219a42f94bb493d24456f7542851` |
| 3515 | `hnizdo-virginsky-5-smutne.png` | `da5e133c350340cd95d38715bc07cdc8` |
| 3516 | `hnizdo-virginsky-5-velke.png` | `9b5497b9c34e4e55b9b7215b7cf9226f` |
| 3517 | `hnizdo-virginsky-5-kridla.png` | `0f540d117bc34ad68ada57ddf3e8b650` |
| 3518 | `hnizdo-brylaty-1.png` | `81517d0c152b41d596bbade5e2bc862d` |
| 3519 | `hnizdo-brylaty-1-zavrene.png` | `98f01f8cada9450c98f8cfa10b6d9ea2` |
| 3520 | `hnizdo-brylaty-1-stastne.png` | `510f1f1d31f14d63a6437e304e4740fd` |
| 3521 | `hnizdo-brylaty-1-smutne.png` | `aa693697822a47db9889291e928dff1c` |
| 3522 | `hnizdo-brylaty-1-velke.png` | `517a9718b9364bc093c9c111cfb51a8f` |
| 3523 | `hnizdo-brylaty-2.png` | `bcaac08e60824497a63ae023f2a57a02` |
| 3524 | `hnizdo-brylaty-2-zavrene.png` | `9065164218424517ba00ab4b4472f1a6` |
| 3525 | `hnizdo-brylaty-2-stastne.png` | `42f0cec58bcf46dc87cf26ea839ecd83` |
| 3526 | `hnizdo-brylaty-2-smutne.png` | `0d727251f9e3492083b277925ad9933b` |
| 3527 | `hnizdo-brylaty-2-velke.png` | `eaf7753371264e599770b0811099c2c4` |
| 3528 | `hnizdo-brylaty-2-kridla.png` | `c0ca5a097aaf4f0bbaf91a9a825e4a88` |
| 3529 | `hnizdo-brylaty-3.png` | `bb36ff3d4e214d518b98a14f79f44584` |
| 3530 | `hnizdo-brylaty-3-zavrene.png` | `978a78afc20f481fad5a2d9dc99372f3` |
| 3531 | `hnizdo-brylaty-3-stastne.png` | `556fdab00ffe48569b05d94284dc7f95` |
| 3532 | `hnizdo-brylaty-3-smutne.png` | `936e9a4eb4694629a0f7a39fc085d9f2` |
| 3533 | `hnizdo-brylaty-3-velke.png` | `c803ae9d83bb405f8aba56bace44d9c9` |
| 3534 | `hnizdo-brylaty-3-kridla.png` | `93a571b5699e4fdaa844c384980c0799` |
| 3535 | `hnizdo-brylaty-4.png` | `5b5011b51a6a4b6fa7bbe29568867167` |
| 3536 | `hnizdo-brylaty-4-zavrene.png` | `42b5595890ea453492a33e54479db462` |
| 3537 | `hnizdo-brylaty-4-stastne.png` | `25b02c45c4224d84bc7a8fdaa188def8` |
| 3538 | `hnizdo-brylaty-4-smutne.png` | `6e56e82da5174a1c9c70fcc1e3a7b722` |
| 3539 | `hnizdo-brylaty-4-velke.png` | `376203c99cad4002ab3733528f246f3d` |
| 3540 | `hnizdo-brylaty-4-kridla.png` | `a8f20928e5b0403c89ff852dd4a19319` |
| 3541 | `hnizdo-brylaty-5.png` | `fb0e7e844898419a93fac6a5737ba2e8` |
| 3542 | `hnizdo-brylaty-5-zavrene.png` | `777001c0331841b9866f63239cb828c4` |
| 3543 | `hnizdo-brylaty-5-stastne.png` | `bed7d893c64947d8a9d64810aee10085` |
| 3544 | `hnizdo-brylaty-5-smutne.png` | `911da66c4aa341afb7220e296c64127c` |
| 3545 | `hnizdo-brylaty-5-velke.png` | `a5eafa9e55964d09a1ed2f438d10c1fa` |
| 3546 | `hnizdo-brylaty-5-kridla.png` | `1d01ec1f0ce641ac9d6dfe26a2f4c2af` |
| 3547 | `hnizdo-americky-1.png` | `953fbc43e3f343f4bbf5f32bd496d9b5` |
| 3548 | `hnizdo-americky-1-zavrene.png` | `86622ebc3a204e6484946ff03b8008e3` |
| 3549 | `hnizdo-americky-1-stastne.png` | `098b267eb9d04e4db96db36e1c571f50` |
| 3550 | `hnizdo-americky-1-smutne.png` | `e06108e9d49541f7b07e881b88974843` |
| 3551 | `hnizdo-americky-1-velke.png` | `fbd82f4192394d439225ebbaedea2008` |
| 3552 | `hnizdo-americky-2.png` | `4e1fa995187943998e2c05f6f745ed30` |
| 3553 | `hnizdo-americky-2-zavrene.png` | `424914b30e2749b084527cf8852a2b7e` |
| 3554 | `hnizdo-americky-2-stastne.png` | `fe59cd97c6a94aa9a8bd44053284f780` |
| 3555 | `hnizdo-americky-2-smutne.png` | `72c5ba07c1de44ca8433e4706e944ab6` |
| 3556 | `hnizdo-americky-2-velke.png` | `b2b89bced7b544d4a2ee8a6abaaf13cd` |
| 3557 | `hnizdo-americky-2-kridla.png` | `0fb142dab1b64698ac9746e2587c906a` |
| 3558 | `hnizdo-americky-3.png` | `4295fed2e524456ba3869836131693f5` |
| 3559 | `hnizdo-americky-3-zavrene.png` | `a148eefa770a4a96b16b84c066cf483e` |
| 3560 | `hnizdo-americky-3-stastne.png` | `4a26563016084ff09d50f6c61bb8fd66` |
| 3561 | `hnizdo-americky-3-smutne.png` | `f2dd10ebf38349bba8d2f68b5e5eaf41` |
| 3562 | `hnizdo-americky-3-velke.png` | `873c478d34d1439eb3108e9e674537d2` |
| 3563 | `hnizdo-americky-3-kridla.png` | `52089da0536a4988bb8f8cf90d507e5e` |
| 3564 | `hnizdo-americky-4.png` | `cbf1919418254ea09ddd0c54c308db19` |
| 3565 | `hnizdo-americky-4-zavrene.png` | `88ca6041cf5e47b89ad7f9a4e029b8b9` |
| 3566 | `hnizdo-americky-4-stastne.png` | `c05a9c1271b742ce9e9dfa15ed034cfb` |
| 3567 | `hnizdo-americky-4-smutne.png` | `fb6cce0eb4bf4748b33a74fea7cd6296` |
| 3568 | `hnizdo-americky-4-velke.png` | `b9e7cc9858964d1fb572107e79476c5d` |
| 3569 | `hnizdo-americky-4-kridla.png` | `a60021f3a4aa4dd9a2c3015eea99ad05` |
| 3570 | `hnizdo-americky-5.png` | `c0f4cf6f7e2a4224a2ddac5f2ca8ecb8` |
| 3571 | `hnizdo-americky-5-zavrene.png` | `df122d6a4f1b4cdd93423c82de08dd7f` |
| 3572 | `hnizdo-americky-5-stastne.png` | `efafe83d2c9c49d0b0c70a7a579f27aa` |
| 3573 | `hnizdo-americky-5-smutne.png` | `da8c4b7b5e0240bfa3e7faf8ffbeb63f` |
| 3574 | `hnizdo-americky-5-velke.png` | `43a73e3920564f7b98d862cb63bfdf65` |
| 3575 | `hnizdo-americky-5-kridla.png` | `02ecf9e338994cbaa874d218bd339e40` |
| 3576 | `vejce-prirodni-kralici.png` | `0ec0e92a7af84dc18434707696c4d228` |
| 3577 | `vejce-prirodni-virginsky.png` | `9a2759ff0ecf4eed96445bd1a6cb2ded` |
| 3578 | `vejce-prirodni-brylaty.png` | `71c0daea201b4955964ae2bea59152b7` |
| 3579 | `vejce-prirodni-americky.png` | `bbad0f18868a4e6ca05f69e76653bec4` |

Zamítnuté verze (nejsou v repozitáři): `hnizdo-virginsky-5-kridla` `9934dabf21444e3ca211597144943d98`, `hnizdo-kralici-5-kridla` `aa4a34ebc2184b3f8ae86452c53f79e3`, `hnizdo-virginsky-1` `b68e2658013b4fd09ab6d761414b0f1d`, `hnizdo-virginsky-1-zavrene` `75b9c9798d004c3d810e896b04ca0459`, `hnizdo-virginsky-1-stastne` `2fc2b6c4368648f8b09caa95cee34f21`, `hnizdo-virginsky-1-smutne` `040c5cd2d3274629943859d6f2a20513`, `hnizdo-virginsky-1-velke` `f2a8c6dd071744eebf0fb70460efbfb7`.
