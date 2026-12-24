## 109. Hnízdo – Tajemné hnízdo: tichá mýtina v mlze, kde vejce čeká na vylíhnutí, přes Gemini (č. 4400–4402)

**Stav: vygenerováno a zapojeno 23. 12. 2026.** Přání uživatele z 23. 12. 2026: „Vylíhnutí musí být vždy překvapení.“ Vejce, u kterého je
předem dané, kdo se vylíhne, se proto nezahřívá ve svém budoucím domově, ale v Tajemném hnízdě (pravidla v `docs/sovicka/72-specialni-domovy.md`).
Scéna nesmí připomínat žádný domov ani druh: žádné krystaly, voda, květiny, pírka, stopy, nora, jeskyně ani siluety, jen kulatý
mechový pelíšek, pár kapradin a kamenů a mlha, ve které nejde nic v dálce poznat.

### Model a cena

| Č. | Soubor | Id v Gemini | Předloha |
| --- | --- | --- | --- |
| 4400 | `tajne-den.jpg` | `402b07ef308f44c7bbad4e3b6024240d` | `domov-kmen-den.webp` jen jako vzor stylu |
| 4401 | `tajne-soumrak.jpg` | `bbb74a5fe1c54e808299af85addf91c3` | obrázek 4400 (úprava denní doby) |
| 4402 | `tajne-noc.jpg` | `2ea0d08ed9644e2895426f806623d9e5` | obrázek 4400 (úprava denní doby) |

Nano Banana 2 Lite (`lite`), 1K, 9:16, jednotlivě přes `generate_image` (batch nebere předlohu). Tři obrázky po asi 0,034 $, celkem asi
**0,10 $**. Každý se generoval jednou a nic se nezamítlo. ElevenLabs ani Higgsfield se nepoužily.

### Zpracování

- Zdroje jsou v `branding/hnizdo/domovy/` (768 × 1376). `scripts/hnizdo-art.py`: výřez `DOMOV_CROPS['tajne']` = (49, 172, 680, 1203,9),
  hrana přední vrstvy `DOMOV_EDGE` vede po vršku předního mechového věnce (prolnutí 8, zvlnění 3, dolní kraj 1350).
- Výstup v `icons/hnizdo/`: `domov-tajne-{den,soumrak,noc}.webp` 768 × 1360 (asi 69, 70 a 73 kB) a `domov-tajne-<doba>-predek.webp` 745 × 212
  (asi 18, 17 a 20 kB). Výřez přední vrstvy `FRONT_PX.tajne` = 160, 1138, 905, 1350 v pixelech pozadí 1080 × 1912.
- Zarovnání denních dob (ECC): soumrak sedí na den do 0,1 px a noc do 0,25 px, nic se nedorovnávalo.
- Vejce leží v prohlubni pelíšku o 45 px níž než v dubu (`BED_PX` a `BED_Y` 45) a přední věnec mu kryje spodek.
- Kontrola: snímky 360 × 640 ve dne a 390 × 780 v noci s vejcem, přední vrstva sedí na pozadí na pixel (`tests/e2e-nest-domovy.test.js`).

### Prompt 4400 (den)

```
Use the reference image only as a style guide: the same warm, painterly storybook illustration style, soft light, rich texture, gentle colors, same camera distance and portrait 9:16 composition with one cozy resting place in the center. Create a NEW scene, without any tree trunk or stump in the middle: a quiet hidden forest clearing in soft drifting morning mist, a secret place that keeps a surprise. In the middle of the frame, on the flat mossy forest floor, lies one broad round shallow nest bed made only of thick soft green moss, seen slightly from above, with a low plump cushion-like moss rim all around and a soft smooth moss hollow inside, as wide as about half of the image, its back edge at about 53 % and its front edge at about 65 % of the image height, empty and ready to hold something (no egg, no animal). Around it soft short moss, a few plain fern fronds and small smooth grey stones, low wisps of pale mist flowing along the ground. Behind it the clearing opens into tall slender trees that dissolve into pale silvery-green mist, so nothing in the distance can be recognized, soft leafy branches frame the top corners. Gentle pale golden light falls from above into the clearing in wide soft beams, a few tiny warm golden sparkles float in the air above the moss bed. Calm, magical, mysterious and friendly, not scary. No crystals, no mushrooms, no flowers, no water, no feathers, no footprints, no burrow, no cave, no castle, no lanterns, no eyes in the dark, no silhouettes, no text, no letters, no frame, no creatures, no animals, no birds, no insects, no people.
```

### Prompt 4401 (soumrak)

```
Edit this image: change only the time of day to a calm evening at sunset. Warm apricot and soft rose evening light glows through the mist between the trees, the light beams from above turn golden-orange, the mist turns pale peach and lilac, long soft shadows, cool violet-green shadows under the ferns and behind the moss ring, the tiny floating sparkles glow a little warmer. Keep the composition, the round moss nest with its moss rim and smooth moss hollow, the trees, the branches in the top corners, the ferns, the stones, the wisps of mist and all details exactly the same and in the same place, with the same framing. Painterly storybook illustration style. The moss nest stays empty. No creatures, no animals, no birds, no insects, no eggs, no eyes, no silhouettes, no people, no text.
```

### Prompt 4402 (noc)

```
Edit this image: change only the time of day to a calm clear night. Soft silver-blue moonlight falls from above through the mist into the clearing, the mist turns pale blue, deep blue-green shadows between the trees and behind the moss ring, silver highlights on the moss rim, on the leaves, the ferns and the stones; the round moss nest and the smooth moss hollow in the middle stay clearly readable and gently lit, the tiny floating sparkles glow softly golden. Keep the composition, the round moss nest with its moss rim and smooth moss hollow, the trees, the branches in the top corners, the ferns, the stones, the wisps of mist and all details exactly the same and in the same place, with the same framing. Painterly storybook illustration style. The moss nest stays empty. No moon disc, no creatures, no animals, no birds, no insects, no eggs, no eyes, no silhouettes, no people, no text.
```
