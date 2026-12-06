## 62. Hnízdo – ikony profilu tvora a okna Víc (č. 1980–1993)

**Stav: vygenerováno, zatím nezapojeno (2. 12. 2026).** Malované ikony ve stylu předmětů Hnízda místo ikon lucide: čtyři vlastnosti a talent v profilu tvora, čtyři dlaždice okna Víc, které ještě obrázek neměly (Zásoba má `denni-balicek.webp`, Hlídání `pomocnik-babicka-sova.webp`), a pět akcí profilu. UI je souběžně předělávané (profil tvora, okno Víc), ikony se zapojí potom (cesta `${ART}/ikona-<id>.webp` jako u Zásoby). Barvy vlastností zůstaly (Moudrost modrá, Odvaha červená, Hravost oranžová, Pouto růžové), aby je hráč poznal. Parťák má fialovou čepičku absolventa, strážce zelený štít (jiný než červený štít Odvahy); dlaždice Parťák a strážce obojí spojuje. Akce stěhování (Přestěhovat, Do lesa, Do hnízda) mají společnou zlatou šipku.

Vznikly v Seedream 5.5 (ElevenLabs) v novém flow **„Mudrlant – ikony profilu“ `lNgFzvE3Ag3YwcHXrjuB`** (starý `z9RwWAm8DBjyQtzr0wQv` je plný). Jako vzor stylu jsou přiložené dvě hotové ikony předmětů: č. 1567 Čerstvá voda s minerály (uzel `kIZjuzNwsDcMdcJtTyFO`, z generace `kKtM0YTlCJuPcajLeWxl`) a č. 1566 Kaštanová kulička (uzel `IMefBxK8LEck0ciILlSS`, z generace `fWqA5tsZFs2DamD5x9lp`). **Čtyři ikony na jeden list 2 × 2** (1 : 1, 2K = 2048 × 2048, neprůhledné pozadí, jedna varianta): samostatná ikona 1 : 1, 1K s těmito dvěma přílohami stojí 131 kreditů (14 × 131 = 1834) a nevešla by se do rozpočtu 1300, list 2K stojí 156 kreditů a dá čtyři ikony v rozlišení obvyklého zdroje 1024 × 1024. Navíc mají ikony jednoho listu jistě stejný obrys, světlo a úhel. Čtvrtý list měl jen dvě potřebné ikony, na volná místa šly náhradní návrhy (otevřená kniha s brkem pro Za parťáka a dřevěný rozcestník pro Přestěhovat); nepoužité, zůstávají jen ve flow. Postup: `creative_generate_image` s `estimate_only` (vytvoří uzel), `creative_update_node` (rozměr, pozadí, prompt, štítek), `creative_run_flow_nodes` s `generations_count` 1, `creative_get_flow_run_status`, stažení `content_url`.

Celkem **4 generace po 156 kreditech = 624 kreditů**, žádná se neopakovala ani neopravovala. Stav účtu před a po: 116 870 → 117 494 použitých kreditů z 121 359.

Převod: z každého listu se vzala čtvrtina po čtvrtině (samolepka = souvislá oblast odlišná od pozadí listu, výřez s okrajem 40 px vložený doprostřed čtverce 1024 × 1024 vyplněného barvou pozadí listu, kreslí se 620–800 px jako u ostatních předmětů) a uložila se jako `branding/hnizdo/ikona-<id>.png`. Ikony jsou v `scripts/hnizdo-art.py` v seznamu `PROFILE_ICONS` (přidané do `ITEMS`), `python3 scripts/hnizdo-art.py ikona-<id> …` z nich udělal `icons/hnizdo/ikona-<id>.webp` stejně jako předměty: vyříznuté pozadí, oříznuté a vycentrované ve čtverci 256 × 256, průhledné, 10–20 kB. Čitelné jsou i ve 24 px na tmavém dřevě (`textura-drevo`) i na světlém pergamenu (`textura-pergamen`). Seznam v `tests/hnizdo-art.test.js` (`ITEMS`) je doplněný.

| č. | soubor | ikona | kde | list |
| --- | --- | --- | --- | --- |
| 1980 | `ikona-moudrost.webp` (15 kB) | Moudrost | vlastnost tvora | A |
| 1981 | `ikona-odvaha.webp` (14 kB) | Odvaha | vlastnost tvora | A |
| 1982 | `ikona-hravost.webp` (12 kB) | Hravost | vlastnost tvora | A |
| 1983 | `ikona-pouto.webp` (10 kB) | Pouto | vlastnost tvora | A |
| 1984 | `ikona-talent.webp` (15 kB) | Talent | řádek Talent v profilu tvora | B |
| 1985 | `ikona-sklad.webp` (18 kB) | Sklad vajec | dlaždice okna Víc | B |
| 1986 | `ikona-album.webp` (18 kB) | Album sbírky | dlaždice okna Víc | B |
| 1987 | `ikona-vyzdoba.webp` (14 kB) | Výzdoba | dlaždice okna Víc | B |
| 1988 | `ikona-partak-strazce.webp` (13 kB) | Parťák a strážce | dlaždice okna Víc | C |
| 1989 | `ikona-za-partaka.webp` (12 kB) | Za parťáka | akce v profilu tvora | C |
| 1990 | `ikona-za-strazce.webp` (16 kB) | Za strážce | akce v profilu tvora | C |
| 1991 | `ikona-prestehovat.webp` (16 kB) | Přestěhovat | akce v profilu sovy v Sovím lese | C |
| 1992 | `ikona-do-lesa.webp` (16 kB) | Do lesa | akce v profilu tvora | D |
| 1993 | `ikona-do-hnizda.webp` (19 kB) | Do hnízda | akce v profilu tvora | D |

Každý list níže obsahuje celý prompt tak, jak šel do uzlu (čtyři ikony v jednom promptu).

### List A (vlastnosti, č. 1980–1983)

Uzel `gnXftAs9nLsW9ZMU1sp7`, generace `P1j4bFHxljhM5ACd4vRf`, 156 kreditů. Přiložit: uzly `kIZjuzNwsDcMdcJtTyFO` (č. 1567) a `IMefBxK8LEck0ciILlSS` (č. 1566), jen jako vzor stylu. 1 : 1, 2K, neprůhledné pozadí.

```text
Sheet of four separate cartoon sticker game icons arranged in a strict 2 × 2 grid, one icon centered in each quadrant (top left, top right, bottom left, bottom right), all four the same size, each filling about 70 % of its quadrant, with wide even empty space between them so they never touch or overlap. All four in exactly the same art style as the two attached item icons (use them ONLY as a style reference, do not copy their objects): thick dark maroon outline of the same weight on every icon, flat bold colors with simple cel shading, the same soft warm light from the upper left with a small glossy highlight, a thin cream-colored sticker border around each object. Each object seen from the front, tilted slightly at most, made of simple bold shapes that stay readable as a tiny 24 px icon, no fine details. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame, no grid lines, no dividers. No text, no letters, no numbers, no logo, no watermark. Top left: a thick closed book with a bright royal blue cover, rounded golden corner caps, a cream page edge and a short golden ribbon bookmark hanging out at the bottom. Top right: a classic pointed heater shield in bright red with a broad golden rim and a simple golden oak leaf emblem in the middle. Bottom left: a single chunky jigsaw puzzle piece in bright orange with round knobs, slightly tilted. Bottom right: a plump glossy heart in warm bright pink with a soft light pink highlight. Square image, aspect ratio 1:1, 2048 × 2048 px. --ar 1:1
```

### 1980. `ikona-moudrost.png` – Moudrost

Kam: vlastnost tvora (dnes lucide book-open, modrá): tlustá zavřená modrá kniha se zlatými rohy a záložkou. Na listu A vlevo nahoře, prompt výše. Ve hře `icons/hnizdo/ikona-moudrost.webp`, 15 kB.

### 1981. `ikona-odvaha.png` – Odvaha

Kam: vlastnost tvora (dnes lucide shield, červená): červený štít se zlatým okrajem a zlatým dubovým listem. Na listu A vpravo nahoře, prompt výše. Ve hře `icons/hnizdo/ikona-odvaha.webp`, 14 kB.

### 1982. `ikona-hravost.png` – Hravost

Kam: vlastnost tvora (dnes lucide puzzle, oranžová): oranžový dílek skládačky. Na listu A vlevo dole, prompt výše. Ve hře `icons/hnizdo/ikona-hravost.webp`, 12 kB.

### 1983. `ikona-pouto.png` – Pouto

Kam: vlastnost tvora (dnes lucide heart, růžová): lesklé růžové srdce. Na listu A vpravo dole, prompt výše. Ve hře `icons/hnizdo/ikona-pouto.webp`, 10 kB.

### List B (talent a dlaždice Víc, č. 1984–1987)

Uzel `IOMQhDXr0L2kXguteQYu`, generace `doC2XfCa9yF5D9ojecyt`, 156 kreditů. Přiložit: uzly `kIZjuzNwsDcMdcJtTyFO` (č. 1567) a `IMefBxK8LEck0ciILlSS` (č. 1566), jen jako vzor stylu. 1 : 1, 2K, neprůhledné pozadí.

```text
Sheet of four separate cartoon sticker game icons arranged in a strict 2 × 2 grid, one icon centered in each quadrant (top left, top right, bottom left, bottom right), all four the same size, each filling about 70 % of its quadrant, with wide even empty space between them so they never touch or overlap. All four in exactly the same art style as the two attached item icons (use them ONLY as a style reference, do not copy their objects): thick dark maroon outline of the same weight on every icon, flat bold colors with simple cel shading, the same soft warm light from the upper left with a small glossy highlight, a thin cream-colored sticker border around each object. Each object seen from the front, tilted slightly at most, made of simple bold shapes that stay readable as a tiny 24 px icon, no fine details. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame, no grid lines, no dividers. No text, no letters, no numbers, no logo, no watermark. Top left: a single animal paw print in warm golden amber, one big rounded pad and four round toe pads, with a soft golden shine. Top right: a small wooden storage crate of light oak planks filled with golden straw, with three eggs peeking out of the straw: one cream with brown speckles, one pale blue and one soft green. Bottom left: a thick closed collector's album with a warm brown leather cover and a golden clasp on the side, three small colorful collectible cards sticking out of its top edge (one with a simple egg picture, one with a feather picture, one plain teal). Bottom right: a single small waving triangular pennant flag with red and golden yellow stripes on a thin brown twig pole, stuck in a small round tuft of green moss. Square image, aspect ratio 1:1, 2048 × 2048 px. --ar 1:1
```

### 1984. `ikona-talent.png` – Talent

Kam: řádek Talent v profilu tvora (dnes lucide paw-print): zlatá tlapka. Kolem krémového okraje má měkkou záři, proto se vyřezává v režimu `STICKER` (vně okraje vše průhledné). Na listu B vlevo nahoře, prompt výše. Ve hře `icons/hnizdo/ikona-talent.webp`, 15 kB.

### 1985. `ikona-sklad.png` – Sklad vajec

Kam: dlaždice okna Víc (dnes lucide archive): dřevěná bedýnka se slámou a třemi vejci. Na listu B vpravo nahoře, prompt výše. Ve hře `icons/hnizdo/ikona-sklad.webp`, 18 kB.

### 1986. `ikona-album.png` – Album sbírky

Kam: dlaždice okna Víc (dnes lucide book-open): hnědé kožené album se zlatou sponou a třemi sběratelskými kartičkami. Na listu B vlevo dole, prompt výše. Ve hře `icons/hnizdo/ikona-album.webp`, 18 kB.

### 1987. `ikona-vyzdoba.png` – Výzdoba

Kam: dlaždice okna Víc (dnes lucide flag): jedna pruhovaná červenožlutá vlaječka na větvičce v trsu mechu (záměrně jiná než girlanda `predmet-vlajecka`). Na listu B vpravo dole, prompt výše. Ve hře `icons/hnizdo/ikona-vyzdoba.webp`, 14 kB.

### List C (parťák, strážce a stěhování, č. 1988–1991)

Uzel `mZS32PrAM2B9fDp1sAQg`, generace `uEI5Ljtl65ShYiSYXNE3`, 156 kreditů. Přiložit: uzly `kIZjuzNwsDcMdcJtTyFO` (č. 1567) a `IMefBxK8LEck0ciILlSS` (č. 1566), jen jako vzor stylu. 1 : 1, 2K, neprůhledné pozadí.

```text
Sheet of four separate cartoon sticker game icons arranged in a strict 2 × 2 grid, one icon centered in each quadrant (top left, top right, bottom left, bottom right), all four the same size, each filling about 70 % of its quadrant, with wide even empty space between them so they never touch or overlap. All four in exactly the same art style as the two attached item icons (use them ONLY as a style reference, do not copy their objects): thick dark maroon outline of the same weight on every icon, flat bold colors with simple cel shading, the same soft warm light from the upper left with a small glossy highlight, a thin cream-colored sticker border around each object. Each object seen from the front, tilted slightly at most, made of simple bold shapes that stay readable as a tiny 24 px icon, no fine details. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame, no grid lines, no dividers. No text, no letters, no numbers, no logo, no watermark. Top left: a forest green shield with a golden rim, with a deep purple graduation cap with a golden tassel sitting jauntily on its top edge. Top right: a deep purple graduation cap (square mortarboard) with a golden tassel, with a cream quill feather tucked under it at the side. Bottom left: a forest green shield with a golden rim, in its middle a small round brown twig nest holding one cream egg with brown speckles. Bottom right: two short brown oak branches with a few green leaves, one lower on the left and one higher on the right, and a bold golden curved arrow arching from the lower branch up to the higher branch. Square image, aspect ratio 1:1, 2048 × 2048 px. --ar 1:1
```

### 1988. `ikona-partak-strazce.png` – Parťák a strážce

Kam: dlaždice okna Víc (dnes lucide shield-check): zelený štít strážce s fialovou čepičkou absolventa parťáka, spojuje obě role. Na listu C vlevo nahoře, prompt výše. Ve hře `icons/hnizdo/ikona-partak-strazce.webp`, 13 kB.

### 1989. `ikona-za-partaka.png` – Za parťáka

Kam: akce v profilu tvora (tvor se učí s hráčem): fialová čepička absolventa se zlatým střapcem a krémovým brkem. Na listu C vpravo nahoře, prompt výše. Ve hře `icons/hnizdo/ikona-za-partaka.webp`, 12 kB.

### 1990. `ikona-za-strazce.png` – Za strážce

Kam: akce v profilu tvora (tvor hlídá hnízdo): zelený štít se zlatým okrajem, uprostřed hnízdečko s kropenatým vejcem. Na listu C vlevo dole, prompt výše. Ve hře `icons/hnizdo/ikona-za-strazce.webp`, 16 kB.

### 1991. `ikona-prestehovat.png` – Přestěhovat

Kam: akce v profilu sovy v Sovím lese (dříve „Přesadit“, přesun na jinou větev; dnes lucide map-pin): dvě dubové větvičky a zlatá šipka z nižší na vyšší. Na listu C vpravo dole, prompt výše. Ve hře `icons/hnizdo/ikona-prestehovat.webp`, 16 kB.

### List D (do lesa a do hnízda, č. 1992–1993)

Uzel `uOniTesXGNR3EhLW1ZTC`, generace `27wrvexfcJA8rRoSutRP`, 156 kreditů. Přiložit: uzly `kIZjuzNwsDcMdcJtTyFO` (č. 1567) a `IMefBxK8LEck0ciILlSS` (č. 1566), jen jako vzor stylu. 1 : 1, 2K, neprůhledné pozadí.

```text
Sheet of four separate cartoon sticker game icons arranged in a strict 2 × 2 grid, one icon centered in each quadrant (top left, top right, bottom left, bottom right), all four the same size, each filling about 70 % of its quadrant, with wide even empty space between them so they never touch or overlap. All four in exactly the same art style as the two attached item icons (use them ONLY as a style reference, do not copy their objects): thick dark maroon outline of the same weight on every icon, flat bold colors with simple cel shading, the same soft warm light from the upper left with a small glossy highlight, a thin cream-colored sticker border around each object. Each object seen from the front, tilted slightly at most, made of simple bold shapes that stay readable as a tiny 24 px icon, no fine details. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame, no grid lines, no dividers. No text, no letters, no numbers, no logo, no watermark. Top left: a small leafy green oak tree and a dark green fir tree side by side on a little round grassy mound, and a bold golden curved arrow pointing toward the trees from the left. Top right: a cozy round bird nest woven of brown twigs and lined with green moss, and a bold golden curved arrow pointing down into the nest from above. Bottom left: an open book with warm brown covers and cream pages, with a cream quill feather lying across the pages. Bottom right: a small wooden signpost on a brown twig pole with one arrow-shaped wooden board pointing to the right, decorated with a green oak leaf. Square image, aspect ratio 1:1, 2048 × 2048 px. --ar 1:1
```

### 1992. `ikona-do-lesa.png` – Do lesa

Kam: akce v profilu tvora (pustit do Sovího lesa): dub a smrk na travnatém pahorku, zlatá šipka k nim zleva. Na listu D vlevo nahoře, prompt výše. Ve hře `icons/hnizdo/ikona-do-lesa.webp`, 16 kB.

### 1993. `ikona-do-hnizda.png` – Do hnízda

Kam: akce v profilu tvora (vzít do hnízda; dnes se používá `ikona-hnizdo.webp`): spletené hnízdo s mechem a zlatá šipka shora dovnitř. Na listu D vpravo nahoře, prompt výše. Ve hře `icons/hnizdo/ikona-do-hnizda.webp`, 19 kB.
