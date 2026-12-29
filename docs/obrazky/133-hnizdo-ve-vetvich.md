## 133. Hnízdo – Hnízdo ve větvích a ikony vrbových proutků a zážitku (29. 12. 2026)

**Stav: vygenerováno 29. 12. 2026 v ElevenLabs, model Muse Image 2, obrázky jsou v aplikaci.** Domov `koruna` je pro ptáky, kteří si staví hnízdo ve větvích, a pro jejich vejce (docs/sovicka/171-hnizdo-ve-vetvich.md).

### Co se vygenerovalo

| Obrázek | Kolik | Poměr |
| --- | --- | --- |
| Domov `koruna` (den, soumrak, noc) | 3 | 9 : 16 (1168 × 2064) |
| Arch dvou ikon (vrbové proutky a zážitek) | 1 | 3 : 2 |

Dohromady **4 × 61 = 244 kreditů**, každý obrázek vyšel napoprvé. Flow `7Wpo6YW0J72Po2aGrZtp`, uzly jsou u promptů níž.

### Soubory

| Zdroj | Ve hře |
| --- | --- |
| `branding/hnizdo/domovy/koruna-<doba>.jpg` | `icons/hnizdo/domov-koruna-<doba>.webp` (768 × 1360, 207 až 225 kB) a přední vrstva `-predek.webp` (50 až 56 kB) |
| `branding/hnizdo/predmet-proutky.png`, `zazitek-koruna.png` | `icons/hnizdo/predmet-proutky.webp`, `zazitek-koruna.webp` (256 × 256) |

### Zpracování

- **Výřez scén** (`DOMOV_CROPS` ve `scripts/hnizdo-art.py`): vodorovně na střed prohlubně, takže vejce i pták stojí přesně uprostřed.
- **Přední vrstva** (`DOMOV_EDGE`): po vnitřním kraji předního valu z větviček, přechod 10 bodů, zvlnění 4, spodní kraj 1350.
- **Usazení** (`nest-domovy-ui.js`): `BED_PX` 40 a `BED_Y` −30, takže vejce leží v trávě uprostřed a val zakryje jen spodek.
- **Živé prostředí**: ve dne a za soumraku paprsky a chmýří ve větru, mlha nad krajinou, v noci měsíční svit, hvězdy a světlušky dole mezi větvemi.
- **Nepořádek**: hnízdo si půjčuje pás dubu (`art: 'nest'` v `MESS_PLACE`), je to stejné hnízdo z větviček a trávy.
- **Ikony** (`scripts/rozrez-arch.py`, arch 15).

### Kontrola

- Kontaktní arch usazení: vejce, kos, kolibřík a havran v různých fázích ve všech třech denních dobách.
- Soumrak a noc sedí na den, posun hran v 10 místech je 0 až 0,7 bodu.

### Prompty

**`domovy/koruna-den`** (předloha: domovy/hnizdo-den (jen styl), uzel `FC5zcmHAH8c400esIj9t`)

> Use the reference image only as a style guide: the same warm, painterly storybook illustration style, soft light, rich texture, gentle colors, same camera distance and portrait 9:16 composition with one cozy resting place in the center. Do not copy its objects, there is NO tree hollow and no hole in a trunk. Create a NEW scene: high up in the leafy crown of a tree on a sunny summer day. Two strong brown branches rise from the bottom center of the image like a wide letter V and form a sturdy fork, thinner branches spread to the left and to the right side. In this fork, in the middle of the frame, sits one big real open bird nest: a wide round bowl woven from many thin interlaced twigs, sturdy and thick, with a little dry mud between the twigs. We look at it slightly from above, so its opening is one wide oval and the whole inside is clearly visible: a broad, shallow, smooth hollow lined with soft pale golden dry grass, evenly lit, not dark. The nest is about 72 % of the image width and exactly centered left to right. The oval hollow inside the rim is about 52 % of the image width, its center lies exactly in the middle of the image width and at about 59 % of the image height, the back rim is at about 50 % and the inner front edge at about 66 % of the image height. The front rim of the nest is low and even, below it the woven outer wall of the nest is visible and rests on the fork. The nest is completely empty and ready for a bird to sit in. Fresh green leaves on twigs frame the picture on the left and right side and in the top corners, none of them covers the nest. Behind the nest, in the upper half of the image between the leaves, an open view far into the countryside from the height of the tree: soft light blue sky with a few clouds, gentle green hills, meadows and small woods in light haze. The lower part of the image shows the bark of the forked branches with a little moss and some leaves, blurred green depth below. Peaceful, airy, safe and friendly. No eggs, no feathers, no creatures, no birds, no insects, no people, no houses, no text, no letters, no frame.

**`domovy/koruna-soumrak`** (předloha: `domovy/koruna-den`, uzel `IqEq8RgY6f5CjlzBOKBF`)

> Edit this image: change only the time of day to a warm evening at sunset. The sky glows orange, rose and violet with softly lit clouds, low golden light falls across the hills, the leaves, the twigs of the nest and the dry grass inside have warm golden edges, soft violet shadows lie between the trees and on the branches, the far hills are blue-violet. The inside of the nest stays clearly readable and gently lit. Keep the composition, the horizon, the hills and meadows, the clouds, the forked branches, every leaf, the big round nest of twigs with its rim, the hollow with dry grass and all details exactly the same and in the same place, with the same framing. Painterly storybook illustration style. No sun disc, no eggs, no feathers, no creatures, no birds, no people, no text.

**`domovy/koruna-noc`** (předloha: `domovy/koruna-den`, uzel `r3s2WqbkEQHPEi4Mg6b1`)

> Edit this image: change only the time of day to a calm clear night. Deep blue starry sky with small quiet stars, the clouds are dim blue-grey, the hills and meadows lie in blue-green darkness with a little mist, soft silver-blue moonlight falls on the tree, cool silver edges on the leaves, the bark, the twigs of the nest and the dry grass inside. The hollow of the nest with dry grass stays clearly readable and gently lit. Keep the composition, the horizon, the hills and meadows, the forked branches, every leaf, the big round nest of twigs with its rim, the hollow with dry grass and all details exactly the same and in the same place, with the same framing. Painterly storybook illustration style. Not scary. No moon, no eggs, no feathers, no creatures, no birds, no insects, no glowing dots, no people, no lit windows, no text.

**`arch ikon: predmet-proutky a zazitek-koruna`** (předloha: starší arch materiálu a arch zážitků (jen styl), uzel `SLl50VJOgbug97XmZfMm`)

> Use the reference images only as a style guide for the drawing style, do not copy their objects: cartoon mobile game item icons, thick dark maroon outline, soft cel shading with two or three tones, glossy small highlights, warm saturated colors, one thin even cream-colored sticker border around every single object. A sheet with exactly two separate icons side by side, wide image 3:2. The background is one plain solid flat dark grey color, #2d3034, the same from corner to corner. There are NO grid lines, no dividing lines, no boxes, no frames, no cells, no light rays, no glow, no gradient, no shadows on the background, no particles, no text, no letters, no numbers. Every object is centered in its own half of the image, both have about the same visual size, each fills about 65 % of its half, with a wide empty gap of the plain background between them, nothing touches and nothing overlaps. Bold, simple, chunky shapes with few big details, clearly readable even when the icon is shown extremely small. Left: one coil of long thin flexible fresh willow rods, bent into a round open wreath of four or five thick smooth olive green and yellow green shoots twisted around each other, with a clear round hole in the middle, two or three loose ends sticking out and four small narrow light green willow leaves; fresh and bendy, not a bundle of straight dry sticks, not brown, no flowers, no ribbon, no string. Right: one short brown tree branch growing diagonally upwards with six big bright green oak leaves bending in the breeze, and two small curled light blue wind swirls next to it touching the leaves, all together as one single sticker inside one common cream border. No nest, no egg, no bird, no creature, no face.
