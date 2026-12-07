## 67. Hnízdo – podklady nových vaječných stylů karet (č. 2030–2047)

**Stav: 2044–2047 vygenerováno a zapojeno (6. 12. 2026), 2030–2043 čeká na vygenerování.** Hráč chtěl víc vaječných stylů (`docs/SOVICKA.md` oddíl 30, `nest-cards.js` `EGG_STYLE_TIER`): v každé vzácnosti Obyčejná až Legendární aspoň čtyři a nové pro Extrémně, Neuvěřitelně, Mega vzácnou a Luxusní. Všech 18 stylů 86–103 se kreslí kódem v `nest-card-eggs.js` (pozadí, hnízdo a ozdoby na plátně 1080 × 1512), takže hra je hotová i bez obrázků. Pak hráč chtěl, aby **Mega vzácná a Luxusní** měly malovaný podklad jako 41–45, proto se vygenerovaly č. 2044–2047; ostatní prompty zůstávají pro případné pozdější podklady.

Postup jako v oddílu 60 (Seedream 5.5, 3 : 4, 2K, jedna varianta, ořez na 5 : 7, 1080 × 1512, WebP q80 do `icons/karty/vejce-<id>.webp`, pod 350 kB, líné načítání mimo `sw.js`) a u Luxusních jako v oddílu 64 (klidná fotografie materiálu, žádné kreslené ornamenty). Po vygenerování se měří miska `nest: { x, y, rx, ry }` jako u stylů 41–45 a kreslené pozadí zůstává jako náhrada bez sítě.

**Výsledek 2044–2047:** flow **„Mudrlant – Mega vzácné karty“ `P1PxYHZGPzFWjGHGFlfd`** (stejný jako oddíl 60), uzly `2044 vejce-fenixi` … `2047 vejce-sametove`. `creative_generate_image` s `estimate_only` (vytvoří uzel) → `creative_update_node` (3 : 4, 2K, opaque) → `creative_run_flow_nodes` s `generations_count` 1, všechny čtyři najednou. Celkem **4 generace po 98 kreditech = 392 kreditů** (stav účtu před: 118 942 z 121 359), nic se neopakovalo ani neopravovalo: všechny mají prázdné hnízdo, žádné vejce, zvíře ani text. Před generováním se prompty upravily: u Fénixího hnízda křídla do stran a volný střed nad hnízdem, u Luxusních miska „seen from slightly above“, aby byl vidět otvor, a „no frame, no border“, protože vlasový rám kreslí plátno. Seedream zase posadil misky výš, než prompt chtěl (Luxusní miska klenotníka až ve 43 % výšky), takže se usazení řídí změřenou miskou. WebP 58–183 kB. V kódu: podklad se kreslí místo kresleného pozadí a kresleného hnízda, Luxusní přes něj dostanou vlasový rám (`overBg`), živé vrstvy (Mega glint, Luxusní lux) a jiskry ve statickém PNG zůstávají.

| č. | soubor | styl | vzácnost |
| --- | --- | --- | --- |
| 2030 | `icons/karty/vejce-lucni.webp` | 86 Hnízdo v rozkvetlé louce | Obyčejná |
| 2031 | `icons/karty/vejce-strecha.webp` | 87 Hnízdo pod střechou | Obyčejná |
| 2032 | `icons/karty/vejce-podzimni.webp` | 88 Podzimní hnízdo | Neobvyklá |
| 2033 | `icons/karty/vejce-kvetinac.webp` | 89 Hnízdo v květináči na okně | Neobvyklá |
| 2034 | `icons/karty/vejce-mapove.webp` | 90 Hnízdo v knihovně starých map | Vzácná |
| 2035 | `icons/karty/vejce-majak.webp` | 91 Hnízdo na majáku | Vzácná |
| 2036 | `icons/karty/vejce-hodinove.webp` | 92 Hodinové mosazné hnízdo | Epická |
| 2037 | `icons/karty/vejce-sopecne.webp` | 93 Sopečné hnízdo | Epická |
| 2038 | `icons/karty/vejce-krystalove.webp` | 94 Hnízdo v krystalové jeskyni | Legendární |
| 2039 | `icons/karty/vejce-rajske.webp` | 95 Hnízdo v rajské zahradě | Legendární |
| 2040 | `icons/karty/vejce-koralove.webp` | 96 Hnízdo v korálovém útesu | Extrémně vzácná |
| 2041 | `icons/karty/vejce-polarnizare.webp` | 97 Ledové hnízdo pod polární září | Extrémně vzácná |
| 2042 | `icons/karty/vejce-galakticke.webp` | 98 Galaktické hnízdo | Neuvěřitelně vzácná |
| 2043 | `icons/karty/vejce-mesicni.webp` | 99 Hnízdo v měsíčním kráteru | Neuvěřitelně vzácná |
| 2044 | `icons/karty/vejce-fenixi.webp` | 100 Fénixí hnízdo | Mega vzácná |
| 2045 | `icons/karty/vejce-duhove.webp` | 101 Hnízdo na duhovém mostě | Mega vzácná |
| 2046 | `icons/karty/vejce-klenotnicke.webp` | 102 Klenotnické hnízdo | Luxusní |
| 2047 | `icons/karty/vejce-sametove.webp` | 103 Sametové hnízdo | Luxusní |

Společný konec promptů 2030–2045 je stejný jako v oddílu 60 (v každém bloku níž je celý). Luxusní prompty 2046–2047 mají vlastní klidný konec podle oddílu 64.

### 2030. `vejce-lucni.webp` – styl 86 Hnízdo v rozkvetlé louce (Obyčejná)

Stav: čeká na vygenerování. 3 : 4, 2K.

```text
Vertical collectible card artwork: a soft round nest of dry grass hidden in a blooming summer meadow, tall green grass, red poppies, white daisies and blue cornflowers around it, bright blue sky with small white clouds and a warm sun. The frame is a garland of meadow flowers and grass blades, white daisies in the four corners. Lower part: calm soft green grass in gentle shade. Palette: fresh green, sky blue, poppy red, daisy white, warm yellow. Composition rules: an empty nest cup sits in the center of the image, its open hollow at about 55 % to 61 % of the image height and its rim about 40 % of the image width wide, completely empty inside – reserved for an egg that will be painted in later. The area above the nest, from about 18 % to 55 % of the height and 25 % to 75 % of the width, is kept open – only soft background there, no objects. The bottom 38 % of the image inside the frame is a calm, darker, low-detail area with soft even tones, suitable for text panels overlaid later. The frame runs along all four edges, about 7 % of the image width thick, with the richest ornaments in the four corners. Absolutely no eggs, no text, no letters, no numbers, no runes, no logos, no signature, no watermark, no animals, no birds, no insects, no people, no characters. Highly detailed luminous digital painting, premium fantasy collectible trading card frame and background, crisp sharp details, rich saturated colors, vertical portrait card.
```

### 2031. `vejce-strecha.webp` – styl 87 Hnízdo pod střechou (Obyčejná)

Stav: čeká na vygenerování. 3 : 4, 2K.

```text
Vertical collectible card artwork: a cosy nest of straw and twigs on a wooden beam under an old red tiled roof of a village attic, a small square window with a blue sky behind it, warm dusty sunlight. The frame is weathered wooden planks with old iron nails and red roof tiles in the top corners. Lower part: calm shadowed wooden floor. Palette: warm brown wood, terracotta red, straw gold, soft sky blue. Composition rules: an empty nest cup sits in the center of the image, its open hollow at about 55 % to 61 % of the image height and its rim about 40 % of the image width wide, completely empty inside – reserved for an egg that will be painted in later. The area above the nest, from about 18 % to 55 % of the height and 25 % to 75 % of the width, is kept open – only soft background there, no objects. The bottom 38 % of the image inside the frame is a calm, darker, low-detail area with soft even tones, suitable for text panels overlaid later. The frame runs along all four edges, about 7 % of the image width thick, with the richest ornaments in the four corners. Absolutely no eggs, no text, no letters, no numbers, no runes, no logos, no signature, no watermark, no animals, no birds, no insects, no people, no characters. Highly detailed luminous digital painting, premium fantasy collectible trading card frame and background, crisp sharp details, rich saturated colors, vertical portrait card.
```

### 2032. `vejce-podzimni.webp` – styl 88 Podzimní hnízdo (Neobvyklá)

Stav: čeká na vygenerování. 3 : 4, 2K.

```text
Vertical collectible card artwork: a nest of twigs and colourful fallen leaves on the forest floor in a golden autumn forest, slender tree trunks in warm mist, orange, red and yellow leaves falling slowly, a few red-capped mushrooms nearby. The frame is woven from autumn branches with maple and oak leaves, acorns and rowan berries, richest in the four corners. Lower part: calm soft carpet of leaves in warm shade. Palette: amber, rust orange, deep red, golden yellow, warm brown. Composition rules: an empty nest cup sits in the center of the image, its open hollow at about 55 % to 61 % of the image height and its rim about 40 % of the image width wide, completely empty inside – reserved for an egg that will be painted in later. The area above the nest, from about 18 % to 55 % of the height and 25 % to 75 % of the width, is kept open – only soft background there, no objects. The bottom 38 % of the image inside the frame is a calm, darker, low-detail area with soft even tones, suitable for text panels overlaid later. The frame runs along all four edges, about 7 % of the image width thick, with the richest ornaments in the four corners. Absolutely no eggs, no text, no letters, no numbers, no runes, no logos, no signature, no watermark, no animals, no birds, no insects, no people, no characters. Highly detailed luminous digital painting, premium fantasy collectible trading card frame and background, crisp sharp details, rich saturated colors, vertical portrait card.
```

### 2033. `vejce-kvetinac.webp` – styl 89 Hnízdo v květináči na okně (Neobvyklá)

Stav: čeká na vygenerování. 3 : 4, 2K.

```text
Vertical collectible card artwork: a small nest of moss and twigs inside a terracotta flower pot on a white windowsill, red geraniums in pots on both sides, a wide window with light white curtains and a view over sunset rooftops of a small town. The frame is a painted white wooden window frame with climbing ivy and small red flowers in the corners. Lower part: calm white windowsill in soft evening shade. Palette: warm peach sunset, terracotta, geranium red, white, soft green. Composition rules: an empty nest cup sits in the center of the image, its open hollow at about 55 % to 61 % of the image height and its rim about 40 % of the image width wide, completely empty inside – reserved for an egg that will be painted in later. The area above the nest, from about 18 % to 55 % of the height and 25 % to 75 % of the width, is kept open – only soft background there, no objects. The bottom 38 % of the image inside the frame is a calm, darker, low-detail area with soft even tones, suitable for text panels overlaid later. The frame runs along all four edges, about 7 % of the image width thick, with the richest ornaments in the four corners. Absolutely no eggs, no text, no letters, no numbers, no runes, no logos, no signature, no watermark, no animals, no birds, no insects, no people, no characters. Highly detailed luminous digital painting, premium fantasy collectible trading card frame and background, crisp sharp details, rich saturated colors, vertical portrait card.
```

### 2034. `vejce-mapove.webp` – styl 90 Hnízdo v knihovně starých map (Vzácná)

Stav: čeká na vygenerování. 3 : 4, 2K.

```text
Vertical collectible card artwork: a nest of rolled paper strips and twine lying on an old unrolled parchment map on a wooden desk in front of tall bookshelves full of old leather-bound books, a brass compass rose drawn on the map corner, warm candle light. The frame is dark carved wood with brass corner plates and small brass rivets. Lower part: calm dark wooden desk top in warm shade. Palette: parchment cream, leather red and green, dark walnut, brass gold. Composition rules: an empty nest cup sits in the center of the image, its open hollow at about 55 % to 61 % of the image height and its rim about 40 % of the image width wide, completely empty inside – reserved for an egg that will be painted in later. The area above the nest, from about 18 % to 55 % of the height and 25 % to 75 % of the width, is kept open – only soft background there, no objects. The bottom 38 % of the image inside the frame is a calm, darker, low-detail area with soft even tones, suitable for text panels overlaid later. The frame runs along all four edges, about 7 % of the image width thick, with the richest ornaments in the four corners. Absolutely no eggs, no text, no letters, no numbers, no runes, no logos, no signature, no watermark, no animals, no birds, no insects, no people, no characters. Highly detailed luminous digital painting, premium fantasy collectible trading card frame and background, crisp sharp details, rich saturated colors, vertical portrait card.
```

### 2035. `vejce-majak.webp` – styl 91 Hnízdo na majáku (Vzácná)

Stav: čeká na vygenerování. 3 : 4, 2K.

```text
Vertical collectible card artwork: a nest of driftwood twigs and sea grass on a rocky shore at night, a tall red and white striped lighthouse behind it sending a wide warm beam of light across a starry deep blue sky, calm sea with gentle waves and moonlight reflections. The frame is weathered white-painted wood with thin rope and small brass ship fittings in the corners. Lower part: calm dark blue sea. Palette: deep navy, lighthouse red and white, warm beam yellow, sea teal. Composition rules: an empty nest cup sits in the center of the image, its open hollow at about 55 % to 61 % of the image height and its rim about 40 % of the image width wide, completely empty inside – reserved for an egg that will be painted in later. The area above the nest, from about 18 % to 55 % of the height and 25 % to 75 % of the width, is kept open – only soft background there, no objects. The bottom 38 % of the image inside the frame is a calm, darker, low-detail area with soft even tones, suitable for text panels overlaid later. The frame runs along all four edges, about 7 % of the image width thick, with the richest ornaments in the four corners. Absolutely no eggs, no text, no letters, no numbers, no runes, no logos, no signature, no watermark, no animals, no birds, no insects, no people, no characters. Highly detailed luminous digital painting, premium fantasy collectible trading card frame and background, crisp sharp details, rich saturated colors, vertical portrait card.
```

### 2036. `vejce-hodinove.webp` – styl 92 Hodinové mosazné hnízdo (Epická)

Stav: čeká na vygenerování. 3 : 4, 2K.

```text
Vertical collectible card artwork: a nest woven from thin brass wires and tiny copper springs in front of a large antique brass clock face with Roman numerals, big brass gears and cogs around it, warm workshop lamp light. The frame is polished brass with engraved scrollwork, small gears and rivets in the four corners. Lower part: calm dark mahogany workbench. Palette: brass gold, copper, dark mahogany, warm cream clock face. Composition rules: an empty nest cup sits in the center of the image, its open hollow at about 55 % to 61 % of the image height and its rim about 40 % of the image width wide, completely empty inside – reserved for an egg that will be painted in later. The area above the nest, from about 18 % to 55 % of the height and 25 % to 75 % of the width, is kept open – only soft background there, no objects. The bottom 38 % of the image inside the frame is a calm, darker, low-detail area with soft even tones, suitable for text panels overlaid later. The frame runs along all four edges, about 7 % of the image width thick, with the richest ornaments in the four corners. Absolutely no eggs, no text, no letters, no numbers, no runes, no logos, no signature, no watermark, no animals, no birds, no insects, no people, no characters. Highly detailed luminous digital painting, premium fantasy collectible trading card frame and background, crisp sharp details, rich saturated colors, vertical portrait card.
```

### 2037. `vejce-sopecne.webp` – styl 93 Sopečné hnízdo (Epická)

Stav: čeká na vygenerování. 3 : 4, 2K.

```text
Vertical collectible card artwork: a nest of black volcanic rock and glowing embers on dark basalt in front of an erupting volcano at night, glowing orange lava rivers meandering down its slopes, sparks and ash clouds in a dark red sky. The frame is rough black basalt with cracks glowing orange and small obsidian shards in the corners. Lower part: calm dark cooled lava field with faint red glow. Palette: black, deep crimson, lava orange, ember yellow. Composition rules: an empty nest cup sits in the center of the image, its open hollow at about 55 % to 61 % of the image height and its rim about 40 % of the image width wide, completely empty inside – reserved for an egg that will be painted in later. The area above the nest, from about 18 % to 55 % of the height and 25 % to 75 % of the width, is kept open – only soft background there, no objects. The bottom 38 % of the image inside the frame is a calm, darker, low-detail area with soft even tones, suitable for text panels overlaid later. The frame runs along all four edges, about 7 % of the image width thick, with the richest ornaments in the four corners. Absolutely no eggs, no text, no letters, no numbers, no runes, no logos, no signature, no watermark, no animals, no birds, no insects, no people, no characters. Highly detailed luminous digital painting, premium fantasy collectible trading card frame and background, crisp sharp details, rich saturated colors, vertical portrait card.
```

### 2038. `vejce-krystalove.webp` – styl 94 Hnízdo v krystalové jeskyni (Legendární)

Stav: čeká na vygenerování. 3 : 4, 2K.

```text
Vertical collectible card artwork: a nest of soft glowing crystal threads in a magical cave, large clusters of violet amethyst, pale blue quartz and pink crystals growing from the cave walls and floor, soft inner light inside the crystals, tiny sparkles floating in the dark violet air. The frame is made of faceted crystal pillars with silver edges, richest clusters in the four corners. Lower part: calm dark violet cave floor with faint crystal reflections. Palette: amethyst violet, ice blue, rose pink, silver. Composition rules: an empty nest cup sits in the center of the image, its open hollow at about 55 % to 61 % of the image height and its rim about 40 % of the image width wide, completely empty inside – reserved for an egg that will be painted in later. The area above the nest, from about 18 % to 55 % of the height and 25 % to 75 % of the width, is kept open – only soft background there, no objects. The bottom 38 % of the image inside the frame is a calm, darker, low-detail area with soft even tones, suitable for text panels overlaid later. The frame runs along all four edges, about 7 % of the image width thick, with the richest ornaments in the four corners. Absolutely no eggs, no text, no letters, no numbers, no runes, no logos, no signature, no watermark, no animals, no birds, no insects, no people, no characters. Highly detailed luminous digital painting, premium fantasy collectible trading card frame and background, crisp sharp details, rich saturated colors, vertical portrait card.
```

### 2039. `vejce-rajske.webp` – styl 95 Hnízdo v rajské zahradě (Legendární)

Stav: čeká na vygenerování. 3 : 4, 2K.

```text
Vertical collectible card artwork: a nest woven from golden grass under a golden garden arch in a lush paradise garden, huge tropical palm leaves, pink and red exotic flowers, a soft emerald glow and golden sparkles in the air. The frame is gilded vines with tropical flowers and jade leaves, richest in the four corners. Lower part: calm deep emerald lawn in soft shade. Palette: emerald, jade, gold, coral pink, warm cream. Composition rules: an empty nest cup sits in the center of the image, its open hollow at about 55 % to 61 % of the image height and its rim about 40 % of the image width wide, completely empty inside – reserved for an egg that will be painted in later. The area above the nest, from about 18 % to 55 % of the height and 25 % to 75 % of the width, is kept open – only soft background there, no objects. The bottom 38 % of the image inside the frame is a calm, darker, low-detail area with soft even tones, suitable for text panels overlaid later. The frame runs along all four edges, about 7 % of the image width thick, with the richest ornaments in the four corners. Absolutely no eggs, no text, no letters, no numbers, no runes, no logos, no signature, no watermark, no animals, no birds, no insects, no people, no characters. Highly detailed luminous digital painting, premium fantasy collectible trading card frame and background, crisp sharp details, rich saturated colors, vertical portrait card.
```

### 2040. `vejce-koralove.webp` – styl 96 Hnízdo v korálovém útesu (Extrémně vzácná)

Stav: čeká na vygenerování. 3 : 4, 2K.

```text
Vertical collectible card artwork: a nest of soft pink sea grass on a bright coral reef under shallow turquoise water, branching corals in pink, orange, violet and yellow, sun rays dancing through the water surface. The frame is mother-of-pearl with small seashells in the four corners. Lower part: calm turquoise sandy sea floor. Palette: turquoise, coral pink, sunny orange, violet, pearl white. Composition rules: an empty nest cup sits in the center of the image, its open hollow at about 55 % to 61 % of the image height and its rim about 40 % of the image width wide, completely empty inside – reserved for an egg that will be painted in later. The area above the nest, from about 18 % to 55 % of the height and 25 % to 75 % of the width, is kept open – only soft background there, no objects. The bottom 38 % of the image inside the frame is a calm, darker, low-detail area with soft even tones, suitable for text panels overlaid later. The frame runs along all four edges, about 7 % of the image width thick, with the richest ornaments in the four corners. Absolutely no eggs, no text, no letters, no numbers, no runes, no logos, no signature, no watermark, no animals, no birds, no insects, no people, no characters. Highly detailed luminous digital painting, premium fantasy collectible trading card frame and background, crisp sharp details, rich saturated colors, vertical portrait card.
```

### 2041. `vejce-polarnizare.webp` – styl 97 Ledové hnízdo pod polární září (Extrémně vzácná)

Stav: čeká na vygenerování. 3 : 4, 2K.

```text
Vertical collectible card artwork: a nest of frosted twigs and snow crystals on a snowy ice shelf at night, tall green and violet curtains of the northern lights waving across a starry sky, icy blue icebergs on the sides. The frame is clear blue ice with frost patterns and small glittering snowflake crystals in the corners. Lower part: calm smooth blue snow field. Palette: night navy, aurora green, aurora violet, ice blue, snow white. Composition rules: an empty nest cup sits in the center of the image, its open hollow at about 55 % to 61 % of the image height and its rim about 40 % of the image width wide, completely empty inside – reserved for an egg that will be painted in later. The area above the nest, from about 18 % to 55 % of the height and 25 % to 75 % of the width, is kept open – only soft background there, no objects. The bottom 38 % of the image inside the frame is a calm, darker, low-detail area with soft even tones, suitable for text panels overlaid later. The frame runs along all four edges, about 7 % of the image width thick, with the richest ornaments in the four corners. Absolutely no eggs, no text, no letters, no numbers, no runes, no logos, no signature, no watermark, no animals, no birds, no insects, no people, no characters. Highly detailed luminous digital painting, premium fantasy collectible trading card frame and background, crisp sharp details, rich saturated colors, vertical portrait card.
```

### 2042. `vejce-galakticke.webp` – styl 98 Galaktické hnízdo (Neuvěřitelně vzácná)

Stav: čeká na vygenerování. 3 : 4, 2K.

```text
Vertical collectible card artwork: a nest woven from glowing stardust floating in deep space, a large bright spiral galaxy with violet, pink and blue arms swirling behind it, countless stars and soft nebula clouds. The frame is dark cosmic enamel with fine silver constellation lines and bright four-pointed stars in the corners. Lower part: calm dark starry space. Palette: deep space black, galaxy violet, pink, electric blue, silver. Composition rules: an empty nest cup sits in the center of the image, its open hollow at about 55 % to 61 % of the image height and its rim about 40 % of the image width wide, completely empty inside – reserved for an egg that will be painted in later. The area above the nest, from about 18 % to 55 % of the height and 25 % to 75 % of the width, is kept open – only soft background there, no objects. The bottom 38 % of the image inside the frame is a calm, darker, low-detail area with soft even tones, suitable for text panels overlaid later. The frame runs along all four edges, about 7 % of the image width thick, with the richest ornaments in the four corners. Absolutely no eggs, no text, no letters, no numbers, no runes, no logos, no signature, no watermark, no animals, no birds, no insects, no people, no characters. Highly detailed luminous digital painting, premium fantasy collectible trading card frame and background, crisp sharp details, rich saturated colors, vertical portrait card.
```

### 2043. `vejce-mesicni.webp` – styl 99 Hnízdo v měsíčním kráteru (Neuvěřitelně vzácná)

Stav: čeká na vygenerování. 3 : 4, 2K.

```text
Vertical collectible card artwork: a nest of silver moon dust and fine grey stones inside a shallow crater on the grey lunar surface, more craters around it, the blue and white Earth rising in the black starry sky in the top corner. The frame is brushed silver with small rivets like a space capsule and tiny star points in the corners. Lower part: calm grey lunar plain in soft shadow. Palette: lunar grey, silver, black sky, Earth blue. Composition rules: an empty nest cup sits in the center of the image, its open hollow at about 55 % to 61 % of the image height and its rim about 40 % of the image width wide, completely empty inside – reserved for an egg that will be painted in later. The area above the nest, from about 18 % to 55 % of the height and 25 % to 75 % of the width, is kept open – only soft background there, no objects. The bottom 38 % of the image inside the frame is a calm, darker, low-detail area with soft even tones, suitable for text panels overlaid later. The frame runs along all four edges, about 7 % of the image width thick, with the richest ornaments in the four corners. Absolutely no eggs, no text, no letters, no numbers, no runes, no logos, no signature, no watermark, no animals, no birds, no insects, no people, no characters. Highly detailed luminous digital painting, premium fantasy collectible trading card frame and background, crisp sharp details, rich saturated colors, vertical portrait card.
```

### 2044. `vejce-fenixi.webp` – styl 100 Fénixí hnízdo (Mega vzácná)

Stav: vygenerováno, zapojeno (6. 12. 2026). 3 : 4, 2K.

```text
Vertical collectible card artwork: a nest of glowing golden twigs and embers, behind it two huge spread fiery wings made of red, orange and gold flames sweeping out to the left and right sides (wings only, no body, no head; the middle above the nest stays open with only a soft warm glow), sparks and glowing feathers floating up into a dark red sky. The frame is molten gold with flame-shaped ornaments, richest in the four corners. Lower part: calm deep crimson glow. Palette: fire red, orange, molten gold, deep crimson. Composition rules: an empty nest cup sits in the center of the image, its open hollow at about 55 % to 61 % of the image height and its rim about 40 % of the image width wide, completely empty inside – reserved for an egg that will be painted in later. The area above the nest, from about 18 % to 55 % of the height and 25 % to 75 % of the width, is kept open – only soft background there, no objects. The bottom 38 % of the image inside the frame is a calm, darker, low-detail area with soft even tones, suitable for text panels overlaid later. The frame runs along all four edges, about 7 % of the image width thick, with the richest ornaments in the four corners. Absolutely no eggs, no text, no letters, no numbers, no runes, no logos, no signature, no watermark, no animals, no birds, no insects, no people, no characters. Highly detailed luminous digital painting, premium fantasy collectible trading card frame and background, crisp sharp details, rich saturated colors, vertical portrait card.
```

Výsledek: miska 545 / 840 px, rx 150, ry 42; hnízdo z větviček se žhavými uhlíky na černých skalách, dvě ohnivá křídla do stran, sopky v dálce, zlatý plamenný rám. Uzel `YfVRxyJl5kX76va9jaiz`, generace `Bqpz9BETyFYR4GfUBzTO`.

### 2045. `vejce-duhove.webp` – styl 101 Hnízdo na duhovém mostě (Mega vzácná)

Stav: vygenerováno, zapojeno (6. 12. 2026). 3 : 4, 2K.

```text
Vertical collectible card artwork: a nest of soft white cloud wool sitting on a fluffy white cloud, a huge bright rainbow arch behind it, small floating grassy islands with tiny waterfalls in a bright blue sky, golden sparkles. The frame is iridescent rainbow enamel with small white clouds and sparkles in the corners. Lower part: calm soft white clouds. Palette: rainbow spectrum, sky blue, cloud white, warm gold. Composition rules: an empty nest cup sits in the center of the image, its open hollow at about 55 % to 61 % of the image height and its rim about 40 % of the image width wide, completely empty inside – reserved for an egg that will be painted in later. The area above the nest, from about 18 % to 55 % of the height and 25 % to 75 % of the width, is kept open – only soft background there, no objects. The bottom 38 % of the image inside the frame is a calm, darker, low-detail area with soft even tones, suitable for text panels overlaid later. The frame runs along all four edges, about 7 % of the image width thick, with the richest ornaments in the four corners. Absolutely no eggs, no text, no letters, no numbers, no runes, no logos, no signature, no watermark, no animals, no birds, no insects, no people, no characters. Highly detailed luminous digital painting, premium fantasy collectible trading card frame and background, crisp sharp details, rich saturated colors, vertical portrait card.
```

Výsledek: miska 545 / 815 px, rx 160, ry 45; hnízdo z bílé vlny s lístky na oblaku, duha, létající ostrůvky s vodopády, duhový smaltovaný rám s obláčky. Uzel `xc4dpWbnEBJhAfG5OlBJ`, generace `E8Ao1HZbNHIaCDyyFNJ5`.

### 2046. `vejce-klenotnicke.webp` – styl 102 Klenotnické hnízdo (Luxusní)

Stav: vygenerováno, zapojeno (6. 12. 2026). 3 : 4, 2K, bez příloh.

```text
Luxury material photograph filling the whole image edge to edge, straight-on view: deep burgundy silk velvet surface with a soft sheen; in the center a small round bowl of fine gold filigree with tiny spirals, seen from slightly above so its empty hollow shows as a dark ellipse, its rim set with small cabochon rubies, emeralds and a sapphire, warm gold reflections. Calm, minimalist, premium surface meant as the background of an elegant collectible card: even soft studio lighting with one gentle diagonal highlight, very fine realistic detail, large calm areas. In the center at about 55 % to 61 % of the image height sits one small empty luxury nest bowl about 40 % of the image width wide, completely empty inside – reserved for an egg that will be painted in later. The area above it is kept open. The bottom 38 % of the image is a calm low-detail surface for text panels. No frame, no border (a thin frame is added later). No eggs, no animals, no birds, no people, no characters, no text, no letters, no numbers, no logos, no watermark. Photorealistic macro material and product photography, high-end jewellery design, restrained and elegant, vertical portrait image.
```

Výsledek: miska 530 / 655 px, rx 195, ry 70; zlatá filigránová miska s rubíny, smaragdy a safírem na vínovém sametu. Uzel `OvdyXCLVKWhBowJoPQAm`, generace `8QSTTBq2Yb9yIemXnTZo`.

### 2047. `vejce-sametove.webp` – styl 103 Sametové hnízdo (Luxusní)

Stav: vygenerováno, zapojeno (6. 12. 2026). 3 : 4, 2K, bez příloh.

```text
Luxury material photograph filling the whole image edge to edge, straight-on view: deep midnight blue silk velvet surface with a soft sheen; in the center a small round bowl lined with the same midnight blue velvet, seen from slightly above so its empty hollow shows as a dark ellipse, its rim set with a row of small lustrous white pearls, a soft cool highlight. Calm, minimalist, premium surface meant as the background of an elegant collectible card: even soft studio lighting with one gentle diagonal highlight, very fine realistic detail, large calm areas. In the center at about 55 % to 61 % of the image height sits one small empty luxury nest bowl about 40 % of the image width wide, completely empty inside – reserved for an egg that will be painted in later. The area above it is kept open. The bottom 38 % of the image is a calm low-detail surface for text panels. No frame, no border (a thin frame is added later). No eggs, no animals, no birds, no people, no characters, no text, no letters, no numbers, no logos, no watermark. Photorealistic macro material and product photography, high-end jewellery design, restrained and elegant, vertical portrait image.
```

Výsledek: miska 535 / 805 px, rx 185, ry 65; sametová miska s perlovou šňůrou na půlnočně modrém sametu. Uzel `M1AnxdTyDuVX9MWhxSSF`, generace `6w87I8t0rdl9eoG8JjGS`.
