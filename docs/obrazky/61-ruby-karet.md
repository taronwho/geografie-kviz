## 61. Hnízdo – ruby karet podle vzácnosti (č. 1960–1968)

**Stav: vygenerováno, zapojeno (1. 12. 2026).** Přání hráče: každá vzácnost karty má vlastní rub, takže rub **napoví vzácnost už při odhalení** (karta přiletí rubem své vzácnosti). Pravidla `docs/SOVICKA.md` oddíl 24 (Odhalení), výběr rubu jediná funkce `Cards.backOf(tier)` v `nest-cards.js` (id `karta-rub-<id>`, třídy `hn-card-back hn-card-back-<id>`, cesta), vzhled `src/input.css` `.hn-card-back-<id>`. Používá se při odhalení (`nest-cards-ui.js` `revealHtml`), v Albu stylů karet (kapsa a vyjmutá karta stylu, který už žádný tvor nemá, `nest-binder.js`) a ve vývojářských nástrojích karet (řádek Ruby karet podle vzácnosti). Logo Mudrlanta se do prázdného medailonu vkládá v CSS/HTML jako u č. 1581 (u Mega vzácné menší, 25 % šířky, medailon je menší). Od Legendární výš má rub jemný přejíždějící lesk (`.hn-card-back-shine`, jen transform a opacity, při „omezit pohyb“ stojí). Starý společný rub `karta-rub.webp` (č. 1581) zůstává jako náhrada pro neznámou vzácnost.

S vyšší vzácností dražší materiál a bohatší ornament, barvy podle barev vzácností (`--hn-tier`). Hráč v zadání vyjmenoval 8 vzácností a Obyčejné dal zelené plátno; vzácností je ale 9 (`nest-cards.js` `TIERS`) a zelená je barva Neobvyklé, Obyčejná má barvu bílou. Proto Obyčejná dostala světlé stříbrošedé plátno s cínovými rohy a zelené plátno s mosaznými rohy patří Neobvyklé.

Vznikly v Seedream 5.5 (ElevenLabs) v novém flow **„Mudrlant – ruby karet“ `tNoZ5BvZOz3CDmhEF6xa`** (starý `z9RwWAm8DBjyQtzr0wQv` je plný; uzly pojmenované `<č.> <soubor>`), vždy jedna varianta, 1000 × 1400 px (vlastní rozměr), 1K, neprůhledné pozadí. Postup jako u č. 1581: `creative_generate_image` s `estimate_only` (vytvoří uzel), `creative_update_node` (rozměr a štítek), `creative_run_flow_nodes` s `generations_count` 1, `creative_get_flow_run_status`, stažení `content_url`. Rub č. 1581 je v novém flow jako uzel obrázku `7Np2KYyyUFcxlNTCCHNw` (z jeho `generation_id` `02nfUeNyM0ESYvYghy8g`) a jako reference kompozice je **přiložený ke čtyřem rubům** (Vzácná, Epická, Legendární, Neuvěřitelně vzácná): s přílohou stojí rub 102 kreditů, bez ní 73, a se všemi devíti přílohami (916) by se nevešel rozpočet 800. Ostatní pět rubů má kompozici celou popsanou v promptu (rám kolem dokola, prázdný kulatý medailon uprostřed).

Celkem **9 generací = 773 kreditů** (4 × 102 + 5 × 73), žádná se neopakovala ani neopravovala (všech devět je symetrických, bez textu a zvířat, s prázdným medailonem uprostřed). Stav účtu před a po: 115 068 → 116 380 použitých kreditů z 121 359; rozdíl je větší, protože ve stejné chvíli generovaly i souběžné úkoly.

Převod (Pillow, jako u č. 1581): ořez o bílé zaoblené rohy (18 px ze stran, 25 px nahoře a dole, 964 × 1350 = 5 : 7), zbytek bílého zaoblení v rozích přebarvený barvou karty kousek uvnitř, zmenšení na 480 × 672, WebP kvalita 80 (Neobvyklá 75, ať je pod 95 kB) → `icons/textury/karta-rub-<id>.webp` (25–90 kB, dohromady asi 560 kB). **Nejsou v předběžném seznamu `sw.js`**: CSS je načte, až když se rub opravdu ukáže (odhalení, kapsa alba), a pak je uloží běžná mezipaměť obrázků.

Každý blok níže obsahuje celý prompt tak, jak šel do uzlu.

### 1960. `karta-rub-zakladni.webp` – rub vzácnosti Základní

Kam: rub karty vzácnosti Základní (`.hn-card-back-zakladni`): prostá hnědá lepenka, dvě tenké linky, malé čtverečky v rozích. Bez přílohy. 1000 × 1400 px, 1K. Uzel `dc2hbOv2VHWAx2Vf3k6v`, 73 kreditů, ve hře 25 kB.

```text
The back side of a collectible trading card, flat front view filling the entire image edge to edge, no perspective, no table, no shadow around it, no rounded outside corners (the image itself is the card face). Material: plain simple brown kraft cardboard with a soft fibrous paper texture, a slightly cool grey-brown tone, very modest and humble. A simple thin border of two plain darker brown printed lines inset from the edges, small plain square corner marks, no other ornaments. The center medallion is a plain slightly darker cardboard circle with one thin dark brown ring. In the exact center a large round medallion about 40 % of the card width, its inside plain and calm, left completely empty for a logo to be placed later. Perfectly symmetric left-right and top-bottom, crisp details, cozy fantasy game quality, vertical card. No text, no letters, no numbers, no logo, no owl, no animals, no characters, no watermark.
```

### 1961. `karta-rub-obycejna.webp` – rub vzácnosti Obyčejná

Kam: rub karty vzácnosti Obyčejná (`.hn-card-back-obycejna`): světlé stříbrošedé plátno, prošití, cínové rohy. Bez přílohy. 1000 × 1400 px, 1K. Uzel `mkuo4q4gCuMpPQtpr8Ml`, 73 kreditů, ve hře 90 kB.

```text
The back side of a collectible trading card, flat front view filling the entire image edge to edge, no perspective, no table, no shadow around it, no rounded outside corners (the image itself is the card face). Material: clean pale silver-grey and off-white woven linen book cloth with a fine visible weave, bright and neat. A simple border of light grey stitching inset from the edges, small plain polished pewter-silver metal corner caps on all four corners, a few tiny simple dot ornaments. The center medallion is a smooth pale grey linen circle with a thin plain pewter ring. In the exact center a large round medallion about 40 % of the card width, its inside plain and calm, left completely empty for a logo to be placed later. Perfectly symmetric left-right and top-bottom, crisp details, cozy fantasy game quality, vertical card. No text, no letters, no numbers, no logo, no owl, no animals, no characters, no watermark.
```

### 1962. `karta-rub-neobvykla.webp` – rub vzácnosti Neobvyklá

Kam: rub karty vzácnosti Neobvyklá (`.hn-card-back-neobvykla`): zelené plátno, mosazné rohy s lístky, nýtky. Bez přílohy. 1000 × 1400 px, 1K. Uzel `yBV6uhrkHNQIQDO2sBfk`, 73 kreditů, ve hře 88 kB.

```text
The back side of a collectible trading card, flat front view filling the entire image edge to edge, no perspective, no table, no shadow around it, no rounded outside corners (the image itself is the card face). Material: fresh leaf-green sturdy canvas cloth with a visible woven texture. A neat border of cream stitching and a thin brass line inset from the edges, polished brass metal corner protectors on all four corners with small simple engraved leaf motifs, a few small brass rivets along the border. The center medallion is a darker green canvas circle with a simple brass ring. In the exact center a large round medallion about 40 % of the card width, its inside plain and calm, left completely empty for a logo to be placed later. Perfectly symmetric left-right and top-bottom, crisp details, cozy fantasy game quality, vertical card. No text, no letters, no numbers, no logo, no owl, no animals, no characters, no watermark.
```

### 1963. `karta-rub-vzacna.webp` – rub vzácnosti Vzácná

Kam: rub karty vzácnosti Vzácná (`.hn-card-back-vzacna`): královsky modrý samet se stříbrnou filigránskou výšivkou. Přiložit rub č. 1581 (reference kompozice). 1000 × 1400 px, 1K. Uzel `DAcFG7x9tcfpnri5dPBS`, 102 kreditů, ve hře 56 kB.

```text
The back side of a collectible trading card, flat front view filling the entire image edge to edge, no perspective, no table, no shadow around it, no rounded outside corners (the image itself is the card face). Use the attached card back only as a guide for the layout (a decorative frame along all four edges and a large empty round medallion in the exact center); the materials, colors and ornaments must be completely different, as described here. Material: deep royal blue soft velvet with a gentle sheen. A symmetric frame of delicate silver filigree embroidery with curling vines, tiny leaves and small feathers along the border, fine silver thread swirls in the corners, small silver beads. The center medallion is a smooth dark blue velvet circle with a double ring of silver embroidered thread. In the exact center a large round medallion about 40 % of the card width, its inside plain and calm, left completely empty for a logo to be placed later. Perfectly symmetric left-right and top-bottom, crisp details, cozy fantasy game quality, vertical card. No text, no letters, no numbers, no logo, no owl, no animals, no characters, no watermark.
```

### 1964. `karta-rub-epicka.webp` – rub vzácnosti Epická

Kam: rub karty vzácnosti Epická (`.hn-card-back-epicka`): tmavě fialová s ametystovými krystaly a stříbrem. Přiložit rub č. 1581 (reference kompozice). 1000 × 1400 px, 1K. Uzel `zPCLeDvlN5qlh6C3tTHG`, 102 kreditů, ve hře 44 kB.

```text
The back side of a collectible trading card, flat front view filling the entire image edge to edge, no perspective, no table, no shadow around it, no rounded outside corners (the image itself is the card face). Use the attached card back only as a guide for the layout (a decorative frame along all four edges and a large empty round medallion in the exact center); the materials, colors and ornaments must be completely different, as described here. Material: rich deep violet purple satin-leather with a subtle sheen. A symmetric ornate frame of dark silver metal set with clusters of faceted glowing amethyst crystals in the four corners and small amethyst gems along the border, thin curling violet metal scrollwork between them, a faint fine radial pattern in the background. The center medallion is a smooth dark violet circle with a ring of tiny amethyst crystals and a thin silver rim. In the exact center a large round medallion about 40 % of the card width, its inside plain and calm, left completely empty for a logo to be placed later. Perfectly symmetric left-right and top-bottom, crisp details, cozy fantasy game quality, vertical card. No text, no letters, no numbers, no logo, no owl, no animals, no characters, no watermark.
```

### 1965. `karta-rub-legendarni.webp` – rub vzácnosti Legendární

Kam: rub karty vzácnosti Legendární (`.hn-card-back-legendarni`): tmavě rudá kůže se zlatou ražbou a mřížkou, jemný třpyt. Přiložit rub č. 1581 (reference kompozice). 1000 × 1400 px, 1K. Uzel `eUUoTpCNhQG1RFMhjOj2`, 102 kreditů, ve hře 66 kB.

```text
The back side of a collectible trading card, flat front view filling the entire image edge to edge, no perspective, no table, no shadow around it, no rounded outside corners (the image itself is the card face). Use the attached card back only as a guide for the layout (a decorative frame along all four edges and a large empty round medallion in the exact center); the materials, colors and ornaments must be completely different, as described here. Material: luxurious deep dark crimson red leather. A symmetric richly embossed gold frame with stamped gold baroque scrollwork, laurel leaves and feathers along the border, heavy ornamental gold corner pieces, a fine gold-tooled diamond lattice pattern pressed into the red leather background. The center medallion is a smooth dark red leather circle with a thick raised polished gold double ring with tiny embossed beads. In the exact center a large round medallion about 40 % of the card width, its inside plain and calm, left completely empty for a logo to be placed later. Perfectly symmetric left-right and top-bottom, crisp details, cozy fantasy game quality, vertical card. No text, no letters, no numbers, no logo, no owl, no animals, no characters, no watermark.
```

### 1966. `karta-rub-extremni.webp` – rub vzácnosti Extrémně vzácná

Kam: rub karty vzácnosti Extrémně vzácná (`.hn-card-back-extremni`): růžová perleť, růžové a žluté zlato, drahokamy a perly, jemný třpyt. Bez přílohy. 1000 × 1400 px, 1K. Uzel `lFG6StyLXxqv1IuBWcG2`, 73 kreditů, ve hře 67 kB.

```text
The back side of a collectible trading card, flat front view filling the entire image edge to edge, no perspective, no table, no shadow around it, no rounded outside corners (the image itself is the card face). Material: shimmering pink mother-of-pearl with soft iridescent rose, lilac and cream reflections. A symmetric ornate frame of polished rose gold and yellow gold filigree with flowing curls and tiny feathers, set with small sparkling pink sapphires, white diamonds and pearls along the border, large jeweled gold ornaments in the four corners. The center medallion is a smooth pale pink pearl circle with a gold ring set with a circle of tiny diamonds. In the exact center a large round medallion about 40 % of the card width, its inside plain and calm, left completely empty for a logo to be placed later. Perfectly symmetric left-right and top-bottom, crisp details, cozy fantasy game quality, vertical card. No text, no letters, no numbers, no logo, no owl, no animals, no characters, no watermark.
```

### 1967. `karta-rub-neuveritelna.webp` – rub vzácnosti Neuvěřitelně vzácná

Kam: rub karty vzácnosti Neuvěřitelně vzácná (`.hn-card-back-neuveritelna`): tyrkysový opál s duhovými záblesky a hvězdičkami, bílé zlato, jemný třpyt. Přiložit rub č. 1581 (reference kompozice). 1000 × 1400 px, 1K. Uzel `V7UpxxJqiHtaeqvkVvuL`, 102 kreditů, ve hře 50 kB.

```text
The back side of a collectible trading card, flat front view filling the entire image edge to edge, no perspective, no table, no shadow around it, no rounded outside corners (the image itself is the card face). Use the attached card back only as a guide for the layout (a decorative frame along all four edges and a large empty round medallion in the exact center); the materials, colors and ornaments must be completely different, as described here. Material: polished precious opal with a glowing play of colors, mostly turquoise, aqua and teal with flashes of violet, pink and gold, like a rainbow trapped in stone. A symmetric delicate frame of white gold with tiny sparkling star shapes and small four-pointed twinkling stars scattered along the border, star-shaped opal gems in the four corners. The center medallion is a smooth darker teal opal circle with a thin white gold ring and a ring of tiny stars. In the exact center a large round medallion about 40 % of the card width, its inside plain and calm, left completely empty for a logo to be placed later. Perfectly symmetric left-right and top-bottom, crisp details, cozy fantasy game quality, vertical card. No text, no letters, no numbers, no logo, no owl, no animals, no characters, no watermark.
```

### 1968. `karta-rub-mega.webp` – rub vzácnosti Mega vzácná

Kam: rub karty vzácnosti Mega vzácná (`.hn-card-back-mega`): kosmická duhová mlhovina se stříbrným rámem, rychlejší třpyt, menší logo (25 %). Bez přílohy. 1000 × 1400 px, 1K. Uzel `XVF6pbEst6uiMADfgX45`, 73 kreditů, ve hře 70 kB.

```text
The back side of a collectible trading card, flat front view filling the entire image edge to edge, no perspective, no table, no shadow around it, no rounded outside corners (the image itself is the card face). Material: a deep cosmic space nebula in vivid rainbow colors, glowing clouds of magenta, violet, blue, turquoise, green, gold and orange swirling around the card, countless tiny bright stars and a few small sparkling galaxies. A symmetric heavy ornate polished silver frame with crisp engraved scrollwork and small star bursts, large radiant silver star ornaments set with rainbow crystals in the four corners. The center medallion is a calm smooth dark starry indigo circle with a thick bright silver ring edged with a thin rainbow glow. In the exact center a large round medallion about 40 % of the card width, its inside plain and calm, left completely empty for a logo to be placed later. Perfectly symmetric left-right and top-bottom, crisp details, cozy fantasy game quality, vertical card. No text, no letters, no numbers, no logo, no owl, no animals, no characters, no watermark.
```
