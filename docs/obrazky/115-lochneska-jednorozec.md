## 115. Hnízdo – Lochneská příšera a Jednorožec, Hlubinné a Opálové vejce, domovy u jezera a na pasece přes Gemini (č. 4619–4645)

**Stav: vygenerováno, převedeno a zkontrolováno 25. 12. 2026.** Přání uživatele: dva legendární tvorové bez křídel, Lochneská příšera a Jednorožec, každý se třemi vzory.

- **Lochneská příšera** (`lochneska`): tyrkysové tělo se šupinami, dlouhý krk, hřeben, dva rohy, čtyři ploutve a světlé břicho.
- **Jednorožec** (`jednorozec`): bílé tělo, fialková hříva a ocas, zlatý točený roh a zlatá kopyta.
- **Vejce** `vejce-hlubinne` a `vejce-opalove`, **domovy** `jezero` a `paseka` (den, soumrak, noc), **nepořádek** `neporadek-misto-jezero` a `neporadek-misto-paseka`.
- **Vzory** (všech šest schválil uživatel): Lochneská příšera `severska` (polární záře), `tartanova` (tartan s vřesem), `keltska` (zlaté pletence), Jednorožec `opalova` (opál se zlatými žilkami), `hvezdnata` (noční nebe) a `kvetova` (růže).

### Model a cena

Model `gemini-3.1-flash-lite-image` (Nano Banana 2 Lite), 1K. Dávka 10 obrázků po 0,017 $ (`batches/te8bzv0fcfe0wb985rbmc7br3trx0rrb25ru`, 10 z 10) a 17 jednotlivých obrázků asi po 0,034 $, celkem **asi 0,75 $**. Výrazy očí, mrknutí, barvy a masky dělají skripty zdarma.

| Č. | Obrázek | Id v Gemini | Část |
| --- | --- | --- | --- |
| 4619 | lochneska, první pokus, nahrazeno | `ab5b0fcc162e4851ab99cbcb4dc7be10` | dospělí |
| 4620 | `hnizdo-lochneska-5` | `00b92d22d2e843b3872da1633ac6513d` | dospělí |
| 4621 | `hnizdo-jednorozec-5` | `bc40f684e073486798f03498b3bde197` | dospělí |
| 4622 | `hnizdo-lochneska-5-severska` | `d4dd4cc2904b4a0e8f475fc54db546bd` | vzory |
| 4623 | `hnizdo-lochneska-5-tartanova` | `e3db73c9307942f2bbf1c74a4bb0f75d` | vzory |
| 4624 | `hnizdo-lochneska-5-keltska` | `5483e04991884d4d8d768498be2cda83` | vzory |
| 4625 | `hnizdo-jednorozec-5-opalova` | `cea42c8438b34e519d18648076483661` | vzory |
| 4626 | `hnizdo-jednorozec-5-hvezdnata` | `b31d367d1e2549b9ba501ff051bc81ae` | vzory |
| 4627 | `hnizdo-jednorozec-5-kvetova` | `0c4735af356a45b7969b4438d912b14c` | vzory |
| 4628 | `hnizdo-lochneska-1` | `da33e96807ac456bad2b221b5c07203d` | dávka |
| 4629 | `hnizdo-lochneska-2` | `0138e8abdf824c41b34aeb10b9a3ff97` | dávka |
| 4630 | `hnizdo-lochneska-3` | `53d321867606414e875cdbedf93fc885` | dávka |
| 4631 | `hnizdo-lochneska-4` | `4a4bcc32f33940798925c4f850e9a26c` | dávka |
| 4632 | `hnizdo-jednorozec-1` | `785f2728bdd442d9bb79f8ffb896ef2c` | dávka |
| 4633 | `hnizdo-jednorozec-2` | `8ccc0e931db34451b5ecdba003d5e002` | dávka |
| 4634 | `hnizdo-jednorozec-3` | `b9bbe907b4e14377a329a315738d6038` | dávka |
| 4635 | `hnizdo-jednorozec-4` | `125460fae0cd4bf9af7ab5f3c526359d` | dávka |
| 4636 | `vejce-hlubinne` | `503913b1d42b45e4bd2223732e70913e` | dávka |
| 4637 | `vejce-opalove` | `f78868ce1b2d469c860f48e64e9e3439` | dávka |
| 4638 | `domov-jezero-den` | `06a71f617d804e4e92ee6cc8953b2d3d` | domovy |
| 4639 | `domov-jezero-soumrak` | `2c3eb9d746b54c8ea9c36df9e815236c` | domovy |
| 4640 | `domov-jezero-noc` | `0d16f98ef3b04462b7e6d6e81fb6ab6b` | domovy |
| 4641 | `domov-paseka-den` | `5e3c04c5588445a2871fae2ecc463f39` | domovy |
| 4642 | `domov-paseka-soumrak` | `22de35a002424c1a95df554366624d32` | domovy |
| 4643 | `domov-paseka-noc` | `e470f10b94dc494796fdda3a602dbf38` | domovy |
| 4644 | `neporadek-misto-jezero` | `95a6edec5bbb4fd6a4820ab6325967fb` | nepořádek |
| 4645 | `neporadek-misto-paseka` | `150c66f381c64fb9b155fdd9d5aa2a56` | nepořádek |

### Zpracování

- **Fáze** se zmenšily na společnou velikost růstu (dospělý 1): Lochneská příšera 0,876, 0,831, 0,91, 0,945, Jednorožec 0,845, 0,827, 0,874, 0,908. Jednorožec 1 měl obrys v barvě pozadí, ve zdroji je proto ztmavený.
- **Výrazy** (`scripts/hnizdo-vyrazy.py`, `_LOCHNESKA` a `_JEDNOROZEC`): zavřené oko je víčko v barvě těla se záhybem, Jednorožec má i řasy (nový klíč `rasy`). Tmavé vzory mají vlastní světlost víčka v `vzory`.
- **Masky scény**: oba druhy nejsou v `SCENE_CREAM_FLOOD`, výplň by vyřízla rohy, kopyta a bílou srst. Mezery mezi nohama, ploutvemi a v oblouku ocasu jsou v `scripts/hnizdo-mezery.py`. Po každém převodu se musí pustit `python3 scripts/hnizdo-mezery.py lochneska jednorozec`. Jednorožec 4 má kvůli tenkému obrysu kratší dosah (`SCENE_REACH_OF`).
- **Obrysy vajec** zapsal `scripts/vejce-obrys.py`, výřezy karet `scripts/duel-portrety.py`.

### Domovy (doplněk oddílu 87)

| Domov | Výřez (`DOMOV_CROPS`) | Přední vrstva (`FRONT_PX`) | Usazení (`BED_PX`) | Čára pelíšku |
| --- | --- | --- | --- | --- |
| `jezero` | 71.5, 0, 668, 1182.6 | 190, 1112, 935, 1350 | 72 | 1213 |
| `paseka` | 48, 90, 669, 1184.4 | 225, 1125, 870, 1350 | 88 | 1246 |

Soumrak a noc vznikly z denního obrázku. Pozadí mají 114 až 169 kB, přední vrstvy 22 až 37 kB.

### Přebarvení

Pravidla jsou v `SPECIES` v `scripts/hnizdo-barvy.py`, všechny barvy jako Noh, fáze 2 až 4 jen nádech.

- **Lochneská příšera**: přebarví se tělo, hřeben a ploutve. Břicho s bradou drží `cut`, oko `balls`, rohy jsou mimo rozsah odstínu.
- **Jednorožec**: přebarví se hříva, ocas a chlupy u kopyt (nový klíč `jen` omezí přebarvení u nohou na obdélníky). Bílé tělo, roh, kopyta a oko zůstávají.

### Kontrola

Kontaktní archy na světlém a tmavém pozadí: těla, všechny výrazy a mrknutí, všechny barvy dospělých, výběr nádechů, šest vzorů s výrazy a domovy s tvory. Vejce, skořápky a nepořádek jen na tmavém. `scripts/hnizdo-ochrana.py` nenašel žádnou chybu (nejvíc 6 % u oka Lochnesky 5 na okraji linky).

**Zůstalo:** Lochneska 4 má u některých barev tenkou tyrkysovou linku na zadním okraji hřebenu, v běžné velikosti není vidět.

### Celé prompty

**4619, lochneska, první pokus, nahrazeno**

> Cartoon sticker illustration (thick dark outline, soft cel shading with two or three tones, thin cream sticker border around the whole figure, plain flat dark grey background #2d3034), cute storybook game creature. Character: the friendly Loch Ness monster, a mythical lake creature shaped like a plesiosaur. Full body in side view, body and head turned to the right in slight three-quarter view, resting calmly on its belly on four big rounded flippers. Long elegant S-curved neck held upright, small rounded friendly head with a gentle closed smile, two tiny blunt horns with round tips, a soft low fin crest running down the neck and back, three smooth rounded humps on the back, a long tail curling behind on the left with a leaf-shaped fin at its end. Colour: deep teal-green skin with a slightly bluish sheen, lighter mint belly and throat with soft horizontal folds, a few darker teal round spots on the back, turquoise fins. One large friendly golden-amber eye clearly visible with dark outline and white highlight. Purely animal, kind and mysterious expression. No water, no waves, no plants, no halo, no glow outside the outline, no ground, no shadow, no text. The whole figure fully inside the frame with generous margin on all sides. Square 1:1.

**4620, hnizdo-lochneska-5**

> Edit the attached lake monster sticker into a more majestic, richly detailed legendary creature, keeping the same cartoon sticker art style (thick dark outline, soft cel shading, thin cream sticker border around the whole figure, plain flat dark grey background #2d3034) and the same right-facing three-quarter pose resting on its flippers. Changes: remove the two ball-tipped antennae completely, instead two short elegant backward-curved ivory horns; a longer, slimmer and more graceful S-curved neck; a flowing translucent turquoise fin crest running from the head down the whole neck and back like a mane of waves; small overlapping scales with fine highlights on the neck and back; small elegant ear-like fins on the cheeks; the lighter mint belly with fine horizontal plates; big fan-shaped flippers with visible fin rays; the tail curled closer to the body so that the figure is compact and roughly square, ending in a wide two-lobed fan fin. Deep teal and emerald colours with bluish sheen. One large friendly golden-amber eye clearly visible with dark outline and white highlight, gentle closed smile. No water, no plants, no halo, no glow outside the outline, no ground, no text. The whole figure fully inside the frame with generous margin. Square 1:1.

**4621, hnizdo-jednorozec-5**

> Cartoon sticker illustration (thick dark outline, soft cel shading with two or three tones, thin cream sticker border around the whole figure, plain flat dark grey background #2d3034), cute storybook game creature. Character: a noble legendary unicorn. Full body in side view, standing calmly on four legs with all four hooves on the same level, body and head turned to the right in slight three-quarter view, head held high. Slim strong horse body with snow-white coat and very soft lilac-grey shading, one long straight spiral golden horn on the forehead, long flowing wavy mane and long flowing tail in lavender and soft violet with a few lighter silver strands, small tufts of lavender hair above the hooves, polished golden hooves, small pointed ears. One large friendly violet eye clearly visible with dark outline, eyelashes and white highlight. Kind, proud and gentle expression, closed mouth. No wings, no saddle, no jewellery, no flowers, no halo, no sparkles, no glow outside the outline, no ground, no shadow, no text. The whole figure including the horn and the tail fully inside the frame with generous margin on all sides. Square 1:1.

**4622, hnizdo-lochneska-5-severska**

> Edit the attached lake monster image. Keep absolutely everything identical – the same pose, size, position, silhouette, outline thickness, face, eye, horn shape, fins, the thin cream sticker border and the plain dark grey background #2d3034 – and change ONLY the colors and the painted pattern into an AURORA OVER THE LAKE look: the body is deep midnight navy with small silver stars on the back, crossed by flowing ribbons of northern lights in emerald, turquoise, magenta and violet that follow the curve of the neck and the body; the mane-like fin crest, cheek fins, tail fin and flippers glow in a smooth gradient from emerald green to turquoise to violet; the belly is pale icy mint blue; the horns are silver. The amber eye does not change. Add clear lighter edges inside the shapes so that everything stays readable. Same cartoon cel shading. No glow, sparks or particles outside the outline. Do not move, resize, crop or redraw the shape. No text. Square 1:1, same framing.

**4623, hnizdo-lochneska-5-tartanova**

> Edit the attached lake monster image. Keep absolutely everything identical – the same pose, size, position, silhouette, outline thickness, face, eye, horn shape, fins, the thin cream sticker border and the plain dark grey background #2d3034 – and change ONLY the colors and the painted pattern into a SCOTTISH HIGHLANDS look: the body is painted with a rich tartan pattern in deep forest green and navy blue with thin crimson and golden-yellow crossing lines that follow the curve of the body like woven cloth; small purple heather sprigs and thistle flowers are painted on the shoulder and hip; the mane-like fin crest and the tail fin are heather purple fading into pink; flippers dark green with golden fin rays; the belly is warm cream; the horns are ivory with thin golden rings. The amber eye does not change. Same cartoon cel shading. No clothes, no scarf, nothing outside the outline. Do not move, resize, crop or redraw the shape. No text. Square 1:1, same framing.

**4624, hnizdo-lochneska-5-keltska**

> Edit the attached lake monster image. Keep absolutely everything identical – the same pose, size, position, silhouette, outline thickness, face, eye, horn shape, fins, the thin cream sticker border and the plain dark grey background #2d3034 – and change ONLY the colors and the painted pattern into a CELTIC TREASURE look: the body is dark polished sapphire blue with elegant golden Celtic knotwork ornaments, interlaced bands and spirals engraved along the neck, back and flank; the scales on the neck and back are edged with fine gold; a few small round sapphire and emerald gems are set in golden settings on the shoulder, hip and forehead; the mane-like fin crest, cheek fins and tail fin are royal blue with golden fin rays; the belly plates are pale gold; the horns are polished gold. The amber eye does not change. Same cartoon cel shading. No crown, no jewellery hanging outside, nothing outside the outline. Do not move, resize, crop or redraw the shape. No text, no letters, no runes. Square 1:1, same framing.

**4625, hnizdo-jednorozec-5-opalova**

> Edit the attached unicorn image. Keep absolutely everything identical – the same pose, size, position, silhouette, outline thickness, face, eye, horn shape, hooves, the thin cream sticker border and the plain dark grey background #2d3034 – and change ONLY the colors and the painted pattern into a precious OPAL look: the coat is milky white opal with soft iridescent flowing patches of pale pink, mint, sky blue and lemon that shimmer like mother of pearl, with thin fine golden vein lines on the shoulder, flank and thighs; the mane and tail flow in a smooth pastel rainbow gradient strand by strand (rose, peach, lemon, mint, sky blue, lilac) with a few golden strands; the horn is iridescent opal with golden spiral grooves; hooves gold. The eye does not change. Same cartoon cel shading. No glow, sparks or particles outside the outline. Do not move, resize, crop or redraw the shape. No text. Square 1:1, same framing.

**4626, hnizdo-jednorozec-5-hvezdnata**

> Edit the attached unicorn image. Keep absolutely everything identical – the same pose, size, position, silhouette, outline thickness, face, eye, horn shape, hooves, the thin cream sticker border and the plain dark grey background #2d3034 – and change ONLY the colors and the painted pattern into a STARRY NIGHT look: the coat is deep midnight blue fading to violet on the belly and legs, painted with fine silver constellations (small stars connected by thin lines), tiny star dots and a soft milky-way band across the flank, a small silver crescent moon on the thigh; the mane and tail are flowing nebula colours, deep violet, magenta and turquoise with small white stars inside; the horn is bright silver with a pale blue shine; hooves silver. The eye stays clearly readable, bright violet with white highlight. Add clear lighter blue edges inside the shapes so that everything stays readable. Same cartoon cel shading. No glow, sparks or particles outside the outline. Do not move, resize, crop or redraw the shape. No text, no letters. Square 1:1, same framing.

**4627, hnizdo-jednorozec-5-kvetova**

> Edit the attached unicorn image. Keep absolutely everything identical – the same pose, size, position, silhouette, outline thickness, face, eye, horn shape, hooves, the thin cream sticker border and the plain dark grey background #2d3034 – and change ONLY the colors and the painted pattern into an ENCHANTED ROSE GARDEN look: the coat is warm ivory with a delicate painted pattern of blooming pink and peach roses, small leaves and thin curling golden vines growing from the hooves up the legs to the shoulder and flank, like a fine painted porcelain; the mane and tail are rose pink fading into coral and cream with a few small painted blossoms and leaves inside the strands; the horn is rose gold with a thin golden vine in the spiral; hooves rose gold. The eye does not change. Same cartoon cel shading. No glow, petals or particles outside the outline. Do not move, resize, crop or redraw the shape. No text. Square 1:1, same framing.

**4628, hnizdo-lochneska-1**

> Cartoon mobile game sticker illustration, thick dark outline, soft cel shading with two or three tones, thin cream-colored sticker border around the whole figure, plain solid flat dark grey background #2d3034. One newborn baby of a mythical lake creature shaped like a plesiosaur, phase 1: a tiny very chubby round body in soft teal-green, very short thick neck, big round head, tiny stubby rounded flippers, a very short little tail with a tiny two-lobed fin curled on the left, a lighter mint belly and throat with a few soft folds, only one tiny soft turquoise tuft of fin on the top of the head, no horns yet, tiny ear-like cheek fins. One big friendly golden-amber eye with dark outline and white highlight, gentle closed smile. Resting on its belly on four little flippers, body and head turned to the right in three-quarter view. Purely animal, adorable. No water, no plants, no halo, no glow outside the outline, no ground, no shadow, no eggshell, no text. The figure is small, about 50 % of the image height, centered, its flippers near 85 % of the image height. Square 1:1.

**4629, hnizdo-lochneska-2**

> Cartoon mobile game sticker illustration, thick dark outline, soft cel shading with two or three tones, thin cream-colored sticker border around the whole figure, plain solid flat dark grey background #2d3034. One young cub of a mythical lake creature shaped like a plesiosaur, phase 2: chubby teal-green body, short thick upright neck about as long as its head, big round head, small rounded fan flippers, a short tail curled up on the left ending in a small two-lobed teal fin, lighter mint belly and throat with soft horizontal folds, a short low wavy turquoise fin crest on the head and back of the neck, two tiny blunt ivory horn buds, small ear-like cheek fins. One big friendly golden-amber eye with dark outline and white highlight, gentle closed smile. Resting on its belly on four flippers, body and head turned to the right in three-quarter view. Purely animal, cute. No water, no plants, no halo, no glow outside the outline, no ground, no shadow, no text. The figure is about 58 % of the image height, centered, its flippers near 86 % of the image height. Square 1:1.

**4630, hnizdo-lochneska-3**

> Cartoon mobile game sticker illustration, thick dark outline, soft cel shading with two or three tones, thin cream-colored sticker border around the whole figure, plain solid flat dark grey background #2d3034. One growing juvenile of a mythical lake creature shaped like a plesiosaur, phase 3: teal-green body still a bit plump, upright gently S-curved neck of medium length, rounded friendly head, fan-shaped flippers with a few fin rays, a tail curled up on the left ending in a two-lobed teal fin, lighter mint belly and throat with horizontal plates, a flowing turquoise fin crest like a small mane running from the head down the neck and low along the back, a few small scales on the back, two short backward-curved ivory horns, ear-like cheek fins. One large friendly golden-amber eye with dark outline and white highlight, gentle closed smile. Resting on its belly on four flippers, body and head turned to the right in three-quarter view. Purely animal. No water, no plants, no halo, no glow outside the outline, no ground, no shadow, no text. The figure is about 68 % of the image height, centered, its flippers near 87 % of the image height. Square 1:1.

**4631, hnizdo-lochneska-4**

> Cartoon mobile game sticker illustration, thick dark outline, soft cel shading with two or three tones, thin cream-colored sticker border around the whole figure, plain solid flat dark grey background #2d3034. One adolescent of a majestic mythical lake creature shaped like a plesiosaur, phase 4: slimmer deep teal and emerald body, long S-curved upright neck, rounded elegant head, big fan-shaped flippers with visible fin rays, a long tail curled up on the left ending in a wide two-lobed teal fan fin, lighter mint belly and throat with fine horizontal plates, a flowing translucent turquoise fin crest like a mane of waves from the head down the whole neck and along the back, small overlapping scales on the neck and back, two backward-curved ivory horns, ear-like cheek fins. One large friendly golden-amber eye with dark outline and white highlight, gentle closed smile. Resting on its belly on four flippers, body and head turned to the right in three-quarter view. Purely animal. No water, no plants, no halo, no glow outside the outline, no ground, no shadow, no text. The figure is about 74 % of the image height, centered, its flippers near 87 % of the image height. Square 1:1.

**4632, hnizdo-jednorozec-1**

> Cartoon mobile game sticker illustration, thick dark outline, soft cel shading with two or three tones, thin cream-colored sticker border around the whole figure, plain solid flat dark grey background #2d3034. One newborn mythical unicorn foal, phase 1: a tiny chubby snow-white foal with very soft lilac-grey shading lying down with its legs folded under the body, big round head held up, small pointed ears, only one tiny smooth rounded golden bump on the forehead instead of a horn, a very short fluffy lavender mane and a tiny fluffy lavender tail on the left, tiny rounded golden hooves. One big friendly violet eye with dark outline, eyelashes and white highlight, gentle closed mouth. Body and head turned to the right in three-quarter view. Purely animal, adorable. No wings, no saddle, no flowers, no halo, no sparkles, no glow outside the outline, no ground, no shadow, no text. The figure is small, about 50 % of the image height, centered, its lower edge near 85 % of the image height. Square 1:1.

**4633, hnizdo-jednorozec-2**

> Cartoon mobile game sticker illustration, thick dark outline, soft cel shading with two or three tones, thin cream-colored sticker border around the whole figure, plain solid flat dark grey background #2d3034. One small mythical unicorn foal, phase 2: a chubby snow-white foal with very soft lilac-grey shading sitting on its hindquarters with straight front legs, big round head, small pointed ears, a very short stubby blunt golden horn on the forehead, a short fluffy lavender and soft violet mane, a short fluffy lavender tail on the left, small tufts of lavender hair above the polished golden hooves. One big friendly violet eye with dark outline, eyelashes and white highlight, gentle closed mouth. Body and head turned to the right in three-quarter view. Purely animal, cute. No wings, no saddle, no flowers, no halo, no sparkles, no glow outside the outline, no ground, no shadow, no text. The figure is about 60 % of the image height, centered, its hooves near 86 % of the image height. Square 1:1.

**4634, hnizdo-jednorozec-3**

> Cartoon mobile game sticker illustration, thick dark outline, soft cel shading with two or three tones, thin cream-colored sticker border around the whole figure, plain solid flat dark grey background #2d3034. One growing young mythical unicorn, phase 3: a snow-white foal with very soft lilac-grey shading standing calmly on four sturdy legs, all four hooves on the same level, slightly big rounded head, pointed ears, a short golden spiral horn on the forehead, a wavy lavender and soft violet mane reaching half of the neck, a medium short wavy lavender tail on the left, small tufts of lavender hair above the polished golden hooves. One large friendly violet eye with dark outline, eyelashes and white highlight, gentle closed mouth. Side view, body and head turned to the right in slight three-quarter view. Purely animal. No wings, no saddle, no flowers, no halo, no sparkles, no glow outside the outline, no ground, no shadow, no text. The figure is about 68 % of the image height including the horn, centered, its hooves near 87 % of the image height. Square 1:1.

**4635, hnizdo-jednorozec-4**

> Cartoon mobile game sticker illustration, thick dark outline, soft cel shading with two or three tones, thin cream-colored sticker border around the whole figure, plain solid flat dark grey background #2d3034. One adolescent mythical unicorn, phase 4: a slim snow-white young horse with very soft lilac-grey shading standing calmly on four long legs, all four hooves on the same level, head held high, pointed ears, a medium long straight golden spiral horn on the forehead, a long flowing wavy mane in lavender and soft violet with a few silver strands, a long wavy lavender and violet tail on the left, small tufts of lavender hair above the polished golden hooves. One large friendly violet eye with dark outline, eyelashes and white highlight, gentle closed mouth. Side view, body and head turned to the right in slight three-quarter view. Purely animal, noble. No wings, no saddle, no flowers, no halo, no sparkles, no glow outside the outline, no ground, no shadow, no text. The figure is about 75 % of the image height including the horn, centered, its hooves near 87 % of the image height. Square 1:1.

**4636, vejce-hlubinne**

> Premium collectible mobile game art, cartoon sticker illustration of one single extremely precious magical egg, as rich and beautiful as a crown jewel: thick dark maroon outline around the egg, a thin cream-colored sticker border around the whole egg, painterly cel shading with deep contrast, crisp intricate detail, strong glossy highlights, subtle rim light and a clear feeling of precious materials and depth. Single centered egg on a plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. The egg: a deep water treasure egg, the shell looks like looking down into a deep mysterious lake, rich sapphire blue at the bottom flowing into luminous emerald and turquoise at the top, under a thick glassy surface swirls of silver mist and soft rays of light sinking into the depth, one big bold golden filigree wave sweeping in a wide spiral across the whole egg, with smaller parallel engraved gold ripples around it and small round white pearls inlaid flat along the wave. The egg must look rare and breathtaking at first sight, also when shown very small, so the main motif is big, bold and clearly readable. The egg stands upright, slightly turned to the right, a classic plump egg shape, wider at the bottom, its bottom resting on an invisible line at about 88 % of the image height, its height about 78 % of the image. All decoration is inlaid into the shell and lies completely inside the egg outline. The silhouette is one clean, smooth, rounded egg outline with nothing sticking out of it. The cream sticker border follows the egg outline all around, also at the bottom, with no flat base and no stand. No nest, no animal, no creature, no face, no eyes, no cracks in the shell, no shadow, and nothing around the egg: no glow, no sparkles, no particles outside the egg. Square image 1:1.

**4637, vejce-opalove**

> Premium collectible mobile game art, cartoon sticker illustration of one single extremely precious magical egg, as rich and beautiful as a crown jewel: thick dark maroon outline around the egg, a thin cream-colored sticker border around the whole egg, painterly cel shading with deep contrast, crisp intricate detail, strong glossy highlights, subtle rim light and a clear feeling of precious materials and depth. Single centered egg on a plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. The egg: a milky white precious opal egg with strong iridescent flashes of rose, mint, sky blue, lemon and violet shimmering deep inside the stone, crossed by elegant flowing golden veins that branch like a delicate vine over the whole shell, with small enamel blossoms in soft pink and lilac inlaid flat on the golden vine and a few smooth oval glowing blue-white moonstones in thin golden settings, one bigger moonstone in the middle as the main motif. The egg must look rare and breathtaking at first sight, also when shown very small, so the main motif is big, bold and clearly readable. The egg stands upright, slightly turned to the right, a classic plump egg shape, wider at the bottom, its bottom resting on an invisible line at about 88 % of the image height, its height about 78 % of the image. All decoration is inlaid into the shell and lies completely inside the egg outline. The silhouette is one clean, smooth, rounded egg outline with nothing sticking out of it. The cream sticker border follows the egg outline all around, also at the bottom, with no flat base and no stand. No nest, no animal, no horse, no horn, no face, no eyes, no cracks in the shell, no shadow, and nothing around the egg: no glow, no sparkles, no particles outside the egg. Square image 1:1.

**4638, domov-jezero-den**

> Use the reference image only as a style guide: the same warm, painterly storybook illustration style, soft light, rich texture, gentle colors, same camera distance and portrait 9:16 composition with one cozy resting place in the center. Create a NEW scene: the quiet shore of a deep Scottish highland lake in soft morning mist, a mysterious cozy home for a mythical lake creature. Calm dark blue-green water with gentle silver reflections and drifting mist, green and purple heather covered mountains on both sides, a small ruined stone castle on a headland far away, blooming purple heather, thistles and reeds along the shore, a few smooth mossy boulders and pebbles. In the middle of the frame, on a low wide flat stone slab at the water's edge, a round shallow nest woven of golden reeds, soft moss and sprigs of purple heather, as wide as about half of the image, its front edge at about 57 % of the image height, empty and ready for a creature to sit on (no animal, no egg). Soft morning sunlight breaking through the clouds from the upper left. Cozy, magical and friendly, not scary. No text, no letters, no frame, no creatures, no animals, no birds, no insects, no people, no boats.

**4639, domov-jezero-soumrak**

> Edit this image: change only the time of day to a warm evening at sunset. The sky and the mist glow in orange, rose and violet, golden light from the left reflected on the calm lake, the heather lit warm pink, long soft shadows, cool violet shadows on the mountains. Keep the composition, the lake, the mountains, the small castle ruin, the reeds, thistles and heather, the boulders, the stone slab and the woven nest in the middle and all details exactly the same and in the same place, with the same framing. Painterly storybook illustration style. No creatures, no animals, no birds, no boats, no people, no text.

**4640, domov-jezero-noc**

> Edit this image: change only the time of day to a calm clear night. A dark blue starry sky, soft silver-blue moonlight from the upper right reflected on the lake, pale silver mist over the water, cool highlights on the heather and stones, deep blue shadows; the woven nest on the stone slab in the middle stays clearly readable and gently lit. Keep the composition, the lake, the mountains, the small castle ruin, the reeds, thistles and heather, the boulders, the stone slab, the nest and all details exactly the same and in the same place, with the same framing. Painterly storybook illustration style. No creatures, no animals, no birds, no fireflies, no boats, no people, no text.

**4641, domov-paseka-den**

> Use the reference image only as a style guide: the same warm, painterly storybook illustration style, soft light, rich texture, gentle colors, same camera distance and portrait 9:16 composition with one cozy resting place in the center. Create a NEW scene: an enchanted forest glade, a noble magical home for a mythical forest creature. Very old mossy trees with thick twisted roots frame the glade on both sides, soft light beams falling between the leaves, a very faint pale rainbow in the mist high between the trees, a small clear stream winding on the right side, carpets of bluebells, white wood anemones and ferns. In the middle of the frame, on a low flat mossy mound, a big round shallow bed of soft green moss edged with a woven wreath of thin twigs, white and lilac flowers and leaves, as wide as about half of the image, its front edge at about 57 % of the image height, empty and ready for a creature to sit on (no animal, no egg). Bright gentle morning sunlight from the upper left. Cozy, magical and friendly. No text, no letters, no frame, no creatures, no animals, no horses, no birds, no butterflies, no insects, no people, no mushroom houses.

**4642, domov-paseka-soumrak**

> Edit this image: change only the time of day to a warm evening at sunset. Low golden-orange and pink light shining between the old trees from the left, glowing amber edges on the leaves and moss, long soft shadows, cool violet shadows in the undergrowth, no rainbow any more, only warm glowing mist. Keep the composition, the old twisted trees, the roots, the stream, the bluebells, white flowers and ferns, the mossy mound and the flower wreath bed in the middle and all details exactly the same and in the same place, with the same framing. Painterly storybook illustration style. No creatures, no animals, no birds, no insects, no people, no text.

**4643, domov-paseka-noc**

> Edit this image: change only the time of day to a calm clear night. Dark blue night sky with a few stars between the treetops, soft silver-blue moonlight falling in gentle beams from the upper right, pale mist between the trees, no rainbow, cool highlights on the moss, the stream and the white flowers, deep blue shadows; the mossy bed with the flower wreath in the middle stays clearly readable and gently lit. Keep the composition, the old twisted trees, the roots, the stream, the bluebells, white flowers and ferns, the mossy mound, the wreath and all details exactly the same and in the same place, with the same framing. Painterly storybook illustration style. No creatures, no animals, no birds, no fireflies, no insects, no people, no text.

**4644, neporadek-misto-jezero**

> Cartoon sticker illustration: thick dark maroon outline, flat bold colors with simple cel shading. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Subject: four small separate pieces of litter lying loosely in one horizontal row across the middle of the image, the row spanning about 80 % of the image width with even gaps: one short sprig of purple blooming heather, one bent golden-brown piece of dry reed, one small tuft of bright green moss and one pair of smooth blue-grey lake pebbles touching each other. No faces, no eyes and no smiles on any piece, no insects. Some pieces are slightly tilted. Each piece is its own tiny separate sticker with its own thin cream-colored border. All four pieces are about the same small size, each fits in a box about 13 % of the image width and 22 % of the image height. The pieces do not touch or overlap each other, there are wide gaps of the plain dark grey background between all of them. No shared base, no cream patch, no plate, no pile, no ground and no nest under the pieces, nothing else in the image. Wide image, aspect ratio 16:9.

**4645, neporadek-misto-paseka**

> Cartoon sticker illustration: thick dark maroon outline, flat bold colors with simple cel shading. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Subject: four small separate pieces of litter lying loosely in one horizontal row across the middle of the image, the row spanning about 80 % of the image width with even gaps: one fallen violet-blue bluebell flower with a short green stem, one single white anemone blossom with a yellow center, one small curled light green fern leaf and one short forked brown twig with one tiny green leaf. No faces, no eyes and no smiles on any piece, no insects. Some pieces are slightly tilted. Each piece is its own tiny separate sticker with its own thin cream-colored border. All four pieces are about the same small size, each fits in a box about 13 % of the image width and 22 % of the image height. The pieces do not touch or overlap each other, there are wide gaps of the plain dark grey background between all of them. No shared base, no cream patch, no plate, no pile, no ground and no nest under the pieces, nothing else in the image. Wide image, aspect ratio 16:9.
