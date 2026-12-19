## 72. Hnízdo – krtník: zkouška Gemini Nano Banana 2 Lite (návrhy, 19. 12. 2026)

**Stav: zkouška; celý krtník je hotový a zapojený v oddílu 73 (19. 12. 2026), návrhy `krtnik-2`, `krtnik-3` a `krtnik-5-zavrene` šly do hry, `krtnik-1` a `krtnik-1-stastne` ne (fáze 1 je nová).** Správce přidal 19. 12. 2026 druhý zdroj obrázků, plugin **Gemini-obrazky** (Google Gemini API, platí se
z kreditů správce v dolarech). Primárně se má používat model **Nano Banana 2 Lite** (`gemini-3.1-flash-lite-image`) v rozlišení **1K**,
aby se šetřilo. První zkouška: nový tvor **krtník** (podle Vianovy Červené trávy, ve francouzském originálu ouapiti: zelený, s kulatými bodlinami). Předlohu dospělého
dodal správce (`branding/navrhy-gemini/krtnik-5-predloha.jpg`, zmenšená na 1024 px). Úkol: na pár obrázcích ověřit, že s tímto modelem
jde udělat celého nového tvora (fáze 1–5, výrazy) a že zůstane stejný.

Všech 5 obrázků je v `branding/navrhy-gemini/` (JPEG 1024 × 1024, mimo `branding/hnizdo/`, takže je skript ani testy nevidí). Každý vznikl
jednou, nic se neopakovalo. Přílohy musí být veřejná adresa: maskot `branding/sova-original.jpg` a předloha jdou z větve
`ccr-1065f6ff-x6y4mz` přes `raw.githubusercontent.com`, úpravy vlastního výsledku přes adresu, kterou vrátil nástroj (platí jen chvíli).

**Cena:** nástroj ji nevypisuje, jen tokeny. Podle ceníku Googlu (výstup 30 $ za milion tokenů, vstup 0,25 $ za milion) stojí obrázek 1K
(1 120 obrazových tokenů) asi **0,034 $**; s dalšími asi 250–400 výstupními tokeny, které model vrací navíc, nejvýš asi 0,044 $. Za všech 5:
vstup 10 991 tokenů, výstup 7 240 tokenů, tedy asi **0,17–0,22 $**. Pro srovnání Nano Banana 2 (`flash`) v 1K asi 0,067 $.

| Soubor | Co | Přílohy | Tokeny vstup / výstup |
|---|---|---|---|
| `krtnik-1.jpg` | fáze 1 mláďátko | maskot, předloha | 2 784 / 1 468 |
| `krtnik-3.jpg` | fáze 3 odrostlé mládě | maskot, předloha | 2 822 / 1 498 |
| `krtnik-5-zavrene.jpg` | výraz zavřené oči (úprava předlohy) | předloha | 1 272 / 1 383 |
| `krtnik-1-stastne.jpg` | výraz šťastné oči (úprava fáze 1) | `krtnik-1.jpg` | 1 259 / 1 371 |
| `krtnik-2.jpg` | fáze 2 mládě | maskot, předloha | 2 854 / 1 520 |

**Výsledek:**
- Styl (obrys, krémový okraj, pozadí #2d3034), barvy, hnědé oči, čumáček a bodliny s kuličkami drží ve všech obrázcích.
- Fáze 1 je natočená trochu bokem a má malý ocásek, i když prompt říkal „no tail“. Fáze 3 vyšla skoro jako dospělý (málo dětské
  proporce). Fáze 2 s větou „Important: clearly a baby and not the adult … faces the viewer straight on and is symmetric, no tail“ je
  souměrná a jasně mladší. **Do mladších fází proto patří tahle věta vždy** (u fáze 3 a 4 přiměřeně upravená).
- Výrazy jako úprava (prompty z oddílu 46 beze změny) mění opravdu jen oči: obrys tvora se proti předloze posunul nejvýš o 1 px a
  rozdíl mimo oči je jen pár set pixelů šumu JPEG. Vrstva s očima (`scripts/hnizdo-art.py`) tedy půjde.
- Závěr: celého tvora (vejce, 5 fází, 4 výrazy ke každé) jde s Nano Banana 2 Lite udělat. Plná sada krtníka by byla asi 30 obrázků
  za zhruba 1–1,30 $. Až na pokyn správce.

Postup jako v oddílech 46 a 56: fáze 1–4 = maskot + dospělý (šablona těla níže), výrazy = úprava hotového těla té fáze (přiložit jen
to tělo, prompty výrazů z oddílu 46).

### `krtnik-1.jpg` – fáze 1 mláďátko

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl mascot ONLY as a style reference (line thickness, shading, cute cartoon proportions). Do NOT copy the mascot character and do NOT draw an owl: no monocle, no chain, no robe, no cap, no clothes, no accessories, no owl face – this is a cute invented creature from a whimsical fairy tale called the Krtnik (an invented animal: not a mole, not a hedgehog, not a cactus, not a sea urchin, not a frog). Pose (identical in every image of this set): sitting upright on its short hind legs and facing the viewer, the small front paws resting on its round belly, both feet visible, standing on nothing with its feet resting on an invisible line at about 88 % of the image height, eyes wide open, clearly separated and fully visible, looking straight at the viewer, mouth closed (a small gentle smile line), calm content expression. No ground, no water, no nest, no props, no shadow. The second attached image shows the same creature as a grown-up adult: keep its species, colors, markings and eye color, but draw it much younger, at the growth stage described here, with clearly different body proportions than the adult. Creature: a small plump creature with a round, ball-shaped leaf-green body, the head merged with the body without a neck, short spikes radiating around the head, back and sides – every spike a short darker green stub ending in a perfectly round ball tip like a pinhead, a smooth pale mint-green face and belly without spikes, big round friendly dark brown eyes with a white shine, a tiny rounded snout with two small nostrils, no visible ears, short stubby legs with round toes, tiny front paws, no tail. Growth stage 1 of 5 – newly hatched baby: a tiny round chubby body, a very oversized head and huge round eyes in the species' eye color, tiny stubby limbs, only a few very short soft spikes with small round tips. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

### `krtnik-2.jpg` – fáze 2 mládě

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl mascot ONLY as a style reference (line thickness, shading, cute cartoon proportions). Do NOT copy the mascot character and do NOT draw an owl: no monocle, no chain, no robe, no cap, no clothes, no accessories, no owl face – this is a cute invented creature from a whimsical fairy tale called the Krtnik (an invented animal: not a mole, not a hedgehog, not a cactus, not a sea urchin, not a frog). Pose (identical in every image of this set): sitting upright on its short hind legs and facing the viewer, the small front paws resting on its round belly, both feet visible, standing on nothing with its feet resting on an invisible line at about 88 % of the image height, eyes wide open, clearly separated and fully visible, looking straight at the viewer, mouth closed (a small gentle smile line), calm content expression. No ground, no water, no nest, no props, no shadow. The second attached image shows the same creature as a grown-up adult: keep its species, colors, markings and eye color, but draw it much younger, at the growth stage described here, with clearly different body proportions than the adult. Creature: a small plump creature with a round, ball-shaped leaf-green body, the head merged with the body without a neck, short spikes radiating around the head, back and sides – every spike a short darker green stub ending in a perfectly round ball tip like a pinhead, a smooth pale mint-green face and belly without spikes, big round friendly dark brown eyes with a white shine, a tiny rounded snout with two small nostrils, no visible ears, short stubby legs with round toes, tiny front paws, no tail. Growth stage 2 of 5 – small baby: a round chubby body, a big head and big eyes in the species' eye color, still very young but clearly a little older than a newly hatched baby. Important: clearly a baby and not the adult: the head as big as the rest of the body, huge eyes filling a large part of the face, only about ten short soft spikes with round tips on the top of the head and the back, the body smaller and rounder than the adult's; the whole body faces the viewer straight on and is symmetric, no tail. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

### `krtnik-3.jpg` – fáze 3 odrostlé mládě

```text
Cartoon sticker illustration in exactly the same art style as the attached owl mascot image: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl mascot ONLY as a style reference (line thickness, shading, cute cartoon proportions). Do NOT copy the mascot character and do NOT draw an owl: no monocle, no chain, no robe, no cap, no clothes, no accessories, no owl face – this is a cute invented creature from a whimsical fairy tale called the Krtnik (an invented animal: not a mole, not a hedgehog, not a cactus, not a sea urchin, not a frog). Pose (identical in every image of this set): sitting upright on its short hind legs and facing the viewer, the small front paws resting on its round belly, both feet visible, standing on nothing with its feet resting on an invisible line at about 88 % of the image height, eyes wide open, clearly separated and fully visible, looking straight at the viewer, mouth closed (a small gentle smile line), calm content expression. No ground, no water, no nest, no props, no shadow. The second attached image shows the same creature as a grown-up adult: keep its species, colors, markings and eye color, but draw it much younger, at the growth stage described here, with clearly different body proportions than the adult. Creature: a small plump creature with a round, ball-shaped leaf-green body, the head merged with the body without a neck, short spikes radiating around the head, back and sides – every spike a short darker green stub ending in a perfectly round ball tip like a pinhead, a smooth pale mint-green face and belly without spikes, big round friendly dark brown eyes with a white shine, a tiny rounded snout with two small nostrils, no visible ears, short stubby legs with round toes, tiny front paws, no tail. Growth stage 3 of 5 – chubby clumsy youngster, clearly still a baby: a round plump body, an oversized head about half of the body height, huge eyes, short legs, endearingly clumsy, a ring of short spikes with round tips around the head and body, fewer and shorter than the adult's. Important: the whole body faces the viewer straight on and is symmetric, like the attached adult, no tail. Square image, aspect ratio 1:1, 1024 × 1024 px. --ar 1:1
```

### `krtnik-5-zavrene.jpg` a `krtnik-1-stastne.jpg` – výrazy

Prompty výrazů `zavrene` a `stastne` z oddílu 46 (docs/obrazky/46-super-vzacni-tvorove.md) beze změny, přiložené jen tělo.
