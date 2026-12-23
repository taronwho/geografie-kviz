## 100. Hnízdo – Blahovičníkový háj, nepořádek háje a ježury a Pastelková ježura přes Gemini (č. 3600–3605)

**Stav: vytvořeno, převedeno a zapojeno (22. 12. 2026, schéma 98).** Nový společný domov varana krajkového a ježury (rozhodnutí uživatele
22. 12. 2026) a vlastní vzor ježury **Pastelková**. Popis ve hře je v `docs/sovicka/93-blahovicnikovy-haj.md`, souřadnice pelíšku, přední
vrstvy a ozdob v tabulkách oddílu 87.

**Zdroj a cena:** Gemini, Nano Banana 2 Lite (`lite`), 1K, `generate_image` (všechno potřebuje předlohu nebo jde o jednotlivý kus, batch se
nehodil). **6 obrázků po asi 0,034 $, celkem asi 0,20 $**, každý jednou, nic nezamítnuto. ElevenLabs ani Higgsfield se nepoužily.

| Č. | Zdroj v `branding/hnizdo/` | Co to je | Id v Gemini |
|---|---|---|---|
| 3600 | `domovy/haj-den.jpg` | háj ve dne, 768 × 1376 | `f61d19f66ef54f6b85bfc325ce04f0e3` |
| 3601 | `domovy/haj-soumrak.jpg` | úprava č. 3600 | `1fd4b724179a44658ec4fad3605372df` |
| 3602 | `domovy/haj-noc.jpg` | úprava č. 3600 | `5ffc80a7c3c44169b7f034de73bfde07` |
| 3603 | `neporadek-misto-haj.png` | nepořádek háje, 16 : 9 | `b862b9a0576a4605b095030b96943d53` |
| 3604 | `barvy/hnizdo-jezura-5-pastelkova.png` | tělo Pastelkové, 1 : 1 | `cdc6ee5ee9ab4336a7eef8d162d60ac4` |
| 3605 | `neporadek-tvor-jezura.png` | nepořádek ježury, 16 : 9 | `19ea8425ca0343218f6a892d541631e0` |

### Domov

- **Předloha stylu** denní scény je potok z živé aplikace (`icons/hnizdo/domov-potok-den.webp`), soumrak a noc jsou úpravy denní scény.
  Zarovnání na den (ECC): soumrak shoda 0,98, posun do 0,1 px, noc 0,89, posun do 0,2 px. Nic se nedorovnávalo.
- **Výřez** 38,7, 150,0, 692,5, 1226,0 (`DOMOV_CROPS`), zvětšení 1,11×.
- **Pelíšek se zmenšil skriptem** (`DOMOV_BED` a `domov_bed()` v `scripts/hnizdo-art.py`): věnec listí vyšel o pětinu širší, než je na šířku
  scény potřeba, a níž, než stojí tvor. Skript ho zmenší na 80 %, posune ze středu (385, 930) na (385, 893) ve zdroji a zem kolem doplní
  čistou hlínou z téže scény (Poissonovo prolnutí). Doplněná hlína nese jen drobnou kresbu a skládá se ze dvou posunutých vrstev, ať není
  vidět opakování.
- **Přední vrstva** (`DOMOV_EDGE.haj`, přechod 8 px, zvlnění 3 px) vede po vršku předního okraje věnce. Dospělému kryje jen drápy.
- **Soubory:** `icons/hnizdo/domov-haj-{den,soumrak,noc}.webp` (768 × 1360, 116, 126 a 112 kB) a `-predek.webp` (po 21 kB).

### Nepořádek

- **Háj** (`neporadek-misto-haj.webp`, 640 × 166): list a tobolka blahovičníku, stočený proužek kůry a hrudka termitiště. Tobolka vyšla se dvěma
  stopkami a vypadala, že má nožičky, druhou stopku odstranil skript.
- **Ježura** (`neporadek-tvor-jezura.webp`, 640 × 118) navíc oproti zadání: dva vypadlé ostny, chomáček srsti a hromádka hlíny. Dosud měla
  společný pás s ptakopyskem (srst a krunýře raků), ale raci do suchého háje nepatří a ježura je nejí.

### Vzor Pastelková

- Tělo je úprava původní dospělé ježury (`hnizdo-jezura-5.png`), mění se jen bodliny. Obrys sedí na původní z 99,9 % (IoU).
- **Výrazy se negenerovaly.** Tělo vyšlo na pixel stejně, takže skript přenesl pastelkové bodliny do původních výrazů (zavřené, šťastné, smutné
  a velké oči). Oči, srst a obrys jsou tak přesně původní a ušetřily se 4 obrázky.
- Sedm bodlin nechal Gemini béžových a třináct mělo stejnou barvu jako sousední. Skript je přebarvil, takže každá pastelka se liší od sousedních.
- Při kontrole se našla tmavá tečka mezi předníma nohama (zbytek pozadí ve špičce mezery), měla ji dospělá ježura ve všech barvách. Opravená je
  ve zdroji `hnizdo-jezura-5.png` i ve zdrojích vzoru, těla fáze 5 jsou přegenerovaná ve všech barvách.
- Pootevřené oko (`-mrk`) skládá `scripts/hnizdo-art.py` jako u ostatních vzorů. Jako všechny vzory ho má jen dospělý tvor (fáze 5), mladší
  fáze mají své běžné barvy.

### Kontrola (22. 12. 2026)

Kontaktní archy: háj ve dne, za soumraku a v noci s varanem i ježurou ve fázích 1 až 5 v měřítku telefonu, nepořádek stupně 1 a 4, Pastelková
ve všech výrazech ve 2× na světlém i tmavém podkladu. Bez halo, fleků a zbytků pozadí, ve scéně nejsou skrytí tvorové ani písmena.

### Prompty

#### 3600. `haj-den.jpg` – Blahovičníkový háj, den

Předloha stylu: `https://taronwho.github.io/geografie-kviz/app/icons/hnizdo/domov-potok-den.webp`.

```text
Use the reference image only as a style guide: the same warm, painterly storybook illustration style, soft light, rich texture, gentle colors, same camera distance and portrait 9:16 composition with one cozy resting place in the center. Create a NEW scene, not a creek and without any water: a dry open eucalyptus grove in eastern Australia, a cozy home for a little lace monitor lizard and a little echidna. In the middle of the frame, on open flat ground of soft reddish-brown earth, a broad, flat, almost level round bed of fine earth lined with a low loose ring of long dry eucalyptus leaves and curls of thin peeled bark forms a cozy resting place, seen slightly from above, as wide as about two thirds of the image, its back edge at about 54 % and its front edge at about 66 % of the image height, empty and ready for a creature to sit on (no animal, no egg), without a high rim. Behind it on the left stands a big rounded termite mound of hard red-brown clay, as tall as about a quarter of the image, with a rough lumpy surface and a small dug-out hollow at its foot; a second smaller termite mound farther back on the right. Tall pale smooth gum trees with pink-grey, cream and salmon patches and long strips of peeling bark hanging down, one thick slanting climbing trunk on the right side, grey-green hanging eucalyptus leaves framing the top, tufts of golden kangaroo grass, a hollow fallen log, a few gumnuts and fluffy cream eucalyptus flowers on the ground in front, soft blue-green haze of distant trees. Warm morning sunbeams from the upper left. Cozy, magical and friendly, not scary. No water, no creek, no text, no letters, no frame, no creatures, no animals, no lizards, no echidnas, no kangaroos, no koalas, no birds, no insects, no termites, no ants, no people.
```

#### 3601. `haj-soumrak.jpg` – Blahovičníkový háj, soumrak, úprava č. 3600

```text
Edit this image: change only the time of day to a warm evening at sunset. Warm golden-orange evening light from the left falls between the eucalyptus trees, the pale smooth bark glows warm pink and apricot, the red-brown termite mounds glow copper on their lit side, the distant trees fade into an orange and pink sky, long soft shadows, cool violet shadows under the leaves, in the hollow of the termite mound and in the hollow log. Keep the composition, the two termite mounds, the eucalyptus trunks with the peeling strips of bark, the slanting trunk on the right, the hanging leaves, the golden grass tufts, the hollow log, the gumnuts, the cream flowers, the ring of dry leaves on the ground in the middle and all details exactly the same and in the same place, with the same framing. Painterly storybook illustration style. No creatures, no animals, no lizards, no echidnas, no birds, no insects, no people, no text.
```

#### 3602. `haj-noc.jpg` – Blahovičníkový háj, noc, úprava č. 3600

```text
Edit this image: change only the time of day to a calm clear night. Soft silver-blue moonlight from the upper right through the eucalyptus trees, a few stars between the leaves, silver highlights on the pale smooth bark, on the edges of the termite mounds and on the grass, deep blue shadows between the distant trees and in the hollow of the termite mound; the ring of dry leaves and the bare earth inside it in the middle stay clearly readable and gently lit. Keep the composition, the two termite mounds, the eucalyptus trunks with the peeling strips of bark, the slanting trunk on the right, the hanging leaves, the golden grass tufts, the hollow log, the gumnuts, the cream flowers, the ring of dry leaves on the ground in the middle and all details exactly the same and in the same place, with the same framing. Painterly storybook illustration style. No creatures, no animals, no lizards, no echidnas, no birds, no insects, no people, no text.
```

#### 3603. `neporadek-misto-haj.png` – nepořádek háje

Začátek a konec promptu jsou společné pro všechny pásy (oddíl 94), obsah:

```text
one long narrow sickle-shaped grey-green eucalyptus leaf with a reddish tip, one small brown woody eucalyptus gumnut (a bell-shaped seed capsule with a star-shaped opening on top and a short stalk), one small curled strip of peeled pale pinkish cream eucalyptus bark and one small crumbly clod of hard red-brown termite mound clay with a few tiny round holes. No faces, no eyes and no smiles on any piece, no insects
```

#### 3604. `hnizdo-jezura-5-pastelkova.png` – Ježura Pastelková, tělo

Předloha: `hnizdo-jezura-5.png` (původní dospělá ježura z GitHubu).

```text
Edit the attached creature image. Keep absolutely everything identical – the same cartoon echidna, pose, size, position, silhouette, outline thickness, long snout, face, eyes and eye color, belly, legs, feet and claws, the same number, shape, length and place of all spines, sticker border and plain dark grey background #2d3034 – and change ONLY the colors and the painted pattern of its spines: every single spine is a sharpened colored pencil in its own different color, each one different from its neighbours – red, orange, yellow, lime green, dark green, turquoise, sky blue, dark blue, violet, pink, brown. Each spine has a smooth colored painted pencil shaft, near its pointed end a short band of light natural wood with a scalloped edge like a freshly sharpened pencil, and a small pointed tip in the same color as the shaft. The fur of the body between and under the spines stays its natural brown. Keep the same flat cartoon cel shading and the same thick dark maroon outline around every spine. Cute and friendly for children. Do not move, resize, crop or redraw the shape; do not add, remove or lengthen any spine, no loose pencils, no other objects. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

#### 3605. `neporadek-tvor-jezura.png` – nepořádek ježury

Začátek a konec promptu jsou společné pro všechny pásy (oddíl 94), obsah:

```text
two loose shed echidna spines (each one single smooth pale cream-yellow spine, long, thick in the middle and pointed, with a dark brown tip), one small tuft of soft warm brown fur and one small heap of fine reddish-brown soil crumbs inside one shared cream border. The order from left to right: spine, tuft of fur, spine, soil crumbs. No faces, no eyes and no smiles on any piece, no animal anywhere, no insects
```
