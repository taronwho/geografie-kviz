## 96. Karta Hraj dál na záložce Dnes: Mudrlant s kartičkami, v houpací síti, přátelský souboj a Dobývání v lese (č. 3200–3207), Karetní duel (č. 3230)

Velké ilustrace do volného místa na záložce Dnes, když je všechno hotové (`dnes-hraj-dal.js`, popis v `docs/sovicka/87-dnes-hraj-dal.md`).
Dvě karty vedou na záložku Hrát (Mudrlant s kartičkami otázek, Mudrlant čte v houpací síti), dvě na Soupeře (přátelský souboj
s modrošedou sovou, Dobývání nad mapou). Styl spojuje banner Hnízda (malovaný slunný les, `branding/vahy/banner-les.jpg`) a kreslené
postavy s vínovým obrysem jako maskot. Modrošedá sova s tyrkysovou šálou je stejná v obou kartách Soupeřů.

**Stav: dodané, převedené a zapojené (22. 12. 2026, Karetní duel 23. 12. 2026).** Obrázky jsou v precache service workeru (`sw.js`, asi 300 kB).

**Zdroj a cena:** Gemini, Nano Banana 2 Lite (`lite`), 1K, 4 : 3 (1200 × 896), jednotlivě přes `generate_image` (s předlohou, kterou
batch nebere), 8 volání po asi 0,034 $, celkem asi 0,27 $. ElevenLabs ani Higgsfield se nepoužily. Předlohy přes `raw.githubusercontent.com`
s číslem commitu `c64469b71f980cddec3d6ac40ce8a8760cd84418`: `branding/sova-original.jpg` (postava) a `branding/vahy/banner-les.jpg`
(styl lesa). Úpravy vlastního výsledku přes dočasnou adresu, kterou vrátil nástroj. Zdroje v `branding/dnes/`.

Lite si věty o rozvržení („levá třetina klidnější a tmavší“, „spodní čtvrtina klidná“) vykládá doslova: dvakrát nakreslil tmavý obdélník
přes levou třetinu a dvakrát rozmazaný pruh dole. Úprava s přiloženým výsledkem pruh odstranila jednou (č. 3202), obdélník jednou
(č. 3204), jednou nezměnila nic (č. 3207). Zbytek se opravil místně (viz Převod). Příště tyto věty vynechat a psát jen, kde postavy stojí.

### Převod

- `icons/dnes/<název>.webp`: zmenšení na 960 × 717 (Lanczos), WEBP kvalita 80, 64 až 85 kB. Zdroje JPEG kvalita 90 v `branding/dnes/`.
- **Houpací síť** (č. 3205): spodní pětina (od řádku 719) zůstala světlejší a zamlžená. Srovnání průměru a rozptylu každého kanálu
  s pásem nad švem a změkčení švu (rozmazání ±8 řádků) → `branding/dnes/hraj-houpacka.jpg`, původní výsledek `hraj-houpacka-v3.jpg`.
- **Dobývání** (č. 3206): tmavý šedavý obdélník vlevo (hrana ve sloupci 445, od řádku asi 330 dolů). Obnovení jasu a kontrastu
  podle pásu vpravo od hrany (průměr a rozptyl po řádcích), plynulý přechod 320 px k levému okraji (levý okraj zůstane trochu tmavší,
  pod textem to pomáhá) a dopočet sloupců na hraně → `branding/dnes/souperi-mapa.jpg`, původní výsledek `souperi-mapa-v1.jpg`.
- Kontrola okem ve zvětšení 2×: oči (Mudrlant má u kartiček a v síti zavřené šťastné oči, jinde otevřené), obě křídla a obě nohy
  u všech sov, prázdné kartičky, prapory a knihy bez nápisů, žádné useknuté části ve výřezu na 360×640, 390×780 a 412×915.

### Výřez v kartě

Karta je přes celou šířku (336 px na 360, 366 px na 390, 388 px na 412) a vysoká podle volného místa (asi 169 px na 360×640, 309 px
na 390×780, 444 px na 412×915, nejvýš 30 rem), obrázek `object-fit: cover`. Na nízkém displeji se ořezává výška, na vysokém šířka,
proto má každá karta vlastní `object-position` (pole `pos` v `CARDS`): `karty` 80 % 35 %, `souboj` 75 % 20 %, `houpacka` 85 % 45 %,
`mapa` 90 % 65 %, `duel` 82 % 52 %. Text je vlevo dole přes tmavý přechod zdola a zleva, postavy jsou vpravo od středu.

### Prompty

Přiložit: `branding/sova-original.jpg` a `branding/vahy/banner-les.jpg`.

#### 3200. `hraj-karty.jpg` – Mudrlant na pařezu s vějířem kartiček – ✅ dodáno

Kam: karta Hrát „Hraj dál jen tak“.

```text
Cartoon illustration for a cozy mobile quiz game. Background: a sunny storybook forest glade painted in exactly the same soft painterly style, palette and lighting as the attached forest panorama (tall mossy tree trunks, ferns, warm sunbeams, soft golden light haze, softly blurred depth). Character: the attached owl mascot drawn in exactly its own cartoon sticker style (thick dark maroon outline, flat bold colors with simple cel shading), the same owl character: wine-red scholar robe and cap with the small golden knob on top, same golden-brown face and feathers, same eyes, monocle with a golden chain. Use the attached owl image only as a character reference, do not copy its dark background. The owl sits on a low mossy tree stump a little right of the center of the image, shown whole from the cap down to the feet, cheerfully fanning out five blank cream question cards in one wing like a hand of playing cards, the other wing raised in a friendly inviting gesture, a big warm smile, both eyes open. Three more blank cream cards float playfully in the air around the owl with a few tiny golden sparkles. Composition: the owl, the stump and all the cards stay inside the area between 40 % and 85 % of the image width and between 15 % and 72 % of the image height. The left third of the image is calm, slightly darker forest (shadowy trunks and ferns) so white text can be placed over it, and the bottom quarter is calm soft mossy ground with no important details. Nothing important near the edges (the image will be cropped differently on different screens). The wine-red color appears only on the owl's robe and cap. The cards are completely blank. No text, no letters, no numbers, no question marks, no symbols, no logo, no watermark, no frame, no border. Aspect ratio 4:3.
```

#### 3201. `souperi-souboj-v1.jpg` – přátelský souboj, první verze – ❌ nepoužito (neuloženo)

Spodní čtvrtina byla prázdný plochý zelený pruh. Postavy dobré, opraveny úpravou č. 3202.

```text
Cartoon illustration for a cozy mobile quiz game. Background: a sunny storybook forest glade painted in exactly the same soft painterly style, palette and lighting as the attached forest panorama (tall mossy tree trunks, ferns, warm sunbeams, soft golden light haze, softly blurred depth). Characters drawn in exactly the cartoon sticker style of the attached owl mascot (thick dark maroon outline, flat bold colors with simple cel shading). Use the attached owl image only as a character and style reference, do not copy its dark background. A friendly quiz duel between two owls facing each other across a wide low mossy tree stump used as a table, in the right two thirds of the image. On the right side of the stump stands the attached owl mascot (same owl character: wine-red scholar robe and cap with the small golden knob on top, same golden-brown face and feathers, same eyes, monocle with a golden chain), shown whole from the cap down to the feet, holding up one blank cream card with a confident playful grin. On the left side of the stump stands its friendly rival: a round little owl of the same size with soft blue-grey feathers, a cream belly, big round amber eyes and a teal knitted scarf (no robe, no hat), shown whole down to the feet, also holding up one blank cream card and laughing. Between them on the stump a small shiny brass bell. A few tiny golden sparkles in the air. Both owls have exactly two wings and two feet, open friendly eyes. Composition: both owls, the stump and the cards stay inside the area between 33 % and 88 % of the image width and between 15 % and 72 % of the image height. The left third of the image is calm, slightly darker forest (shadowy trunks and ferns) so white text can be placed over it, and the bottom quarter is calm soft mossy ground with no important details. Nothing important near the edges (the image will be cropped differently on different screens). The wine-red color appears only on the mascot's robe and cap. The cards are completely blank. No text, no letters, no numbers, no question marks, no symbols, no logo, no watermark, no frame, no border. Aspect ratio 4:3.
```

#### 3202. `souperi-souboj.jpg` – úprava č. 3201: les až k dolnímu okraji – ✅ dodáno

Kam: karta Soupeři „Přátelský souboj“. Přiložit: č. 3201.

```text
Edit the attached image. The flat empty pale green band across the whole bottom part of the image (below the owls' feet) must disappear: paint there the natural continuation of the sunny forest floor instead, soft sunlit mossy grass, a few ferns at the left and right edges and a few small mossy stones, in exactly the same soft painterly style, colors and lighting as the forest in the rest of the image, blending seamlessly with the ground behind the owls so the forest glade fills the whole image down to the bottom edge. Keep everything else exactly identical: both owls with their poses, faces, eyes, wings, feet and cards, the tree stump, the brass bell, the trees, the colors, the framing and the composition. No text, no letters, no numbers, no watermark, no frame. Aspect ratio 4:3.
```

#### 3203. `hraj-houpacka-v1.jpg` – Mudrlant v houpací síti, první verze – ❌ nepoužito (neuloženo)

Tmavý obdélník přes levou třetinu a rozmazaný pruh dole.

```text
Cartoon illustration for a cozy mobile quiz game. Background: a sunny storybook forest glade painted in exactly the same soft painterly style, palette and lighting as the attached forest panorama (tall mossy tree trunks, ferns, warm sunbeams, soft golden light haze, softly blurred depth); the painted forest and its mossy grassy floor fill the whole image down to the bottom edge, with no flat empty band anywhere. Character: the attached owl mascot drawn in exactly its own cartoon sticker style (thick dark maroon outline, flat bold colors with simple cel shading), the same owl character: wine-red scholar robe and cap with the small golden knob on top, same golden-brown face and feathers, same eyes, monocle with a golden chain. Use the attached owl image only as a character reference, do not copy its dark background. A relaxed, happy free-time moment: a cozy cream canvas hammock hangs between two mossy tree trunks in the right two thirds of the image, and the owl lounges in it, shown whole from the cap down to the feet, happily reading a big open book held in both wings, a content smile. On the grass just below the hammock a small antique globe on a wooden stand, a little stack of three books with plain teal, ochre and sage green covers, and a small cup of tea. A couple of tiny golden sparkles and a small butterfly. The owl has exactly two wings and two feet. Composition: the hammock with the owl and the objects under it stay inside the area between 38 % and 88 % of the image width and between 15 % and 72 % of the image height. The left third of the image is calm, slightly darker forest (shadowy trunks and ferns) so white text can be placed over it, and the bottom quarter is calm soft mossy forest floor with no important details. Nothing important near the edges (the image will be cropped differently on different screens). The wine-red color appears only on the owl's robe and cap. The book pages and covers are completely plain. No text, no letters, no numbers, no symbols, no logo, no watermark, no frame, no border. Aspect ratio 4:3.
```

#### 3204. `hraj-houpacka-v2.jpg` – úprava č. 3203 – ❌ nepoužito (neuloženo)

Obdélník zmizel, rozmazaný pruh dole zůstal. Přiložit: č. 3203.

```text
Edit the attached image. Fix two artifacts and keep everything else exactly identical. 1) The left part of the image has a visible darker rectangular overlay with a straight vertical edge (about at 40 % of the width) and a straight horizontal edge: remove this rectangle completely, so the light and colors of the forest are continuous and natural everywhere, with no straight edges or seams. 2) The bottom part of the image below the globe, the tea cup and the books is a blurry, washed-out band with a straight horizontal seam: repaint it as the natural continuation of the sharp sunny forest floor, soft mossy grass, a few ferns at the left and right edges and a few small mossy stones, in exactly the same soft painterly style, sharpness, colors and lighting as the rest of the forest, blending seamlessly so the glade fills the whole image down to the bottom edge. Keep the owl in the hammock with its pose, face, book, wings and feet, the hammock, the globe, the books, the tea cup, the butterfly, the trees, the colors and the composition exactly identical. No text, no letters, no numbers, no watermark, no frame. Aspect ratio 4:3.
```

#### 3205. `hraj-houpacka-v3.jpg` – úprava č. 3204: ostrý pruh dole – ✅ dodáno po místní opravě (`hraj-houpacka.jpg`)

Kam: karta Hrát „Ještě chvilku?“. Pruh dole je ostrý, ale světlejší se švem, srovnaný místně (viz Převod). Přiložit: č. 3204.

```text
Edit the attached image. The lowest fifth of the image (the strip below the tea cup and the books) is out of focus, blurry and washed out, with a visible straight horizontal seam. Repaint only that lowest strip so it is sharp and detailed like the rest of the picture: the same sunlit mossy grass of the forest floor continuing toward the viewer, with individual grass blades, a few small clover leaves, two or three small mossy stones and fern leaves at the left and right corners, same painterly style, same colors and same warm lighting, with no seam and no blur. Everything above the seam stays exactly identical: the owl in the hammock, the book, the hammock, the globe, the books, the tea cup, the butterfly, the trees and the composition. No text, no letters, no numbers, no watermark, no frame. Aspect ratio 4:3.
```

#### 3206. `souperi-mapa-v1.jpg` – Dobývání nad mapou na pařezu – ✅ dodáno po místní opravě (`souperi-mapa.jpg`)

Kam: karta Soupeři „Dobývání a turnaje“. Mapa bez nápisů, Mudrlant zapichuje vínový prapor, modrošedá sova drží tyrkysový. Tmavý obdélník
vlevo opraven místně (viz Převod).

```text
Cartoon illustration for a cozy mobile quiz game. Background: a sunny storybook forest glade painted in exactly the same soft painterly style, palette and lighting as the attached forest panorama (tall mossy tree trunks, ferns, warm sunbeams, soft golden light haze, softly blurred depth), with the sharp painted mossy forest floor continuing evenly all the way to the bottom edge of the picture. Characters drawn in exactly the cartoon sticker style of the attached owl mascot (thick dark maroon outline, flat bold colors with simple cel shading). Use the attached owl image only as a character and style reference, do not copy its dark background. A friendly board game of conquest between two owls in the right two thirds of the image: a big old parchment map lies unrolled on a wide low mossy tree stump between them; the map shows only simple painted green lands, blue rivers, a blue lake and tiny trees and hills, with no writing at all. On the right side of the stump stands the attached owl mascot (same owl character: wine-red scholar robe and cap with the small golden knob on top, same golden-brown face and feathers, same eyes, monocle with a golden chain), shown whole from the cap down to the feet, planting a small plain wine-red flag on the map with a cheeky smile. On the left side of the stump stands its friendly rival: a round little owl of the same size with soft blue-grey feathers, a cream belly, big round amber eyes and a teal knitted scarf (no robe, no hat), shown whole down to the feet, holding a small plain teal flag and grinning, ready for its move. A few more tiny plain wine-red and teal flags already stand on the map. Each owl has exactly two wings and two feet, open friendly eyes. Both owls, the stump and the map stay inside the area between 35 % and 88 % of the image width and between 18 % and 72 % of the image height, with the stump standing on the ground in the middle of the glade. The left third of the image shows only calm shadowy tree trunks and ferns. Nothing important near the edges. The wine-red color appears only on the mascot's robe and cap and its flags. The flags are completely plain. No text, no letters, no numbers, no symbols, no logo, no watermark, no frame, no border, no overlays, no blurred or empty bands. Aspect ratio 4:3.
```

#### 3207. `souperi-mapa-v2.jpg` – úprava č. 3206 – ❌ nepoužito (neuloženo)

Úprava obrázek nezměnila (obdélník zůstal). Přiložit: č. 3206.

```text
Edit the attached image. The left part of the image has a visible darker, greyish rectangular overlay with a straight vertical edge at about 37 % of the width, running down to the bottom edge: remove this rectangle completely, so the light, colors and saturation of the forest are continuous and natural everywhere, the sunny yellow-green grass at the bottom continues smoothly to the left edge, with no straight edges, no seams and no tinted areas. Keep everything else exactly identical: both owls with their poses, faces, eyes, wings, feet and flags, the map, the tree stump, the trees, the ferns, the colors, the framing and the composition. No text, no letters, no numbers, no watermark, no frame. Aspect ratio 4:3.
```

#### 3230. `souperi-duel.jpg` – Karetní duel nad kartami zvířat – ✅ dodáno

Kam: karta Soupeři „Karetní duel“ (23. 12. 2026). Jedno volání `lite` 1K s předlohou, asi 0,034 $. Les a obě postavy zůstaly z č. 3202,
bez úprav a bez místních oprav. Modrošedá sova má rub karet vínový místo tyrkysového, neruší to. Mudrlant drží karty oběma křídly,
žádné není zdvižené. Přiložit: `branding/dnes/souperi-souboj.jpg` a `branding/sova-original.jpg` (commit `2d5667ec`).

```text
Cartoon illustration for a cozy mobile quiz game, a new scene in exactly the same world, painterly forest style, palette, warm sunlight and character style as the first attached picture (two owls in a sunny storybook forest). The painted sunny forest and its sharp mossy grassy floor fill the whole picture evenly from edge to edge. Scene: the two owls play a fantasy animal card battle on a wide low mossy tree stump used as a table, in the right two thirds of the picture. On the stump between them lie two facing rows of three collectible animal cards each; every card has a thick golden rounded border and a simple cute painted animal portrait inside (a red fox, a green frog, a blue bird, a hedgehog, a small orange lizard, a brown bear cub), and soft golden magic sparkles and a gentle warm glow rise from the cards in the middle, as if the cards came alive. On the right side of the stump sits the wine-red robed scholar owl from the attached pictures (wine-red robe and cap with the small golden knob on top, golden-brown face and feathers, monocle with a golden chain), leaning forward with a confident playful grin, holding a small fan of cards close to its chest with both wings, the backs of these cards are plain wine-red with a golden border. On the left side of the stump sits the friendly rival from the first attached picture (round little blue-grey owl, cream belly, big amber eyes, teal knitted scarf, no robe, no hat), also holding a small fan of cards close to its chest with both wings, the backs of these cards are plain teal with a golden border, looking at the cards on the table with excited wide open eyes. Each owl has exactly two wings and two feet, both wings are down holding the cards, no wing is raised into the air. Both owls are shown whole from head to feet. Both owls, the stump and the cards stay inside the area between 33 % and 90 % of the picture width and between 14 % and 74 % of the picture height. On the left there are only tree trunks and ferns. No text, no letters, no numbers, no symbols, no logo, no watermark, no frame around the picture.
```
