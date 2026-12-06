## 66. Hnízdo – kožené sběratelské album: roh, kroužky, erb a karton listu (č. 2019–2022)

**Stav: vygenerováno, zapojeno (6. 12. 2026).** Přání hráče: album má vypadat jako skutečné kožené kroužkové album, ne jako náčrt (`docs/SOVICKA.md` oddíl 35, `nest-binder.js`, `src/input.css` `.hn-book*`). Kůže desek zůstává `textura-kuze.webp` (oddíl 55), přebarvená v CSS podle barvy alba (`background-blend-mode: luminosity`); prošití, záložky, kapsy, lesk fólie, stíny a otáčení listu jsou CSS.

Vznikly v Seedream 5.5 (ElevenLabs, flow `es9hh0l02D42nA6t1Qu3`), každý obrázek **jednou** (jedna varianta, žádné opakování ani oprava), 4 generace po 98 kreditech = **392 kreditů**. Roh, kroužky a erb s průhledným pozadím přímo z modelu.

Převod (Python, Pillow a SciPy): průhledné obrázky oříznuté na obsah (jen souvislé části nad 2000 px, ať drobný šum v alfě nezvětší ořez), zmenšené Lanczosem, WebP q80 s alfou q90. Karton: čtvercový výřez 1400 px ze středu zmenšený na 512 × 512, navazující do všech stran (prolnutí s obrázkem posunutým o půl, váha podle vzdálenosti od okraje), WebP q76 bez průhlednosti. Zdroje se do repozitáře neukládají. Hlídá `tests/hnizdo-art.test.js` (rozměr, průhlednost, velikost, použití v CSS).

| č. | soubor | co | rozměr |
| --- | --- | --- | --- |
| 2019 | `icons/hnizdo/album-roh.webp` (8 kB) | mosazný roh desek (levý horní, ostatní rohy zrcadlí CSS) | 192 × 187, průhledný |
| 2020 | `icons/hnizdo/album-krouzky.webp` (18 kB) | mosazná kroužková mechanika se třemi kroužky | 134 × 600, průhledná |
| 2021 | `icons/hnizdo/album-erb.webp` (80 kB) | zlatý erb titulního listu a desek (prázdný ovál na název) | 560 × 312, průhledný |
| 2022 | `icons/hnizdo/album-list.webp` (3 kB) | krémový karton listu, bezešvá dlaždice | 512 × 512 |

### 2019. `album-roh.webp`

```text
A single antique brass book corner protector for the top-left corner of a leather album cover, isolated object on a fully transparent background, flat straight-on front view, no perspective. Triangular corner piece with two straight outer edges meeting at a right angle (top edge and left edge), the inner edge an elegant curved scalloped filigree with small engraved leaves and a tiny feather motif, a small domed rivet, warm polished gold-brass with soft highlights and subtle patina in the engravings. Cozy fantasy game quality, crisp details. No shadow, no background, no text, no other objects.
```

### 2020. `album-krouzky.webp`

```text
A vertical ring binder mechanism for a collector's card album, isolated object on a fully transparent background, flat straight-on front view, tall narrow composition centered. A narrow vertical polished brass-gold metal spine plate with three evenly spaced closed D-shaped binder rings (top, middle, bottom) curving out to the right, small rivets on the plate, warm metallic highlights and soft reflections, slightly worn antique brass. Cozy fantasy game quality, crisp details. No shadow, no paper, no background, no text, no other objects.
```

### 2021. `album-erb.webp`

```text
An ornate gold-foil embossed title cartouche for the front cover of a leather collector's album, isolated on a fully transparent background, flat straight-on front view, perfectly symmetric left-right. A horizontal oval-rectangular frame made of thin gold filigree lines with small oak leaves, acorns and feathers, a tiny star at the top center, the inside of the frame completely empty (transparent) for a title to be written later. Shiny warm gold leaf with slight embossed relief. Cozy fantasy game quality, crisp details. No text, no letters, no owl, no background, no shadow.
```

### 2022. `album-list.webp`

```text
Seamless tileable texture, top-down flat scan, no perspective, even illumination across the whole square: heavy warm ivory cream cardstock paper of a collector's album page, fine natural paper fibers, very subtle felt grain and tiny flecks, soft matte, slightly warm. No objects, no border, no frame, no text, no vignette, no folds. The pattern must tile seamlessly on all four edges.
```
