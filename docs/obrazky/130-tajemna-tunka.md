## 130. Hnízdo – Tajemná tůňka: scéna pro vodní vejce (29. 12. 2026)

**Stav: vygenerováno 29. 12. 2026 v ElevenLabs, model Muse Image 2, obrázky a usazení jsou hotové.** Vejce vodních tvorů se nemá zahřívat na stromě ani v mechu. Tůňka je vodní dvojče Tajemného hnízda (oddíl 109): stejná ranní mlha, klid a světlo shora, uprostřed mělká skalní tůňka s důlkem z oblázků a vodní trávy. O druhu nesmí nic prozradit, proto v ní nejsou ryby, mušle, korály, lekníny ani květy a v dálce je jen mlha. Hodí se ke sladké i mořské vodě.

### Co se vygenerovalo

Tři obrázky 9 : 16 (1168 × 2064), každý napoprvé: **3 × 61 = 183 kreditů**. Flow `7Wpo6YW0J72Po2aGrZtp`, uzly jsou u promptů. Předlohou stylu dne je `hnizdo-den` jako u oddílu 129, protože vlastní soubor (Tajemné hnízdo) konektor nahrát neumí. Podoba mlhy je popsaná slovy.

### Soubory a zpracování

- Zdroje `branding/hnizdo/domovy/tunka-<doba>.jpg`, ve hře `icons/hnizdo/domov-tunka-<doba>.webp` (768 × 1360, 124 až 149 kB) a přední vrstva `domov-tunka-<doba>-predek.webp` (520 × 191, 30 až 36 kB).
- **Výřez** (`DOMOV_CROPS`, `DOMOV_ROWS` v `scripts/hnizdo-art.py`): celá šířka zdroje. Tůňka je svisle stažená asi o pětinu, ať není vidět tak shora, mlha nad ní a mech pod ní jsou o to protažené.
- **Přední vrstva** (`DOMOV_EDGE`, `DOMOV_WATER`): spodek vejce kryje přední vodní tráva u důlku a nad ní průsvitná hladina (čára ponoru 1125, krytí 35 % u hladiny a 62 % v hloubce), takže vejce opravdu leží ve vodě. Kamenný okraj je před vejcem dál a vrstvu nepotřebuje.
- **Usazení** (`nest-domovy-ui.js`): `FRONT_PX.tunka` 290, 1109, 810, 1300, `BED_Y` 45, `BED_X` 8 a `BED_PX` 0.
- Klíč obrázků je `tunka`. Nesouvisí se skriptem `scripts/hnizdo-tunka.py`, ten dělá Zátoku u jezera.

### Kontrola

- Přírodní vejce koníka a koi a Hlubinné vejce na 390 × 780 a 360 × 640: vejce leží v důlku, spodek je vidět pod hladinou a kolem je volná voda.
- Soumrak a noc sedí na den, posun ve 24 místech je do půl bodu (na dvou místech s mlhou asi 1 bod).

### Prompty

**`domovy/tunka-den`** (předloha: `hnizdo-den`, jen styl, uzel `7k0D56mQ1BmxusJMmhjR`)

> Use the reference image only as a style guide: the same warm, painterly storybook illustration style, soft light, rich texture, gentle colors, same camera distance and portrait 9:16 composition with one cozy resting place in the center. Do not copy its objects, no tree and no tree nest. Create a NEW scene: a quiet hidden place in soft drifting morning mist, a secret place that keeps a surprise. In the middle of the frame lies one shallow round natural rock pool filled with perfectly clear, calm, pale turquoise-green water, seen slightly from above as one wide oval. All around the pool runs a low rim of smooth, rounded, plump grey stones, touching each other, with small soft patches of green moss on top. Inside the pool, under the clear shallow water, there is one soft round hollow, a cradle made of small smooth pale pebbles and a little ring of fine, short, soft green water grass around them, empty and ready to hold something. The pool with its stone rim is about 80 % of the image wide, the water is about 60 % of the image wide, exactly centered, the back edge of the water at about 47 % and the front edge of the water at about 60 % of the image height. The front rim of rounded mossy stones is low and even and clearly in front of the water, its upper edge is a clean readable line. Gentle light ripples and a few soft light reflections on the water surface. Around the pool short soft moss, a few plain green blades of grass and small smooth grey stones, low wisps of pale mist flowing along the ground and over the edge of the water. On the far left and far right side only a few big rounded mossy boulders that dissolve into the mist. Behind the pool there is only pale silvery-green mist with wide soft beams of pale golden light falling from above, so nothing in the distance can be recognized. A few tiny warm golden sparkles float in the air above the pool. Below the pool a calm foreground of soft moss, short grass and a few smooth stones. Calm, magical, mysterious and friendly, not scary. No trees, no tree trunks, no branches, no roots, no fish, no shells, no corals, no starfish, no water lilies, no lily pads, no flowers, no reeds, no waterfall, no stream, no sea, no beach, no cave, no crystals, no mushrooms, no feathers, no footprints, no lanterns, no eyes in the dark, no silhouettes, no egg, no text, no letters, no frame, no creatures, no animals, no birds, no insects, no people.

**`domovy/tunka-soumrak`** (předloha: `domovy/tunka-den`, uzel `Iaj9kyZ7WYg8yPO8FjMG`)

> Edit this image: change only the time of day to a calm warm evening at sunset. Warm apricot and soft rose evening light glows through the mist, the light beams from above turn golden-orange, the mist turns pale peach and lilac, the stones and the moss have warm golden edges and soft violet shadows, the water stays clear, muted teal with a few soft peach reflections. Keep the composition, the round rock pool, every stone of its rim, the round hollow of pale pebbles with its ring of green water grass, the ripples, the boulders on both sides, the grass, the wisps of mist and all details exactly the same and in the same place, with the same framing. Painterly storybook illustration style. The hollow stays empty. No sun disc, no trees, no fish, no creatures, no animals, no birds, no insects, no egg, no eyes, no silhouettes, no people, no text.

**`domovy/tunka-noc`** (předloha: `domovy/tunka-den`, uzel `B0GGYGKRNnf9Eg0Krjw9`)

> Edit this image: change only the time of day to a calm clear night. Soft silver-blue moonlight falls from above through the mist, the mist turns pale blue, deep blue-green shadows between the stones, silver highlights on the moss, the grass and the stones, the water is clear deep teal blue with a few soft silver reflections. The round hollow of pale pebbles in the middle stays clearly readable and gently lit, the tiny floating sparkles glow softly golden. Keep the composition, the round rock pool, every stone of its rim, the round hollow of pale pebbles with its ring of green water grass, the ripples, the boulders on both sides, the grass, the wisps of mist and all details exactly the same and in the same place, with the same framing. Painterly storybook illustration style. Not scary. The hollow stays empty. No moon disc, no trees, no fish, no creatures, no animals, no birds, no insects, no egg, no eyes, no silhouettes, no people, no text.
