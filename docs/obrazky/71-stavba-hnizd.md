## 71. Hnízdo – nová skála a etapy postupné stavby hnízd (č. 2076–2081)

**Stav: vygenerováno (14. 12. 2026), zapojuje se s postupnou stavbou (`docs/SOVICKA.md` oddíl 25).** Dvě přání správce:
- Hnízdo ve skále (č. 1573–1575, oddíl 54) vypadalo jako kamenný strom: zaoblený skalní sloup s kulatou dírou, stejně složený jako dutina lípy. Nová skála je skutečná pískovcová stěna skalního města s mělkým výklenkem pod převisem a římsou. Hnízdo na římse je na stejném místě jako dřív: přední okraj v 60–66 % výšky a 27–73 % šířky (`nest-ui.js` `FRONT_AT.skala`), tvor tedy sedí v hnízdě.
- Hnízdo se má stavět opravdu postupně a s animací. Pro okno Stavba hnízda je prázdné místo (prázdná římsa a prázdná dutina lípy) a šest etap hnízda pro každé místo jako průhledné obrázky. Etapy se kladou na prázdné místo a plynule se prolnou.

Vše vzniklo v Seedream 5.5 (ElevenLabs, flow **„Mudrlant – Stavba hnízd a nová skála“ `7iyoHMwzzow1Li4CXmM9`**). Předlohy jsou dosavadní `icons/hnizdo/skala-den.webp` (uzel `daiFzubJEDusTX9KZm8i`, asset `4NVqYBAuNDIddBty2GPg`) a `icons/hnizdo/lipa-den.webp` (uzel `1Cp6CuOBPcHnPsHUfqTh`, asset `Z3FXiTFF700qL4sNJqHB`), připojené z veřejné adresy aplikace.

Každá generace proběhla **jednou** (`generations_count` 1), nic se neopakovalo ani neopravovalo:
- 5 úprav 9 : 16, 1.5K (1152 × 2048) po 85 kreditech;
- jeden arch 3072 × 1024 za 130 kreditů.

Celkem **555 kreditů** (ceny se slevou 50 % pro MCP). Před generováním zbývalo 626 kreditů, po něm 71 (obnova 28. 12. 2026). Výřez nové skály (uzel `YzdNeTMRm4XnKjZtnnHJ`, Image Editor, oříznutí a zvětšení) je zdarma.

Zdroje v `branding/hnizdo/` jsou PNG 1152 × 2040 (poměr 1080 × 1912 jako ostatní pozadí, ze zdroje 1152 × 2048 uříznuto po 4 px nahoře a dole). Do `icons/hnizdo/*.webp` je převádí `scripts/hnizdo-art.py` (`BACKGROUNDS`: šířka 1080, nejvýš 250 kB).

### 2076. `skala-den.png` – Hnízdo ve skále – den (nová stěna)

Uzel `HeDLnRBDAus8lDnBJ7pl`, generace `IG48TqZuPrGM40qgW02m`, úprava dosavadního `skala-den`.

```text
Edit this image. The tall rounded rock pillar with a round hole currently looks like a stone tree trunk; replace it with a natural sandstone cliff face of a Bohemian sandstone rock town: a broad, near-vertical rock wall that fills the whole frame from edge to edge and from top to bottom, built of horizontal sandstone layers with vertical cracks, honeycomb weathering, lichen and small moss tufts. In the middle of the wall there is a shallow sheltered niche under a rock overhang, with a flat rock ledge sticking out of the wall. Keep the twig nest with the green moss centre and the small white feathers exactly where it is now, at the same size, sitting on that ledge. No tree-like shape, no round tunnel, no cave hole. Along the right edge a glimpse of a distant misty pine forest valley far below, so the ledge is clearly high up. Keep the same painterly storybook illustration style, the same warm morning sunlight from the upper left, the ivy and the small pine sapling growing from a crack. Portrait, no text, no birds or animals.
```

Generátor nakreslil hnízdo menší a výš, než scéna potřebuje: široké asi 30 % obrázku, přední okraj v 55–58 % výšky. Proto se ze zdroje 1152 × 2048 vyřízne obdélník 720 × 1280 od (167, 354). To je přiblížení 1,6×: hnízdo je pak uprostřed, široké asi 48 % a s předním okrajem v 60–66 % výšky. Výřez je zvětšený Lanczosem na 1152 × 2048 a lehce doostřený (UnsharpMask 1,4 / 50 %).

Stejný výřez ve flow (uzel `YzdNeTMRm4XnKjZtnnHJ`, generace `XqHIpIh08Xy0liqP9VA0`) je předloha soumraku, noci a prázdné římsy, takže všechny čtyři mají stejnou kompozici. Ve výřezu už není vidět údolí ani obloha. Měsíc proto není v obrázku a světlo je jen měsíční svit zprava shora.

### 2077. `skala-prazdna.png` – Skála bez hnízda (pro okno Stavba)

Uzel `7bdE7dlzmKp9TavGxEgt`, generace `LSD4necsarW4F2nPwPWF`, úprava výřezu 2076.

```text
Edit this image: remove the twig nest completely, so the flat rock ledge in the niche is empty: bare sandstone with a little moss, a few fallen pine needles and one small dry twig. Keep everything else exactly the same and in the same place: the sandstone wall, the niche and its overhang, the ledge, the light, the colours, the framing, the ivy. Painterly storybook illustration style. No nest, no feathers, no birds, no text.
```

### 2078. `skala-soumrak.png` – Hnízdo ve skále – soumrak

Uzel `esaXSE3nwaKAOfmsCYl6`, generace `Mx7V50UloqpzZJYg7Exx`, úprava výřezu 2076.

```text
Edit this image: change only the time of day to a warm evening at sunset. Low orange and pink sunlight from the left grazing across the sandstone, long soft shadows, cool violet shadows inside the niche, the far misty forest glowing pink. Keep the composition, every rock block, the niche, the ledge, the twig nest with the moss centre and the white feathers, and the ivy exactly the same and in the same place. Painterly storybook illustration style. No birds, no text.
```

### 2079. `skala-noc.png` – Hnízdo ve skále – noc

Uzel `LSR29qWQ3OqMi2H4epqY`, generace `AvOWtnZOxKXRbVQ4F35V`, úprava výřezu 2076.

```text
Edit this image: change only the time of day to a calm clear night. Soft silver-blue moonlight from the upper right, cool highlights on the rock edges, deep blue shadows, the niche darker but the nest still readable, the far forest a dark blue silhouette with thin mist. The moon itself is outside the picture. Keep the composition, every rock block, the niche, the ledge, the twig nest with the moss centre and the white feathers, and the ivy exactly the same and in the same place. Painterly storybook illustration style. No birds, no text.
```

### 2080. `lipa-prazdna.png` – Dutina lípy bez hnízda (pro okno Stavba)

Uzel `tUap9RuhVKdzkSjWKYYm`, generace `YsIntcdwhP5SFAaGqctu`, úprava dosavadního `lipa-den` (kompozice zůstala, dno dutiny je holé dřevo ve stejné výšce).

```text
Edit this image: remove the green moss cushion, the twigs, the feathers and the leaves from the floor of the tree hollow, so the hollow is empty: a bare, dry, slightly rough wooden floor of the old linden hollow at the same height, with a little bark dust and one dry linden leaf. Keep everything else exactly the same and in the same place: the trunk, the hollow opening, the light beam, the linden leaves and blossoms, the stream, the stones, the ferns and forget-me-nots, the framing. Painterly storybook illustration style. No nest, no moss cushion, no birds, no text.
```

### 2081. `stavba-lipa-1…6.png`, `stavba-skala-1…6.png` – Šest etap hnízda (arch 2 × 6)

Uzel `2XqIHGqea5wiyycs4bdZ`, generace `ySgZuL9sU4oYSoykYce8`, 3072 × 1024, průhledné pozadí. Předlohy: lípa (obrázek 1) a výřez nové skály (obrázek 2).

```text
A sprite sheet of 12 separate illustrations on a fully transparent background, laid out in an exact grid of 2 rows and 6 columns of equal square cells. Each illustration is centred in its own cell with an empty margin around it; nothing crosses into a neighbouring cell. No frames, no grid lines, no text, no numbers.
Each row shows one bird nest being built in 6 steps from left to right, always from the same viewpoint (front view from slightly above, about 25 degrees), at the same size and the same position in every cell of the row, with the bottom of the nest at the same height in every cell.
Top row: the nest from image 1, the green moss cushion lying on the floor of the old linden tree hollow, so a wide, low, oval nest.
Bottom row: the nest from image 2, the woven twig nest with the green moss centre and small white feathers on the sandstone ledge, so a round twig bowl.
The six steps, the same in both rows:
1. only five or six thick dry sticks laid crosswise, the first base;
2. a loose woven ring of twigs, the frame of the nest, still empty inside;
3. the twig ring higher and denser, with first small tufts of green moss pushed into the gaps;
4. the nest filled with a thick, soft cushion of green moss;
5. the moss cushion with a few fluffy tufts of cream-white sheep wool;
6. the finished cosy nest as in the reference image, a soft wool lining in the middle and a few small white feathers.
Painterly storybook illustration style matching the reference images, warm morning light from the upper left, soft natural shading inside the nest. Only the nest itself in each cell: no ground, no rock, no tree, no background, no cast shadow, no birds, no eggs.
```

Převod (Python, Pillow, NumPy, SciPy):
1. Arch se rozdělí na políčka 512 × 512.
2. Generátor u lípy v etapách 5 a 6 vlnu nenakreslil (držel se předlohy, mechový polštář bez vlny). Chomáčky vlny se proto vyříznou z etap 5 a 6 skály podle jasné krémové barvy (souvislé plochy nad 400 px, uzavřené, okraj rozmazaný o 1,6 px). Na polštář lípy se položí zmenšené na 60 %, resp. 70 %, se středem v (252, 228), resp. (252, 226) políčka.
3. Všech šest etap jednoho místa se ořízne **stejným** rámečkem (sjednocení obsahu všech etap s alfou nad 8, u skály nad 40 kvůli slabému prosaku od okraje archu, okraj 4 px). Etapy tak leží přesně na sobě a mění se jen obsah: lípa 455 × 280, skála 473 × 307.
4. V 1. etapě (holé větve) se obsah zmenší na 72 % (lípa), resp. 70 % (skála), se spodkem uprostřed na původním místě, ať větve nepůsobí jako polena.

**Poloha etap ve scéně** (v pixelech pozadí 1080 × 1912, vyzkoušeno složením na prázdné místo proti hotové scéně):
- lípa: levý okraj obrázku x 232, šířka 612, spodek y 1296 (podíl 0,2148 / 0,5667 / 0,6778);
- skála: x 282, šířka 516, spodek y 1262 (podíl 0,2611 / 0,4778 / 0,6601).

Výška vychází z poměru stran obrázku etapy.

**Do hry** (`scripts/hnizdo-art.py`): `skala-den|soumrak|noc` a nová `lipa-prazdna`, `skala-prazdna` jako ostatní pozadí (`BACKGROUNDS`, WebP 1080 × 1912 do 250 kB). Etapy `stavba-<místo>-1…6` (`BUILD_STAGES`) jako průhledný WebP v původní velikosti, kvalita od 90 dolů, dokud soubor nemá nejvýš 60 kB (vyšlo 23–52 kB, všechny v kvalitě 90). Okno Stavba hnízda je bere přes `Nest.emptyArt(místo)` a `Nest.stageArt(místo, krok)`. Do předběžné mezipaměti se jako ostatní obrázky Hnízda nepřidávají, uloží se při prvním otevření okna (`sw.js` networkFirst). Složka `icons/hnizdo` má s nimi asi 22,1 MiB, strop v `tests/hnizdo-art.test.js` je proto 23 MiB.
