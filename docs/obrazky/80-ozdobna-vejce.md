## 80. Hnízda: 12 ozdobných vzácných vajec přes Gemini (č. 2404–2415)

Dvanáct ozdobných vzorů vzácného vejce (`docs/sovicka/63-ozdobna-vejce.md`, schéma 85). Stejná pravidla jako oddíly 42 a 79: šedá skořápka s čistě modrou
ozdobou `#2060ff`, tmavě vínový obrys, krémový okraj, pozadí `#2d3034`, stojí na neviditelné čáře v 88 % výšky, barvy doplní hra přebarvením
maskami (`scripts/hnizdo-art.py`, seznam `EGGS`). **Stav: dodáno, zapojeno.**

**Zdroj a cena:** Gemini, model Nano Banana 2 Lite (`lite`), 1K. Dávka (`submit_image_batch`) o 12 promptech jen podle textu, bez předlohy: asi 0,20 $,
12 z 12 hezkých, dávka běžela asi 12 minut. U tří vajec (krystalové, krajkové, plamenové) ozdoba přesahovala přes obrys vejce (krystaly, koruna z krajky,
plameny okolo), takže převodní skript ve vejci vzor nenašel. Ta tři se přegenerovala přes `generate_image` (3 × 0,034 $) s přidaným řádkem
`IMPORTANT: the whole decoration must lie completely inside the egg outline; nothing may extend beyond the egg silhouette` a použila se nová verze.
Celkem asi 0,30 $, ElevenLabs kredity se nepoužily. Zásada na příště: ozdoba vzácného vejce musí být celá uvnitř obrysu.

Společná část promptu (před `Subject`): `Cartoon sticker illustration: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark.` Za `Subject` následuje popis vejce, věta `Rich, detailed, polished, very pretty.` a barvy: `Colors: the eggshell must be light neutral grey #cfcfcf with lighter highlights and darker grey shading only, and every ornament must be pure saturated blue #2060ff; no other colors on the egg. The egg stands upright, slightly turned to the right, its bottom resting on an invisible line at about 88 % of the image height; no nest, no straw, no shadow. Square image 1:1.`

### 2404. `vejce-ovalne-krystalove.png`

Kam: Hnízdo – vzácné vejce (tvar a vzor `ovalne-krystalove`).

```text
Subject: a beautiful precious-looking oval bird egg with a clean smooth egg silhouette whose shell looks like a faceted crystal geode: the grey shell is cut into many glossy angular facets, and a cluster of pointed blue crystals is painted ON the lower part of the shell, with a few small blue crystal shards higher up. All crystals completely inside the egg outline.
```

### 2405. `vejce-ovalne-mrazive.png`

Kam: Hnízdo – vzácné vejce (tvar a vzor `ovalne-mrazive`).

```text
Subject: a beautiful oval bird egg covered with delicate frost: branching fern-like frost crystals and tiny six-pointed snowflakes spread elegantly over the whole shell, like a frozen winter window.
```

### 2406. `vejce-ovalne-perlove.png`

Kam: Hnízdo – vzácné vejce (tvar a vzor `ovalne-perlove`).

```text
Subject: a beautiful oval bird egg with a smooth pearly glossy shell, decorated with two elegant curved strings of round blue pearls draped across the shell, each pearl with a tiny white shine, and a few loose pearls scattered between them.
```

### 2407. `vejce-ovalne-krajkove.png`

Kam: Hnízdo – vzácné vejce (tvar a vzor `ovalne-krajkove`).

```text
Subject: a beautiful oval bird egg with a smooth silhouette decorated with fine ornamental lace filigree painted ON the shell: a wide symmetrical band of swirling scrollwork, tiny flowers and curling leaves around the middle, and a smaller matching lace motif near the top and bottom. Whole decoration completely inside the egg outline.
```

### 2408. `vejce-ovalne-vitrazove.png`

Kam: Hnízdo – vzácné vejce (tvar a vzor `ovalne-vitrazove`).

```text
Subject: a beautiful oval bird egg designed like a stained glass window: the shell is divided into many irregular curved glass panes by thin grey leading lines, about half of the panes filled with solid blue glass, the others left light grey, with glossy highlights.
```

### 2409. `vejce-kulate-hvezdne.png`

Kam: Hnízdo – vzácné vejce (tvar a vzor `kulate-hvezdne`).

```text
Subject: a beautiful small almost perfectly round bird egg like a tiny night sky: a large blue spiral galaxy swirl in the middle, surrounded by many small blue four-pointed sparkle stars and little dots of different sizes.
```

### 2410. `vejce-ovalne-pavi.png`

Kam: Hnízdo – vzácné vejce (tvar a vzor `ovalne-pavi`).

```text
Subject: a beautiful oval bird egg decorated with three large peacock feather eyes (teardrop-shaped feather eyes with concentric rings and a round center) arranged around the shell, with thin flowing feather barbs between them.
```

### 2411. `vejce-velke-mandalove.png`

Kam: Hnízdo – vzácné vejce (tvar a vzor `velke-mandalove`).

```text
Subject: a beautiful big wide heavy bird egg with a broad rounded shape, decorated with a large symmetrical mandala in the center: concentric rings of petals, dots and tiny triangles radiating outward, with small matching ornaments on the upper and lower parts of the shell.
```

### 2412. `vejce-ovalne-girlandove.png`

Kam: Hnízdo – vzácné vejce (tvar a vzor `ovalne-girlandove`).

```text
Subject: a beautiful oval bird egg decorated with a lush flower garland: a wavy vine with leaves and several open blossoms winding diagonally around the shell from top to bottom, with a few tiny buds and petals falling along it.
```

### 2413. `vejce-ovalne-vejirove.png`

Kam: Hnízdo – vzácné vejce (tvar a vzor `ovalne-vejirove`).

```text
Subject: a beautiful oval bird egg in elegant art deco style: a stack of overlapping fan-shaped scallops (seigaiha / art deco fan pattern) covering the whole shell in neat rows, with thin concentric arcs inside each fan, drawn as solid blue lines.
```

### 2414. `vejce-protahle-plamenove.png`

Kam: Hnízdo – vzácné vejce (tvar a vzor `protahle-plamenove`).

```text
Subject: a beautiful long slender elongated bird egg with one end noticeably more pointed, with a clean smooth egg silhouette, and tall dancing flames painted ON the shell rising from the lower part of the egg, several flame tongues of different heights drawn as solid blue shapes with a smaller inner flame shape left grey. All flames completely inside the egg outline.
```

### 2415. `vejce-kulate-mesicni.png`

Kam: Hnízdo – vzácné vejce (tvar a vzor `kulate-mesicni`).

```text
Subject: a beautiful small almost perfectly round bird egg with a celestial moon theme: a big crescent moon in the center, a few small crescent moons and five-pointed stars around it, and tiny dots like stardust.
```

