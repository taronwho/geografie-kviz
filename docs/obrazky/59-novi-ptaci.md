## 59. Hnízdo – noví skuteční ptáci ze vzácných vajec (č. 1600–1688 a 1780–1838)

**Stav: všech pět ptáků dodáno a zapojeno.** Výr Blakistonův, kulíšek trpasličí a ledňáček říční 1. 12. 2026 (87 obrázků z ElevenLabs), tukan obrovský a plameňák růžový 20. 12. 2026 (58 obrázků z Gemini, postup a skutečné prompty v části „Tukan a plameňák v Gemini“ na konci oddílu; prompty pro ElevenLabs u jejich čísel níž jsou původní návrh a nepoužily se). Pravidla a fakta v `docs/SOVICKA.md` oddíl 28. Uložit do `branding/hnizdo/`, převést `python3 scripts/hnizdo-art.py` (těla, výrazy jako vrstvy s očima, mrk, křídla, maska scény), pak `python3 scripts/hnizdo-barvy.py <druh>` (od 1. 12. 2026 všechny pohádkové barvy jako u super tvorů, nádechy fází 2–4 a Měsíční; pravidla přebarvení druhů jsou ve skriptu, viz `docs/SOVICKA.md` oddíl 29).

Vznikly v Seedream 5.5 (ElevenLabs): 1 : 1, rozlišení 1K, neprůhledné pozadí, vždy jedna varianta (102 kreditů s jednou přílohou, 131 se dvěma). Dospělí (fáze 5) jsou ve flow `z9RwWAm8DBjyQtzr0wQv` (uzly „1600 hnizdo-blakiston-5“, „1630 hnizdo-trpaslici-5“, „1660 hnizdo-lednacek-5“, ostatní fáze výra Blakistonova „1601–1604“); flow se tím zaplnil (strop 1 000 uzlů), proto zbytek vznikl ve flow `EXJw30p3K8q0kjFPVoe5` („Hnízdo – noví ptáci (oddíl 59)“, maskot přiložený z `branding/sova-original.jpg` přes GitHub, dospělí jako uzly obrázků z první flow). Postup:

1. **Dospělý (fáze 5)**: přiložit jen maskota `branding/sova-original.jpg`. Prohlédnout.
2. **Fáze 1–4**: přiložit maskota a hotového dospělého (věta „If a second image is attached, it shows the same creature as a grown-up adult“, u sov „second owl image“ a „same bird“). U fáze 2 sov je na konci věta „Important: this is still a baby“ (z oddílu 43 víme, že jinak vychází skoro dospělé peří).
3. **Výrazy** (`zavrene`, `stastne`, `smutne`, `velke`) a **křídla** (fáze 2–5): úprava hotového těla, přiložit **jen** to tělo. Sovy mají prompty z oddílů 43 a 44, ptáci, kteří nejsou sovy, prompty tvorů z oddílu 46.

Všech 87 obrázků vyšlo napoprvé, nic se neopakovalo (9 222 kreditů: 3 × 102 za dospělé, 12 × 131 za fáze 1–4, 72 × 102 za výrazy a křídla). U výra Blakistonova vyšla fáze 3 (mladá sova) dospělejší, než prompt chtěl (skoro bez chmýří, jen větší hlava); ve hře se kreslí menší a mezi fází 2 a 4 je to sotva vidět, proto zůstala. Ledňáček je kreslený z poloprofilu (dlouhý zobák do strany), druhé oko je schované; výrazy a mrk pak mění jen viditelné oko. Holátko ledňáčka je holé růžové s modrými brky jako skutečné holátko.

Tukan a plameňák: původně se počítalo se stejným postupem v ElevenLabs (29 obrázků na druh, asi 6 150 kreditů), kredity ale nestačily, a proto vznikli v Gemini (viz konec oddílu).

Druhy (klíč – název: popis v promptu):

- `blakiston` – Výr Blakistonův (*Bubo blakistoni*, dnes *Ketupa blakistoni*): sova, šablona sov z oddílu 43
- `trpaslici` – Kulíšek trpasličí (*Micrathene whitneyi*, anglicky elf owl): sova, šablona sov z oddílu 43
- `lednacek` – Ledňáček říční (*Alcedo atthis*): pták, šablona tvorů z oddílu 46
- `tukan` – Tukan obrovský (*Ramphastos toco*): pták, šablona tvorů z oddílu 46 (vznikl v Gemini, viz konec oddílu)
- `plamenak` – Plameňák růžový (*Phoenicopterus roseus*): pták, šablona tvorů z oddílu 46 (vznikl v Gemini, viz konec oddílu)

### Výr Blakistonův (č. 1600–1628)

#### 1600. `hnizdo-blakiston-5.png` – Výr Blakistonův – dospělá

Kam: Hnízdo – sova (Výr Blakistonův, fáze dospělá); tělo pro výrazy, křídla a animace, v hnízdě, v Sovím lese i ve vzpomínkách. Přiložit: `branding/sova-original.jpg` (vzor stylu).

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl mascot ONLY as a style reference (line thickness, shading, cute cartoon proportions). Do NOT copy the mascot character: no monocle, no chain, no robe, no cap, no clothes, no accessories, no white eyebrows or whiskers – this is a natural wild owl with feathers only. Pose (identical in every owl image of this set): sitting upright and facing the viewer, wings folded at its sides, both feet visible, standing on nothing with its feet resting on an invisible line at about 88 % of the image height, eyes wide open, clearly separated and fully visible (not covered by feathers), looking straight at the viewer, beak closed, calm content expression. No branch, no nest, no props, no shadow. If a second owl image is attached, it is the same individual bird one growth stage younger: keep the same species, colors, markings and eye color so it is clearly the same bird growing up. Species: a Blakiston's Fish Owl (Bubo blakistoni, also called Ketupa blakistoni), the largest owl in the world: a very big, bulky, broad-shouldered body, a broad head with wide, ragged, floppy ear tufts that hang slightly out to the sides, buff-brown plumage with dense dark brown streaks, paler buff-brown underparts with fine dark streaks and faint barring, a white throat patch, bright yellow eyes with black pupils, a rather long dark grey beak, thickly feathered legs and strong pale grey toes with sharp dark talons for gripping slippery fish. Growth stage 5 of 5 – adult: full adult plumage with accurate species markings, proud calm posture, eyes slightly larger than in reality for a friendly cartoon look. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

#### 1601. `hnizdo-blakiston-1.png` – Výr Blakistonův – holátko

Kam: Hnízdo – sova (Výr Blakistonův, fáze holátko); tělo pro výrazy, křídla a animace, v hnízdě, v Sovím lese i ve vzpomínkách. Přiložit: `branding/sova-original.jpg` (vzor stylu) a hotového dospělého `hnizdo-blakiston-5.png` (fáze 1–4 se dělají až po dospělém).

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl mascot ONLY as a style reference (line thickness, shading, cute cartoon proportions). Do NOT copy the mascot character: no monocle, no chain, no robe, no cap, no clothes, no accessories, no white eyebrows or whiskers – this is a natural wild owl with feathers only. Pose (identical in every owl image of this set): sitting upright and facing the viewer, wings folded at its sides, both feet visible, standing on nothing with its feet resting on an invisible line at about 88 % of the image height, eyes wide open, clearly separated and fully visible (not covered by feathers), looking straight at the viewer, beak closed, calm content expression. No branch, no nest, no props, no shadow. If a second owl image is attached, it shows the same bird as a grown-up adult: keep its species, colors, markings and eye color, but draw it much younger, at the growth stage described here, with clearly different body proportions than the adult. Species: a Blakiston's Fish Owl (Bubo blakistoni, also called Ketupa blakistoni), the largest owl in the world: a very big, bulky, broad-shouldered body, a broad head with wide, ragged, floppy ear tufts that hang slightly out to the sides, buff-brown plumage with dense dark brown streaks, paler buff-brown underparts with fine dark streaks and faint barring, a white throat patch, bright yellow eyes with black pupils, a rather long dark grey beak, thickly feathered legs and strong pale grey toes with sharp dark talons for gripping slippery fish. Growth stage 1 of 5 – newly hatched chick: tiny round body completely covered from head to toe in soft fluffy plain off-white down, no real feathers yet, no brown feathers, no spots and no markings on the wings or body, a very oversized head and huge round eyes in the species' eye color, tiny stubby fluffy wing nubs, small pale beak, short pale legs. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

#### 1602. `hnizdo-blakiston-2.png` – Výr Blakistonův – mládě

Kam: Hnízdo – sova (Výr Blakistonův, fáze mládě); tělo pro výrazy, křídla a animace, v hnízdě, v Sovím lese i ve vzpomínkách. Přiložit: `branding/sova-original.jpg` (vzor stylu) a hotového dospělého `hnizdo-blakiston-5.png` (fáze 1–4 se dělají až po dospělém).

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl mascot ONLY as a style reference (line thickness, shading, cute cartoon proportions). Do NOT copy the mascot character: no monocle, no chain, no robe, no cap, no clothes, no accessories, no white eyebrows or whiskers – this is a natural wild owl with feathers only. Pose (identical in every owl image of this set): sitting upright and facing the viewer, wings folded at its sides, both feet visible, standing on nothing with its feet resting on an invisible line at about 88 % of the image height, eyes wide open, clearly separated and fully visible (not covered by feathers), looking straight at the viewer, beak closed, calm content expression. No branch, no nest, no props, no shadow. If a second owl image is attached, it shows the same bird as a grown-up adult: keep its species, colors, markings and eye color, but draw it much younger, at the growth stage described here, with clearly different body proportions than the adult. Species: a Blakiston's Fish Owl (Bubo blakistoni, also called Ketupa blakistoni), the largest owl in the world: a very big, bulky, broad-shouldered body, a broad head with wide, ragged, floppy ear tufts that hang slightly out to the sides, buff-brown plumage with dense dark brown streaks, paler buff-brown underparts with fine dark streaks and faint barring, a white throat patch, bright yellow eyes with black pupils, a rather long dark grey beak, thickly feathered legs and strong pale grey toes with sharp dark talons for gripping slippery fish. Growth stage 2 of 5 – fluffy nestling: a round ball of thick fluffy down in the species' young coloring, the first real feathers appearing on the wings and around the face, big head and big eyes in the species' eye color. Important: this is still a baby, a round fluffy ball of pale grey-white down with only tiny stubs of ear tufts, not an adult owl. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

#### 1603. `hnizdo-blakiston-3.png` – Výr Blakistonův – mladá sova

Kam: Hnízdo – sova (Výr Blakistonův, fáze mladá sova); tělo pro výrazy, křídla a animace, v hnízdě, v Sovím lese i ve vzpomínkách. Přiložit: `branding/sova-original.jpg` (vzor stylu) a hotového dospělého `hnizdo-blakiston-5.png` (fáze 1–4 se dělají až po dospělém).

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl mascot ONLY as a style reference (line thickness, shading, cute cartoon proportions). Do NOT copy the mascot character: no monocle, no chain, no robe, no cap, no clothes, no accessories, no white eyebrows or whiskers – this is a natural wild owl with feathers only. Pose (identical in every owl image of this set): sitting upright and facing the viewer, wings folded at its sides, both feet visible, standing on nothing with its feet resting on an invisible line at about 88 % of the image height, eyes wide open, clearly separated and fully visible (not covered by feathers), looking straight at the viewer, beak closed, calm content expression. No branch, no nest, no props, no shadow. If a second owl image is attached, it shows the same bird as a grown-up adult: keep its species, colors, markings and eye color, but draw it much younger, at the growth stage described here, with clearly different body proportions than the adult. Species: a Blakiston's Fish Owl (Bubo blakistoni, also called Ketupa blakistoni), the largest owl in the world: a very big, bulky, broad-shouldered body, a broad head with wide, ragged, floppy ear tufts that hang slightly out to the sides, buff-brown plumage with dense dark brown streaks, paler buff-brown underparts with fine dark streaks and faint barring, a white throat patch, bright yellow eyes with black pupils, a rather long dark grey beak, thickly feathered legs and strong pale grey toes with sharp dark talons for gripping slippery fish. Growth stage 3 of 5 – chubby scruffy fledgling, clearly still a baby: a round plump body with big messy tufts of fluffy pale down sticking out all over the head, cheeks and belly, real feathers in the species colors only on the wings and back, a very short stubby tail, wings too short for the body, an oversized head about half of the body height, huge eyes, short legs, endearingly clumsy. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

#### 1604. `hnizdo-blakiston-4.png` – Výr Blakistonův – dospívající

Kam: Hnízdo – sova (Výr Blakistonův, fáze dospívající); tělo pro výrazy, křídla a animace, v hnízdě, v Sovím lese i ve vzpomínkách. Přiložit: `branding/sova-original.jpg` (vzor stylu) a hotového dospělého `hnizdo-blakiston-5.png` (fáze 1–4 se dělají až po dospělém).

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl mascot ONLY as a style reference (line thickness, shading, cute cartoon proportions). Do NOT copy the mascot character: no monocle, no chain, no robe, no cap, no clothes, no accessories, no white eyebrows or whiskers – this is a natural wild owl with feathers only. Pose (identical in every owl image of this set): sitting upright and facing the viewer, wings folded at its sides, both feet visible, standing on nothing with its feet resting on an invisible line at about 88 % of the image height, eyes wide open, clearly separated and fully visible (not covered by feathers), looking straight at the viewer, beak closed, calm content expression. No branch, no nest, no props, no shadow. If a second owl image is attached, it shows the same bird as a grown-up adult: keep its species, colors, markings and eye color, but draw it much younger, at the growth stage described here, with clearly different body proportions than the adult. Species: a Blakiston's Fish Owl (Bubo blakistoni, also called Ketupa blakistoni), the largest owl in the world: a very big, bulky, broad-shouldered body, a broad head with wide, ragged, floppy ear tufts that hang slightly out to the sides, buff-brown plumage with dense dark brown streaks, paler buff-brown underparts with fine dark streaks and faint barring, a white throat patch, bright yellow eyes with black pupils, a rather long dark grey beak, thickly feathered legs and strong pale grey toes with sharp dark talons for gripping slippery fish. Growth stage 4 of 5 – gangly teenager: taller and noticeably slimmer than a fledgling, a bit awkward, long legs, almost full adult plumage and markings, only two or three small wisps of down left on top of the head, the tail still a little short, the head slightly larger than an adult's, a curious, slightly unsure look. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

#### Výrazy a křídla (Výr Blakistonův)

Přiložit **jen** dané tělo. Prompty:

**`zavrene` – zavřené oči (spánek, mrknutí)** (soubor `<tělo>-zavrene.png`)

```text
Edit the attached owl image. Keep absolutely everything identical – the same owl, pose, size, position, feathers, colors, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes peacefully closed, drawn as gentle downward-curved lines, the eyelids in the surrounding feather color, a relaxed sleepy face. Do not move, resize, crop or redraw anything else, and keep the eye color of the attached image. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

**`stastne` – šťastné oči** (soubor `<tělo>-stastne.png`)

```text
Edit the attached owl image. Keep absolutely everything identical – the same owl, pose, size, position, feathers, colors, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes happily squeezed shut as upward-curved arcs like ^ ^, a joyful smiling face. Do not move, resize, crop or redraw anything else, and keep the eye color of the attached image. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

**`smutne` – smutné oči** (soubor `<tělo>-smutne.png`)

```text
Edit the attached owl image. Keep absolutely everything identical – the same owl, pose, size, position, feathers, colors, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes open but sad: the eyelids drooping halfway down towards the outer corners, the pupils looking slightly down, a small shine in the eyes, a sad face, no tears. Do not move, resize, crop or redraw anything else, and keep the eye color of the attached image. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

**`velke` – velké lesklé oči (hlad, překvapení)** (soubor `<tělo>-velke.png`)

```text
Edit the attached owl image. Keep absolutely everything identical – the same owl, pose, size, position, feathers, colors, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes opened extra wide and round with large pupils and two big white sparkle highlights in each eye, an eager hopeful look. Do not move, resize, crop or redraw anything else, and keep the eye color of the attached image. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

**`kridla` – protřepání křídel (fáze 2–5)** (soubor `<tělo>-kridla.png`)

```text
Edit the attached owl image. Keep absolutely everything identical – the same owl, pose, size, position, head, face, eyes, beak, body, legs, feet, feathers, colors, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the wings: both wings slightly lifted away from the body and spread a little outward, the wing feathers fluffed up, as in the middle of a quick happy feather ruffle. The wings stay attached at the same shoulders and keep their colors and markings; the thick dark outline and the thin cream sticker border follow the new wing outline. Do not move, resize, crop or redraw anything else: the head, face, eyes, beak, chest, legs and feet stay exactly in place, pixel for pixel. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

| č. | Soubor | Přiložit |
|---|---|---|
| 1605 | `hnizdo-blakiston-1-zavrene.png` | `hnizdo-blakiston-1.png` (Výr Blakistonův – holátko) |
| 1606 | `hnizdo-blakiston-1-stastne.png` | `hnizdo-blakiston-1.png` (Výr Blakistonův – holátko) |
| 1607 | `hnizdo-blakiston-1-smutne.png` | `hnizdo-blakiston-1.png` (Výr Blakistonův – holátko) |
| 1608 | `hnizdo-blakiston-1-velke.png` | `hnizdo-blakiston-1.png` (Výr Blakistonův – holátko) |
| 1609 | `hnizdo-blakiston-2-zavrene.png` | `hnizdo-blakiston-2.png` (Výr Blakistonův – mládě) |
| 1610 | `hnizdo-blakiston-2-stastne.png` | `hnizdo-blakiston-2.png` (Výr Blakistonův – mládě) |
| 1611 | `hnizdo-blakiston-2-smutne.png` | `hnizdo-blakiston-2.png` (Výr Blakistonův – mládě) |
| 1612 | `hnizdo-blakiston-2-velke.png` | `hnizdo-blakiston-2.png` (Výr Blakistonův – mládě) |
| 1613 | `hnizdo-blakiston-3-zavrene.png` | `hnizdo-blakiston-3.png` (Výr Blakistonův – mladá sova) |
| 1614 | `hnizdo-blakiston-3-stastne.png` | `hnizdo-blakiston-3.png` (Výr Blakistonův – mladá sova) |
| 1615 | `hnizdo-blakiston-3-smutne.png` | `hnizdo-blakiston-3.png` (Výr Blakistonův – mladá sova) |
| 1616 | `hnizdo-blakiston-3-velke.png` | `hnizdo-blakiston-3.png` (Výr Blakistonův – mladá sova) |
| 1617 | `hnizdo-blakiston-4-zavrene.png` | `hnizdo-blakiston-4.png` (Výr Blakistonův – dospívající) |
| 1618 | `hnizdo-blakiston-4-stastne.png` | `hnizdo-blakiston-4.png` (Výr Blakistonův – dospívající) |
| 1619 | `hnizdo-blakiston-4-smutne.png` | `hnizdo-blakiston-4.png` (Výr Blakistonův – dospívající) |
| 1620 | `hnizdo-blakiston-4-velke.png` | `hnizdo-blakiston-4.png` (Výr Blakistonův – dospívající) |
| 1621 | `hnizdo-blakiston-5-zavrene.png` | `hnizdo-blakiston-5.png` (Výr Blakistonův – dospělá) |
| 1622 | `hnizdo-blakiston-5-stastne.png` | `hnizdo-blakiston-5.png` (Výr Blakistonův – dospělá) |
| 1623 | `hnizdo-blakiston-5-smutne.png` | `hnizdo-blakiston-5.png` (Výr Blakistonův – dospělá) |
| 1624 | `hnizdo-blakiston-5-velke.png` | `hnizdo-blakiston-5.png` (Výr Blakistonův – dospělá) |
| 1625 | `hnizdo-blakiston-2-kridla.png` | `hnizdo-blakiston-2.png` (Výr Blakistonův – mládě) |
| 1626 | `hnizdo-blakiston-3-kridla.png` | `hnizdo-blakiston-3.png` (Výr Blakistonův – mladá sova) |
| 1627 | `hnizdo-blakiston-4-kridla.png` | `hnizdo-blakiston-4.png` (Výr Blakistonův – dospívající) |
| 1628 | `hnizdo-blakiston-5-kridla.png` | `hnizdo-blakiston-5.png` (Výr Blakistonův – dospělá) |

### Kulíšek trpasličí (č. 1630–1658)

#### 1630. `hnizdo-trpaslici-5.png` – Kulíšek trpasličí – dospělá

Kam: Hnízdo – sova (Kulíšek trpasličí, fáze dospělá); tělo pro výrazy, křídla a animace, v hnízdě, v Sovím lese i ve vzpomínkách. Přiložit: `branding/sova-original.jpg` (vzor stylu).

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl mascot ONLY as a style reference (line thickness, shading, cute cartoon proportions). Do NOT copy the mascot character: no monocle, no chain, no robe, no cap, no clothes, no accessories, no white eyebrows or whiskers – this is a natural wild owl with feathers only. Pose (identical in every owl image of this set): sitting upright and facing the viewer, wings folded at its sides, both feet visible, standing on nothing with its feet resting on an invisible line at about 88 % of the image height, eyes wide open, clearly separated and fully visible (not covered by feathers), looking straight at the viewer, beak closed, calm content expression. No branch, no nest, no props, no shadow. If a second owl image is attached, it is the same individual bird one growth stage younger: keep the same species, colors, markings and eye color so it is clearly the same bird growing up. Species: an Elf Owl (Micrathene whitneyi), the smallest owl in the world, about as small as a sparrow: a tiny round owl with a round head without ear tufts, grey-brown plumage with small buff and pale spots, thin white eyebrows above the eyes, a pale buff facial disc with a soft cinnamon tint, a row of white spots along the edge of the folded wing, a pale greyish-buff belly with soft cinnamon streaks, pale lemon-yellow eyes with black pupils, a small grey beak with a pale horn-colored tip, a short tail, short pale legs. Growth stage 5 of 5 – adult: full adult plumage with accurate species markings, proud calm posture, eyes slightly larger than in reality for a friendly cartoon look. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

#### 1631. `hnizdo-trpaslici-1.png` – Kulíšek trpasličí – holátko

Kam: Hnízdo – sova (Kulíšek trpasličí, fáze holátko); tělo pro výrazy, křídla a animace, v hnízdě, v Sovím lese i ve vzpomínkách. Přiložit: `branding/sova-original.jpg` (vzor stylu) a hotového dospělého `hnizdo-trpaslici-5.png` (fáze 1–4 se dělají až po dospělém).

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl mascot ONLY as a style reference (line thickness, shading, cute cartoon proportions). Do NOT copy the mascot character: no monocle, no chain, no robe, no cap, no clothes, no accessories, no white eyebrows or whiskers – this is a natural wild owl with feathers only. Pose (identical in every owl image of this set): sitting upright and facing the viewer, wings folded at its sides, both feet visible, standing on nothing with its feet resting on an invisible line at about 88 % of the image height, eyes wide open, clearly separated and fully visible (not covered by feathers), looking straight at the viewer, beak closed, calm content expression. No branch, no nest, no props, no shadow. If a second owl image is attached, it shows the same bird as a grown-up adult: keep its species, colors, markings and eye color, but draw it much younger, at the growth stage described here, with clearly different body proportions than the adult. Species: an Elf Owl (Micrathene whitneyi), the smallest owl in the world, about as small as a sparrow: a tiny round owl with a round head without ear tufts, grey-brown plumage with small buff and pale spots, thin white eyebrows above the eyes, a pale buff facial disc with a soft cinnamon tint, a row of white spots along the edge of the folded wing, a pale greyish-buff belly with soft cinnamon streaks, pale lemon-yellow eyes with black pupils, a small grey beak with a pale horn-colored tip, a short tail, short pale legs. Growth stage 1 of 5 – newly hatched chick: tiny round body completely covered from head to toe in soft fluffy plain off-white down, no real feathers yet, no brown feathers, no spots and no markings on the wings or body, a very oversized head and huge round eyes in the species' eye color, tiny stubby fluffy wing nubs, small pale beak, short pale legs. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

#### 1632. `hnizdo-trpaslici-2.png` – Kulíšek trpasličí – mládě

Kam: Hnízdo – sova (Kulíšek trpasličí, fáze mládě); tělo pro výrazy, křídla a animace, v hnízdě, v Sovím lese i ve vzpomínkách. Přiložit: `branding/sova-original.jpg` (vzor stylu) a hotového dospělého `hnizdo-trpaslici-5.png` (fáze 1–4 se dělají až po dospělém).

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl mascot ONLY as a style reference (line thickness, shading, cute cartoon proportions). Do NOT copy the mascot character: no monocle, no chain, no robe, no cap, no clothes, no accessories, no white eyebrows or whiskers – this is a natural wild owl with feathers only. Pose (identical in every owl image of this set): sitting upright and facing the viewer, wings folded at its sides, both feet visible, standing on nothing with its feet resting on an invisible line at about 88 % of the image height, eyes wide open, clearly separated and fully visible (not covered by feathers), looking straight at the viewer, beak closed, calm content expression. No branch, no nest, no props, no shadow. If a second owl image is attached, it shows the same bird as a grown-up adult: keep its species, colors, markings and eye color, but draw it much younger, at the growth stage described here, with clearly different body proportions than the adult. Species: an Elf Owl (Micrathene whitneyi), the smallest owl in the world, about as small as a sparrow: a tiny round owl with a round head without ear tufts, grey-brown plumage with small buff and pale spots, thin white eyebrows above the eyes, a pale buff facial disc with a soft cinnamon tint, a row of white spots along the edge of the folded wing, a pale greyish-buff belly with soft cinnamon streaks, pale lemon-yellow eyes with black pupils, a small grey beak with a pale horn-colored tip, a short tail, short pale legs. Growth stage 2 of 5 – fluffy nestling: a round ball of thick fluffy down in the species' young coloring, the first real feathers appearing on the wings and around the face, big head and big eyes in the species' eye color. Important: this is still a baby, a tiny round fluffy ball of pale grey down, not an adult owl. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

#### 1633. `hnizdo-trpaslici-3.png` – Kulíšek trpasličí – mladá sova

Kam: Hnízdo – sova (Kulíšek trpasličí, fáze mladá sova); tělo pro výrazy, křídla a animace, v hnízdě, v Sovím lese i ve vzpomínkách. Přiložit: `branding/sova-original.jpg` (vzor stylu) a hotového dospělého `hnizdo-trpaslici-5.png` (fáze 1–4 se dělají až po dospělém).

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl mascot ONLY as a style reference (line thickness, shading, cute cartoon proportions). Do NOT copy the mascot character: no monocle, no chain, no robe, no cap, no clothes, no accessories, no white eyebrows or whiskers – this is a natural wild owl with feathers only. Pose (identical in every owl image of this set): sitting upright and facing the viewer, wings folded at its sides, both feet visible, standing on nothing with its feet resting on an invisible line at about 88 % of the image height, eyes wide open, clearly separated and fully visible (not covered by feathers), looking straight at the viewer, beak closed, calm content expression. No branch, no nest, no props, no shadow. If a second owl image is attached, it shows the same bird as a grown-up adult: keep its species, colors, markings and eye color, but draw it much younger, at the growth stage described here, with clearly different body proportions than the adult. Species: an Elf Owl (Micrathene whitneyi), the smallest owl in the world, about as small as a sparrow: a tiny round owl with a round head without ear tufts, grey-brown plumage with small buff and pale spots, thin white eyebrows above the eyes, a pale buff facial disc with a soft cinnamon tint, a row of white spots along the edge of the folded wing, a pale greyish-buff belly with soft cinnamon streaks, pale lemon-yellow eyes with black pupils, a small grey beak with a pale horn-colored tip, a short tail, short pale legs. Growth stage 3 of 5 – chubby scruffy fledgling, clearly still a baby: a round plump body with big messy tufts of fluffy pale down sticking out all over the head, cheeks and belly, real feathers in the species colors only on the wings and back, a very short stubby tail, wings too short for the body, an oversized head about half of the body height, huge eyes, short legs, endearingly clumsy. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

#### 1634. `hnizdo-trpaslici-4.png` – Kulíšek trpasličí – dospívající

Kam: Hnízdo – sova (Kulíšek trpasličí, fáze dospívající); tělo pro výrazy, křídla a animace, v hnízdě, v Sovím lese i ve vzpomínkách. Přiložit: `branding/sova-original.jpg` (vzor stylu) a hotového dospělého `hnizdo-trpaslici-5.png` (fáze 1–4 se dělají až po dospělém).

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl mascot ONLY as a style reference (line thickness, shading, cute cartoon proportions). Do NOT copy the mascot character: no monocle, no chain, no robe, no cap, no clothes, no accessories, no white eyebrows or whiskers – this is a natural wild owl with feathers only. Pose (identical in every owl image of this set): sitting upright and facing the viewer, wings folded at its sides, both feet visible, standing on nothing with its feet resting on an invisible line at about 88 % of the image height, eyes wide open, clearly separated and fully visible (not covered by feathers), looking straight at the viewer, beak closed, calm content expression. No branch, no nest, no props, no shadow. If a second owl image is attached, it shows the same bird as a grown-up adult: keep its species, colors, markings and eye color, but draw it much younger, at the growth stage described here, with clearly different body proportions than the adult. Species: an Elf Owl (Micrathene whitneyi), the smallest owl in the world, about as small as a sparrow: a tiny round owl with a round head without ear tufts, grey-brown plumage with small buff and pale spots, thin white eyebrows above the eyes, a pale buff facial disc with a soft cinnamon tint, a row of white spots along the edge of the folded wing, a pale greyish-buff belly with soft cinnamon streaks, pale lemon-yellow eyes with black pupils, a small grey beak with a pale horn-colored tip, a short tail, short pale legs. Growth stage 4 of 5 – gangly teenager: taller and noticeably slimmer than a fledgling, a bit awkward, long legs, almost full adult plumage and markings, only two or three small wisps of down left on top of the head, the tail still a little short, the head slightly larger than an adult's, a curious, slightly unsure look. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

#### Výrazy a křídla (Kulíšek trpasličí)

Přiložit **jen** dané tělo. Prompty:

**`zavrene` – zavřené oči (spánek, mrknutí)** (soubor `<tělo>-zavrene.png`)

```text
Edit the attached owl image. Keep absolutely everything identical – the same owl, pose, size, position, feathers, colors, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes peacefully closed, drawn as gentle downward-curved lines, the eyelids in the surrounding feather color, a relaxed sleepy face. Do not move, resize, crop or redraw anything else, and keep the eye color of the attached image. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

**`stastne` – šťastné oči** (soubor `<tělo>-stastne.png`)

```text
Edit the attached owl image. Keep absolutely everything identical – the same owl, pose, size, position, feathers, colors, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes happily squeezed shut as upward-curved arcs like ^ ^, a joyful smiling face. Do not move, resize, crop or redraw anything else, and keep the eye color of the attached image. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

**`smutne` – smutné oči** (soubor `<tělo>-smutne.png`)

```text
Edit the attached owl image. Keep absolutely everything identical – the same owl, pose, size, position, feathers, colors, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes open but sad: the eyelids drooping halfway down towards the outer corners, the pupils looking slightly down, a small shine in the eyes, a sad face, no tears. Do not move, resize, crop or redraw anything else, and keep the eye color of the attached image. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

**`velke` – velké lesklé oči (hlad, překvapení)** (soubor `<tělo>-velke.png`)

```text
Edit the attached owl image. Keep absolutely everything identical – the same owl, pose, size, position, feathers, colors, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes opened extra wide and round with large pupils and two big white sparkle highlights in each eye, an eager hopeful look. Do not move, resize, crop or redraw anything else, and keep the eye color of the attached image. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

**`kridla` – protřepání křídel (fáze 2–5)** (soubor `<tělo>-kridla.png`)

```text
Edit the attached owl image. Keep absolutely everything identical – the same owl, pose, size, position, head, face, eyes, beak, body, legs, feet, feathers, colors, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the wings: both wings slightly lifted away from the body and spread a little outward, the wing feathers fluffed up, as in the middle of a quick happy feather ruffle. The wings stay attached at the same shoulders and keep their colors and markings; the thick dark outline and the thin cream sticker border follow the new wing outline. Do not move, resize, crop or redraw anything else: the head, face, eyes, beak, chest, legs and feet stay exactly in place, pixel for pixel. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

| č. | Soubor | Přiložit |
|---|---|---|
| 1635 | `hnizdo-trpaslici-1-zavrene.png` | `hnizdo-trpaslici-1.png` (Kulíšek trpasličí – holátko) |
| 1636 | `hnizdo-trpaslici-1-stastne.png` | `hnizdo-trpaslici-1.png` (Kulíšek trpasličí – holátko) |
| 1637 | `hnizdo-trpaslici-1-smutne.png` | `hnizdo-trpaslici-1.png` (Kulíšek trpasličí – holátko) |
| 1638 | `hnizdo-trpaslici-1-velke.png` | `hnizdo-trpaslici-1.png` (Kulíšek trpasličí – holátko) |
| 1639 | `hnizdo-trpaslici-2-zavrene.png` | `hnizdo-trpaslici-2.png` (Kulíšek trpasličí – mládě) |
| 1640 | `hnizdo-trpaslici-2-stastne.png` | `hnizdo-trpaslici-2.png` (Kulíšek trpasličí – mládě) |
| 1641 | `hnizdo-trpaslici-2-smutne.png` | `hnizdo-trpaslici-2.png` (Kulíšek trpasličí – mládě) |
| 1642 | `hnizdo-trpaslici-2-velke.png` | `hnizdo-trpaslici-2.png` (Kulíšek trpasličí – mládě) |
| 1643 | `hnizdo-trpaslici-3-zavrene.png` | `hnizdo-trpaslici-3.png` (Kulíšek trpasličí – mladá sova) |
| 1644 | `hnizdo-trpaslici-3-stastne.png` | `hnizdo-trpaslici-3.png` (Kulíšek trpasličí – mladá sova) |
| 1645 | `hnizdo-trpaslici-3-smutne.png` | `hnizdo-trpaslici-3.png` (Kulíšek trpasličí – mladá sova) |
| 1646 | `hnizdo-trpaslici-3-velke.png` | `hnizdo-trpaslici-3.png` (Kulíšek trpasličí – mladá sova) |
| 1647 | `hnizdo-trpaslici-4-zavrene.png` | `hnizdo-trpaslici-4.png` (Kulíšek trpasličí – dospívající) |
| 1648 | `hnizdo-trpaslici-4-stastne.png` | `hnizdo-trpaslici-4.png` (Kulíšek trpasličí – dospívající) |
| 1649 | `hnizdo-trpaslici-4-smutne.png` | `hnizdo-trpaslici-4.png` (Kulíšek trpasličí – dospívající) |
| 1650 | `hnizdo-trpaslici-4-velke.png` | `hnizdo-trpaslici-4.png` (Kulíšek trpasličí – dospívající) |
| 1651 | `hnizdo-trpaslici-5-zavrene.png` | `hnizdo-trpaslici-5.png` (Kulíšek trpasličí – dospělá) |
| 1652 | `hnizdo-trpaslici-5-stastne.png` | `hnizdo-trpaslici-5.png` (Kulíšek trpasličí – dospělá) |
| 1653 | `hnizdo-trpaslici-5-smutne.png` | `hnizdo-trpaslici-5.png` (Kulíšek trpasličí – dospělá) |
| 1654 | `hnizdo-trpaslici-5-velke.png` | `hnizdo-trpaslici-5.png` (Kulíšek trpasličí – dospělá) |
| 1655 | `hnizdo-trpaslici-2-kridla.png` | `hnizdo-trpaslici-2.png` (Kulíšek trpasličí – mládě) |
| 1656 | `hnizdo-trpaslici-3-kridla.png` | `hnizdo-trpaslici-3.png` (Kulíšek trpasličí – mladá sova) |
| 1657 | `hnizdo-trpaslici-4-kridla.png` | `hnizdo-trpaslici-4.png` (Kulíšek trpasličí – dospívající) |
| 1658 | `hnizdo-trpaslici-5-kridla.png` | `hnizdo-trpaslici-5.png` (Kulíšek trpasličí – dospělá) |

### Ledňáček říční (č. 1660–1688)

#### 1660. `hnizdo-lednacek-5.png` – Ledňáček říční – dospělý

Kam: Hnízdo – pták ze vzácného vejce (Ledňáček říční, fáze dospělý); tělo pro výrazy, křídla a animace, v hnízdě, v Sovím lese i ve vzpomínkách. Přiložit: `branding/sova-original.jpg` (vzor stylu).

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl mascot ONLY as a style reference (line thickness, shading, cute cartoon proportions). Do NOT copy the mascot character and do NOT draw an owl: no monocle, no chain, no robe, no cap, no clothes, no accessories, no owl face – this is a cute real Common Kingfisher (Alcedo atthis), drawn as a friendly cartoon bird. Pose (identical in every image of this set): sitting upright and facing the viewer, the short wings folded at its sides, the short tail pointing down behind it, both small feet visible, the head turned a little to one side so the long beak points slightly sideways and the face stays visible, standing on nothing with its feet resting on an invisible line at about 88 % of the image height, eyes wide open, clearly separated and fully visible, looking straight at the viewer, beak closed, calm content expression. No ground, no water, no nest, no props, no shadow. If a second image is attached, it is the same individual creature one growth stage younger: keep the same species, colors, markings and eye color so it is clearly the same creature growing up. Creature: a Common Kingfisher: a big head and a short tail, shining turquoise-blue crown, wings and back with fine pale blue speckles on the head and wings, a vivid bright blue stripe down the middle of the back, bright orange cheeks and a bright orange belly, a white throat and a white patch on each side of the neck, a long straight pointed dagger-like black beak, dark eyes with a white shine, tiny bright red-orange feet. Growth stage 5 of 5 – adult: the full adult look with accurate features, proud calm posture, eyes slightly larger than in reality for a friendly cartoon look. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

#### 1661. `hnizdo-lednacek-1.png` – Ledňáček říční – holátko

Kam: Hnízdo – pták ze vzácného vejce (Ledňáček říční, fáze holátko); tělo pro výrazy, křídla a animace, v hnízdě, v Sovím lese i ve vzpomínkách. Přiložit: `branding/sova-original.jpg` (vzor stylu) a hotového dospělého `hnizdo-lednacek-5.png` (fáze 1–4 se dělají až po dospělém).

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl mascot ONLY as a style reference (line thickness, shading, cute cartoon proportions). Do NOT copy the mascot character and do NOT draw an owl: no monocle, no chain, no robe, no cap, no clothes, no accessories, no owl face – this is a cute real Common Kingfisher (Alcedo atthis), drawn as a friendly cartoon bird. Pose (identical in every image of this set): sitting upright and facing the viewer, the short wings folded at its sides, the short tail pointing down behind it, both small feet visible, the head turned a little to one side so the long beak points slightly sideways and the face stays visible, standing on nothing with its feet resting on an invisible line at about 88 % of the image height, eyes wide open, clearly separated and fully visible, looking straight at the viewer, beak closed, calm content expression. No ground, no water, no nest, no props, no shadow. If a second image is attached, it shows the same creature as a grown-up adult: keep its species, colors, markings and eye color, but draw it much younger, at the growth stage described here, with clearly different body proportions than the adult. Creature: a Common Kingfisher: a big head and a short tail, shining turquoise-blue crown, wings and back with fine pale blue speckles on the head and wings, a vivid bright blue stripe down the middle of the back, bright orange cheeks and a bright orange belly, a white throat and a white patch on each side of the neck, a long straight pointed dagger-like black beak, dark eyes with a white shine, tiny bright red-orange feet. Growth stage 1 of 5 – newly hatched baby: a tiny round chubby body like a smooth egg-shaped ball, a very oversized head and huge round eyes in the species' eye color, almost naked pink skin with the first short dark blue feather quills like little pins, a short dark beak. Anatomy (very important): a bird has only two wings and two legs. The only limbs are two tiny stubby blue wing buds pressed flat against the sides of the body and two tiny red-orange bird feet at the bottom. No arms, no hands, no paws, no fingers, no front legs, nothing folded on the chest or belly: the chest and belly are one smooth round pink surface. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

**Oprava 1. 12. 2026** (hlášení hráče: holátko mělo kromě křidélek na hrudi dvě ručky): původní prompt chtěl „tiny stubby limbs“, generátor z toho nakreslil přední končetiny. Výše je opravený prompt (bez „limbs“, s větou o anatomii); vznikl ve flow `EXJw30p3K8q0kjFPVoe5` v uzlu „1661 hnizdo-lednacek-1 (oprava bez ruček)“ napoprvé (131 kreditů). Výrazy holátka (`hnizdo-lednacek-1-zavrene|stastne|smutne|velke.png`) jsou z něj přegenerované se stejnými prompty výrazů jako níže, jen před „No text, no letters“ je navíc věta „Keep the anatomy exactly as attached: a bird has only two wings and two legs – no arms, no hands, no paws on the chest.“ (4 × 102 kreditů). Ostatní fáze, výrazy a křídla všech nových tvorů (ledňáček, výr Blakistonův, kulíšek trpasličí, pták Noh, hipogryf i vzory) jsou prohlédnuté a v pořádku. Pro tukana a plameňáka platí stejné poučení: v promptu holátka nepsat „limbs“, ale „two tiny wing buds and two tiny feet“ a větu o anatomii.

#### 1662. `hnizdo-lednacek-2.png` – Ledňáček říční – mládě

Kam: Hnízdo – pták ze vzácného vejce (Ledňáček říční, fáze mládě); tělo pro výrazy, křídla a animace, v hnízdě, v Sovím lese i ve vzpomínkách. Přiložit: `branding/sova-original.jpg` (vzor stylu) a hotového dospělého `hnizdo-lednacek-5.png` (fáze 1–4 se dělají až po dospělém).

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl mascot ONLY as a style reference (line thickness, shading, cute cartoon proportions). Do NOT copy the mascot character and do NOT draw an owl: no monocle, no chain, no robe, no cap, no clothes, no accessories, no owl face – this is a cute real Common Kingfisher (Alcedo atthis), drawn as a friendly cartoon bird. Pose (identical in every image of this set): sitting upright and facing the viewer, the short wings folded at its sides, the short tail pointing down behind it, both small feet visible, the head turned a little to one side so the long beak points slightly sideways and the face stays visible, standing on nothing with its feet resting on an invisible line at about 88 % of the image height, eyes wide open, clearly separated and fully visible, looking straight at the viewer, beak closed, calm content expression. No ground, no water, no nest, no props, no shadow. If a second image is attached, it shows the same creature as a grown-up adult: keep its species, colors, markings and eye color, but draw it much younger, at the growth stage described here, with clearly different body proportions than the adult. Creature: a Common Kingfisher: a big head and a short tail, shining turquoise-blue crown, wings and back with fine pale blue speckles on the head and wings, a vivid bright blue stripe down the middle of the back, bright orange cheeks and a bright orange belly, a white throat and a white patch on each side of the neck, a long straight pointed dagger-like black beak, dark eyes with a white shine, tiny bright red-orange feet. Growth stage 2 of 5 – small baby: a round chubby body, a big head and big eyes in the species' eye color, still very young but clearly a little older than a newly hatched baby (a slightly longer body, limbs and tail), covered in short dark blue-green pin feathers still in their sheaths like a little hedgehog, a short dark beak. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

#### 1663. `hnizdo-lednacek-3.png` – Ledňáček říční – odrostlé mládě

Kam: Hnízdo – pták ze vzácného vejce (Ledňáček říční, fáze odrostlé mládě); tělo pro výrazy, křídla a animace, v hnízdě, v Sovím lese i ve vzpomínkách. Přiložit: `branding/sova-original.jpg` (vzor stylu) a hotového dospělého `hnizdo-lednacek-5.png` (fáze 1–4 se dělají až po dospělém).

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl mascot ONLY as a style reference (line thickness, shading, cute cartoon proportions). Do NOT copy the mascot character and do NOT draw an owl: no monocle, no chain, no robe, no cap, no clothes, no accessories, no owl face – this is a cute real Common Kingfisher (Alcedo atthis), drawn as a friendly cartoon bird. Pose (identical in every image of this set): sitting upright and facing the viewer, the short wings folded at its sides, the short tail pointing down behind it, both small feet visible, the head turned a little to one side so the long beak points slightly sideways and the face stays visible, standing on nothing with its feet resting on an invisible line at about 88 % of the image height, eyes wide open, clearly separated and fully visible, looking straight at the viewer, beak closed, calm content expression. No ground, no water, no nest, no props, no shadow. If a second image is attached, it shows the same creature as a grown-up adult: keep its species, colors, markings and eye color, but draw it much younger, at the growth stage described here, with clearly different body proportions than the adult. Creature: a Common Kingfisher: a big head and a short tail, shining turquoise-blue crown, wings and back with fine pale blue speckles on the head and wings, a vivid bright blue stripe down the middle of the back, bright orange cheeks and a bright orange belly, a white throat and a white patch on each side of the neck, a long straight pointed dagger-like black beak, dark eyes with a white shine, tiny bright red-orange feet. Growth stage 3 of 5 – chubby clumsy youngster, clearly still a baby: a round plump body, an oversized head about half of the body height, huge eyes, short legs, endearingly clumsy, dull dark greenish-blue and pale orange young plumage, a short dark beak, dark legs. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

#### 1664. `hnizdo-lednacek-4.png` – Ledňáček říční – dospívající

Kam: Hnízdo – pták ze vzácného vejce (Ledňáček říční, fáze dospívající); tělo pro výrazy, křídla a animace, v hnízdě, v Sovím lese i ve vzpomínkách. Přiložit: `branding/sova-original.jpg` (vzor stylu) a hotového dospělého `hnizdo-lednacek-5.png` (fáze 1–4 se dělají až po dospělém).

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl mascot ONLY as a style reference (line thickness, shading, cute cartoon proportions). Do NOT copy the mascot character and do NOT draw an owl: no monocle, no chain, no robe, no cap, no clothes, no accessories, no owl face – this is a cute real Common Kingfisher (Alcedo atthis), drawn as a friendly cartoon bird. Pose (identical in every image of this set): sitting upright and facing the viewer, the short wings folded at its sides, the short tail pointing down behind it, both small feet visible, the head turned a little to one side so the long beak points slightly sideways and the face stays visible, standing on nothing with its feet resting on an invisible line at about 88 % of the image height, eyes wide open, clearly separated and fully visible, looking straight at the viewer, beak closed, calm content expression. No ground, no water, no nest, no props, no shadow. If a second image is attached, it shows the same creature as a grown-up adult: keep its species, colors, markings and eye color, but draw it much younger, at the growth stage described here, with clearly different body proportions than the adult. Creature: a Common Kingfisher: a big head and a short tail, shining turquoise-blue crown, wings and back with fine pale blue speckles on the head and wings, a vivid bright blue stripe down the middle of the back, bright orange cheeks and a bright orange belly, a white throat and a white patch on each side of the neck, a long straight pointed dagger-like black beak, dark eyes with a white shine, tiny bright red-orange feet. Growth stage 4 of 5 – gangly teenager: taller and noticeably slimmer than a youngster, a bit awkward, long legs, almost the full adult look and markings, the head slightly larger than an adult's, a curious, slightly unsure look, duller greener young plumage, paler orange belly, a black beak a little shorter than an adult's, dark legs. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

#### Výrazy a křídla (Ledňáček říční)

Přiložit **jen** dané tělo. Prompty:

**`zavrene` – zavřené oči (spánek, mrknutí)** (soubor `<tělo>-zavrene.png`)

```text
Edit the attached creature image. Keep absolutely everything identical – the same creature, pose, size, position, body, colors, markings, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes peacefully closed, drawn as gentle downward-curved lines, the eyelids in the surrounding skin, scale, metal or feather color, a relaxed sleepy face. Do not move, resize, crop or redraw anything else, and keep the eye color of the attached image. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

**`stastne` – šťastné oči** (soubor `<tělo>-stastne.png`)

```text
Edit the attached creature image. Keep absolutely everything identical – the same creature, pose, size, position, body, colors, markings, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes happily squeezed shut as upward-curved arcs like ^ ^, a joyful smiling face. Do not move, resize, crop or redraw anything else, and keep the eye color of the attached image. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

**`smutne` – smutné oči** (soubor `<tělo>-smutne.png`)

```text
Edit the attached creature image. Keep absolutely everything identical – the same creature, pose, size, position, body, colors, markings, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes open but sad: the eyelids drooping halfway down towards the outer corners, the pupils looking slightly down, a small shine in the eyes, a sad face, no tears. Do not move, resize, crop or redraw anything else, and keep the eye color of the attached image. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

**`velke` – velké lesklé oči (hlad, překvapení)** (soubor `<tělo>-velke.png`)

```text
Edit the attached creature image. Keep absolutely everything identical – the same creature, pose, size, position, body, colors, markings, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes opened extra wide and round with large pupils and two big white sparkle highlights in each eye, an eager hopeful look. Do not move, resize, crop or redraw anything else, and keep the eye color of the attached image. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

**`kridla` – protřepání křídel (fáze 2–5)** (soubor `<tělo>-kridla.png`)

```text
Edit the attached creature image. Keep absolutely everything identical – the same creature, pose, size, position, head, face, eyes, beak or mouth, body, legs, feet, tail, colors, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the wings: both wings slightly lifted away from the body and spread a little outward, as in the middle of a quick happy shake. The wings stay attached at the same shoulders and keep their colors and markings; the thick dark outline and the thin cream sticker border follow the new wing outline. Do not move, resize, crop or redraw anything else: the head, face, eyes, chest, legs, feet and tail stay exactly in place, pixel for pixel. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

| č. | Soubor | Přiložit |
|---|---|---|
| 1665 | `hnizdo-lednacek-1-zavrene.png` | `hnizdo-lednacek-1.png` (Ledňáček říční – holátko) |
| 1666 | `hnizdo-lednacek-1-stastne.png` | `hnizdo-lednacek-1.png` (Ledňáček říční – holátko) |
| 1667 | `hnizdo-lednacek-1-smutne.png` | `hnizdo-lednacek-1.png` (Ledňáček říční – holátko) |
| 1668 | `hnizdo-lednacek-1-velke.png` | `hnizdo-lednacek-1.png` (Ledňáček říční – holátko) |
| 1669 | `hnizdo-lednacek-2-zavrene.png` | `hnizdo-lednacek-2.png` (Ledňáček říční – mládě) |
| 1670 | `hnizdo-lednacek-2-stastne.png` | `hnizdo-lednacek-2.png` (Ledňáček říční – mládě) |
| 1671 | `hnizdo-lednacek-2-smutne.png` | `hnizdo-lednacek-2.png` (Ledňáček říční – mládě) |
| 1672 | `hnizdo-lednacek-2-velke.png` | `hnizdo-lednacek-2.png` (Ledňáček říční – mládě) |
| 1673 | `hnizdo-lednacek-3-zavrene.png` | `hnizdo-lednacek-3.png` (Ledňáček říční – odrostlé mládě) |
| 1674 | `hnizdo-lednacek-3-stastne.png` | `hnizdo-lednacek-3.png` (Ledňáček říční – odrostlé mládě) |
| 1675 | `hnizdo-lednacek-3-smutne.png` | `hnizdo-lednacek-3.png` (Ledňáček říční – odrostlé mládě) |
| 1676 | `hnizdo-lednacek-3-velke.png` | `hnizdo-lednacek-3.png` (Ledňáček říční – odrostlé mládě) |
| 1677 | `hnizdo-lednacek-4-zavrene.png` | `hnizdo-lednacek-4.png` (Ledňáček říční – dospívající) |
| 1678 | `hnizdo-lednacek-4-stastne.png` | `hnizdo-lednacek-4.png` (Ledňáček říční – dospívající) |
| 1679 | `hnizdo-lednacek-4-smutne.png` | `hnizdo-lednacek-4.png` (Ledňáček říční – dospívající) |
| 1680 | `hnizdo-lednacek-4-velke.png` | `hnizdo-lednacek-4.png` (Ledňáček říční – dospívající) |
| 1681 | `hnizdo-lednacek-5-zavrene.png` | `hnizdo-lednacek-5.png` (Ledňáček říční – dospělý) |
| 1682 | `hnizdo-lednacek-5-stastne.png` | `hnizdo-lednacek-5.png` (Ledňáček říční – dospělý) |
| 1683 | `hnizdo-lednacek-5-smutne.png` | `hnizdo-lednacek-5.png` (Ledňáček říční – dospělý) |
| 1684 | `hnizdo-lednacek-5-velke.png` | `hnizdo-lednacek-5.png` (Ledňáček říční – dospělý) |
| 1685 | `hnizdo-lednacek-2-kridla.png` | `hnizdo-lednacek-2.png` (Ledňáček říční – mládě) |
| 1686 | `hnizdo-lednacek-3-kridla.png` | `hnizdo-lednacek-3.png` (Ledňáček říční – odrostlé mládě) |
| 1687 | `hnizdo-lednacek-4-kridla.png` | `hnizdo-lednacek-4.png` (Ledňáček říční – dospívající) |
| 1688 | `hnizdo-lednacek-5-kridla.png` | `hnizdo-lednacek-5.png` (Ledňáček říční – dospělý) |

### Tukan obrovský (č. 1780–1808) – původní návrh pro ElevenLabs (nepoužitý, skutečné prompty na konci oddílu)

#### 1780. `hnizdo-tukan-5.png` – Tukan obrovský – dospělý

Kam: Hnízdo – pták ze vzácného vejce (Tukan obrovský, fáze dospělý); tělo pro výrazy, křídla a animace, v hnízdě, v Sovím lese i ve vzpomínkách. Přiložit: `branding/sova-original.jpg` (vzor stylu).

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl mascot ONLY as a style reference (line thickness, shading, cute cartoon proportions). Do NOT copy the mascot character and do NOT draw an owl: no monocle, no chain, no robe, no cap, no clothes, no accessories, no owl face – this is a cute real Toco Toucan (Ramphastos toco), drawn as a friendly cartoon bird. Pose (identical in every image of this set): sitting upright and facing the viewer, the wings folded at its sides, the tail hanging down behind it, both feet visible, the big beak turned a little to one side so the face stays visible, standing on nothing with its feet resting on an invisible line at about 88 % of the image height, eyes wide open, clearly separated and fully visible, looking straight at the viewer, beak closed, calm content expression. No ground, no water, no nest, no props, no shadow. If a second image is attached, it is the same individual creature one growth stage younger: keep the same species, colors, markings and eye color so it is clearly the same creature growing up. Creature: a Toco Toucan: glossy black body, a white throat and upper chest, a huge long slightly curved bright orange-yellow beak with a reddish line along the top ridge, a black base and a big black oval spot at the tip, bare orange skin around each eye with a narrow blue ring, dark brown eyes with a white shine, white feathers above the tail and bright red feathers under the tail, blue-grey feet. Growth stage 5 of 5 – adult: the full adult look with accurate features, proud calm posture, eyes slightly larger than in reality for a friendly cartoon look. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

#### 1781. `hnizdo-tukan-1.png` – Tukan obrovský – holátko

Kam: Hnízdo – pták ze vzácného vejce (Tukan obrovský, fáze holátko); tělo pro výrazy, křídla a animace, v hnízdě, v Sovím lese i ve vzpomínkách. Přiložit: `branding/sova-original.jpg` (vzor stylu) a hotového dospělého `hnizdo-tukan-5.png` (fáze 1–4 se dělají až po dospělém).

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl mascot ONLY as a style reference (line thickness, shading, cute cartoon proportions). Do NOT copy the mascot character and do NOT draw an owl: no monocle, no chain, no robe, no cap, no clothes, no accessories, no owl face – this is a cute real Toco Toucan (Ramphastos toco), drawn as a friendly cartoon bird. Pose (identical in every image of this set): sitting upright and facing the viewer, the wings folded at its sides, the tail hanging down behind it, both feet visible, the big beak turned a little to one side so the face stays visible, standing on nothing with its feet resting on an invisible line at about 88 % of the image height, eyes wide open, clearly separated and fully visible, looking straight at the viewer, beak closed, calm content expression. No ground, no water, no nest, no props, no shadow. If a second image is attached, it shows the same creature as a grown-up adult: keep its species, colors, markings and eye color, but draw it much younger, at the growth stage described here, with clearly different body proportions than the adult. Creature: a Toco Toucan: glossy black body, a white throat and upper chest, a huge long slightly curved bright orange-yellow beak with a reddish line along the top ridge, a black base and a big black oval spot at the tip, bare orange skin around each eye with a narrow blue ring, dark brown eyes with a white shine, white feathers above the tail and bright red feathers under the tail, blue-grey feet. Growth stage 1 of 5 – newly hatched baby: a tiny round chubby body, a very oversized head and huge round eyes in the species' eye color, naked pink skin with only a few grey down tufts, a short stubby pale beak, the lower half a little longer than the upper half, thick heel pads. Anatomy (very important): a bird has only two wings and two legs. The only limbs are two tiny stubby wing buds pressed flat against the sides of the body and two tiny bird feet at the bottom. No arms, no hands, no paws, no fingers, no front legs, nothing folded on the chest or belly. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

#### 1782. `hnizdo-tukan-2.png` – Tukan obrovský – mládě

Kam: Hnízdo – pták ze vzácného vejce (Tukan obrovský, fáze mládě); tělo pro výrazy, křídla a animace, v hnízdě, v Sovím lese i ve vzpomínkách. Přiložit: `branding/sova-original.jpg` (vzor stylu) a hotového dospělého `hnizdo-tukan-5.png` (fáze 1–4 se dělají až po dospělém).

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl mascot ONLY as a style reference (line thickness, shading, cute cartoon proportions). Do NOT copy the mascot character and do NOT draw an owl: no monocle, no chain, no robe, no cap, no clothes, no accessories, no owl face – this is a cute real Toco Toucan (Ramphastos toco), drawn as a friendly cartoon bird. Pose (identical in every image of this set): sitting upright and facing the viewer, the wings folded at its sides, the tail hanging down behind it, both feet visible, the big beak turned a little to one side so the face stays visible, standing on nothing with its feet resting on an invisible line at about 88 % of the image height, eyes wide open, clearly separated and fully visible, looking straight at the viewer, beak closed, calm content expression. No ground, no water, no nest, no props, no shadow. If a second image is attached, it shows the same creature as a grown-up adult: keep its species, colors, markings and eye color, but draw it much younger, at the growth stage described here, with clearly different body proportions than the adult. Creature: a Toco Toucan: glossy black body, a white throat and upper chest, a huge long slightly curved bright orange-yellow beak with a reddish line along the top ridge, a black base and a big black oval spot at the tip, bare orange skin around each eye with a narrow blue ring, dark brown eyes with a white shine, white feathers above the tail and bright red feathers under the tail, blue-grey feet. Growth stage 2 of 5 – small baby: a round chubby body, a big head and big eyes in the species' eye color, still very young but clearly a little older than a newly hatched baby (a slightly longer body, limbs and tail), the first black feathers growing in, a short pale yellowish beak much smaller than an adult's. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

#### 1783. `hnizdo-tukan-3.png` – Tukan obrovský – odrostlé mládě

Kam: Hnízdo – pták ze vzácného vejce (Tukan obrovský, fáze odrostlé mládě); tělo pro výrazy, křídla a animace, v hnízdě, v Sovím lese i ve vzpomínkách. Přiložit: `branding/sova-original.jpg` (vzor stylu) a hotového dospělého `hnizdo-tukan-5.png` (fáze 1–4 se dělají až po dospělém).

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl mascot ONLY as a style reference (line thickness, shading, cute cartoon proportions). Do NOT copy the mascot character and do NOT draw an owl: no monocle, no chain, no robe, no cap, no clothes, no accessories, no owl face – this is a cute real Toco Toucan (Ramphastos toco), drawn as a friendly cartoon bird. Pose (identical in every image of this set): sitting upright and facing the viewer, the wings folded at its sides, the tail hanging down behind it, both feet visible, the big beak turned a little to one side so the face stays visible, standing on nothing with its feet resting on an invisible line at about 88 % of the image height, eyes wide open, clearly separated and fully visible, looking straight at the viewer, beak closed, calm content expression. No ground, no water, no nest, no props, no shadow. If a second image is attached, it shows the same creature as a grown-up adult: keep its species, colors, markings and eye color, but draw it much younger, at the growth stage described here, with clearly different body proportions than the adult. Creature: a Toco Toucan: glossy black body, a white throat and upper chest, a huge long slightly curved bright orange-yellow beak with a reddish line along the top ridge, a black base and a big black oval spot at the tip, bare orange skin around each eye with a narrow blue ring, dark brown eyes with a white shine, white feathers above the tail and bright red feathers under the tail, blue-grey feet. Growth stage 3 of 5 – chubby clumsy youngster, clearly still a baby: a round plump body, an oversized head about half of the body height, huge eyes, short legs, endearingly clumsy, black and white young plumage, a short dull yellow beak with no black spot yet, about half the adult beak length. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

#### 1784. `hnizdo-tukan-4.png` – Tukan obrovský – dospívající

Kam: Hnízdo – pták ze vzácného vejce (Tukan obrovský, fáze dospívající); tělo pro výrazy, křídla a animace, v hnízdě, v Sovím lese i ve vzpomínkách. Přiložit: `branding/sova-original.jpg` (vzor stylu) a hotového dospělého `hnizdo-tukan-5.png` (fáze 1–4 se dělají až po dospělém).

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl mascot ONLY as a style reference (line thickness, shading, cute cartoon proportions). Do NOT copy the mascot character and do NOT draw an owl: no monocle, no chain, no robe, no cap, no clothes, no accessories, no owl face – this is a cute real Toco Toucan (Ramphastos toco), drawn as a friendly cartoon bird. Pose (identical in every image of this set): sitting upright and facing the viewer, the wings folded at its sides, the tail hanging down behind it, both feet visible, the big beak turned a little to one side so the face stays visible, standing on nothing with its feet resting on an invisible line at about 88 % of the image height, eyes wide open, clearly separated and fully visible, looking straight at the viewer, beak closed, calm content expression. No ground, no water, no nest, no props, no shadow. If a second image is attached, it shows the same creature as a grown-up adult: keep its species, colors, markings and eye color, but draw it much younger, at the growth stage described here, with clearly different body proportions than the adult. Creature: a Toco Toucan: glossy black body, a white throat and upper chest, a huge long slightly curved bright orange-yellow beak with a reddish line along the top ridge, a black base and a big black oval spot at the tip, bare orange skin around each eye with a narrow blue ring, dark brown eyes with a white shine, white feathers above the tail and bright red feathers under the tail, blue-grey feet. Growth stage 4 of 5 – gangly teenager: taller and noticeably slimmer than a youngster, a bit awkward, long legs, almost the full adult look and markings, the head slightly larger than an adult's, a curious, slightly unsure look, almost adult plumage, the beak still a little shorter and duller than an adult's, with a small dark tip. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

#### Výrazy a křídla (Tukan obrovský)

Přiložit **jen** dané tělo. Prompty:

**`zavrene` – zavřené oči (spánek, mrknutí)** (soubor `<tělo>-zavrene.png`)

```text
Edit the attached creature image. Keep absolutely everything identical – the same creature, pose, size, position, body, colors, markings, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes peacefully closed, drawn as gentle downward-curved lines, the eyelids in the surrounding skin, scale, metal or feather color, a relaxed sleepy face. Do not move, resize, crop or redraw anything else, and keep the eye color of the attached image. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

**`stastne` – šťastné oči** (soubor `<tělo>-stastne.png`)

```text
Edit the attached creature image. Keep absolutely everything identical – the same creature, pose, size, position, body, colors, markings, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes happily squeezed shut as upward-curved arcs like ^ ^, a joyful smiling face. Do not move, resize, crop or redraw anything else, and keep the eye color of the attached image. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

**`smutne` – smutné oči** (soubor `<tělo>-smutne.png`)

```text
Edit the attached creature image. Keep absolutely everything identical – the same creature, pose, size, position, body, colors, markings, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes open but sad: the eyelids drooping halfway down towards the outer corners, the pupils looking slightly down, a small shine in the eyes, a sad face, no tears. Do not move, resize, crop or redraw anything else, and keep the eye color of the attached image. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

**`velke` – velké lesklé oči (hlad, překvapení)** (soubor `<tělo>-velke.png`)

```text
Edit the attached creature image. Keep absolutely everything identical – the same creature, pose, size, position, body, colors, markings, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes opened extra wide and round with large pupils and two big white sparkle highlights in each eye, an eager hopeful look. Do not move, resize, crop or redraw anything else, and keep the eye color of the attached image. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

**`kridla` – protřepání křídel (fáze 2–5)** (soubor `<tělo>-kridla.png`)

```text
Edit the attached creature image. Keep absolutely everything identical – the same creature, pose, size, position, head, face, eyes, beak or mouth, body, legs, feet, tail, colors, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the wings: both wings slightly lifted away from the body and spread a little outward, as in the middle of a quick happy shake. The wings stay attached at the same shoulders and keep their colors and markings; the thick dark outline and the thin cream sticker border follow the new wing outline. Do not move, resize, crop or redraw anything else: the head, face, eyes, chest, legs, feet and tail stay exactly in place, pixel for pixel. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

| č. | Soubor | Přiložit |
|---|---|---|
| 1785 | `hnizdo-tukan-1-zavrene.png` | `hnizdo-tukan-1.png` (Tukan obrovský – holátko) |
| 1786 | `hnizdo-tukan-1-stastne.png` | `hnizdo-tukan-1.png` (Tukan obrovský – holátko) |
| 1787 | `hnizdo-tukan-1-smutne.png` | `hnizdo-tukan-1.png` (Tukan obrovský – holátko) |
| 1788 | `hnizdo-tukan-1-velke.png` | `hnizdo-tukan-1.png` (Tukan obrovský – holátko) |
| 1789 | `hnizdo-tukan-2-zavrene.png` | `hnizdo-tukan-2.png` (Tukan obrovský – mládě) |
| 1790 | `hnizdo-tukan-2-stastne.png` | `hnizdo-tukan-2.png` (Tukan obrovský – mládě) |
| 1791 | `hnizdo-tukan-2-smutne.png` | `hnizdo-tukan-2.png` (Tukan obrovský – mládě) |
| 1792 | `hnizdo-tukan-2-velke.png` | `hnizdo-tukan-2.png` (Tukan obrovský – mládě) |
| 1793 | `hnizdo-tukan-3-zavrene.png` | `hnizdo-tukan-3.png` (Tukan obrovský – odrostlé mládě) |
| 1794 | `hnizdo-tukan-3-stastne.png` | `hnizdo-tukan-3.png` (Tukan obrovský – odrostlé mládě) |
| 1795 | `hnizdo-tukan-3-smutne.png` | `hnizdo-tukan-3.png` (Tukan obrovský – odrostlé mládě) |
| 1796 | `hnizdo-tukan-3-velke.png` | `hnizdo-tukan-3.png` (Tukan obrovský – odrostlé mládě) |
| 1797 | `hnizdo-tukan-4-zavrene.png` | `hnizdo-tukan-4.png` (Tukan obrovský – dospívající) |
| 1798 | `hnizdo-tukan-4-stastne.png` | `hnizdo-tukan-4.png` (Tukan obrovský – dospívající) |
| 1799 | `hnizdo-tukan-4-smutne.png` | `hnizdo-tukan-4.png` (Tukan obrovský – dospívající) |
| 1800 | `hnizdo-tukan-4-velke.png` | `hnizdo-tukan-4.png` (Tukan obrovský – dospívající) |
| 1801 | `hnizdo-tukan-5-zavrene.png` | `hnizdo-tukan-5.png` (Tukan obrovský – dospělý) |
| 1802 | `hnizdo-tukan-5-stastne.png` | `hnizdo-tukan-5.png` (Tukan obrovský – dospělý) |
| 1803 | `hnizdo-tukan-5-smutne.png` | `hnizdo-tukan-5.png` (Tukan obrovský – dospělý) |
| 1804 | `hnizdo-tukan-5-velke.png` | `hnizdo-tukan-5.png` (Tukan obrovský – dospělý) |
| 1805 | `hnizdo-tukan-2-kridla.png` | `hnizdo-tukan-2.png` (Tukan obrovský – mládě) |
| 1806 | `hnizdo-tukan-3-kridla.png` | `hnizdo-tukan-3.png` (Tukan obrovský – odrostlé mládě) |
| 1807 | `hnizdo-tukan-4-kridla.png` | `hnizdo-tukan-4.png` (Tukan obrovský – dospívající) |
| 1808 | `hnizdo-tukan-5-kridla.png` | `hnizdo-tukan-5.png` (Tukan obrovský – dospělý) |

### Plameňák růžový (č. 1810–1838) – původní návrh pro ElevenLabs (nepoužitý, skutečné prompty na konci oddílu)

#### 1810. `hnizdo-plamenak-5.png` – Plameňák růžový – dospělý

Kam: Hnízdo – pták ze vzácného vejce (Plameňák růžový, fáze dospělý); tělo pro výrazy, křídla a animace, v hnízdě, v Sovím lese i ve vzpomínkách. Přiložit: `branding/sova-original.jpg` (vzor stylu).

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl mascot ONLY as a style reference (line thickness, shading, cute cartoon proportions). Do NOT copy the mascot character and do NOT draw an owl: no monocle, no chain, no robe, no cap, no clothes, no accessories, no owl face – this is a cute real Greater Flamingo (Phoenicopterus roseus), drawn as a friendly cartoon bird. Pose (identical in every image of this set): standing upright and facing the viewer, the wings folded at its sides, the long neck in a soft S-curve, both long legs and both webbed feet visible, standing on nothing with its feet resting on an invisible line at about 88 % of the image height, eyes wide open, clearly separated and fully visible, looking straight at the viewer, beak closed, calm content expression. No ground, no water, no nest, no props, no shadow. If a second image is attached, it is the same individual creature one growth stage younger: keep the same species, colors, markings and eye color so it is clearly the same creature growing up. Creature: a Greater Flamingo: soft pale pink-white plumage, a long slender neck, bright coral-red patches on the folded wings with a few black flight feathers showing at the wing edge, a thick bent pale pink beak with a black tip, pale yellow eyes with black pupils, long pink legs with pink webbed feet. Growth stage 5 of 5 – adult: the full adult look with accurate features, proud calm posture, eyes slightly larger than in reality for a friendly cartoon look. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

#### 1811. `hnizdo-plamenak-1.png` – Plameňák růžový – holátko

Kam: Hnízdo – pták ze vzácného vejce (Plameňák růžový, fáze holátko); tělo pro výrazy, křídla a animace, v hnízdě, v Sovím lese i ve vzpomínkách. Přiložit: `branding/sova-original.jpg` (vzor stylu) a hotového dospělého `hnizdo-plamenak-5.png` (fáze 1–4 se dělají až po dospělém).

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl mascot ONLY as a style reference (line thickness, shading, cute cartoon proportions). Do NOT copy the mascot character and do NOT draw an owl: no monocle, no chain, no robe, no cap, no clothes, no accessories, no owl face – this is a cute real Greater Flamingo (Phoenicopterus roseus), drawn as a friendly cartoon bird. Pose (identical in every image of this set): standing upright and facing the viewer, the wings folded at its sides, the long neck in a soft S-curve, both long legs and both webbed feet visible, standing on nothing with its feet resting on an invisible line at about 88 % of the image height, eyes wide open, clearly separated and fully visible, looking straight at the viewer, beak closed, calm content expression. No ground, no water, no nest, no props, no shadow. If a second image is attached, it shows the same creature as a grown-up adult: keep its species, colors, markings and eye color, but draw it much younger, at the growth stage described here, with clearly different body proportions than the adult. Creature: a Greater Flamingo: soft pale pink-white plumage, a long slender neck, bright coral-red patches on the folded wings with a few black flight feathers showing at the wing edge, a thick bent pale pink beak with a black tip, pale yellow eyes with black pupils, long pink legs with pink webbed feet. Growth stage 1 of 5 – newly hatched baby: a tiny round chubby body, a very oversized head and huge round eyes in the species' eye color, fluffy pale grey-white down, a short straight pinkish beak (not bent yet), short thick pink legs. Anatomy (very important): a bird has only two wings and two legs. The only limbs are two tiny stubby wing buds pressed flat against the sides of the body and two tiny bird feet at the bottom. No arms, no hands, no paws, no fingers, no front legs, nothing folded on the chest or belly. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

#### 1812. `hnizdo-plamenak-2.png` – Plameňák růžový – mládě

Kam: Hnízdo – pták ze vzácného vejce (Plameňák růžový, fáze mládě); tělo pro výrazy, křídla a animace, v hnízdě, v Sovím lese i ve vzpomínkách. Přiložit: `branding/sova-original.jpg` (vzor stylu) a hotového dospělého `hnizdo-plamenak-5.png` (fáze 1–4 se dělají až po dospělém).

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl mascot ONLY as a style reference (line thickness, shading, cute cartoon proportions). Do NOT copy the mascot character and do NOT draw an owl: no monocle, no chain, no robe, no cap, no clothes, no accessories, no owl face – this is a cute real Greater Flamingo (Phoenicopterus roseus), drawn as a friendly cartoon bird. Pose (identical in every image of this set): standing upright and facing the viewer, the wings folded at its sides, the long neck in a soft S-curve, both long legs and both webbed feet visible, standing on nothing with its feet resting on an invisible line at about 88 % of the image height, eyes wide open, clearly separated and fully visible, looking straight at the viewer, beak closed, calm content expression. No ground, no water, no nest, no props, no shadow. If a second image is attached, it shows the same creature as a grown-up adult: keep its species, colors, markings and eye color, but draw it much younger, at the growth stage described here, with clearly different body proportions than the adult. Creature: a Greater Flamingo: soft pale pink-white plumage, a long slender neck, bright coral-red patches on the folded wings with a few black flight feathers showing at the wing edge, a thick bent pale pink beak with a black tip, pale yellow eyes with black pupils, long pink legs with pink webbed feet. Growth stage 2 of 5 – small baby: a round chubby body, a big head and big eyes in the species' eye color, still very young but clearly a little older than a newly hatched baby (a slightly longer body, limbs and tail), fluffy plain grey down all over, a short straight dark beak just starting to bend, short thick dark grey legs. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

#### 1813. `hnizdo-plamenak-3.png` – Plameňák růžový – odrostlé mládě

Kam: Hnízdo – pták ze vzácného vejce (Plameňák růžový, fáze odrostlé mládě); tělo pro výrazy, křídla a animace, v hnízdě, v Sovím lese i ve vzpomínkách. Přiložit: `branding/sova-original.jpg` (vzor stylu) a hotového dospělého `hnizdo-plamenak-5.png` (fáze 1–4 se dělají až po dospělém).

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl mascot ONLY as a style reference (line thickness, shading, cute cartoon proportions). Do NOT copy the mascot character and do NOT draw an owl: no monocle, no chain, no robe, no cap, no clothes, no accessories, no owl face – this is a cute real Greater Flamingo (Phoenicopterus roseus), drawn as a friendly cartoon bird. Pose (identical in every image of this set): standing upright and facing the viewer, the wings folded at its sides, the long neck in a soft S-curve, both long legs and both webbed feet visible, standing on nothing with its feet resting on an invisible line at about 88 % of the image height, eyes wide open, clearly separated and fully visible, looking straight at the viewer, beak closed, calm content expression. No ground, no water, no nest, no props, no shadow. If a second image is attached, it shows the same creature as a grown-up adult: keep its species, colors, markings and eye color, but draw it much younger, at the growth stage described here, with clearly different body proportions than the adult. Creature: a Greater Flamingo: soft pale pink-white plumage, a long slender neck, bright coral-red patches on the folded wings with a few black flight feathers showing at the wing edge, a thick bent pale pink beak with a black tip, pale yellow eyes with black pupils, long pink legs with pink webbed feet. Growth stage 3 of 5 – chubby clumsy youngster, clearly still a baby: a round plump body, an oversized head about half of the body height, huge eyes, short legs, endearingly clumsy, grey-brown young plumage with no pink at all, a dark grey beak with a slight bend, dark grey legs. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

#### 1814. `hnizdo-plamenak-4.png` – Plameňák růžový – dospívající

Kam: Hnízdo – pták ze vzácného vejce (Plameňák růžový, fáze dospívající); tělo pro výrazy, křídla a animace, v hnízdě, v Sovím lese i ve vzpomínkách. Přiložit: `branding/sova-original.jpg` (vzor stylu) a hotového dospělého `hnizdo-plamenak-5.png` (fáze 1–4 se dělají až po dospělém).

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl mascot ONLY as a style reference (line thickness, shading, cute cartoon proportions). Do NOT copy the mascot character and do NOT draw an owl: no monocle, no chain, no robe, no cap, no clothes, no accessories, no owl face – this is a cute real Greater Flamingo (Phoenicopterus roseus), drawn as a friendly cartoon bird. Pose (identical in every image of this set): standing upright and facing the viewer, the wings folded at its sides, the long neck in a soft S-curve, both long legs and both webbed feet visible, standing on nothing with its feet resting on an invisible line at about 88 % of the image height, eyes wide open, clearly separated and fully visible, looking straight at the viewer, beak closed, calm content expression. No ground, no water, no nest, no props, no shadow. If a second image is attached, it shows the same creature as a grown-up adult: keep its species, colors, markings and eye color, but draw it much younger, at the growth stage described here, with clearly different body proportions than the adult. Creature: a Greater Flamingo: soft pale pink-white plumage, a long slender neck, bright coral-red patches on the folded wings with a few black flight feathers showing at the wing edge, a thick bent pale pink beak with a black tip, pale yellow eyes with black pupils, long pink legs with pink webbed feet. Growth stage 4 of 5 – gangly teenager: taller and noticeably slimmer than a youngster, a bit awkward, long legs, almost the full adult look and markings, the head slightly larger than an adult's, a curious, slightly unsure look, grey-brown and greyish-white young plumage with only a faint pink tint, a grey beak with a dark tip, long dark grey legs. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

#### Výrazy a křídla (Plameňák růžový)

Přiložit **jen** dané tělo. Prompty:

**`zavrene` – zavřené oči (spánek, mrknutí)** (soubor `<tělo>-zavrene.png`)

```text
Edit the attached creature image. Keep absolutely everything identical – the same creature, pose, size, position, body, colors, markings, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes peacefully closed, drawn as gentle downward-curved lines, the eyelids in the surrounding skin, scale, metal or feather color, a relaxed sleepy face. Do not move, resize, crop or redraw anything else, and keep the eye color of the attached image. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

**`stastne` – šťastné oči** (soubor `<tělo>-stastne.png`)

```text
Edit the attached creature image. Keep absolutely everything identical – the same creature, pose, size, position, body, colors, markings, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes happily squeezed shut as upward-curved arcs like ^ ^, a joyful smiling face. Do not move, resize, crop or redraw anything else, and keep the eye color of the attached image. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

**`smutne` – smutné oči** (soubor `<tělo>-smutne.png`)

```text
Edit the attached creature image. Keep absolutely everything identical – the same creature, pose, size, position, body, colors, markings, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes open but sad: the eyelids drooping halfway down towards the outer corners, the pupils looking slightly down, a small shine in the eyes, a sad face, no tears. Do not move, resize, crop or redraw anything else, and keep the eye color of the attached image. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

**`velke` – velké lesklé oči (hlad, překvapení)** (soubor `<tělo>-velke.png`)

```text
Edit the attached creature image. Keep absolutely everything identical – the same creature, pose, size, position, body, colors, markings, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes opened extra wide and round with large pupils and two big white sparkle highlights in each eye, an eager hopeful look. Do not move, resize, crop or redraw anything else, and keep the eye color of the attached image. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

**`kridla` – protřepání křídel (fáze 2–5)** (soubor `<tělo>-kridla.png`)

```text
Edit the attached creature image. Keep absolutely everything identical – the same creature, pose, size, position, head, face, eyes, beak or mouth, body, legs, feet, tail, colors, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the wings: both wings slightly lifted away from the body and spread a little outward, as in the middle of a quick happy shake. The wings stay attached at the same shoulders and keep their colors and markings; the thick dark outline and the thin cream sticker border follow the new wing outline. Do not move, resize, crop or redraw anything else: the head, face, eyes, chest, legs, feet and tail stay exactly in place, pixel for pixel. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

| č. | Soubor | Přiložit |
|---|---|---|
| 1815 | `hnizdo-plamenak-1-zavrene.png` | `hnizdo-plamenak-1.png` (Plameňák růžový – holátko) |
| 1816 | `hnizdo-plamenak-1-stastne.png` | `hnizdo-plamenak-1.png` (Plameňák růžový – holátko) |
| 1817 | `hnizdo-plamenak-1-smutne.png` | `hnizdo-plamenak-1.png` (Plameňák růžový – holátko) |
| 1818 | `hnizdo-plamenak-1-velke.png` | `hnizdo-plamenak-1.png` (Plameňák růžový – holátko) |
| 1819 | `hnizdo-plamenak-2-zavrene.png` | `hnizdo-plamenak-2.png` (Plameňák růžový – mládě) |
| 1820 | `hnizdo-plamenak-2-stastne.png` | `hnizdo-plamenak-2.png` (Plameňák růžový – mládě) |
| 1821 | `hnizdo-plamenak-2-smutne.png` | `hnizdo-plamenak-2.png` (Plameňák růžový – mládě) |
| 1822 | `hnizdo-plamenak-2-velke.png` | `hnizdo-plamenak-2.png` (Plameňák růžový – mládě) |
| 1823 | `hnizdo-plamenak-3-zavrene.png` | `hnizdo-plamenak-3.png` (Plameňák růžový – odrostlé mládě) |
| 1824 | `hnizdo-plamenak-3-stastne.png` | `hnizdo-plamenak-3.png` (Plameňák růžový – odrostlé mládě) |
| 1825 | `hnizdo-plamenak-3-smutne.png` | `hnizdo-plamenak-3.png` (Plameňák růžový – odrostlé mládě) |
| 1826 | `hnizdo-plamenak-3-velke.png` | `hnizdo-plamenak-3.png` (Plameňák růžový – odrostlé mládě) |
| 1827 | `hnizdo-plamenak-4-zavrene.png` | `hnizdo-plamenak-4.png` (Plameňák růžový – dospívající) |
| 1828 | `hnizdo-plamenak-4-stastne.png` | `hnizdo-plamenak-4.png` (Plameňák růžový – dospívající) |
| 1829 | `hnizdo-plamenak-4-smutne.png` | `hnizdo-plamenak-4.png` (Plameňák růžový – dospívající) |
| 1830 | `hnizdo-plamenak-4-velke.png` | `hnizdo-plamenak-4.png` (Plameňák růžový – dospívající) |
| 1831 | `hnizdo-plamenak-5-zavrene.png` | `hnizdo-plamenak-5.png` (Plameňák růžový – dospělý) |
| 1832 | `hnizdo-plamenak-5-stastne.png` | `hnizdo-plamenak-5.png` (Plameňák růžový – dospělý) |
| 1833 | `hnizdo-plamenak-5-smutne.png` | `hnizdo-plamenak-5.png` (Plameňák růžový – dospělý) |
| 1834 | `hnizdo-plamenak-5-velke.png` | `hnizdo-plamenak-5.png` (Plameňák růžový – dospělý) |
| 1835 | `hnizdo-plamenak-2-kridla.png` | `hnizdo-plamenak-2.png` (Plameňák růžový – mládě) |
| 1836 | `hnizdo-plamenak-3-kridla.png` | `hnizdo-plamenak-3.png` (Plameňák růžový – odrostlé mládě) |
| 1837 | `hnizdo-plamenak-4-kridla.png` | `hnizdo-plamenak-4.png` (Plameňák růžový – dospívající) |
| 1838 | `hnizdo-plamenak-5-kridla.png` | `hnizdo-plamenak-5.png` (Plameňák růžový – dospělý) |

### Tukan a plameňák v Gemini (20. 12. 2026, č. 1780–1808 a 1810–1838)

ElevenLabs měl jen 71 kreditů, proto oba ptáci vznikli v Gemini (MCP Gemini-obrazky, model Nano Banana 2 Lite, 1K, 1 : 1). Čísla obrázků zůstala podle seznamu výš. Zároveň to byla **zkouška Gemini Batch u tvora** (přání uživatele 19. 12. 2026, CLAUDE.md oddíl Obrázky):

1. **Dospělí** (`hnizdo-tukan-5`, `hnizdo-plamenak-5`): `generate_image`, přiložený maskot `branding/sova-original.jpg` a hotový ledňáček `hnizdo-lednacek-5.png` jako vzor stylu (bez ledňáčka by chyběl pohled ze tří čtvrtin a krémový okraj samolepky). Tukan nejdřív jako zkušební obrázek, po kontrole i plameňák. Plameňák měl napoprvé drobné oko (výrazy by nebyly vidět), proto jedna úprava „oko asi třikrát větší“ s přiloženým prvním obrázkem.
2. **Fáze 1–4 obou ptáků** (8 obrázků): jedna dávka `submit_image_batch` (`tukan-plamenak-faze-1-4`) **jen podle textu**, bez předlohy (Batch přílohy nebere). Popis dospělého je v promptu slovy, aby fáze seděly k dospělému.
3. **Výrazy a křídla** (48 obrázků): `generate_image` jako úprava hotového těla, přiložené jen to tělo (raw URL z vývojové větve na GitHubu). Do Batch nejdou, protože potřebují předlohu.

**Výsledek zkoušky Batch: 8 z 8 použitelných.** Styl, obrys, okraj samolepky, pozadí i poloha nohou sedí s dospělými z `generate_image` a fáze na sebe navazují. Drobnosti, které zůstaly: holátko tukana sedí na patách (u tukanů skutečné, mají na patách mozolnaté polštářky), dospívajícímu tukanovi chybí modrý kroužek kolem oka. Ve výrazech: velké oči dospělého plameňáka vyšly jantarové místo bledě žlutých a mládě tukana (fáze 2) má u velkých očí slabé červenání, obojí ponecháno. Nic se negenerovalo dvakrát kromě oka dospělého plameňáka.

**Cena:** 51 × `generate_image` po asi 0,034 $ (2 dospělí, 1 úprava oka, 48 výrazů a křídel) = asi 1,73 $ a dávka 8 × asi 0,017 $ = asi 0,13 $, celkem **asi 1,87 $** za 58 obrázků. Kdyby fáze 1–4 šly přes `generate_image`, stály by 0,27 $ místo 0,13 $.

Uložení: pomocný skript v pracovní složce (mimo repozitář) stáhl JPEG z Gemini, ověřil 1024 × 1024 a uložil PNG do `branding/hnizdo/` (Pillow, optimize). Pak `python3 scripts/hnizdo-art.py hnizdo-tukan-1 … hnizdo-plamenak-5` a `python3 scripts/hnizdo-barvy.py tukan plamenak`.

#### Dospělý tukan (1780), `generate_image`, přiloženo `branding/sova-original.jpg` a `branding/hnizdo/hnizdo-lednacek-5.png`

```text
Cartoon sticker illustration in exactly the same art style as the attached images: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. The first attached image (an owl mascot) and the second attached image (a kingfisher from the same sticker set) are ONLY style references: match their line thickness, shading, sticker border and cute cartoon proportions. Do NOT copy either character: do NOT draw an owl or a kingfisher, no monocle, no chain, no robe, no cap, no clothes, no accessories – this is a cute real Toco Toucan (Ramphastos toco), drawn as a friendly cartoon bird. Pose (identical in every image of this set): sitting upright and facing the viewer, the wings folded at its sides, the tail hanging down behind it, both feet visible, the big beak turned a little to one side so the face stays visible, standing on nothing with its feet resting on an invisible line at about 88 % of the image height, eyes wide open, clearly separated and fully visible, looking straight at the viewer, beak closed, calm content expression. No ground, no water, no nest, no props, no shadow. Creature: a Toco Toucan: glossy black body, a white throat and upper chest, a huge long slightly curved bright orange-yellow beak with a reddish line along the top ridge, a black base and a big black oval spot at the tip, bare orange skin around each eye with a narrow blue ring, dark brown eyes with a white shine, white feathers above the tail and bright red feathers under the tail, blue-grey feet. Growth stage 5 of 5 – adult: the full adult look with accurate features, proud calm posture, eyes slightly larger than in reality for a friendly cartoon look. Square image, aspect ratio 1:1.
```

#### Dospělý plameňák (1810), totéž přiloženo

```text
Cartoon sticker illustration in exactly the same art style as the attached images: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. The first attached image (an owl mascot) and the second attached image (a kingfisher from the same sticker set) are ONLY style references: match their line thickness, shading, sticker border and cute cartoon proportions, and the three-quarter view of the kingfisher with the beak pointing to the right. Do NOT copy either character: do NOT draw an owl or a kingfisher, no monocle, no chain, no robe, no cap, no clothes, no accessories – this is a cute real Greater Flamingo (Phoenicopterus roseus), drawn as a friendly cartoon bird. Pose (identical in every image of this set): standing upright in three-quarter view, the body and face turned towards the viewer and the beak pointing to the right, the wings folded at its sides, the neck in a gentle S-curve so the head sits above the body, both legs and both feet visible, standing on nothing with its feet resting on an invisible line at about 88 % of the image height, the eye wide open, clearly visible, looking at the viewer, beak closed, calm content expression. No ground, no water, no nest, no props, no shadow. Creature: a Greater Flamingo: soft pale pink-white plumage, a long slender neck, bright coral-red patches on the folded wings with a few black flight feathers showing at the wing edge, a thick bent pale pink beak with a black tip, pale yellow eyes with black pupils, long pink legs with pink webbed feet. Growth stage 5 of 5 – adult: the full adult look with accurate features, proud calm posture, eyes slightly larger than in reality for a friendly cartoon look. Square image, aspect ratio 1:1.
```

Úprava oka plameňáka (přiložen první obrázek dospělého):

```text
Edit the attached flamingo sticker image. Keep absolutely everything identical – the same flamingo, pose, size, position, body, neck, beak, legs, feet, colors, markings, outline, cream sticker border and plain dark grey background #2d3034 – and change ONLY the eye: make the visible eye about three times bigger, a large round friendly cartoon eye like in cute sticker birds: a pale yellow iris with a big round black pupil and one white shine highlight, clearly outlined, eye wide open, looking at the viewer, calm content expression. Do not move, resize, crop or redraw anything else. No text, no letters, no watermark. Square image, aspect ratio 1:1, the same framing as the attached image.
```

#### Fáze 1–4 (1781–1784 a 1811–1814), Gemini Batch jen podle textu

Každý prompt = společný začátek druhu + „This image shows a young bird: “ + popis fáze + „ Square image, aspect ratio 1:1.“

Začátek pro tukana:

```text
Cartoon sticker illustration for a children's game: thick dark maroon outline, flat bold colors with simple cel shading, cute cartoon proportions with a big friendly round eye, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. No clothes, no accessories. Pose: a cute Toco Toucan (Ramphastos toco) sitting upright in three-quarter view, the body turned towards the viewer and the head turned so the beak points to the right, one big round eye clearly visible, the wings folded at its sides, the tail hanging down behind it, both feet visible, standing on nothing with its feet resting on an invisible line at about 88 % of the image height, beak closed, calm content expression. No ground, no branch, no nest, no props, no shadow. The adult of this species has a glossy black body, a white throat and upper chest, a huge long curved bright orange-yellow beak with a reddish top ridge, a black base and a big black oval spot at the tip, bare orange skin around the eye with a narrow blue ring, a dark brown eye with a white shine, red feathers under the tail and blue-grey feet.
```

Začátek pro plameňáka:

```text
Cartoon sticker illustration for a children's game: thick dark maroon outline, flat bold colors with simple cel shading, cute cartoon proportions with a big friendly round eye, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. No clothes, no accessories. Pose: a cute Greater Flamingo (Phoenicopterus roseus) standing upright in three-quarter view, the body turned towards the viewer and the head turned so the beak points to the right, one big round eye clearly visible, the wings folded at its sides, both legs and both feet visible, standing on nothing with its feet resting on an invisible line at about 88 % of the image height, beak closed, calm content expression. No ground, no water, no nest, no props, no shadow. The adult of this species is soft pale pink-white with coral-red wing patches, a long S-curved neck, a bent pale pink beak with a black tip, a big round pale yellow eye with a black pupil and long pink legs.
```

| Obrázek | Popis fáze |
| --- | --- |
| `hnizdo-tukan-1.png` | Growth stage 1 of 5 – newly hatched baby: a tiny round chubby body, a very oversized head and a huge round dark brown eye, naked pink skin with only a few grey down tufts, a short stubby pale beak, the lower half a little longer than the upper half, thick heel pads. Anatomy (very important): a bird has only two wings and two legs. The only limbs are two tiny stubby wing buds pressed flat against the sides of the body and two tiny bird feet at the bottom. No arms, no hands, no paws, no fingers, no front legs, nothing folded on the chest or belly. |
| `hnizdo-tukan-2.png` | Growth stage 2 of 5 – small baby: a round chubby body, a big head and a big dark brown eye, still very young but clearly a little older than a newly hatched baby (a slightly longer body, legs and tail), the first black feathers growing in over pink skin, a pale throat patch, a short pale yellowish beak much smaller than an adult's. |
| `hnizdo-tukan-3.png` | Growth stage 3 of 5 – chubby clumsy youngster, clearly still a baby: a round plump body, an oversized head about half of the body height, a huge dark brown eye, short legs, endearingly clumsy, black young plumage with a white throat, a short dull yellow beak with no black spot yet, about half the adult beak length. |
| `hnizdo-tukan-4.png` | Growth stage 4 of 5 – gangly teenager: taller and noticeably slimmer than a youngster, a bit awkward, almost the full adult look and markings, the head slightly larger than an adult's, a curious, slightly unsure look, almost adult plumage, the orange-yellow beak still a little shorter and duller than an adult's, with a small dark tip. |
| `hnizdo-plamenak-1.png` | Growth stage 1 of 5 – newly hatched baby: a tiny round chubby body, a very oversized head and a huge round dark eye, fluffy pale grey-white down, a short straight pinkish beak (not bent yet), short thick pink legs. Anatomy (very important): a bird has only two wings and two legs. The only limbs are two tiny stubby wing buds pressed flat against the sides of the body and two tiny bird feet at the bottom. No arms, no hands, no paws, no fingers, no front legs, nothing folded on the chest or belly. |
| `hnizdo-plamenak-2.png` | Growth stage 2 of 5 – small baby: a round chubby body, a big head and a big dark eye, still very young but clearly a little older than a newly hatched baby (a slightly longer body and legs), fluffy plain grey down all over, a short straight dark beak just starting to bend, short thick dark grey legs. |
| `hnizdo-plamenak-3.png` | Growth stage 3 of 5 – chubby clumsy youngster, clearly still a baby: a round plump body, an oversized head, a short neck, a huge eye, short legs, endearingly clumsy, grey-brown young plumage with no pink at all, a dark grey beak with a slight bend, dark grey legs. |
| `hnizdo-plamenak-4.png` | Growth stage 4 of 5 – gangly teenager: taller and noticeably slimmer than a youngster, a bit awkward, a longer neck, long legs, almost the adult shape, the head slightly larger than an adult's, a big pale yellowish eye, a curious, slightly unsure look, grey-brown and greyish-white young plumage with only a faint pink tint, a grey bent beak with a dark tip, long dark grey legs. |

#### Výrazy a křídla (1785–1808 a 1815–1838), `generate_image`, přiložené jen tělo dané fáze

Vzor na dospělém tukanovi. U ostatních těl se mění jen označení tvora za „the same“ (tukan: `toucan`, `baby bird`, `young bird`, `young toucan`, plameňák: `flamingo`, `baby flamingo chick`, `young flamingo chick`, `young flamingo`) a barva víčka u zavřených očí (`surrounding orange skin color`, `surrounding skin or feather color`, `surrounding pale pink feather color`, `surrounding down feather color`, `surrounding grey feather color`, `surrounding grey-brown feather color`). U velkých očí od fáze 3 tukana a u všech fází plameňáka je navíc „no blush“ (fáze 2 tukana bez toho vyšla s červenáním). Křídla jen u fází 2–5, u plameňáka se v seznamu, co zůstane, jmenuje i `neck`.

Zavřené oči (`-zavrene`):

```text
Edit the attached creature image. Keep absolutely everything identical – the same toucan, pose, size, position, body, beak, colors, markings, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eye (only one eye is visible): the eye peacefully closed, drawn as a gentle downward-curved line, the eyelid in the surrounding orange skin color, a relaxed sleepy face. Do not add a second eye. Do not move, resize, crop or redraw anything else. No text, no letters, no watermark. Square image, aspect ratio 1:1, the same framing as the attached image.
```

Šťastné oči (`-stastne`):

```text
Edit the attached creature image. Keep absolutely everything identical – the same toucan, pose, size, position, body, beak, colors, markings, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eye (only one eye is visible): the eye happily squeezed shut as an upward-curved arc like ^, a joyful smiling face. Do not add a second eye. Do not move, resize, crop or redraw anything else. No text, no letters, no watermark. Square image, aspect ratio 1:1, the same framing as the attached image.
```

Smutné oči (`-smutne`):

```text
Edit the attached creature image. Keep absolutely everything identical – the same toucan, pose, size, position, body, beak, colors, markings, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eye (only one eye is visible): the eye open but sad: the eyelid drooping halfway down towards the outer corner, the pupil looking slightly down, a small shine in the eye, a sad face, no tears. Do not add a second eye. Do not move, resize, crop or redraw anything else, and keep the eye color of the attached image. No text, no letters, no watermark. Square image, aspect ratio 1:1, the same framing as the attached image.
```

Velké oči (`-velke`):

```text
Edit the attached creature image. Keep absolutely everything identical – the same toucan, pose, size, position, body, beak, colors, markings, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eye (only one eye is visible): the eye opened extra wide and round with a large pupil and two big white sparkle highlights, an eager hopeful look. Do not add a second eye. Do not move, resize, crop or redraw anything else, and keep the eye color of the attached image. No text, no letters, no watermark. Square image, aspect ratio 1:1, the same framing as the attached image.
```

Křídla (`-kridla`):

```text
Edit the attached creature image. Keep absolutely everything identical – the same toucan, pose, size, position, head, face, eye, beak, body, legs, feet, tail, colors, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the wings: both wings slightly lifted away from the body and spread a little outward, as in the middle of a quick happy shake. The wings stay attached at the same shoulders and keep their colors and markings; the thick dark outline and the thin cream sticker border follow the new wing outline. Do not move, resize, crop or redraw anything else: the head, face, eye, beak, chest, legs, feet and tail stay exactly in place, pixel for pixel. No text, no letters, no watermark. Square image, aspect ratio 1:1, the same framing as the attached image.
```


#### Opravy po hlášení hráče (20. 12. 2026)

- **Oči tukana ve fázích 1–4:** zavřená oka měla kolem sebe kotouček a ve fázi 3 se oko neotevřelo. Opravené `-zavrene` vznikly přes `generate_image` z obrázku `-stastne` daného tvora: „the upward arc ^ becomes a gentle downward-curved line like a peacefully sleeping closed eye, drawn directly on the … feathers with nothing around it, no circle, no disc, no socket“. Stejný postup se od té doby používá u všech nových ptáků.
- **Dospělý tukan v pohádkových barvách:** přebarvení černého peří (`scripts/hnizdo-barvy.py`, pravidlo `tukan` s `main` a `rim`) už nezasahuje do obrysu, takže dospělý v barvách nevypadá rozmazaně.
- **Bílé skvrny kolem holátek tukana a plameňáka:** maska scény teď krémové mezery vyplňuje stejně u těla i u křídel (`wing_frame` v `scripts/hnizdo-art.py` používá `SCENE_CREAM_FLOOD` jako `save_scene`), znovu sestavené `-kridla-scena.webp` fází 2–5.
