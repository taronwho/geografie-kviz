## 93. Hnízdo – vzory deseti super vzácných tvorů a oprava křídel starších vzorů přes Gemini (č. 3000–3068)

**Stav: hotovo 22. 12. 2026, čeká na nasazení se schématem 95.** Každý super vzácný tvor bez vzoru (bezobratlí ne, ti jsou od 24. 12. 2026 vzácní)
dostal jeden vlastní vzor dospělého, který padá spolu s třpytivou barvou (oddíl 19). Koncepty schválil uživatel 22. 12. 2026,
pštros dostal záložní návrh Žirafí. Hra je v `docs/sovicka/19-barvy-a-album.md`, barvy v `nest.js` `COLORS` (tier `vzor`, `only`).

| Druh | Vzor | Myšlenka |
| --- | --- | --- |
| pterodaktyl | Sopečná (`sopecna`) | dráček z chladnoucí lávy: čedičová kůže s žhnoucími puklinami, obsidiánový hřeben |
| tučňák | Polární (`polarni`) | peří jako noční obloha s polární září, bílé bříško s mátovým nádechem |
| robot Šroubek | Plechová (`plechova`) | stará plechová hračka na klíček: červený lak, krémové pruhy, nýty |
| raptor | Bažantí (`bazanti`) | peří bažanta obecného: měděné šupinky, zelenomodrá hlava, červené líce |
| albatros | Příbojová (`pribojova`) | vlna jako japonský dřevořez: modrá křídla s pěnou a spirálami |
| slepice | Kraslicová (`kraslicova`) | kraslice: červený lak s bílými a zlatými ornamenty a kvítky |
| pštros | Žirafí (`zirafi`) | karamelové skvrny s krémovou sítí |
| ptakopysk | Svítivá (`svitiva`) | srst svítí jako ve skutečnosti v UV světle: indigová s mátovou září |
| hýl | Perníková (`pernikova`) | zdobený perník: polevová křídla, červená glazura s puntíky, čokoládová čepička |
| želvička | Paprsčitá (`paprscita`) | krunýř paprsčité želvy z Madagaskaru: černý se zlatými paprsky |

### Model, cesta a cena

- Všechny obrázky přes `generate_image` (Gemini, model `lite` = `gemini-3.1-flash-lite-image`, 1K, 1 : 1), asi **0,034 $** za obrázek.
  Batch nešel: každý obrázek potřebuje předlohu (úprava hotového tvora). ElevenLabs ani Higgsfield se nepoužily.
- Celkem **69 obrázků, asi 2,35 $** (z toho 9 zamítnutých verzí, seznam níž).
- Postup: tělo vzoru je úprava původního dospělého (`branding/hnizdo/hnizdo-<druh>-5.png`) jen v barvách a kresbě. Výrazy
  (zavřené, šťastné, smutné, velké oči) jsou úprava těla vzoru jen v očích. Snímek křídel je **přebarvený původní snímek křídel**
  (`hnizdo-<druh>-5-kridla.png`) s popisem vzoru slovy, aby křídla ležela přesně tam co u původního tvora a seděla na jeho masku
  scény (`Nest.maskArt` bere masku z původního tvora). Se dvěma předlohami (původní křídla + tělo vzoru) Gemini často převzal pózu
  druhé předlohy, proto u nevyšlých křídel jen jedna předloha a barvy slovy.
- Mrknutí (`-mrk`) dělá `scripts/hnizdo-art.py` ze zavřených očí (jedno oko), vrstva křídel bere masku křídel původního snímku
  (`wing_layer`, od 22. 12. 2026, oprava rozmazané špičky ocasu Sopečné). Vrstva výrazu nepřevezme ze zdroje pozadí na okraji
  nálepky (`no_backdrop`, 22. 12. 2026): zdroje výrazů mají obrys o pár pixelů jinde a maska očí brala tmavé skvrny přes krémový
  okraj (pštros Žirafí, raptor Bažantí, opraveno i u Kostlivého dráčka).
- Přestavba vzorů současným skriptem srovnala i dva starší zastaralé výstupy: tělo a výrazy Nágy Chrámové (obrys teď přesně jako
  současný původní tvor, dřív o 1 647 px jinak na okraji) a křídla Porcelánové amfisbainy (podle opravených původních křídel).

### Ruční úpravy po stažení

- Ptakopysk Svítivá: Gemini zbarvil krémový okraj nálepky do mátova, okraj přebarvený zpět na krémový (jen pás vně obrysu).
- Slepice Kraslicová: zelený odlesk z kohoutího ocasu původní slepice zůstal na kraslici jako zelený flek, přebarvený na neutrální
  lesk ve všech zdrojích vzoru (tělo, výrazy, křídla).

### Kontrola (22. 12. 2026)

Kontaktní archy ve 2× (oči ve 3–4×) na světlém i tmavém podkladu a v kartě: oči ve všech výrazech včetně `-mrk` a vzdáleného oka,
zavřené vzdálené oko zakryté kůží, ořezy, halo a zbytky pozadí, výška země a křídla na masce scény původního tvora. Obrys těl
vzorů proti původnímu (IoU): 0,990 až 0,997, snímky křídel proti původním 0,991 až 0,996, výrazy proti tělu vzoru 0,987 až 0,997.

### Oprava křídel starších vzorů (22. 12. 2026)

Kostlivá (dráček), Duhová (fénix), Bouřková (pták Noh) a Hvězdný jezdec (hipogryf) měly snímek křídel v jiné poloze než původní
tvor (oddíly 50 a 56), takže vrstva křídel neseděla na masku scény. Nové snímky jsou přebarvené původní snímky křídel (č. 3025–3031).

### Obrázky

Kam: `branding/hnizdo/barvy/<soubor>`, zpracování `python3 scripts/hnizdo-art.py <vzor>` do `icons/hnizdo/barvy/` (tělo, výrazy, `-mrk`, `-kridla`).

### 3000. `hnizdo-pterodaktyl-5-sopecna.png` – Pterodaktyl Sopečná: tělo

Předloha: `hnizdo-pterodaktyl-5.png` (původní obrázek z GitHubu, commit 2b8bd85f).

```text
Edit the attached creature image. Keep absolutely everything identical – the same cartoon pterodactyl, pose, size, position, silhouette, outline thickness, the long beak, the pointed head crest, the smile, eyes and golden-yellow eye color (both the near eye and the small far eye), arms, claws, legs, feet, both wings and the tail exactly in the same place, the thin cream sticker border and the plain dark grey background #2d3034 – and change ONLY the colors and the painted pattern of its skin, crest and wing membranes into a magical volcanic look, like a little dragon of cooling lava: the skin of the head, beak, neck, body, arms, legs and tail in dark charcoal basalt grey with soft cool grey highlights, crossed by a network of thin glowing orange and golden-yellow cracks like cooling lava (a few thin branching veins on the neck, chest, arms, legs and tail, more along the back and the top of the head, none around the eyes); a slightly lighter warm ash-grey belly; the pointed head crest turned into glossy jet-black obsidian volcanic glass with a sharp white highlight and a faint violet sheen; the wing membranes like a thin dark crust over molten lava: dark smoky red-brown at the outer edges, glowing deep orange-red towards the arms, with a fine network of bright yellow-orange glowing cracks. Keep the same flat cartoon cel shading and the same thick dark maroon outline. The glow stays inside the outline: no glow, sparks, smoke, embers or particles outside the creature. Cute and friendly for children, not scary. Do not move, resize, crop or redraw the shape; only the colors and the painted pattern change. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

### 3001. `hnizdo-pterodaktyl-5-zavrene-sopecna.png` – Pterodaktyl Sopečná: zavřené oči

Předloha: tělo vzoru `barvy/hnizdo-pterodaktyl-5-sopecna.png` (výsledek z Gemini).

```text
Edit the attached creature image. Keep absolutely everything identical – the same creature, pose, size, position, body, colors, glowing lava cracks, obsidian crest, wing membranes, markings, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes – the big near eye and the small far eye peeking out at the left side of the head behind the beak – peacefully closed, drawn as gentle downward-curved lines, the eyelids in the surrounding dark basalt skin color, a relaxed sleepy face. Do not move, resize, crop or redraw anything else, and keep the eye color of the attached image. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

### 3002. `hnizdo-pterodaktyl-5-stastne-sopecna.png` – Pterodaktyl Sopečná: šťastné oči (zamítnuto)

Předloha: tělo vzoru `barvy/hnizdo-pterodaktyl-5-sopecna.png` (výsledek z Gemini). Zamítnuto: zavřené oči jako žluté kotouče, nahrazeno č. 3006 s původním šťastným pterodaktylem jako předlohou tvaru očí.

```text
Edit the attached creature image. Keep absolutely everything identical – the same creature, pose, size, position, body, colors, glowing lava cracks, obsidian crest, wing membranes, markings, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes – the big near eye and the small far eye peeking out at the left side of the head behind the beak – happily squeezed shut as upward-curved arcs like ^ ^, a joyful smiling face. Do not move, resize, crop or redraw anything else, and keep the eye color of the attached image. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

### 3003. `hnizdo-pterodaktyl-5-smutne-sopecna.png` – Pterodaktyl Sopečná: smutné oči

Předloha: tělo vzoru `barvy/hnizdo-pterodaktyl-5-sopecna.png` (výsledek z Gemini).

```text
Edit the attached creature image. Keep absolutely everything identical – the same creature, pose, size, position, body, colors, glowing lava cracks, obsidian crest, wing membranes, markings, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes open but sad: the eyelids drooping halfway down towards the outer corners, the pupils looking slightly down, a small shine in the eyes, a sad face, no tears. Do not move, resize, crop or redraw anything else, and keep the golden-yellow eye color of the attached image. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

### 3004. `hnizdo-pterodaktyl-5-velke-sopecna.png` – Pterodaktyl Sopečná: velké oči

Předloha: tělo vzoru `barvy/hnizdo-pterodaktyl-5-sopecna.png` (výsledek z Gemini).

```text
Edit the attached creature image. Keep absolutely everything identical – the same creature, pose, size, position, body, colors, glowing lava cracks, obsidian crest, wing membranes, markings, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes opened extra wide and round with large pupils and two big white sparkle highlights in each eye, an eager hopeful look. Do not move, resize, crop or redraw anything else, and keep the golden-yellow eye color of the attached image. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

### 3005. `hnizdo-pterodaktyl-5-kridla-sopecna.png` – Pterodaktyl Sopečná: křídla (zamítnuto)

Předloha: tělo vzoru `barvy/hnizdo-pterodaktyl-5-sopecna.png` (výsledek z Gemini), `hnizdo-pterodaktyl-5-kridla.png` (původní obrázek z GitHubu, commit 2b8bd85f). Zamítnuto: křídla v jiné poloze než původní snímek křídel, nahrazeno č. 3007 (přebarvený původní snímek).

```text
Edit the first attached creature image. Keep absolutely everything identical – the same creature, framing, position and size, head, crest, face, eyes, beak, neck, body, arms, legs, feet, tail, the dark basalt skin with glowing lava cracks, the obsidian crest, colors, thick dark outline, thin cream sticker border and plain dark grey background #2d3034 – and change ONLY the wings: lift and spread both wings exactly into the same pose as the wings in the second attached image (the same creature in its original colors, in the middle of a quick happy wing shake): the wing on the viewer's right raised up high with its membrane spread out to the right, the wing on the viewer's left lowered and spread out to the lower left. The wings keep the colors and pattern of the first image: dark crusty red-brown outer edges, glowing orange-red membranes and bright yellow-orange glowing cracks. The thick dark outline and the thin cream sticker border follow the new wing outline. Use the second image ONLY for the wing pose, not for any colors. Do not mirror or flip the image. Do not move, resize, crop or redraw anything else: the head, face, eyes, beak, chest, legs, feet and tail stay exactly in place, pixel for pixel. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the first attached image. --ar 1:1
```

### 3006. `hnizdo-pterodaktyl-5-stastne-sopecna.png` – Pterodaktyl Sopečná: šťastné oči

Předloha: tělo vzoru `barvy/hnizdo-pterodaktyl-5-sopecna.png` (výsledek z Gemini), `hnizdo-pterodaktyl-5-stastne.png` (původní obrázek z GitHubu, commit 2b8bd85f).

```text
Edit the first attached creature image. Keep absolutely everything identical – the same creature, pose, size, position, body, colors, glowing lava cracks, obsidian crest, wing membranes, markings, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes into happily squeezed-shut eyes, exactly like the closed happy eyes of the same creature in the second attached image (shown there in its original colors): both eyes – the big near eye and the small far eye peeking out at the left side of the head behind the beak – are completely closed, each drawn only as one thick dark maroon upward-curved arc like ^ on the dark basalt skin, with the eyelids in the same dark basalt grey skin color as around them. No yellow iris, no pupil, no glow and no colored disc inside the closed eyes. A joyful smiling face. Use the second image ONLY for the shape of the closed eyes, not for any colors. Do not move, resize, crop or redraw anything else. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the first attached image. --ar 1:1
```

### 3007. `hnizdo-pterodaktyl-5-kridla-sopecna.png` – Pterodaktyl Sopečná: křídla (přebarvený původní snímek)

Předloha: `hnizdo-pterodaktyl-5-kridla.png` (původní obrázek z GitHubu, commit 2b8bd85f), tělo vzoru `barvy/hnizdo-pterodaktyl-5-sopecna.png` (výsledek z Gemini).

```text
Edit the first attached image (a cartoon pterodactyl in the middle of a quick happy wing shake). Keep absolutely everything identical – the same framing, position, size, pose and silhouette, both spread wings exactly where they are now (the wing on the viewer's right raised and spread out to the right, the wing on the viewer's left spread out to the lower left), head, crest, beak, smile, eyes and golden-yellow eye color, arms, claws, legs, feet, tail, outline thickness, thin cream sticker border and plain dark grey background #2d3034 – and change ONLY the colors and the painted pattern, so that the creature looks exactly like the second attached image (the same creature in its volcanic look): dark charcoal basalt grey skin crossed by thin glowing orange and golden-yellow lava cracks, a slightly lighter warm ash-grey belly, the pointed head crest in glossy jet-black obsidian volcanic glass with a sharp white highlight and a faint violet sheen, the wing membranes dark crusty red-brown at the outer edges and glowing deep orange-red towards the arms, with a fine network of bright yellow-orange glowing cracks. Use the second image ONLY for the colors and the pattern, not for the pose: the wings stay spread exactly as in the first image. Keep the same flat cartoon cel shading and thick dark maroon outline. No glow, sparks or smoke outside the outline. Do not mirror, move, resize, crop or redraw the shape. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the first attached image. --ar 1:1
```

### 3008. `hnizdo-tucnak-5-polarni.png` – Tučňák Polární: tělo

Předloha: `hnizdo-tucnak-5.png` (původní obrázek z GitHubu, commit 2b8bd85f).

```text
Edit the attached creature image. Keep absolutely everything identical – the same cartoon emperor penguin, pose, size, position, silhouette, outline thickness, beak and beak colors, eyes and eye color, flippers, feet, sticker border and plain dark grey background #2d3034 – and change ONLY the colors and the painted pattern of its feathers into a magical southern-lights look: the black feathers of the head, back, flippers and tail turn into a deep night-sky blue with soft glowing ribbons of the aurora australis flowing across them in emerald green, turquoise and a touch of violet-pink, like curtains of light; the white belly stays snowy white with a very faint mint-green glow of the aurora reflected on it; the yellow-orange patch on the neck becomes a soft glowing gradient from warm gold to rose pink. No stars, no moon, no snow. Keep the same flat cartoon cel shading and the same thick dark maroon outline. The glow stays inside the outline: no glow or particles outside the penguin. Cute and friendly for children. Do not move, resize, crop or redraw the shape; only the colors and the painted pattern change. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

### 3009. `hnizdo-robot-5-plechova.png` – Robot Šroubek Plechová: tělo

Předloha: `hnizdo-robot-5.png` (původní obrázek z GitHubu, commit 2b8bd85f).

```text
Edit the attached creature image. Keep absolutely everything identical – the same cartoon robot, pose, size, position, silhouette, outline thickness, antenna with its ball, the screw on the head, the ear discs, the mouth grille, the round dial on the chest, the blue glass eyes and their color, arms, claw hands, legs, feet, sticker border and plain dark grey background #2d3034 – and change ONLY the colors and the painted decoration into a charming vintage wind-up tin toy look, like an old lithographed tin toy robot: a glossy cherry-red head and body, a cream-white face plate around the eyes and the mouth grille, cobalt-blue arms and legs with golden-yellow joints, hand-painted thin golden-yellow stripes along the edges and a few small yellow and white stars on the chest and head, small golden rivets, the red antenna ball stays red, the chest dial becomes cream with a red arrow. Soft glossy highlights of painted tin. Keep the same flat cartoon cel shading and the same thick dark maroon outline. Cute and friendly for children. Do not move, resize, crop or redraw the shape; only the colors and the painted decoration change. No text, no letters, no numbers, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

### 3010. `hnizdo-raptor-5-bazanti.png` – Raptor Bažantí: tělo

Předloha: `hnizdo-raptor-5.png` (původní obrázek z GitHubu, commit 2b8bd85f).

```text
Edit the attached creature image. Keep absolutely everything identical – the same cartoon feathered velociraptor, pose, size, position, silhouette, outline thickness, head, snout, smile, eyes and eye color, arms with feathers, claws, legs, feet, tail, sticker border and plain dark grey background #2d3034 – and change ONLY the colors and the painted pattern of its feathers into the plumage of a ring-necked pheasant: a warm copper-gold body with a small black crescent scallop mark on every feather, the head and the upper neck glossy iridescent emerald green shading into violet-blue, a bright red bare skin patch around the eyes, a thin white ring around the lower neck, the arm feathers copper with cream and black bars, the long tail feathers golden-bronze with thin black bars; the claws keep their color. Keep the same flat cartoon cel shading and the same thick dark maroon outline. Cute and friendly for children. Do not move, resize, crop or redraw the shape; only the colors and the painted pattern change. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

### 3011. `hnizdo-albatros-5-pribojova.png` – Albatros Příbojová: tělo

Předloha: `hnizdo-albatros-5.png` (původní obrázek z GitHubu, commit 2b8bd85f).

```text
Edit the attached creature image. Keep absolutely everything identical – the same cartoon wandering albatross, pose, size, position, silhouette, outline thickness, the pink beak and its color, eyes and eye color, the pink webbed feet, sticker border and plain dark grey background #2d3034 – and change ONLY the colors and the painted pattern of its feathers into a magical ocean-surf look: the dark grey wing and tail feathers turn deep ocean blue with curling white wave crests and little foam swirls like a Japanese woodblock print of a great sea wave, with a band of lighter turquoise along the wing edges; the white head and body stay white with a soft blue shadow and a few tiny pale-blue sea-spray dots on the chest. Keep the same flat cartoon cel shading and the same thick dark maroon outline. Nothing outside the outline. Cute and friendly for children. Do not move, resize, crop or redraw the shape; only the colors and the painted pattern change. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

### 3012. `hnizdo-slepice-5-kraslicova.png` – Slepice Kraslicová: tělo

Předloha: `hnizdo-slepice-5.png` (původní obrázek z GitHubu, commit 2b8bd85f).

```text
Edit the attached creature image. Keep absolutely everything identical – the same cartoon hen, pose, size, position, silhouette, outline thickness, the red comb and wattles, the yellow beak, eyes and eye color, legs, feet, sticker border and plain dark grey background #2d3034 – and change ONLY the colors and the painted pattern of its feathers so that the hen looks hand-painted like a traditional Czech Easter egg (kraslice): the feathers in a glossy deep cherry-red base covered with fine white and golden-yellow folk ornaments – little stylized flowers, dots, wavy lines and tiny hearts – neatly following the rows of feathers, the wing with a white and yellow flower ornament, the tail feathers with black, white and red stripes like wax batik. Keep the same flat cartoon cel shading and the same thick dark maroon outline. Cute and friendly for children. Do not move, resize, crop or redraw the shape; only the colors and the painted pattern change. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

### 3013. `hnizdo-pstros-5-zirafi.png` – Pštros Žirafí: tělo

Předloha: `hnizdo-pstros-5.png` (původní obrázek z GitHubu, commit 2b8bd85f).

```text
Edit the attached creature image. Keep absolutely everything identical – the same cartoon ostrich, pose, size, position, silhouette, outline thickness, the pink head, neck, beak and legs and their colors, eyes and eye color, feet, sticker border and plain dark grey background #2d3034 – and change ONLY the colors and the painted pattern of the big fluffy body feathers into a giraffe pattern: big rounded caramel-orange and chestnut-brown patches separated by a net of cream-white lines, like a giraffe from the same savanna; the white plume tips of the wings and tail stay cream-white. Keep the same flat cartoon cel shading, the fluffy feather texture and the same thick dark maroon outline. Cute and friendly for children. Do not move, resize, crop or redraw the shape; only the colors and the painted pattern change. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

### 3014. `hnizdo-ptakopysk-5-svitiva.png` – Ptakopysk Svítivá: tělo

Předloha: `hnizdo-ptakopysk-5.png` (původní obrázek z GitHubu, commit 2b8bd85f).

```text
Edit the attached creature image. Keep absolutely everything identical – the same cartoon platypus, pose, size, position, silhouette, outline thickness, the duck-like bill, eyes and eye color, paws, webbed feet, the flat tail, sticker border and plain dark grey background #2d3034 – and change ONLY the colors and the painted pattern of its fur, bill and feet into a magical glowing look, like real platypus fur that glows under ultraviolet light: the fur in a deep indigo-violet that softly glows in mint-cyan and lime-green along the fur edges, on the cheeks and on the lighter belly; the dark bill with a few thin glowing electric-blue wavy lines like tiny sensors (no lightning bolts); the webbed feet and the tail dark indigo with a cyan glow along their edges. Keep the same flat cartoon cel shading and the same thick dark maroon outline. The glow stays inside the outline: no glow or particles outside the platypus. Cute and friendly for children. Do not move, resize, crop or redraw the shape; only the colors and the painted pattern change. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

### 3015. `hnizdo-hyl-5-pernikova.png` – Hýl Perníková: tělo

Předloha: `hnizdo-hyl-5.png` (původní obrázek z GitHubu, commit 2b8bd85f).

```text
Edit the attached creature image. Keep absolutely everything identical – the same cartoon bullfinch, pose, size, position, silhouette, outline thickness, beak and beak color, eyes and eye color, legs, feet, sticker border and plain dark grey background #2d3034 – and change ONLY the colors and the painted pattern of its feathers so that the bird looks like a decorated Czech Christmas gingerbread cookie: the grey back and wings in warm gingerbread brown with neat white royal-icing decorations – thin swirls, dots, little hearts and wavy lines along the wing feathers; the red breast as glossy red sugar glaze with tiny white icing dots; the black cap, wing tips and tail as glossy dark chocolate glaze; the white wing bar and the white rump as thick white icing. Keep the same flat cartoon cel shading and the same thick dark maroon outline. Cute and friendly for children. Do not move, resize, crop or redraw the shape; only the colors and the painted pattern change. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

### 3016. `hnizdo-zelvicka-5-paprscita.png` – Želvička Paprsčitá: tělo

Předloha: `hnizdo-zelvicka-5.png` (původní obrázek z GitHubu, commit 2b8bd85f).

```text
Edit the attached creature image. Keep absolutely everything identical – the same cartoon tortoise, pose, size, position, silhouette, outline thickness, the green head, face, eyes and eye color, legs, the green skin, the sparkler in its paw with its bright tip and sparks, sticker border and plain dark grey background #2d3034 – and change ONLY the colors and the painted pattern of its shell into the shell of a radiated tortoise from Madagascar: every scute glossy black with bright golden-yellow lines radiating from a small golden center like a little sun or a burst of sparkler rays, the rim of the shell with golden-yellow triangles; the four-leaf clover on the shell turns shiny gold. Keep the same flat cartoon cel shading and the same thick dark maroon outline. Cute and friendly for children. Do not move, resize, crop or redraw the shape; only the colors and the painted pattern of the shell change. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

### 3017. `hnizdo-tucnak-5-kridla-polarni.png` – Tučňák Polární: křídla (přebarvený původní snímek)

Předloha: `hnizdo-tucnak-5-kridla.png` (původní obrázek z GitHubu, commit 2b8bd85f), tělo vzoru `barvy/hnizdo-tucnak-5-polarni.png` (výsledek z Gemini).

```text
Edit the first attached image (the same cartoon emperor penguin flapping its flippers). Keep absolutely everything identical – the same framing, position, size, pose and silhouette, both flippers exactly where they are now, the head, beak, eyes and eye color, feet, the thin cream sticker border and the plain dark grey background #2d3034 – and change ONLY the colors and the painted pattern, so that the penguin looks exactly like the second attached image: the black feathers of the head, back, flippers and tail in deep night-sky blue with soft glowing ribbons of the aurora australis in emerald green, turquoise and a touch of violet-pink, the white belly snowy white with a very faint mint-green glow, the neck patch a soft gradient from warm gold to rose pink, the beak as in the second image. Use the second image ONLY for the colors and the pattern, not for the pose: the flippers stay exactly as in the first image. Keep the same flat cartoon cel shading and the same thick dark maroon outline. No glow or particles outside the outline. Do not move, resize, crop or redraw the shape. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the first attached image. --ar 1:1
```

### 3018. `hnizdo-albatros-5-kridla-pribojova.png` – Albatros Příbojová: křídla (přebarvený původní snímek)

Předloha: `hnizdo-albatros-5-kridla.png` (původní obrázek z GitHubu, commit 2b8bd85f), tělo vzoru `barvy/hnizdo-albatros-5-pribojova.png` (výsledek z Gemini).

```text
Edit the first attached image (the same cartoon wandering albatross stretching its wings). Keep absolutely everything identical – the same framing, position, size, pose and silhouette, both wings exactly where they are now with every feather in place, the head, the pink beak, eyes and eye color, the pink webbed feet, the tail, the thin cream sticker border and the plain dark grey background #2d3034 – and change ONLY the colors and the painted pattern, so that the albatross looks exactly like the second attached image: the dark wing and tail feathers in deep ocean blue with curling white wave crests and little foam swirls like a Japanese woodblock print of a great sea wave, a band of lighter turquoise along the wing edges, the white head and body white with a soft blue shadow and a few tiny pale-blue sea-spray dots on the chest. Use the second image ONLY for the colors and the pattern, not for the pose: the wings stay spread exactly as in the first image. Keep the same flat cartoon cel shading and the same thick dark maroon outline. Do not move, resize, crop or redraw the shape. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the first attached image. --ar 1:1
```

### 3019. `hnizdo-slepice-5-kridla-kraslicova.png` – Slepice Kraslicová: křídla (přebarvený původní snímek)

Předloha: `hnizdo-slepice-5-kridla.png` (původní obrázek z GitHubu, commit 2b8bd85f), tělo vzoru `barvy/hnizdo-slepice-5-kraslicova.png` (výsledek z Gemini).

```text
Edit the first attached image (the same cartoon hen flapping its wings). Keep absolutely everything identical – the same framing, position, size, pose and silhouette, both wings exactly where they are now with every feather in place, the red comb and wattles, the yellow beak, eyes and eye color, legs, feet, tail, the thin cream sticker border and the plain dark grey background #2d3034 – and change ONLY the colors and the painted pattern, so that the hen looks exactly like the second attached image: hand-painted like a traditional Czech Easter egg (kraslice), the feathers in a glossy deep cherry-red base covered with fine white and golden-yellow folk ornaments – little stylized flowers, dots, wavy lines and tiny hearts – the wings with white and yellow flower ornaments, the tail feathers with black, white and red stripes like wax batik. Use the second image ONLY for the colors and the pattern, not for the pose: the wings stay spread exactly as in the first image. Keep the same flat cartoon cel shading and the same thick dark maroon outline. Do not move, resize, crop or redraw the shape. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the first attached image. --ar 1:1
```

### 3020. `hnizdo-pstros-5-kridla-zirafi.png` – Pštros Žirafí: křídla (přebarvený původní snímek) (zamítnuto)

Předloha: `hnizdo-pstros-5-kridla.png` (původní obrázek z GitHubu, commit 2b8bd85f), tělo vzoru `barvy/hnizdo-pstros-5-zirafi.png` (výsledek z Gemini). Zamítnuto: obě křídla roztažená (pštros je má složená), shoda obrysu 0,793.

```text
Edit the first attached image (the same cartoon ostrich shaking its wings). Keep absolutely everything identical – the same framing, position, size, pose and silhouette, both wings exactly where they are now with every feather in place, the pink head, neck, beak and legs, eyes and eye color, feet, the tail, the thin cream sticker border and the plain dark grey background #2d3034 – and change ONLY the colors and the painted pattern of the big fluffy body and wing feathers, so that the ostrich looks exactly like the second attached image: a giraffe pattern of big rounded caramel-orange and chestnut-brown patches separated by a net of cream-white lines, the white plume tips of the wings and tail cream-white. Use the second image ONLY for the colors and the pattern, not for the pose: the wings stay spread exactly as in the first image. Keep the same flat cartoon cel shading, the fluffy feather texture and the same thick dark maroon outline. Do not move, resize, crop or redraw the shape. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the first attached image. --ar 1:1
```

### 3021. `hnizdo-hyl-5-kridla-pernikova.png` – Hýl Perníková: křídla (přebarvený původní snímek)

Předloha: `hnizdo-hyl-5-kridla.png` (původní obrázek z GitHubu, commit 2b8bd85f), tělo vzoru `barvy/hnizdo-hyl-5-pernikova.png` (výsledek z Gemini).

```text
Edit the first attached image (the same cartoon bullfinch shaking its wings). Keep absolutely everything identical – the same framing, position, size, pose and silhouette, both wings exactly where they are now with every feather in place, the head, beak and beak color, eyes and eye color, legs, feet, the tail, the thin cream sticker border and the plain dark grey background #2d3034 – and change ONLY the colors and the painted pattern, so that the bird looks exactly like the second attached image: a decorated Czech Christmas gingerbread cookie – the back and wings in warm gingerbread brown with neat white royal-icing decorations (thin swirls, dots, little hearts and wavy lines along the wing feathers), the red breast as glossy red sugar glaze with tiny white icing dots, the cap, wing tips and tail as glossy dark chocolate glaze, the wing bar and the rump as thick white icing. Use the second image ONLY for the colors and the pattern, not for the pose: the wings stay exactly as in the first image. Keep the same flat cartoon cel shading and the same thick dark maroon outline. Do not move, resize, crop or redraw the shape. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the first attached image. --ar 1:1
```

### 3022. `hnizdo-pstros-5-kridla-zirafi.png` – Pštros Žirafí: křídla (přebarvený původní snímek) (zamítnuto)

Předloha: `hnizdo-pstros-5-kridla.png` (původní obrázek z GitHubu, commit 2b8bd85f), tělo vzoru `barvy/hnizdo-pstros-5-zirafi.png` (výsledek z Gemini). Zamítnuto: kopie těla bez pohybu křídel, shoda obrysu 0,948.

```text
Recolor the first attached image. It shows a cartoon ostrich whose wings stay folded against the round body and are only slightly ruffled (a few white plume tips stick out at the right side of the body). Keep the first image absolutely identical in shape: the same framing, position, size, pose and silhouette; the wings stay folded exactly as in the first image, do NOT spread, raise or open the wings and do not add any feathers; the pink head, neck, beak, legs and feet, eyes and eye color, the thin cream sticker border and the plain dark grey background #2d3034 stay as they are. Change ONLY the colors: the black body feathers get the giraffe pattern of the second attached image – big rounded caramel-orange and chestnut-brown patches separated by a net of cream-white lines – and the white plume tips stay cream-white. Use the second image ONLY for the colors and the pattern, never for the shape. Keep the same flat cartoon cel shading, the fluffy feather texture and the same thick dark maroon outline. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the first attached image. --ar 1:1
```

### 3023. `hnizdo-pstros-5-kridla-zirafi.png` – Pštros Žirafí: křídla (přebarvený původní snímek) (zamítnuto)

Předloha: `hnizdo-pstros-5-kridla.png` (původní obrázek z GitHubu, commit 2b8bd85f). Zamítnuto: přebarvená jen část, spodek těla zůstal černý.

```text
Recolor the attached image. Keep absolutely everything identical in shape – the same cartoon ostrich, framing, position, size, pose and silhouette, every feather exactly where it is now (the ruffled white plume tips sticking out at the right side of the body and at the tail stay exactly as they are), the pink head, neck, beak, legs and feet, eyes and eye color, the thin cream sticker border and the plain dark grey background #2d3034. Change ONLY the color of the black fluffy body and wing feathers into a giraffe pattern: big rounded caramel-orange and chestnut-brown patches separated by a net of cream-white lines, like a giraffe from the same savanna; the white plume tips stay cream-white. Keep the same flat cartoon cel shading, the fluffy feather texture and the same thick dark maroon outline. Do not move, resize, crop or redraw the shape; only the colors change. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

### 3024. `hnizdo-pstros-5-kridla-zirafi.png` – Pštros Žirafí: křídla (přebarvený původní snímek)

Předloha: `hnizdo-pstros-5-kridla.png` (původní obrázek z GitHubu, commit 2b8bd85f).

```text
Recolor the attached image. Keep absolutely everything identical in shape – the same cartoon ostrich, framing, position, size, pose and silhouette, every feather exactly where it is now (the ruffled white plume tips at the right side of the body and at the tail stay exactly as they are), the pink head, neck, beak, legs and feet, eyes and eye color, the thin cream sticker border and the plain dark grey background #2d3034. Change ALL of the black plumage – the whole round body from the base of the neck down to the lower belly above the legs, the left side, the chest, the back and the folded wing – into one giraffe pattern: big rounded caramel-orange and chestnut-brown patches separated by a net of cream-white lines, like a giraffe from the same savanna. No black feathers may remain anywhere. The white plume tips stay cream-white. Keep the same flat cartoon cel shading, the fluffy feather texture and the same thick dark maroon outline. Do not move, resize, crop or redraw the shape; only the colors change. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

### 3025. `hnizdo-dracek-5-kridla-kostliva.png` – oprava staršího vzoru Kostlivá (dracek): křídla (přebarvený původní snímek) (zamítnuto)

Předloha: `hnizdo-dracek-5-kridla.png` (původní obrázek z GitHubu, commit 2b8bd85f), `barvy/hnizdo-dracek-5-kostliva.png` (původní obrázek z GitHubu, commit 2b8bd85f). Zamítnuto: obě křídla roztažená jako u těla vzoru, shoda obrysu 0,925, nahrazeno č. 3029.

```text
Edit the first attached image (the same little cartoon dragon shaking its wings). Keep absolutely everything identical – the same framing, position, size, pose and silhouette, both wings exactly where they are now, the head, horns, eyes and eye color, arms, claws, legs, feet, tail, the thin cream sticker border and the plain dark grey background #2d3034 – and change ONLY the colors and the painted pattern, so that the dragon looks exactly like the second attached image: a friendly glow-in-the-dark skeleton costume look – deep charcoal-black scales with a soft blue-violet sheen, a cute simplified skeleton pattern in warm bone-white (a gentle rounded rib cage on the belly, little bone stripes along the arms, legs and tail, bone-white tips on the back spikes), pale bone-colored horns, dark violet wing membranes with thin bone-white finger lines, a faint mint-green glow along the bone pattern. Use the second image ONLY for the colors and the pattern, not for the pose: the wings stay spread exactly as in the first image. Keep the same flat cartoon cel shading and the same thick dark maroon outline. Cute and friendly, no skull face. Do not move, resize, crop or redraw the shape. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the first attached image. --ar 1:1
```

### 3026. `hnizdo-fenix-5-kridla-duhova.png` – oprava staršího vzoru Duhová (fenix): křídla (přebarvený původní snímek) (zamítnuto)

Předloha: `hnizdo-fenix-5-kridla.png` (původní obrázek z GitHubu, commit 2b8bd85f), `barvy/hnizdo-fenix-5-duhova.png` (původní obrázek z GitHubu, commit 2b8bd85f). Zamítnuto: křídla zvednutá jinak než u původního snímku, shoda obrysu 0,826, nahrazeno č. 3030.

```text
Edit the first attached image (the same cartoon phoenix bird shaking its wings). Keep absolutely everything identical – the same framing, position, size, pose and silhouette, both wings exactly where they are now with every feather in place, the crest, beak and beak color, eyes and eye color, legs, talons, the tail feathers, the thin cream sticker border and the plain dark grey background #2d3034 – and change ONLY the colors of its feathers, so that the phoenix looks exactly like the second attached image: a magical rainbow phoenix whose flame-like feathers flow through the rainbow from the head to the tail – a golden-yellow crest, then soft orange, rose pink, violet and sky blue wings, and fresh green tail feathers – every feather keeps its own darker shade and lighter tip, with a few tiny white star sparkles on the tips of the crest and tail. Use the second image ONLY for the colors, not for the pose: the wings stay raised exactly as in the first image. Keep the same flat cartoon cel shading and the same thick dark maroon outline. Do not move, resize, crop or redraw the shape. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the first attached image. --ar 1:1
```

### 3027. `hnizdo-noh-5-kridla-bourkova.png` – oprava staršího vzoru Bouřková (noh): křídla (přebarvený původní snímek) (zamítnuto)

Předloha: `hnizdo-noh-5-kridla.png` (původní obrázek z GitHubu, commit 2b8bd85f), `barvy/hnizdo-noh-5-bourkova.png` (původní obrázek z GitHubu, commit 2b8bd85f). Zamítnuto: křídla posunutá, shoda obrysu 0,978, nahrazeno č. 3031.

```text
Edit the first attached image (the same giant eagle-like cartoon bird shaking its wings). Keep absolutely everything identical – the same framing, position, size, pose and silhouette, both wings exactly where they are now with every feather in place, the head, beak and beak color, eyes and eye color, feet, tail, the thin cream sticker border and the plain dark grey background #2d3034 – and change ONLY the colors and the pattern of its feathers, so that the bird looks exactly like the second attached image: a magical storm bird with deep dark slate-grey and storm-blue feathers, a dark charcoal-blue head and neck ruff with lighter blue-grey feather tips, and bright electric-blue zigzag lightning bolt markings painted on both wings, the chest and the tail, each bolt with a thin white core, a few small pale-blue spark dots near the bolts. Use the second image ONLY for the colors and the pattern, not for the pose: the wings stay spread exactly as in the first image. Keep the same flat cartoon cel shading and the same thick dark maroon outline. No glow outside the outline. Do not move, resize, crop or redraw the shape. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the first attached image. --ar 1:1
```

### 3028. `hnizdo-hipogryf-5-kridla-jezdec.png` – oprava staršího vzoru Hvězdný jezdec (hipogryf): křídla (přebarvený původní snímek)

Předloha: `hnizdo-hipogryf-5-kridla.png` (původní obrázek z GitHubu, commit 2b8bd85f), `barvy/hnizdo-hipogryf-5-jezdec.png` (původní obrázek z GitHubu, commit 2b8bd85f).

```text
Edit the first attached image (the same cartoon hippogriff shaking its wings). Keep absolutely everything identical – the same framing, position, size, pose and silhouette, both wings exactly where they are now with every feather in place, the head, beak and beak color, eyes and eye color, talons, hooves, the tail, the thin cream sticker border and the plain dark grey background #2d3034 – and change ONLY the colors and the pattern of its feathers, coat, mane and tail, so that the hippogriff looks exactly like the second attached image: a magical night-sky rider with deep midnight-blue feathers and coat with a soft violet sheen, a deep blue feathered neck ruff like a mane and a long tail in dark indigo, both sprinkled with many tiny bright golden and white stars, and the wings dark navy blue with small golden and white stars and thin silver feather edges like a starry sky. Use the second image ONLY for the colors and the pattern, not for the pose: the wings stay spread exactly as in the first image. Keep the same flat cartoon cel shading and the same thick dark maroon outline. No glow or stars floating outside the outline. Do not move, resize, crop or redraw the shape. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the first attached image. --ar 1:1
```

### 3029. `hnizdo-dracek-5-kridla-kostliva.png` – oprava staršího vzoru Kostlivá (dracek): křídla (přebarvený původní snímek)

Předloha: `hnizdo-dracek-5-kridla.png` (původní obrázek z GitHubu, commit 2b8bd85f).

```text
Recolor the attached image. Keep absolutely everything identical in shape – the same little cartoon dragon, framing, position, size, pose and silhouette, the one raised wing exactly where it is now (the other wing stays hidden behind the body, do not add it), the head, horns, back spikes, eyes and eye color, arms, claws, legs, feet, tail, the thin cream sticker border and the plain dark grey background #2d3034. Change ONLY the colors and the painted pattern into a friendly glow-in-the-dark skeleton costume look: deep charcoal-black scales with a soft blue-violet sheen instead of green, a cute simplified skeleton pattern painted on the body in warm bone-white (a gentle rounded rib cage on the belly, little bone stripes along the arms, legs and tail, bone-white tips on the back spikes), pale bone-colored horns, a dark violet wing membrane with thin bone-white finger lines, a faint mint-green glow along the bone pattern. Keep the eyes golden-brown. Cute and friendly for children like a Halloween pajama costume: no skull face, no scary teeth. Keep the same flat cartoon cel shading and the same thick dark maroon outline. Do not move, resize, crop or redraw the shape; only the colors and the painted pattern change. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

### 3030. `hnizdo-fenix-5-kridla-duhova.png` – oprava staršího vzoru Duhová (fenix): křídla (přebarvený původní snímek)

Předloha: `hnizdo-fenix-5-kridla.png` (původní obrázek z GitHubu, commit 2b8bd85f).

```text
Recolor the attached image. Keep absolutely everything identical in shape – the same cartoon phoenix bird, framing, position, size, pose and silhouette, both wings exactly where they are now (spread out sideways, not raised higher), every feather in place, the crest, beak and beak color, eyes and eye color, legs, talons, the long tail feathers, the thin cream sticker border and the plain dark grey background #2d3034. Change ONLY the colors of its feathers into a magical rainbow phoenix: the flame-like feathers flow through the rainbow from the head to the tail – a golden-yellow crest, a soft orange head, a rose pink body and chest, violet and sky blue wings, and fresh green tail feathers – every feather keeps its own darker shade and lighter tip, with a few tiny white star sparkles on the tips of the crest and tail. Smooth harmonious pastel-bright colors, not neon. Keep the same flat cartoon cel shading and the same thick dark maroon outline. Do not move, resize, crop or redraw the shape; only the feather colors change. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

### 3031. `hnizdo-noh-5-kridla-bourkova.png` – oprava staršího vzoru Bouřková (noh): křídla (přebarvený původní snímek)

Předloha: `hnizdo-noh-5-kridla.png` (původní obrázek z GitHubu, commit 2b8bd85f).

```text
Recolor the attached image. Keep absolutely everything identical in shape – the same giant eagle-like cartoon bird, framing, position, size, pose and silhouette, both wings exactly where they are now with every feather in place, the head, beak and beak color, eyes and eye color, feet, tail, the thin cream sticker border and the plain dark grey background #2d3034. Change ONLY the colors and the pattern of its feathers into a magical storm bird: deep dark slate-grey and storm-blue feathers instead of brown, a dark charcoal-blue head and neck ruff with lighter blue-grey feather tips instead of white, and bright electric-blue zigzag lightning bolt markings painted on both wings, the chest and the tail, each bolt with a thin white core, a few small pale-blue spark dots near the bolts. Every feather keeps its own darker shade and lighter edge. Cute and friendly for children: no rain, no clouds, no glow outside the outline. Keep the same flat cartoon cel shading and the same thick dark maroon outline. Do not move, resize, crop or redraw the shape; only the colors and the pattern change. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

### 3032. `hnizdo-tucnak-5-zavrene-polarni.png` – Tučňák Polární: zavřené oči

Předloha: tělo vzoru `barvy/hnizdo-tucnak-5-polarni.png` (výsledek z Gemini).

```text
Edit the attached creature image. Keep absolutely everything identical – the same penguin, pose, size, position, body, colors, the aurora pattern on the night-blue feathers, the beak, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes – the big near eye and the small far eye at the left side of the head above the beak – peacefully closed, each drawn only as a gentle downward-curved thin dark maroon line on the night-blue feathers (no dark disc, no eyeball, no shine), a relaxed sleepy face. Do not move, resize, crop or redraw anything else. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

### 3033. `hnizdo-tucnak-5-stastne-polarni.png` – Tučňák Polární: šťastné oči

Předloha: tělo vzoru `barvy/hnizdo-tucnak-5-polarni.png` (výsledek z Gemini).

```text
Edit the attached creature image. Keep absolutely everything identical – the same penguin, pose, size, position, body, colors, the aurora pattern on the night-blue feathers, the beak, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes – the big near eye and the small far eye at the left side of the head above the beak – happily squeezed shut, each drawn only as one thick dark maroon upward-curved arc like ^ on the night-blue feathers (no dark disc, no eyeball, no shine), a joyful smiling face. Do not move, resize, crop or redraw anything else. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

### 3034. `hnizdo-tucnak-5-smutne-polarni.png` – Tučňák Polární: smutné oči

Předloha: tělo vzoru `barvy/hnizdo-tucnak-5-polarni.png` (výsledek z Gemini).

```text
Edit the attached creature image. Keep absolutely everything identical – the same penguin, pose, size, position, body, colors, the aurora pattern on the night-blue feathers, the beak, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes – the big near eye and the small far eye at the left side of the head above the beak – open but sad: the eyelids drooping halfway down towards the outer corners, the pupils looking slightly down, a small shine in the eyes, a sad face, no tears. Do not move, resize, crop or redraw anything else, and keep the eye color of the attached image. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

### 3035. `hnizdo-tucnak-5-velke-polarni.png` – Tučňák Polární: velké oči

Předloha: tělo vzoru `barvy/hnizdo-tucnak-5-polarni.png` (výsledek z Gemini).

```text
Edit the attached creature image. Keep absolutely everything identical – the same penguin, pose, size, position, body, colors, the aurora pattern on the night-blue feathers, the beak, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes – the big near eye and the small far eye at the left side of the head above the beak – opened extra wide and round with large pupils and two big white sparkle highlights in each eye, an eager hopeful look. Do not move, resize, crop or redraw anything else, and keep the eye color of the attached image. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

### 3036. `hnizdo-robot-5-zavrene-plechova.png` – Robot Šroubek Plechová: zavřené oči

Předloha: tělo vzoru `barvy/hnizdo-robot-5-plechova.png` (výsledek z Gemini).

```text
Edit the attached creature image. Keep absolutely everything identical – the same red tin toy robot, pose, size, position, body, colors, the painted stripes and stars, the cream face plate, the mouth grille and the smile, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes peacefully closed, the round silver eye rings stay, inside each ring a closed metal eyelid in silver grey with a gentle downward-curved dark maroon line, a relaxed sleepy face. Do not move, resize, crop or redraw anything else. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

### 3037. `hnizdo-robot-5-stastne-plechova.png` – Robot Šroubek Plechová: šťastné oči

Předloha: tělo vzoru `barvy/hnizdo-robot-5-plechova.png` (výsledek z Gemini).

```text
Edit the attached creature image. Keep absolutely everything identical – the same red tin toy robot, pose, size, position, body, colors, the painted stripes and stars, the cream face plate, the mouth grille and the smile, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes happily squeezed shut, the round silver eye rings stay, inside each ring a silver grey eyelid with one thick dark maroon upward-curved arc like ^ (no blue glass, no pupil, no shine), a joyful smiling face. Do not move, resize, crop or redraw anything else. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

### 3038. `hnizdo-robot-5-smutne-plechova.png` – Robot Šroubek Plechová: smutné oči

Předloha: tělo vzoru `barvy/hnizdo-robot-5-plechova.png` (výsledek z Gemini).

```text
Edit the attached creature image. Keep absolutely everything identical – the same red tin toy robot, pose, size, position, body, colors, the painted stripes and stars, the cream face plate, the mouth grille, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes open but sad: silver metal eyelids drooping halfway down towards the outer corners inside the round eye rings, the pupils looking slightly down, a small shine in the eyes, a sad face, no tears. Do not move, resize, crop or redraw anything else, and keep the blue eye color of the attached image. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

### 3039. `hnizdo-robot-5-velke-plechova.png` – Robot Šroubek Plechová: velké oči

Předloha: tělo vzoru `barvy/hnizdo-robot-5-plechova.png` (výsledek z Gemini).

```text
Edit the attached creature image. Keep absolutely everything identical – the same red tin toy robot, pose, size, position, body, colors, the painted stripes and stars, the cream face plate, the mouth grille and the smile, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes opened extra wide and round inside the round silver eye rings, with large pupils and two big white sparkle highlights in each eye, an eager hopeful look. Do not move, resize, crop or redraw anything else, and keep the blue eye color of the attached image. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

### 3040. `hnizdo-raptor-5-zavrene-bazanti.png` – Raptor Bažantí: zavřené oči

Předloha: tělo vzoru `barvy/hnizdo-raptor-5-bazanti.png` (výsledek z Gemini).

```text
Edit the attached creature image. Keep absolutely everything identical – the same feathered velociraptor, pose, size, position, body, colors, the emerald green head, the red skin patch around the eyes, the copper feathers with black scallops, the snout and the smile, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes – the big near eye and the small far eye at the left edge of the head – peacefully closed, each drawn only as a gentle downward-curved dark maroon line with small lashes, the closed eyelids in the same bright red skin as the patch around the eyes (no iris, no orange, no shine), a relaxed sleepy face. Do not move, resize, crop or redraw anything else. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

### 3041. `hnizdo-raptor-5-stastne-bazanti.png` – Raptor Bažantí: šťastné oči

Předloha: tělo vzoru `barvy/hnizdo-raptor-5-bazanti.png` (výsledek z Gemini).

```text
Edit the attached creature image. Keep absolutely everything identical – the same feathered velociraptor, pose, size, position, body, colors, the emerald green head, the red skin patch around the eyes, the copper feathers with black scallops, the snout and the smile, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes – the big near eye and the small far eye at the left edge of the head – happily squeezed shut, each drawn only as one thick dark maroon upward-curved arc like ^ on the bright red skin patch (no iris, no orange, no shine), a joyful smiling face. Do not move, resize, crop or redraw anything else. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

### 3042. `hnizdo-raptor-5-smutne-bazanti.png` – Raptor Bažantí: smutné oči

Předloha: tělo vzoru `barvy/hnizdo-raptor-5-bazanti.png` (výsledek z Gemini).

```text
Edit the attached creature image. Keep absolutely everything identical – the same feathered velociraptor, pose, size, position, body, colors, the emerald green head, the red skin patch around the eyes, the copper feathers with black scallops, the snout, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes – the big near eye and the small far eye at the left edge of the head – open but sad: the red eyelids drooping halfway down towards the outer corners, the pupils looking slightly down, a small shine in the eyes, a sad face, no tears. Do not move, resize, crop or redraw anything else, and keep the orange eye color of the attached image. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

### 3043. `hnizdo-raptor-5-velke-bazanti.png` – Raptor Bažantí: velké oči

Předloha: tělo vzoru `barvy/hnizdo-raptor-5-bazanti.png` (výsledek z Gemini).

```text
Edit the attached creature image. Keep absolutely everything identical – the same feathered velociraptor, pose, size, position, body, colors, the emerald green head, the red skin patch around the eyes, the copper feathers with black scallops, the snout and the smile, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes – the big near eye and the small far eye at the left edge of the head – opened extra wide and round with large pupils and two big white sparkle highlights in each eye, an eager hopeful look. Do not move, resize, crop or redraw anything else, and keep the orange eye color of the attached image. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

### 3044. `hnizdo-albatros-5-zavrene-pribojova.png` – Albatros Příbojová: zavřené oči

Předloha: tělo vzoru `barvy/hnizdo-albatros-5-pribojova.png` (výsledek z Gemini).

```text
Edit the attached creature image. Keep absolutely everything identical – the same albatross, pose, size, position, body, colors, the ocean-wave pattern on the wings, the white head, the pink beak, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes peacefully closed, each drawn only as a gentle downward-curved dark maroon line with a tiny lash, the eyelids in the surrounding white feather color (no black eyeball, no shine), a relaxed sleepy face. Do not move, resize, crop or redraw anything else. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

### 3045. `hnizdo-albatros-5-stastne-pribojova.png` – Albatros Příbojová: šťastné oči

Předloha: tělo vzoru `barvy/hnizdo-albatros-5-pribojova.png` (výsledek z Gemini).

```text
Edit the attached creature image. Keep absolutely everything identical – the same albatross, pose, size, position, body, colors, the ocean-wave pattern on the wings, the white head, the pink beak, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes happily squeezed shut, each drawn only as one thick dark maroon upward-curved arc like ^ on the white feathers (no black eyeball, no shine), a joyful smiling face. Do not move, resize, crop or redraw anything else. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

### 3046. `hnizdo-albatros-5-smutne-pribojova.png` – Albatros Příbojová: smutné oči

Předloha: tělo vzoru `barvy/hnizdo-albatros-5-pribojova.png` (výsledek z Gemini).

```text
Edit the attached creature image. Keep absolutely everything identical – the same albatross, pose, size, position, body, colors, the ocean-wave pattern on the wings, the white head, the pink beak, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes open but sad: the eyelids drooping halfway down towards the outer corners, the pupils looking slightly down, a small shine in the eyes, a sad face, no tears. Do not move, resize, crop or redraw anything else, and keep the eye color of the attached image. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

### 3047. `hnizdo-albatros-5-velke-pribojova.png` – Albatros Příbojová: velké oči

Předloha: tělo vzoru `barvy/hnizdo-albatros-5-pribojova.png` (výsledek z Gemini).

```text
Edit the attached creature image. Keep absolutely everything identical – the same albatross, pose, size, position, body, colors, the ocean-wave pattern on the wings, the white head, the pink beak, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes opened extra wide and round with large pupils and two big white sparkle highlights in each eye, an eager hopeful look. Do not move, resize, crop or redraw anything else, and keep the eye color of the attached image. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

### 3048. `hnizdo-slepice-5-zavrene-kraslicova.png` – Slepice Kraslicová: zavřené oči

Předloha: tělo vzoru `barvy/hnizdo-slepice-5-kraslicova.png` (výsledek z Gemini).

```text
Edit the attached creature image. Keep absolutely everything identical – the same hen, pose, size, position, body, colors, the red kraslice feathers with white and golden folk ornaments, the red comb and wattles, the yellow beak, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes peacefully closed, each drawn only as a gentle downward-curved dark maroon line, the eyelids in the surrounding red feather color (no white eyeball, no orange iris, no shine), a relaxed sleepy face. Do not move, resize, crop or redraw anything else. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

### 3049. `hnizdo-slepice-5-stastne-kraslicova.png` – Slepice Kraslicová: šťastné oči

Předloha: tělo vzoru `barvy/hnizdo-slepice-5-kraslicova.png` (výsledek z Gemini).

```text
Edit the attached creature image. Keep absolutely everything identical – the same hen, pose, size, position, body, colors, the red kraslice feathers with white and golden folk ornaments, the red comb and wattles, the yellow beak, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes happily squeezed shut, each drawn only as one thick dark maroon upward-curved arc like ^ on the red feathers (no white eyeball, no orange iris, no shine), a joyful smiling face. Do not move, resize, crop or redraw anything else. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

### 3050. `hnizdo-slepice-5-smutne-kraslicova.png` – Slepice Kraslicová: smutné oči

Předloha: tělo vzoru `barvy/hnizdo-slepice-5-kraslicova.png` (výsledek z Gemini).

```text
Edit the attached creature image. Keep absolutely everything identical – the same hen, pose, size, position, body, colors, the red kraslice feathers with white and golden folk ornaments, the red comb and wattles, the yellow beak, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes open but sad: the eyelids drooping halfway down towards the outer corners, the pupils looking slightly down, a small shine in the eyes, a sad face, no tears. Do not move, resize, crop or redraw anything else, and keep the orange eye color of the attached image. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

### 3051. `hnizdo-slepice-5-velke-kraslicova.png` – Slepice Kraslicová: velké oči

Předloha: tělo vzoru `barvy/hnizdo-slepice-5-kraslicova.png` (výsledek z Gemini).

```text
Edit the attached creature image. Keep absolutely everything identical – the same hen, pose, size, position, body, colors, the red kraslice feathers with white and golden folk ornaments, the red comb and wattles, the yellow beak, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes opened extra wide and round with large pupils and two big white sparkle highlights in each eye, an eager hopeful look. Do not move, resize, crop or redraw anything else, and keep the orange eye color of the attached image. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

### 3052. `hnizdo-pstros-5-zavrene-zirafi.png` – Pštros Žirafí: zavřené oči

Předloha: tělo vzoru `barvy/hnizdo-pstros-5-zirafi.png` (výsledek z Gemini).

```text
Edit the attached creature image. Keep absolutely everything identical – the same ostrich, pose, size, position, body, colors, the giraffe pattern of the body feathers, the pink head, neck, beak and legs, the eyelashes, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes peacefully closed, each drawn only as a gentle downward-curved dark maroon line with the lashes, the eyelids in the surrounding pinkish-grey skin color (no brown iris, no shine), a relaxed sleepy face. Do not move, resize, crop or redraw anything else. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

### 3053. `hnizdo-pstros-5-stastne-zirafi.png` – Pštros Žirafí: šťastné oči

Předloha: tělo vzoru `barvy/hnizdo-pstros-5-zirafi.png` (výsledek z Gemini).

```text
Edit the attached creature image. Keep absolutely everything identical – the same ostrich, pose, size, position, body, colors, the giraffe pattern of the body feathers, the pink head, neck, beak and legs, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes happily squeezed shut, each drawn only as one thick dark maroon upward-curved arc like ^ on the pinkish-grey skin (no brown iris, no shine), a joyful smiling face. Do not move, resize, crop or redraw anything else. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

### 3054. `hnizdo-pstros-5-smutne-zirafi.png` – Pštros Žirafí: smutné oči

Předloha: tělo vzoru `barvy/hnizdo-pstros-5-zirafi.png` (výsledek z Gemini).

```text
Edit the attached creature image. Keep absolutely everything identical – the same ostrich, pose, size, position, body, colors, the giraffe pattern of the body feathers, the pink head, neck, beak and legs, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes open but sad: the eyelids drooping halfway down towards the outer corners, the pupils looking slightly down, a small shine in the eyes, a sad face, no tears. Do not move, resize, crop or redraw anything else, and keep the brown eye color of the attached image. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

### 3055. `hnizdo-pstros-5-velke-zirafi.png` – Pštros Žirafí: velké oči

Předloha: tělo vzoru `barvy/hnizdo-pstros-5-zirafi.png` (výsledek z Gemini).

```text
Edit the attached creature image. Keep absolutely everything identical – the same ostrich, pose, size, position, body, colors, the giraffe pattern of the body feathers, the pink head, neck, beak and legs, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes opened extra wide and round with large pupils and two big white sparkle highlights in each eye, an eager hopeful look. Do not move, resize, crop or redraw anything else, and keep the brown eye color of the attached image. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

### 3056. `hnizdo-ptakopysk-5-zavrene-svitiva.png` – Ptakopysk Svítivá: zavřené oči

Předloha: tělo vzoru `barvy/hnizdo-ptakopysk-5-svitiva.png` (výsledek z Gemini).

```text
Edit the attached creature image. Keep absolutely everything identical – the same platypus, pose, size, position, body, colors, the indigo-violet fur glowing mint-cyan, the dark bill with glowing blue lines, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes peacefully closed, each drawn only as a gentle downward-curved dark maroon line, the eyelids in the surrounding indigo-violet fur color (no dark eyeball, no shine), a relaxed sleepy face. Do not move, resize, crop or redraw anything else. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

### 3057. `hnizdo-ptakopysk-5-stastne-svitiva.png` – Ptakopysk Svítivá: šťastné oči

Předloha: tělo vzoru `barvy/hnizdo-ptakopysk-5-svitiva.png` (výsledek z Gemini).

```text
Edit the attached creature image. Keep absolutely everything identical – the same platypus, pose, size, position, body, colors, the indigo-violet fur glowing mint-cyan, the dark bill with glowing blue lines, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes happily squeezed shut, each drawn only as one thick dark maroon upward-curved arc like ^ on the indigo-violet fur (no dark eyeball, no shine), a joyful smiling face. Do not move, resize, crop or redraw anything else. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

### 3058. `hnizdo-ptakopysk-5-smutne-svitiva.png` – Ptakopysk Svítivá: smutné oči

Předloha: tělo vzoru `barvy/hnizdo-ptakopysk-5-svitiva.png` (výsledek z Gemini).

```text
Edit the attached creature image. Keep absolutely everything identical – the same platypus, pose, size, position, body, colors, the indigo-violet fur glowing mint-cyan, the dark bill with glowing blue lines, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes open but sad: the eyelids drooping halfway down towards the outer corners, the pupils looking slightly down, a small shine in the eyes, a sad face, no tears. Do not move, resize, crop or redraw anything else, and keep the eye color of the attached image. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

### 3059. `hnizdo-ptakopysk-5-velke-svitiva.png` – Ptakopysk Svítivá: velké oči

Předloha: tělo vzoru `barvy/hnizdo-ptakopysk-5-svitiva.png` (výsledek z Gemini).

```text
Edit the attached creature image. Keep absolutely everything identical – the same platypus, pose, size, position, body, colors, the indigo-violet fur glowing mint-cyan, the dark bill with glowing blue lines, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes opened extra wide and round with large pupils and two big white sparkle highlights in each eye, an eager hopeful look. Do not move, resize, crop or redraw anything else, and keep the eye color of the attached image. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

### 3060. `hnizdo-hyl-5-zavrene-pernikova.png` – Hýl Perníková: zavřené oči

Předloha: tělo vzoru `barvy/hnizdo-hyl-5-pernikova.png` (výsledek z Gemini).

```text
Edit the attached creature image. Keep absolutely everything identical – the same bullfinch, pose, size, position, body, colors, the gingerbread wings with white icing, the red sugar-glaze breast with white dots, the dark chocolate cap and black face mask, the beak, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes – the big eye and the small far eye next to the beak – peacefully closed, each drawn only as a gentle downward-curved dark maroon line on the dark face (no black eyeball, no shine), a relaxed sleepy face. Do not move, resize, crop or redraw anything else. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

### 3061. `hnizdo-hyl-5-stastne-pernikova.png` – Hýl Perníková: šťastné oči (zamítnuto)

Předloha: tělo vzoru `barvy/hnizdo-hyl-5-pernikova.png` (výsledek z Gemini). Zamítnuto: vzdálené oko u zobáku zůstalo otevřené, nahrazeno č. 3064 se šťastným hýlem jako předlohou tvaru očí.

```text
Edit the attached creature image. Keep absolutely everything identical – the same bullfinch, pose, size, position, body, colors, the gingerbread wings with white icing, the red sugar-glaze breast with white dots, the dark chocolate cap and black face mask, the beak, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes – the big eye and the small far eye next to the beak – happily squeezed shut, each drawn only as one thick upward-curved arc like ^ in a lighter brown so it shows on the dark face (no black eyeball, no shine), a joyful smiling face. Do not move, resize, crop or redraw anything else. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

### 3062. `hnizdo-hyl-5-smutne-pernikova.png` – Hýl Perníková: smutné oči

Předloha: tělo vzoru `barvy/hnizdo-hyl-5-pernikova.png` (výsledek z Gemini).

```text
Edit the attached creature image. Keep absolutely everything identical – the same bullfinch, pose, size, position, body, colors, the gingerbread wings with white icing, the red sugar-glaze breast with white dots, the dark chocolate cap and black face mask, the beak, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes – the big eye and the small far eye next to the beak – open but sad: the eyelids drooping halfway down towards the outer corners, the pupils looking slightly down, a small shine in the eyes, a sad face, no tears. Do not move, resize, crop or redraw anything else, and keep the eye color of the attached image. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

### 3063. `hnizdo-hyl-5-velke-pernikova.png` – Hýl Perníková: velké oči

Předloha: tělo vzoru `barvy/hnizdo-hyl-5-pernikova.png` (výsledek z Gemini).

```text
Edit the attached creature image. Keep absolutely everything identical – the same bullfinch, pose, size, position, body, colors, the gingerbread wings with white icing, the red sugar-glaze breast with white dots, the dark chocolate cap and black face mask, the beak, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes – the big eye and the small far eye next to the beak – opened extra wide and round with large pupils and two big white sparkle highlights in each eye, an eager hopeful look. Do not move, resize, crop or redraw anything else, and keep the eye color of the attached image. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

### 3064. `hnizdo-hyl-5-stastne-pernikova.png` – Hýl Perníková: šťastné oči

Předloha: tělo vzoru `barvy/hnizdo-hyl-5-pernikova.png` (výsledek z Gemini), `hnizdo-hyl-5-stastne.png` (původní obrázek z GitHubu, commit 2b8bd85f).

```text
Edit the first attached image. Keep absolutely everything identical – the same bullfinch, pose, size, position, body, colors, the gingerbread wings with white icing, the red sugar-glaze breast with white dots, the dark chocolate cap and black face mask, the beak, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: BOTH eyes happily squeezed shut – the big eye on the face AND the small far eye peeking out at the left side of the head just above the beak – each drawn only as one thick upward-curved arc like ^ in a light caramel brown so it shows on the black face; the small far eye must be closed too, with no white shine, no black eyeball and no ring left. A joyful smiling face. Use the second attached image ONLY for the shape and position of the closed eyes (both eyes closed as arcs). Do not move, resize, crop or redraw anything else. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the first attached image. --ar 1:1
```

### 3065. `hnizdo-zelvicka-5-zavrene-paprscita.png` – Želvička Paprsčitá: zavřené oči

Předloha: tělo vzoru `barvy/hnizdo-zelvicka-5-paprscita.png` (výsledek z Gemini).

```text
Edit the attached creature image. Keep absolutely everything identical – the same tortoise, pose, size, position, body, colors, the green head and skin, the black shell with golden radiating rays and the golden clover, the sparkler in its paw with its glowing tip and sparks, the smile, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes – the big near eye and the far eye at the right edge of the head – peacefully closed, each drawn only as a gentle downward-curved dark maroon line, the eyelids in the surrounding green skin color (no dark eyeball, no shine), a relaxed sleepy face. Do not move, resize, crop or redraw anything else. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

### 3066. `hnizdo-zelvicka-5-stastne-paprscita.png` – Želvička Paprsčitá: šťastné oči

Předloha: tělo vzoru `barvy/hnizdo-zelvicka-5-paprscita.png` (výsledek z Gemini).

```text
Edit the attached creature image. Keep absolutely everything identical – the same tortoise, pose, size, position, body, colors, the green head and skin, the black shell with golden radiating rays and the golden clover, the sparkler in its paw with its glowing tip and sparks, the smile, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes – the big near eye and the far eye at the right edge of the head – happily squeezed shut, each drawn only as one thick dark maroon upward-curved arc like ^ on the green skin (no dark eyeball, no shine), a joyful smiling face. Do not move, resize, crop or redraw anything else. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

### 3067. `hnizdo-zelvicka-5-smutne-paprscita.png` – Želvička Paprsčitá: smutné oči

Předloha: tělo vzoru `barvy/hnizdo-zelvicka-5-paprscita.png` (výsledek z Gemini).

```text
Edit the attached creature image. Keep absolutely everything identical – the same tortoise, pose, size, position, body, colors, the green head and skin, the black shell with golden radiating rays and the golden clover, the sparkler in its paw with its glowing tip and sparks, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes – the big near eye and the far eye at the right edge of the head – open but sad: the eyelids drooping halfway down towards the outer corners, the pupils looking slightly down, a small shine in the eyes, a sad face, no tears. Do not move, resize, crop or redraw anything else, and keep the eye color of the attached image. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

### 3068. `hnizdo-zelvicka-5-velke-paprscita.png` – Želvička Paprsčitá: velké oči

Předloha: tělo vzoru `barvy/hnizdo-zelvicka-5-paprscita.png` (výsledek z Gemini).

```text
Edit the attached creature image. Keep absolutely everything identical – the same tortoise, pose, size, position, body, colors, the green head and skin, the black shell with golden radiating rays and the golden clover, the sparkler in its paw with its glowing tip and sparks, the smile, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes – the big near eye and the far eye at the right edge of the head – opened extra wide and round with large pupils and two big white sparkle highlights in each eye, an eager hopeful look. Do not move, resize, crop or redraw anything else, and keep the eye color of the attached image. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```
