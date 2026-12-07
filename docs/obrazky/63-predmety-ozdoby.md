## 63. Hnízdo – nové předměty a ozdoby, nový polštářek (č. 1994–2005)

**Stav: vygenerováno, zatím nezapojeno (5. 12. 2026).** Dvanáct ikon předmětů ve stylu ikon z oddílu 62: lék Kytička z bylinek na parazity (`vonave-bylinky`), nový Mechový polštářek (č. 1995, nahrazuje č. 663, který vypadal jako další zelený kopeček mechu a pletl se s materiálem `predmet-mech`) a deset ozdob hnízda. Ozdoby mají jméno `predmet-<id>` jako ostatní předměty, protože hra bere obrázek každého předmětu z `${ART}/predmet-${id}.webp` (stejně jako `predmet-venecek` a `predmet-lucernicka`). Zlatý zvonek je `predmet-zvonek-zlaty`, protože `predmet-zvonecek` je hračka (č. 660).

Vznikly v Seedream 5.5 (ElevenLabs) ve stejném flow jako oddíl 62, **„Mudrlant – ikony profilu“ `lNgFzvE3Ag3YwcHXrjuB`**, se stejnými přílohami (vzor stylu č. 1567 uzel `kIZjuzNwsDcMdcJtTyFO` a č. 1566 uzel `IMefBxK8LEck0ciILlSS`), **čtyři ikony na list 2 × 2** (1 : 1, 2K = 2048 × 2048, neprůhledné pozadí, jedna varianta). Prompt listu je slovo od slova prompt listu D, vyměněné jsou jen popisy čtyř předmětů. Postup stejný: `creative_generate_image` s `estimate_only` (vytvoří uzel, napojí přílohy), `creative_update_node` (rozměr, pozadí, štítek), `creative_run_flow_nodes` s `generations_count` 1, `creative_get_flow_run_status`, stažení `content_url`.

Celkem **3 generace po 156 kreditech = 468 kreditů**, žádná se neopakovala ani neopravovala. Stav účtu před a po: 117 494 → 117 962 použitých kreditů z 121 359.

Převod jako v oddílu 62: z každé čtvrtiny listu se vzala souvislá oblast odlišná od pozadí listu, výřez s okrajem 40 px vložený doprostřed čtverce 1024 × 1024 vyplněného barvou pozadí listu, uložený jako `branding/hnizdo/predmet-<id>.png`. Předměty `predmet-*.png` bere `scripts/hnizdo-art.py` sám (bez úpravy skriptu), `python3 scripts/hnizdo-art.py predmet-vonave-bylinky predmet-polstarek …` z nich udělal `icons/hnizdo/predmet-<id>.webp`: vyříznuté pozadí, oříznuté a vycentrované ve čtverci 256 × 256, průhledné, 12–21 kB. Na světlém (`#f5efe4`) i tmavém (`#1f2226`) pozadí bez tmavých lemů, žádná nepotřebuje režim `STICKER`.

| č. | soubor | předmět | list |
| --- | --- | --- | --- |
| 1994 | `predmet-vonave-bylinky.webp` (21 kB) | Kytička z bylinek | E |
| 1995 | `predmet-polstarek.webp` (13 kB) | Mechový polštářek | E |
| 1996 | `predmet-pernikove-srdce.webp` (15 kB) | Perníkové srdce | E |
| 1997 | `predmet-hribek.webp` (15 kB) | Hříbek | E |
| 1998 | `predmet-sisky.webp` (21 kB) | Šišky | F |
| 1999 | `predmet-hvezdicky.webp` (12 kB) | Hvězdičky | F |
| 2000 | `predmet-zvonek-zlaty.webp` (15 kB) | Zlatý zvonek | F |
| 2001 | `predmet-musle.webp` (14 kB) | Mušle | F |
| 2002 | `predmet-dyne.webp` (16 kB) | Dýně | G |
| 2003 | `predmet-listi.webp` (12 kB) | Podzimní listí | G |
| 2004 | `predmet-kraslice.webp` (17 kB) | Kraslice | G |
| 2005 | `predmet-lampion.webp` (12 kB) | Lampion | G |

Každý list níže obsahuje celý prompt tak, jak šel do uzlu (čtyři ikony v jednom promptu).

### List E (léky, spánek, výzdoba, č. 1994–1997)

Uzel `mgh2neIbrakXUUcj5zMI`, generace `nlJ1TZF37WUJY1aSAl5g`, 156 kreditů. Přiložit: uzly `kIZjuzNwsDcMdcJtTyFO` (č. 1567) a `IMefBxK8LEck0ciILlSS` (č. 1566), jen jako vzor stylu. 1 : 1, 2K, neprůhledné pozadí.

```text
Sheet of four separate cartoon sticker game icons arranged in a strict 2 × 2 grid, one icon centered in each quadrant (top left, top right, bottom left, bottom right), all four the same size, each filling about 70 % of its quadrant, with wide even empty space between them so they never touch or overlap. All four in exactly the same art style as the two attached item icons (use them ONLY as a style reference, do not copy their objects): thick dark maroon outline of the same weight on every icon, flat bold colors with simple cel shading, the same soft warm light from the upper left with a small glossy highlight, a thin cream-colored sticker border around each object. Each object seen from the front, tilted slightly at most, made of simple bold shapes that stay readable as a tiny 24 px icon, no fine details. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame, no grid lines, no dividers. No text, no letters, no numbers, no logo, no watermark. Top left: a small bundle of fresh aromatic herb sprigs, purple lavender, white yarrow flower heads and green mint leaves, tied together with a brown twine bow. Top right: a plump soft square cream linen pillow with stitched seams and four little corner tufts, a few small tufts of green moss peeking out of one seam and a tiny sprig of white flowers on top; it must read clearly as a pillow, mostly cream and beige, not a green mound. Bottom left: a gingerbread heart cookie with white icing swirls, hanging on a red ribbon loop. Bottom right: a cute small bolete mushroom with a round brown cap and a thick cream stem, with a fallen oak leaf at its base. Square image, aspect ratio 1:1, 2048 × 2048 px. --ar 1:1
```

### 1994. `predmet-vonave-bylinky.png` – Kytička z bylinek (lék na parazity)

Kam: Hnízdo – lék na parazity (Tržnice, Léky; inventář pod Léky): svazeček levandule, řebříčku a máty převázaný provázkem. Na listu E vlevo nahoře, prompt výše. Ve hře `icons/hnizdo/predmet-vonave-bylinky.webp`, 21 kB.

### 1995. `predmet-polstarek.png` – Mechový polštářek (spánek) – náhrada č. 663

Kam: Hnízdo – předmět na spánek (zásoba, odměny, obchod): krémový lněný polštářek se švy a střapečky v rozích, z jednoho švu vykukuje trs mechu, navrchu kvítek. **Nahrazuje č. 663** (zelený mechový kopeček, pletl se s materiálem `predmet-mech`); zdroj `branding/hnizdo/predmet-polstarek.png` i `icons/hnizdo/predmet-polstarek.webp` jsou přepsané (jako u č. 1567, odvozený zdroj nahrazen), prompt č. 663 zůstává jen jako záznam. Na listu E vpravo nahoře, prompt výše. Ve hře `icons/hnizdo/predmet-polstarek.webp`, 13 kB.

### 1996. `predmet-pernikove-srdce.png` – Perníkové srdce (výzdoba hnízda)

Kam: Hnízdo – ozdoba na stěně dutiny: perníkové srdce s bílou polevou na červené stužce. Na listu E vlevo dole, prompt výše. Ve hře `icons/hnizdo/predmet-pernikove-srdce.webp`, 15 kB.

### 1997. `predmet-hribek.png` – Hříbek (výzdoba hnízda)

Kam: Hnízdo – ozdoba na mechu: hříbek s hnědým kloboukem a spadlým dubovým listem. Na listu E vpravo dole, prompt výše. Ve hře `icons/hnizdo/predmet-hribek.webp`, 15 kB.

### List F (výzdoba, č. 1998–2001)

Uzel `7KVSjdjZ16I4S65JfsK6`, generace `L93vJ0X7mqSjYLEW82ZF`, 156 kreditů. Přiložit: uzly `kIZjuzNwsDcMdcJtTyFO` (č. 1567) a `IMefBxK8LEck0ciILlSS` (č. 1566), jen jako vzor stylu. 1 : 1, 2K, neprůhledné pozadí.

```text
Sheet of four separate cartoon sticker game icons arranged in a strict 2 × 2 grid, one icon centered in each quadrant (top left, top right, bottom left, bottom right), all four the same size, each filling about 70 % of its quadrant, with wide even empty space between them so they never touch or overlap. All four in exactly the same art style as the two attached item icons (use them ONLY as a style reference, do not copy their objects): thick dark maroon outline of the same weight on every icon, flat bold colors with simple cel shading, the same soft warm light from the upper left with a small glossy highlight, a thin cream-colored sticker border around each object. Each object seen from the front, tilted slightly at most, made of simple bold shapes that stay readable as a tiny 24 px icon, no fine details. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame, no grid lines, no dividers. No text, no letters, no numbers, no logo, no watermark. Top left: two brown pine cones tied together with a red ribbon bow and a small holly sprig with red berries. Top right: a horizontal garland of five small golden paper stars hanging on a thin twine string, wide and drooping slightly in the middle. Bottom left: a small shiny golden bell with a red ribbon bow on top. Bottom right: a pink-cream scallop seashell and a small spiral sea snail shell lying together. Square image, aspect ratio 1:1, 2048 × 2048 px. --ar 1:1
```

### 1998. `predmet-sisky.png` – Šišky (výzdoba hnízda)

Kam: Hnízdo – ozdoba: dvě šišky s červenou mašlí a snítkou cesmíny. Na listu F vlevo nahoře, prompt výše. Ve hře `icons/hnizdo/predmet-sisky.webp`, 21 kB.

### 1999. `predmet-hvezdicky.png` – Hvězdičky (výzdoba hnízda, girlanda)

Kam: Hnízdo – ozdoba: girlanda pěti zlatých papírových hvězdiček na provázku. Zdroj je čtvercový (čtvrtina listu), proto je zatím obyčejný předmět 256 × 256, ne široký obrázek `WIDE` jako `predmet-vlajecka`. Na listu F vpravo nahoře, prompt výše. Ve hře `icons/hnizdo/predmet-hvezdicky.webp`, 12 kB.

### 2000. `predmet-zvonek-zlaty.png` – Zlatý zvonek (výzdoba hnízda)

Kam: Hnízdo – ozdoba: lesklý zlatý zvonek s červenou mašlí. Jméno `predmet-zvonek-zlaty`, protože `predmet-zvonecek` je už hračka Zvoneček (č. 660, zlatý zvonek se zelenou mašlí). Na listu F vlevo dole, prompt výše. Ve hře `icons/hnizdo/predmet-zvonek-zlaty.webp`, 15 kB.

### 2001. `predmet-musle.png` – Mušle (výzdoba hnízda)

Kam: Hnízdo – ozdoba na mechu: růžovokrémová hřebenatka a malá spirálová ulita. Na listu F vpravo dole, prompt výše. Ve hře `icons/hnizdo/predmet-musle.webp`, 14 kB.

### List G (výzdoba, č. 2002–2005)

Uzel `bbZBZvUsKbs9RKxZ5NKf`, generace `W56AuQXku1YKMv4EFQcd`, 156 kreditů. Přiložit: uzly `kIZjuzNwsDcMdcJtTyFO` (č. 1567) a `IMefBxK8LEck0ciILlSS` (č. 1566), jen jako vzor stylu. 1 : 1, 2K, neprůhledné pozadí.

```text
Sheet of four separate cartoon sticker game icons arranged in a strict 2 × 2 grid, one icon centered in each quadrant (top left, top right, bottom left, bottom right), all four the same size, each filling about 70 % of its quadrant, with wide even empty space between them so they never touch or overlap. All four in exactly the same art style as the two attached item icons (use them ONLY as a style reference, do not copy their objects): thick dark maroon outline of the same weight on every icon, flat bold colors with simple cel shading, the same soft warm light from the upper left with a small glossy highlight, a thin cream-colored sticker border around each object. Each object seen from the front, tilted slightly at most, made of simple bold shapes that stay readable as a tiny 24 px icon, no fine details. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame, no grid lines, no dividers. No text, no letters, no numbers, no logo, no watermark. Top left: a small round orange pumpkin with a short stem, a curly green tendril and one green leaf. Top right: a horizontal garland of autumn leaves, orange maple, yellow birch and red oak leaves, hanging on a twine string, wide and drooping slightly in the middle. Bottom left: a decorated Easter egg, red with white folk ornaments, lying on a little tuft of green moss. Bottom right: a round red paper lantern with golden top and bottom caps, glowing softly, hanging from a short string. Square image, aspect ratio 1:1, 2048 × 2048 px. --ar 1:1
```

### 2002. `predmet-dyne.png` – Dýně (výzdoba hnízda)

Kam: Hnízdo – ozdoba na mechu: malá oranžová dýně s úponkem a listem. Na listu G vlevo nahoře, prompt výše. Ve hře `icons/hnizdo/predmet-dyne.webp`, 16 kB.

### 2003. `predmet-listi.png` – Podzimní listí (výzdoba hnízda, girlanda)

Kam: Hnízdo – ozdoba: girlanda javorových, březových a dubových listů na provázku. Čtvercový zdroj jako č. 1999 (předmět 256 × 256, ne `WIDE`). Na listu G vpravo nahoře, prompt výše. Ve hře `icons/hnizdo/predmet-listi.webp`, 12 kB.

### 2004. `predmet-kraslice.png` – Kraslice (výzdoba hnízda)

Kam: Hnízdo – ozdoba na mechu: červená kraslice s bílými lidovými ornamenty na trsu mechu. Na listu G vlevo dole, prompt výše. Ve hře `icons/hnizdo/predmet-kraslice.webp`, 17 kB.

### 2005. `predmet-lampion.png` – Lampion (výzdoba hnízda)

Kam: Hnízdo – ozdoba na stěně dutiny: kulatý červený papírový lampion se zlatými víčky na provázku. Měkká záře je uvnitř krémového okraje, takže stačí obvyklý režim (ne `STICKER`), na světlém pozadí nezůstal tmavý lem. Na listu G vpravo dole, prompt výše. Ve hře `icons/hnizdo/predmet-lampion.webp`, 12 kB.
