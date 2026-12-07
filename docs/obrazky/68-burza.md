## 68. Hnízdo – okno Burza: lesní tržiště, ikony záložek, odznaky a pečeť (č. 2048–2055)

**Stav: vygenerováno, zapojeno (6. 12. 2026).** Přání hráče: Dárky, Výměny a Burza jako jedno hezké a přehledné okno přes celou obrazovku, které vizuálně zapadá do Hnízda (`docs/SOVICKA.md` oddíl 34, „Jedno okno Burza“, `nest-burza-ui.js`, `src/input.css` `.hn-burza*`). Malovaný pruh tržiště je nahoře v okně, ikony jsou na záložkách (Nabídky, Moje, Kamarádi, Historie), odznak dražby a pevné ceny na rohu obrázku nabídky a pečeť u hotových obchodů (prodáno, koupeno, vyhraná dražba, získáno výměnou, dárek). Styl ikon jako ostatní malované ikony Hnízda (`ikona-trznice`, `ikona-sklad`, `denni-balicek`): kreslená nálepka s tmavě hnědým obrysem a krémovým okrajem.

Vznikly v Seedream 5.5 (ElevenLabs, flow **„Mudrlant – Burza v Hnízdě“ `aug9b5NfbaL827HsdxlR`**), každý obrázek **jednou**: `creative_generate_image` s `estimate_only` (vytvoří uzel) → `creative_update_node` (pruh 2880 × 1152 bez průhlednosti, ikony 1 : 1, 2K, průhledné pozadí) → jedno `creative_run_flow_nodes` s `generations_count` 1 pro všech osm uzlů. Celkem **8 generací po 98 kreditech = 785 kreditů**, nic se neopakovalo ani neopravovalo (všechny bez textu, zvířat a postav, ikony s průhledným pozadím přímo z modelu).

Převod (Python, Pillow; `cwebp` v prostředí není): ikony oříznuté na obsah (alfa nad 8), vycentrované do čtverce s 3 % okrajem, zmenšené Lanczosem, barva pod plně průhlednými pixely vynulovaná, WebP q84 s alfou q90. Pruh: ořez 16 % shora (koruny) a 6 % zdola (mech), zmenšený na šířku 960, WebP q72 bez průhlednosti; v okně se kreslí `object-fit: cover` s výřezem `50 % 58 %` (stánek uprostřed). Zdroje se do repozitáře neukládají. Do předběžné mezipaměti `sw.js` nepatří (načtou se při otevření Burzy). Celkem asi 79 kB. Hlídá `tests/hnizdo-art.test.js` (rozměr, průhlednost, velikost, použití v `nest-burza-ui.js`, ne v `sw.js`).

| č. | soubor | co | rozměr | uzel / generace |
| --- | --- | --- | --- | --- |
| 2048 | `icons/hnizdo/burza-trziste.webp` (40 kB) | lesní tržiště pod dubem: stánek s pruhovanou stříškou, vejce, peří, karty, kladívko, lucerny a praporky, prázdná nástěnka | 960 × 299, bez průhlednosti | `V5OqbZhDS6RCxH5NuonG` / `IHmuvJ9KbNg4H1jGjMIh` |
| 2049 | `icons/hnizdo/burza-nabidky.webp` (7 kB) | proutěný košík s vejci, pírkem, kartou a cenovkou (záložka Nabídky) | 128 × 128, průhledný | `yXEDwfYAMDxR8MsoLIbX` / `ovVZGBvPB4igIgbhiArw` |
| 2050 | `icons/hnizdo/burza-moje.webp` (5 kB) | kožená kupecká brašna s pírkem a cenovkou (záložka Moje) | 128 × 128, průhledný | `e7aKS40WILAlhpRcWhnT` / `FnuyjIDQx0KWAeQO41FV` |
| 2051 | `icons/hnizdo/burza-kamaradi.webp` (6 kB) | dárek v mechově zeleném papíru se zlatými šipkami výměny (záložka Kamarádi, dlaždice Burza) | 128 × 128, průhledný | `Cv5An0Er4Z6rCwsRJ0C3` / `HkLqL5GMf6f2WRrUrxVx` |
| 2052 | `icons/hnizdo/burza-historie.webp` (5 kB) | otevřená kniha zápisů s brkem v kalamáři (záložka Historie) | 128 × 128, průhledný | `GVLVlbiSVne3c488C7q1` / `TQWWRtURNk10LphjWsvM` |
| 2053 | `icons/hnizdo/burza-drazba.webp` (4 kB) | dražební kladívko na podložce (odznak dražby) | 96 × 96, průhledný | `cJt0YZTYtb0yPdqa2RJx` / `soFzsm2tM2vlYyRlLqC0` |
| 2054 | `icons/hnizdo/burza-cena.webp` (3 kB) | prázdná papírová cenovka na zeleném provázku (odznak pevné ceny, tlačítko Vystavit) | 96 × 96, průhledný | `DlxGAMNuNgQJ1HCoYXO5` / `lSzQWYdRhWfKSQkIW8Xd` |
| 2055 | `icons/hnizdo/burza-pecet.webp` (8 kB) | červená vosková pečeť s pírkem (hotový obchod) | 160 × 160, průhledný | `DgAcjJEvH8kqGgxh2veQ` / `PyBkftk4KOSfPNeZ35eg` |

### 2048. `burza-trziste.webp` – lesní tržiště (pruh nahoře v okně Burza)

Stav: vygenerováno, zapojeno (6. 12. 2026). 2880 × 1152 (5 : 2), 2K, bez průhlednosti.

```text
Wide panoramic painted game background: a cozy little forest market in a sunny clearing under a huge old mossy oak tree. On the right of center stands a small wooden market stall with a teal and cream striped canvas awning, on its counter woven baskets with pastel speckled eggs, bundles of white and golden feathers, small wooden crates, a few rolled paper cards tied with twine and a tiny wooden auction gavel on a round block. Strings of small colourful bunting flags and three warm glowing lanterns hang between the oak branches. On the left a wooden notice board with a few blank paper notes pinned on it, ferns, mushrooms and mossy stones on the ground, a soft forest path, tall sunlit trees fading into a light golden haze in the background. All important objects sit in the vertical middle band between about 25 % and 80 % of the image height; the top is calm leafy canopy and the bottom calm mossy ground. The left third of the image is calmer with fewer details. Warm afternoon sunlight with soft god rays, gentle warm greens, honey gold, warm wood browns and soft teal accents. Highly detailed luminous digital painting, cozy fantasy storybook game art, soft painterly style, crisp but soft details. Absolutely no people, no animals, no birds, no owls, no characters, no text, no letters, no numbers, no signs with writing, no logo, no watermark, no frame, no border.
```

### 2049. `burza-nabidky.webp` – košík s nabídkou (záložka Nabídky)

Stav: vygenerováno, zapojeno (6. 12. 2026). 1 : 1, 2K, průhledné pozadí.

```text
Single cartoon sticker game icon: a woven wicker market basket full of goods for sale – two pastel speckled eggs (light blue and mint green), a white feather and a small rolled paper card tied with twine – and a blank brown kraft paper price tag hanging from the basket handle on a green string. Cozy forest fantasy game style: thick dark brown outline of even weight, flat bold warm colors with simple cel shading, soft warm light from the upper left with a small glossy highlight, a thin cream-colored sticker border around the whole object. Seen from the front, slightly tilted at most, simple bold shapes that stay readable as a tiny 28 px icon, no fine details. One object only, centered, filling about 80 % of the square. Fully transparent background, no shadow under it, no floor, no frame. No text, no letters, no numbers, no logo, no watermark.
```

### 2050. `burza-moje.webp` – kupecká brašna (záložka Moje)

Stav: vygenerováno, zapojeno (6. 12. 2026). 1 : 1, 2K, průhledné pozadí.

```text
Single cartoon sticker game icon: a small brown leather merchant satchel bag with a rounded flap, a shiny brass buckle and a short strap, a white feather tucked behind the flap and a blank brown kraft paper price tag tied to the strap with green string. Cozy forest fantasy game style: thick dark brown outline of even weight, flat bold warm colors with simple cel shading, soft warm light from the upper left with a small glossy highlight, a thin cream-colored sticker border around the whole object. Seen from the front, slightly tilted at most, simple bold shapes that stay readable as a tiny 28 px icon, no fine details. One object only, centered, filling about 80 % of the square. Fully transparent background, no shadow under it, no floor, no frame. No text, no letters, no numbers, no logo, no watermark.
```

### 2051. `burza-kamaradi.webp` – dárek se šipkami výměny (záložka Kamarádi)

Stav: vygenerováno, zapojeno (6. 12. 2026). 1 : 1, 2K, průhledné pozadí.

```text
Single cartoon sticker game icon: a small square gift box wrapped in moss green paper with a cream twine bow on top, and two chunky curved golden arrows circling around the box like a swap loop – the upper arrow curving to the right, the lower arrow curving to the left. Cozy forest fantasy game style: thick dark brown outline of even weight, flat bold warm colors with simple cel shading, soft warm light from the upper left with a small glossy highlight, a thin cream-colored sticker border around the whole object. Seen from the front, slightly tilted at most, simple bold shapes that stay readable as a tiny 28 px icon, no fine details. One object only, centered, filling about 80 % of the square. Fully transparent background, no shadow under it, no floor, no frame. No text, no letters, no numbers, no logo, no watermark.
```

### 2052. `burza-historie.webp` – kniha zápisů (záložka Historie)

Stav: vygenerováno, zapojeno (6. 12. 2026). 1 : 1, 2K, průhledné pozadí.

```text
Single cartoon sticker game icon: an old open ledger book with a dark red leather cover and cream pages with a few faint wavy ink lines (no readable writing), a white feather quill standing in a small round dark ink pot beside the book. Cozy forest fantasy game style: thick dark brown outline of even weight, flat bold warm colors with simple cel shading, soft warm light from the upper left with a small glossy highlight, a thin cream-colored sticker border around the whole object. Seen from the front, slightly tilted at most, simple bold shapes that stay readable as a tiny 28 px icon, no fine details. One object only, centered, filling about 80 % of the square. Fully transparent background, no shadow under it, no floor, no frame. No text, no letters, no numbers, no logo, no watermark.
```

### 2053. `burza-drazba.webp` – dražební kladívko (odznak dražby)

Stav: vygenerováno, zapojeno (6. 12. 2026). 1 : 1, 2K, průhledné pozadí.

```text
Single cartoon sticker game icon: a wooden auction gavel with a polished brown head and a shiny brass band, lying diagonally on a round wooden sound block, a small golden spark at the point where they meet. Cozy forest fantasy game style: thick dark brown outline of even weight, flat bold warm colors with simple cel shading, soft warm light from the upper left with a small glossy highlight, a thin cream-colored sticker border around the whole object. Seen from the front, slightly tilted at most, simple bold shapes that stay readable as a tiny 20 px badge, no fine details. One object only, centered, filling about 80 % of the square. Fully transparent background, no shadow under it, no floor, no frame. No text, no letters, no numbers, no logo, no watermark.
```

### 2054. `burza-cena.webp` – cenovka (odznak pevné ceny)

Stav: vygenerováno, zapojeno (6. 12. 2026). 1 : 1, 2K, průhledné pozadí.

```text
Single cartoon sticker game icon: a blank light brown kraft paper price tag with cut corners and a round punched hole with a brass ring, a loop of moss green string through the hole, slightly tilted, completely blank surface. Cozy forest fantasy game style: thick dark brown outline of even weight, flat bold warm colors with simple cel shading, soft warm light from the upper left with a small glossy highlight, a thin cream-colored sticker border around the whole object. Simple bold shapes that stay readable as a tiny 20 px badge, no fine details. One object only, centered, filling about 80 % of the square. Fully transparent background, no shadow under it, no floor, no frame. No text, no letters, no numbers, no logo, no watermark.
```

### 2055. `burza-pecet.webp` – vosková pečeť (hotový obchod)

Stav: vygenerováno, zapojeno (6. 12. 2026). 1 : 1, 2K, průhledné pozadí.

```text
Single round deep red wax seal, like a stamp pressed on a sold receipt: irregular thick dripped wax edge, in the middle an embossed simple owl feather emblem, a small glossy highlight on the wax, a short piece of cream twine peeking out from under the seal. Cozy forest fantasy game style: thick dark brown outline of even weight, flat bold warm colors with simple cel shading, soft warm light from the upper left, a thin cream-colored sticker border around the whole object. Seen straight from the front, simple bold shapes that stay readable at 40 px, no fine details. One object only, centered, filling about 80 % of the square. Fully transparent background, no shadow under it, no floor, no frame. No text, no letters, no numbers, no logo, no watermark.
```
