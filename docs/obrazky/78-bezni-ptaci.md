## 78. Hnízdo – běžní ptáci sýkora, kos, vrabec, čáp, vlaštovka a kachna (č. 2214–2387)

**Stav: všech 174 obrázků dodáno a zapojeno (20. 12. 2026, schéma 83).** Šest skutečných ptáků z běžných vajec (`docs/SOVICKA.md` oddíl 61). Vznikli v Gemini (MCP Gemini-obrazky, model Nano Banana 2 Lite, 1K, 1 : 1), protože ElevenLabs měl jen 71 kreditů. Postup je stejný jako u tukana a plameňáka (oddíl 59, část „Tukan a plameňák v Gemini“), po jeho zkoušce batche:

1. **Dospělý (fáze 5)** přes `generate_image`, přiložené `branding/sova-original.jpg` (maskot) a `branding/hnizdo/hnizdo-lednacek-5.png` (pták stejné sady) jako vzor stylu.
2. **Fáze 1–4** všech šesti ptáků jedním **Gemini Batch** (`submit_image_batch`, 24 promptů jen podle textu, popis dospělého slovy v každém promptu). Všech 24 těl bylo použitelných.
3. **Výrazy** (`zavrene`, `stastne`, `smutne`, `velke`) a **křídla** (fáze 2–5) přes `generate_image`, přiložené jen tělo dané fáze. Prompty jako u tukana (oddíl 59), mění se jen označení tvora (`great tit`, `blackbird`, `sparrow`, `stork`, `swallow`, `duck`, u mladších fází `baby …`, `young …`) a barva víčka zavřeného oka.
4. **Opravy zavřených očí**: Gemini často nakreslí kolem zavřeného oka kotouček nebo světlejší skvrnu. Každé `-zavrene` se proto prohlédlo zvětšené a 13 jich vzniklo znovu z obrázku `-stastne` téže fáze promptem „the upward arc ^ becomes a gentle downward-curved line like a peacefully sleeping closed eye, drawn directly on the … feathers with nothing around it, no circle, no disc, no socket, no lighter patch“: sýkora 1, kos 1, 4, 5 (u kosa 5 navíc „no orange disc, only a thin orange line“), vrabec 4, 5, čáp 1, 3, vlaštovka 1, kachna 1–4.
5. **Kontrola po sestavení** (zvětšené oči všech výrazů složené přes tělo, jak je kreslí hra): další 10 obrázků vzniklo znovu z těla dané fáze přes `generate_image` s promptem výrazu doplněným o „one thin dark maroon … line/arc … drawn directly on the … skin/feathers exactly where the eye was, with nothing around it: no circle, no disc, no socket, no ring, no lighter or darker patch“: sýkora 4 a 5 `-stastne` (šedý trojúhelník pod obloučkem, bílý oblouček jako hrbolek), sýkora 1, kos 1 a vlaštovka 1 `-zavrene` a `-stastne`, vrabec 1 a kachna 3 `-zavrene` (slabé kolečko kolem oka). Původní obrázky se nepoužily.
6. **Vlaštovka visela nad hnízdem** (hlášení hráče 20. 12. 2026): skript staví tvora na čáru podle nejnižšího bodu samolepky, u vlaštovky to byly konce dlouhého ocasu, ne nožky. Fáze 1–4 se teď staví podle spodku nohou (`FEET_BOTTOM` v `scripts/hnizdo-art.py`, nejvýš tak, aby se konec ocasu vešel do obrázku). Dospělá vlaštovka (`hnizdo-vlastovka-5.png`) vznikla znovu z původní přes `generate_image` s ocasem skoro vodorovně dozadu („the long forked tail now points straight back to the left, almost horizontal … the feet are the lowest point“) a k ní znovu 4 výrazy a křídla (prompty jako výš, zavřené a šťastné s doplňkem bez kolečka, velké s „sparkle highlights drawn INSIDE the pupil only … no stars on the feathers“). Pozor: Gemini si stažený obrázek pamatuje podle adresy, nové tělo se proto přikládá adresou s číslem commitu (`raw.githubusercontent.com/<repo>/<commit>/…`), ne s názvem větve (5 obrázků vzniklo ze staré verze a nepoužily se).

Kredity: batch 24 × asi 0,017 $ (asi 0,41 $), `generate_image` asi 188 × 0,034 $ (6 dospělých, 144 výrazů a křídel, opravy a nová dospělá vlaštovka; asi 6,4 $). ElevenLabs se nepoužil.

Uložení: pomocný skript v pracovní složce stáhl JPEG z Gemini, ověřil 1024 × 1024 a uložil PNG (nejdřív do `branding/rozpracovane/`, aby šel přiložit přes GitHub, pak přesunuto do `branding/hnizdo/`). Pak `python3 scripts/hnizdo-art.py hnizdo-sykora-1 … hnizdo-kachna-5` a `python3 scripts/hnizdo-barvy.py sykora kos vrabec cap vlastovka kachna`.

### Sýkora koňadra (*Parus major*, č. 2214–2242)

#### 2214. `hnizdo-sykora-5.png` – Sýkora koňadra – dospělý, `generate_image`

```text
Cartoon sticker illustration in exactly the same art style as the attached images: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. The first attached image (an owl mascot) and the second attached image (a kingfisher from the same sticker set) are ONLY style references: match their line thickness, shading, sticker border and cute cartoon proportions, and the three-quarter view of the kingfisher with the beak pointing to the right. Do NOT copy either character: do NOT draw an owl or a kingfisher, no monocle, no chain, no robe, no cap, no clothes, no accessories – this is a cute real Great Tit (Parus major), drawn as a friendly cartoon bird. Pose (identical in every image of this set): sitting upright in three-quarter view, the body turned towards the viewer and the head turned so the beak points to the right, the wings folded at its sides, the tail hanging down behind it, both feet visible, standing on nothing with its feet resting on an invisible line at about 88 % of the image height, one big round eye clearly visible, beak closed, calm content expression. No ground, no branch, no nest, no props, no shadow. Creature: a Great Tit: glossy black head with big white cheek patches, a bright yellow breast and belly with a black stripe down the middle, an olive-green back, blue-grey wings and tail with one white wing bar, a small short black beak, a dark brown eye with a white shine, dark grey feet. Growth stage 5 of 5 – adult: the full adult look with accurate features, proud calm posture, eyes slightly larger than in reality for a friendly cartoon look. Square image, aspect ratio 1:1.
```

#### 2215–2218. Fáze 1–4, Gemini Batch jen podle textu

Prompt = společný začátek + „This image shows a young bird: “ + popis fáze. Začátek:

```text
Cartoon sticker illustration for a children's game: thick dark maroon outline, flat bold colors with simple cel shading, cute cartoon proportions with a big friendly round eye, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. No clothes, no accessories. Pose: a cute Great Tit (Parus major) sitting upright in three-quarter view, the body turned towards the viewer and the head turned so the beak points to the right, one big round eye clearly visible, the wings folded at its sides, the tail hanging down behind it, both feet visible, standing on nothing with its feet resting on an invisible line at about 88 % of the image height, beak closed, calm content expression. No ground, no branch, no nest, no props, no shadow. The adult of this species has a glossy black head with big white cheek patches, a bright yellow breast with a black stripe down the middle, an olive-green back, blue-grey wings and tail with a white wing bar, a small black beak and dark grey feet.
```

| Obrázek | Popis fáze |
| --- | --- |
| `hnizdo-sykora-1.png` | Growth stage 1 of 5 – newly hatched baby: a tiny round chubby body, a very oversized head and a huge round dark eye, naked pink skin with only a few grey down tufts, a short stubby pale beak with a yellow edge. Anatomy (very important): a bird has only two wings and two legs. The only limbs are two tiny stubby wing buds pressed flat against the sides of the body and two tiny bird feet at the bottom. No arms, no hands, no paws, no fingers, no front legs, nothing folded on the chest or belly. |
| `hnizdo-sykora-2.png` | Growth stage 2 of 5 – small baby: a round chubby body, a big head and a big dark eye, still very young but clearly a little older than a newly hatched baby (a slightly longer body and tail), the first feathers growing in over pink skin and grey down, a pale yellowish-white cheek patch just visible, a short pale beak with yellow edges. |
| `hnizdo-sykora-3.png` | Growth stage 3 of 5 – chubby clumsy youngster, clearly still a baby: a round plump body, an oversized head, a huge eye, a short tail, endearingly clumsy, fluffy dull plumage: a dull sooty-black head cap, pale yellowish cheeks, a pale yellow breast with a faint dark stripe, a greenish-grey back, a short pale beak with a yellow corner. |
| `hnizdo-sykora-4.png` | Growth stage 4 of 5 – gangly teenager: slimmer than a youngster, a bit awkward, almost the full adult look and markings but duller: a dark head cap, white-yellowish cheeks, a pale yellow breast with a thin dark stripe, an olive back, blue-grey wings, a curious, slightly unsure look. |

#### 2219–2242. Výrazy a křídla, `generate_image`

`hnizdo-sykora-<1–5>-zavrene|stastne|smutne|velke.png` a `hnizdo-sykora-<2–5>-kridla.png`, prompty jako u tukana v oddílu 59 (tvor „great tit“).

### Kos černý (*Turdus merula*, č. 2243–2271)

#### 2243. `hnizdo-kos-5.png` – Kos černý – dospělý, `generate_image`

```text
Cartoon sticker illustration in exactly the same art style as the attached images: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. The first attached image (an owl mascot) and the second attached image (a kingfisher from the same sticker set) are ONLY style references: match their line thickness, shading, sticker border and cute cartoon proportions, and the three-quarter view of the kingfisher with the beak pointing to the right. Do NOT copy either character: do NOT draw an owl or a kingfisher, no monocle, no chain, no robe, no cap, no clothes, no accessories – this is a cute real male Common Blackbird (Turdus merula), drawn as a friendly cartoon bird. Pose (identical in every image of this set): sitting upright in three-quarter view, the body turned towards the viewer and the head turned so the beak points to the right, the wings folded at its sides, the tail hanging down behind it, both feet visible, standing on nothing with its feet resting on an invisible line at about 88 % of the image height, one big round eye clearly visible, beak closed, calm content expression. No ground, no branch, no nest, no props, no shadow. Creature: a male Common Blackbird: all-over glossy black plumage, a bright orange-yellow beak, a bright orange-yellow ring of bare skin around the dark brown eye, dark brown-black legs and feet. Growth stage 5 of 5 – adult: the full adult look with accurate features, proud calm posture, eyes slightly larger than in reality for a friendly cartoon look. Square image, aspect ratio 1:1.
```

#### 2244–2247. Fáze 1–4, Gemini Batch jen podle textu

Prompt = společný začátek + „This image shows a young bird: “ + popis fáze. Začátek:

```text
Cartoon sticker illustration for a children's game: thick dark maroon outline, flat bold colors with simple cel shading, cute cartoon proportions with a big friendly round eye, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. No clothes, no accessories. Pose: a cute male Common Blackbird (Turdus merula) sitting upright in three-quarter view, the body turned towards the viewer and the head turned so the beak points to the right, one big round eye clearly visible, the wings folded at its sides, the tail hanging down behind it, both feet visible, standing on nothing with its feet resting on an invisible line at about 88 % of the image height, beak closed, calm content expression. No ground, no branch, no nest, no props, no shadow. The adult of this species is all glossy black with a bright orange-yellow beak, an orange-yellow ring around the dark brown eye and dark legs.
```

| Obrázek | Popis fáze |
| --- | --- |
| `hnizdo-kos-1.png` | Growth stage 1 of 5 – newly hatched baby: a tiny round chubby body, a very oversized head and a huge round dark eye, naked pink-grey skin with only a few dark grey down tufts, a short stubby pale beak with a wide yellow edge. Anatomy (very important): a bird has only two wings and two legs. The only limbs are two tiny stubby wing buds pressed flat against the sides of the body and two tiny bird feet at the bottom. No arms, no hands, no paws, no fingers, no front legs, nothing folded on the chest or belly. |
| `hnizdo-kos-2.png` | Growth stage 2 of 5 – small baby: a round chubby body, a big head and a big dark eye, still very young but clearly a little older than a newly hatched baby (a slightly longer body and tail), the first dark brown feathers growing in over pink-grey skin and dark down, a short pale beak with a yellow edge. |
| `hnizdo-kos-3.png` | Growth stage 3 of 5 – chubby clumsy youngster, clearly still a baby: a round plump body, an oversized head, a huge eye, a short tail, endearingly clumsy, fluffy brown plumage speckled with pale rusty-buff spots all over, a short dull brown-yellow beak with a yellow corner, pale brown legs. |
| `hnizdo-kos-4.png` | Growth stage 4 of 5 – gangly teenager: slimmer than a youngster, a bit awkward, almost the full adult shape, dark brown plumage with a few pale rusty speckles left on the chest and wings, a brown beak just turning dull yellow at the base, a curious, slightly unsure look. |

#### 2248–2271. Výrazy a křídla, `generate_image`

`hnizdo-kos-<1–5>-zavrene|stastne|smutne|velke.png` a `hnizdo-kos-<2–5>-kridla.png`, prompty jako u tukana v oddílu 59 (tvor „blackbird“).

### Vrabec domácí (*Passer domesticus*, č. 2272–2300)

#### 2272. `hnizdo-vrabec-5.png` – Vrabec domácí – dospělý, `generate_image`

```text
Cartoon sticker illustration in exactly the same art style as the attached images: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. The first attached image (an owl mascot) and the second attached image (a kingfisher from the same sticker set) are ONLY style references: match their line thickness, shading, sticker border and cute cartoon proportions, and the three-quarter view of the kingfisher with the beak pointing to the right. Do NOT copy either character: do NOT draw an owl or a kingfisher, no monocle, no chain, no robe, no cap, no clothes, no accessories – this is a cute real male House Sparrow (Passer domesticus), drawn as a friendly cartoon bird. Pose (identical in every image of this set): sitting upright in three-quarter view, the body turned towards the viewer and the head turned so the beak points to the right, the wings folded at its sides, the tail hanging down behind it, both feet visible, standing on nothing with its feet resting on an invisible line at about 88 % of the image height, one big round eye clearly visible, beak closed, calm content expression. No ground, no branch, no nest, no props, no shadow. Creature: a male House Sparrow: a grey crown, chestnut-brown stripe behind the eye, pale grey-white cheeks, a black bib on the throat and chest, a chestnut-brown back streaked with black, a pale grey-beige belly, brown wings with one white wing bar, a short thick cone-shaped dark beak, a dark brown eye with a white shine, pale pinkish-brown feet. Growth stage 5 of 5 – adult: the full adult look with accurate features, proud calm posture, eyes slightly larger than in reality for a friendly cartoon look. Square image, aspect ratio 1:1.
```

#### 2273–2276. Fáze 1–4, Gemini Batch jen podle textu

Prompt = společný začátek + „This image shows a young bird: “ + popis fáze. Začátek:

```text
Cartoon sticker illustration for a children's game: thick dark maroon outline, flat bold colors with simple cel shading, cute cartoon proportions with a big friendly round eye, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. No clothes, no accessories. Pose: a cute House Sparrow (Passer domesticus) sitting upright in three-quarter view, the body turned towards the viewer and the head turned so the beak points to the right, one big round eye clearly visible, the wings folded at its sides, the tail hanging down behind it, both feet visible, standing on nothing with its feet resting on an invisible line at about 88 % of the image height, beak closed, calm content expression. No ground, no branch, no nest, no props, no shadow. The adult male of this species has a grey crown, a chestnut stripe behind the eye, pale grey cheeks, a black bib, a chestnut-brown back streaked with black, a pale grey-beige belly and a short thick cone-shaped beak.
```

| Obrázek | Popis fáze |
| --- | --- |
| `hnizdo-vrabec-1.png` | Growth stage 1 of 5 – newly hatched baby: a tiny round chubby body, a very oversized head and a huge round dark eye, naked pink skin with only a few pale grey down tufts, a short stubby pale beak with a wide yellow edge. Anatomy (very important): a bird has only two wings and two legs. The only limbs are two tiny stubby wing buds pressed flat against the sides of the body and two tiny bird feet at the bottom. No arms, no hands, no paws, no fingers, no front legs, nothing folded on the chest or belly. |
| `hnizdo-vrabec-2.png` | Growth stage 2 of 5 – small baby: a round chubby body, a big head and a big dark eye, still very young but clearly a little older than a newly hatched baby (a slightly longer body and tail), the first pale brown-grey feathers growing in over pink skin and grey down, a short pale beak with a yellow edge. |
| `hnizdo-vrabec-3.png` | Growth stage 3 of 5 – chubby clumsy youngster, clearly still a baby: a round plump body, an oversized head, a huge eye, a short tail, endearingly clumsy, fluffy dull grey-brown plumage with no markings and no black bib, a pale buff belly, a short pale beak with a yellow corner. |
| `hnizdo-vrabec-4.png` | Growth stage 4 of 5 – gangly teenager: slimmer than a youngster, a bit awkward, almost the full adult shape, dull grey-brown plumage with a few brown streaks on the back and only a faint hint of a dark bib, a pale buff belly, a curious, slightly unsure look. |

#### 2277–2300. Výrazy a křídla, `generate_image`

`hnizdo-vrabec-<1–5>-zavrene|stastne|smutne|velke.png` a `hnizdo-vrabec-<2–5>-kridla.png`, prompty jako u tukana v oddílu 59 (tvor „sparrow“).

### Čáp bílý (*Ciconia ciconia*, č. 2301–2329)

#### 2301. `hnizdo-cap-5.png` – Čáp bílý – dospělý, `generate_image`

```text
Cartoon sticker illustration in exactly the same art style as the attached images: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. The first attached image (an owl mascot) and the second attached image (a kingfisher from the same sticker set) are ONLY style references: match their line thickness, shading, sticker border and cute cartoon proportions, and the three-quarter view of the kingfisher with the beak pointing to the right. Do NOT copy either character: do NOT draw an owl or a kingfisher, no monocle, no chain, no robe, no cap, no clothes, no accessories – this is a cute real White Stork (Ciconia ciconia), drawn as a friendly cartoon bird. Pose (identical in every image of this set): standing upright in three-quarter view, the body turned towards the viewer and the head turned so the long beak points to the right, the wings folded at its sides, both long legs and both feet visible, standing on nothing with its feet resting on an invisible line at about 88 % of the image height, one big round eye clearly visible, beak closed, calm content expression. No ground, no water, no nest, no props, no shadow. Creature: a White Stork: snow-white body, black flight feathers on the folded wings, a long straight bright red beak, a dark brown eye with a white shine and a thin strip of black skin around it, long bright red legs and red feet. Growth stage 5 of 5 – adult: the full adult look with accurate features, proud calm posture, eyes slightly larger than in reality for a friendly cartoon look. Square image, aspect ratio 1:1.
```

#### 2302–2305. Fáze 1–4, Gemini Batch jen podle textu

Prompt = společný začátek + „This image shows a young bird: “ + popis fáze. Začátek:

```text
Cartoon sticker illustration for a children's game: thick dark maroon outline, flat bold colors with simple cel shading, cute cartoon proportions with a big friendly round eye, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. No clothes, no accessories. Pose: a cute White Stork (Ciconia ciconia) standing upright in three-quarter view, the body turned towards the viewer and the head turned so the beak points to the right, one big round eye clearly visible, the wings folded at its sides, both legs and both feet visible, standing on nothing with its feet resting on an invisible line at about 88 % of the image height, beak closed, calm content expression. No ground, no water, no nest, no props, no shadow. The adult of this species is snow-white with black flight feathers on the folded wings, a long straight bright red beak and long bright red legs.
```

| Obrázek | Popis fáze |
| --- | --- |
| `hnizdo-cap-1.png` | Growth stage 1 of 5 – newly hatched baby: a tiny round chubby body, a very oversized head and a huge round dark eye, sparse fluffy white down over pink skin, a short stubby pale pink beak, short thick pale pink legs. Anatomy (very important): a bird has only two wings and two legs. The only limbs are two tiny stubby wing buds pressed flat against the sides of the body and two tiny bird feet at the bottom. No arms, no hands, no paws, no fingers, no front legs, nothing folded on the chest or belly. |
| `hnizdo-cap-2.png` | Growth stage 2 of 5 – small baby: a round chubby body, a big head and a big dark eye, still very young but clearly a little older than a newly hatched baby (a slightly longer body, neck and legs), fluffy white down all over, a short straight pale pinkish-black beak, short thick pale pink legs. |
| `hnizdo-cap-3.png` | Growth stage 3 of 5 – chubby clumsy youngster, clearly still a baby: a round plump body, an oversized head, a short neck, a huge eye, short legs, endearingly clumsy, white fluffy plumage with the first dark flight feathers just showing on the wings, a short dark grey beak, pinkish-grey legs. |
| `hnizdo-cap-4.png` | Growth stage 4 of 5 – gangly teenager: taller and noticeably slimmer than a youngster, a bit awkward, a longer neck, long legs, almost the adult shape and markings, white body with black flight feathers, a dull dark-orange beak with a dark tip, dull orange-pink legs, a curious, slightly unsure look. |

#### 2306–2329. Výrazy a křídla, `generate_image`

`hnizdo-cap-<1–5>-zavrene|stastne|smutne|velke.png` a `hnizdo-cap-<2–5>-kridla.png`, prompty jako u tukana v oddílu 59 (tvor „stork“).

### Vlaštovka obecná (*Hirundo rustica*, č. 2330–2358)

#### 2330. `hnizdo-vlastovka-5.png` – Vlaštovka obecná – dospělý, `generate_image`

```text
Cartoon sticker illustration in exactly the same art style as the attached images: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. The first attached image (an owl mascot) and the second attached image (a kingfisher from the same sticker set) are ONLY style references: match their line thickness, shading, sticker border and cute cartoon proportions, and the three-quarter view of the kingfisher with the beak pointing to the right. Do NOT copy either character: do NOT draw an owl or a kingfisher, no monocle, no chain, no robe, no cap, no clothes, no accessories – this is a cute real Barn Swallow (Hirundo rustica), drawn as a friendly cartoon bird. Pose (identical in every image of this set): sitting upright in three-quarter view, the body turned towards the viewer and the head turned so the beak points to the right, the wings folded at its sides, the long forked tail hanging down behind it, both tiny feet visible, standing on nothing with its feet resting on an invisible line at about 88 % of the image height, one big round eye clearly visible, beak closed, calm content expression. No ground, no wire, no branch, no nest, no props, no shadow. Creature: a Barn Swallow: glossy dark steel-blue back, head and wings, a rusty red-orange forehead and throat, a dark blue band across the upper chest, a cream-white belly, a very long deeply forked tail with two thin long streamers, a short small flat black beak, a dark brown eye with a white shine, tiny dark feet. Growth stage 5 of 5 – adult: the full adult look with accurate features, proud calm posture, eyes slightly larger than in reality for a friendly cartoon look. Square image, aspect ratio 1:1.
```

#### 2331–2334. Fáze 1–4, Gemini Batch jen podle textu

Prompt = společný začátek + „This image shows a young bird: “ + popis fáze. Začátek:

```text
Cartoon sticker illustration for a children's game: thick dark maroon outline, flat bold colors with simple cel shading, cute cartoon proportions with a big friendly round eye, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. No clothes, no accessories. Pose: a cute Barn Swallow (Hirundo rustica) sitting upright in three-quarter view, the body turned towards the viewer and the head turned so the beak points to the right, one big round eye clearly visible, the wings folded at its sides, the tail hanging down behind it, both tiny feet visible, standing on nothing with its feet resting on an invisible line at about 88 % of the image height, beak closed, calm content expression. No ground, no wire, no branch, no nest, no props, no shadow. The adult of this species has a glossy dark steel-blue back, a rusty red-orange forehead and throat, a cream-white belly and a very long deeply forked tail.
```

| Obrázek | Popis fáze |
| --- | --- |
| `hnizdo-vlastovka-1.png` | Growth stage 1 of 5 – newly hatched baby: a tiny round chubby body, a very oversized head and a huge round dark eye, naked pink skin with only a few grey down tufts, a short stubby pale beak with a very wide yellow gape. Anatomy (very important): a bird has only two wings and two legs. The only limbs are two tiny stubby wing buds pressed flat against the sides of the body and two tiny bird feet at the bottom. No arms, no hands, no paws, no fingers, no front legs, nothing folded on the chest or belly. |
| `hnizdo-vlastovka-2.png` | Growth stage 2 of 5 – small baby: a round chubby body, a big head and a big dark eye, still very young but clearly a little older than a newly hatched baby (a slightly longer body), the first dark feathers growing in over pink skin and grey down, a short pale beak with a wide yellow gape. |
| `hnizdo-vlastovka-3.png` | Growth stage 3 of 5 – chubby clumsy youngster, clearly still a baby: a round plump body, an oversized head, a huge eye, a very short stubby tail with no streamers, endearingly clumsy, fluffy dark brownish-blue plumage, a pale buff-orange throat, a cream belly, a short pale beak with a yellow corner. |
| `hnizdo-vlastovka-4.png` | Growth stage 4 of 5 – gangly teenager: slimmer than a youngster, a bit awkward, almost the full adult look and markings but duller: a dull blue-brown back, a pale orange-buff forehead and throat, a cream belly, a forked tail that is still short without long streamers, a curious, slightly unsure look. |

#### 2335–2358. Výrazy a křídla, `generate_image`

`hnizdo-vlastovka-<1–5>-zavrene|stastne|smutne|velke.png` a `hnizdo-vlastovka-<2–5>-kridla.png`, prompty jako u tukana v oddílu 59 (tvor „swallow“).

### Kachna divoká (*Anas platyrhynchos*, č. 2359–2387)

#### 2359. `hnizdo-kachna-5.png` – Kachna divoká – dospělý, `generate_image`

```text
Cartoon sticker illustration in exactly the same art style as the attached images: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. The first attached image (an owl mascot) and the second attached image (a kingfisher from the same sticker set) are ONLY style references: match their line thickness, shading, sticker border and cute cartoon proportions, and the three-quarter view of the kingfisher with the beak pointing to the right. Do NOT copy either character: do NOT draw an owl or a kingfisher, no monocle, no chain, no robe, no cap, no clothes, no accessories – this is a cute real male Mallard duck (Anas platyrhynchos), drawn as a friendly cartoon bird. Pose (identical in every image of this set): standing upright in three-quarter view, the body turned towards the viewer and the head turned so the beak points to the right, the wings folded at its sides, the tail hanging down behind it, both orange webbed feet visible, standing on nothing with its feet resting on an invisible line at about 88 % of the image height, one big round eye clearly visible, beak closed, calm content expression. No ground, no water, no nest, no props, no shadow. Creature: a male Mallard: a glossy emerald-green head, a thin white ring around the neck, a chestnut-brown chest, a pale grey body with fine pattern, a black rump with a few curled black tail feathers, a blue patch edged with white on the wing, a flat yellow-green bill, a dark brown eye with a white shine, bright orange feet. Growth stage 5 of 5 – adult: the full adult look with accurate features, proud calm posture, eyes slightly larger than in reality for a friendly cartoon look. Square image, aspect ratio 1:1.
```

#### 2360–2363. Fáze 1–4, Gemini Batch jen podle textu

Prompt = společný začátek + „This image shows a young bird: “ + popis fáze. Začátek:

```text
Cartoon sticker illustration for a children's game: thick dark maroon outline, flat bold colors with simple cel shading, cute cartoon proportions with a big friendly round eye, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. No clothes, no accessories. Pose: a cute Mallard duck (Anas platyrhynchos) standing upright in three-quarter view, the body turned towards the viewer and the head turned so the beak points to the right, one big round eye clearly visible, the wings folded at its sides, both orange webbed feet visible, standing on nothing with its feet resting on an invisible line at about 88 % of the image height, beak closed, calm content expression. No ground, no water, no nest, no props, no shadow. The adult drake of this species has a glossy emerald-green head, a white neck ring, a chestnut chest, a pale grey body, curled black tail feathers, a yellow-green bill and bright orange feet.
```

| Obrázek | Popis fáze |
| --- | --- |
| `hnizdo-kachna-1.png` | Growth stage 1 of 5 – newly hatched baby duckling: a tiny round chubby body, a very oversized head and a huge round dark eye, soft fluffy bright yellow down with a dark brown patch on the top of the head and a dark brown stripe through the eye, a tiny flat dark grey bill, tiny orange-pink feet. Anatomy (very important): a bird has only two wings and two legs. The only limbs are two tiny stubby wing buds pressed flat against the sides of the body and two tiny bird feet at the bottom. No arms, no hands, no paws, no fingers, no front legs, nothing folded on the chest or belly. |
| `hnizdo-kachna-2.png` | Growth stage 2 of 5 – small baby duckling: a round chubby body, a big head and a big dark eye, still very young but clearly a little older than a newly hatched duckling (a slightly longer body and neck), fluffy yellow and dark brown down with a dark stripe through the eye and pale yellow cheeks, a short flat dark grey bill, orange-pink feet. |
| `hnizdo-kachna-3.png` | Growth stage 3 of 5 – chubby clumsy youngster, clearly still a baby: a round plump body, an oversized head, a short neck, a huge eye, endearingly clumsy, mottled brown and buff juvenile plumage with a dark stripe through the eye, a few tufts of yellow down left, a dull dark bill, dull orange feet. |
| `hnizdo-kachna-4.png` | Growth stage 4 of 5 – gangly teenager: taller and slimmer than a youngster, a bit awkward, almost the adult shape, brown and buff mottled plumage like a female duck with the first glossy green feathers just appearing on the head, an olive-yellow bill, orange feet, a curious, slightly unsure look. |

#### 2364–2387. Výrazy a křídla, `generate_image`

`hnizdo-kachna-<1–5>-zavrene|stastne|smutne|velke.png` a `hnizdo-kachna-<2–5>-kridla.png`, prompty jako u tukana v oddílu 59 (tvor „duck“).
