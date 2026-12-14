## 69. Sezóna – nálada měsíců: cesta na kopec s truhlou pro každý měsíc (č. 2056–2067)

**Stav: vygenerováno, zapojeno (14. 12. 2026).** Přání: vzhled okna Sezóny (`season.js`, `season-vzhled.js`, `src/input.css` „Nálada měsíce“) hezčí a každý měsíc s vlastní náladou (prosinec sníh a světýlka, leden led, duben déšť a duha, říjen listí a draci). Obrázek měsíce je v záhlaví okna cesty, na kartě sezóny v Mém postupu a v čipu Odměna Sezóny na úvodu (dřív všude společný obrázek `icons/topics/sezona.webp`, č. 133, který zůstává jako náhrada, když se obrázek měsíce nenačte). Všech dvanáct obrázků ukazuje stejnou scénu (kopec, cesta zlatých kamenů a truhla nahoře vpravo), jen oblečenou do měsíce, aby se sezóny poznaly na první pohled a přitom k sobě patřily. Ozdoby karty (girlanda, sníh, listí, hvězdy), barvy, dárek a ukázky barev jsou vektor v kódu, ne obrázky.

Vznikly v Seedream 5.5 (ElevenLabs, flow **„Mudrlant – Sezóna měsíců“ `yZUXftn5tpZedulwKxoa`**) jako tři archy po čtyřech nálepkách (2 × 2), každý arch **jednou**: `creative_generate_image` s `estimate_only` (vytvoří uzel) → `creative_update_node` (1 : 1, 1.5K = 1536 × 1536, průhledné pozadí, `generations_count` 1, jako stylová předloha připojený obrázek sovy `sova-original`, asset `zHuKHmF8rGorNdVl1PBI`, uzel `tsmXExsJMSwjHi3It6Ht`) → jedno `creative_run_flow_nodes`. Celkem **3 generace po 85 kreditech = 255 kreditů** (plná cena 170, sleva 50 % pro MCP), nic se neopakovalo ani neopravovalo. Po generování zbývá 796 kreditů z 121 359.

| arch | uzel / generace | levý horní | pravý horní | levý dolní | pravý dolní |
| --- | --- | --- | --- | --- | --- |
| A | `JpoIXczxwBKl5wXEpeTe` / `NiyTFGVeVGmP0xocz6ir` | prosinec (12) | leden (01) | únor (02) | březen (03) |
| B | `7U4Vs8gaFsYaxuC4GxKZ` / `gXY0pxhApfZOkPauSldE` | duben (04) | květen (05) | červen (06) | červenec (07) |
| C | `HEUkSIaqvSiLMtZRjFLX` / `vO2lRewWN5egusjWWMk7` | srpen (08) | září (09) | říjen (10) | listopad (11) |

Převod (Python, Pillow): arch rozdělený na čtvrtiny, každá oříznutá na obsah (alfa nad 24, ať okraj nechytí slabý šum), vycentrovaná do čtverce s 6 % okrajem, zmenšená Lanczosem na 192 × 192, barva pod plně průhlednými pixely vynulovaná, WebP q84 s alfou q90. Zdroje (PNG 1536 × 1536) se do repozitáře neukládají. Celkem asi 150 kB, všechny v předběžné mezipaměti `sw.js` (karta sezóny je na úvodu i v Mém postupu i bez internetu). Arch C vyšel jako kulaté odznaky s kotoučem oblohy (srpen až listopad), archy A a B jako vystřižený kopec; vadí to málo, protože je vidět vždy jen jeden měsíc. Hlídá `tests/season.test.js` („nálada měsíce“: soubor každého měsíce, velikost, mezipaměť) a `tests/e2e-season.test.js` (obrázek se načte, karta i okno se vejdou).

| č. | soubor | měsíc a nálada (`season-vzhled.js` MOODS) | co je na obrázku |
| --- | --- | --- | --- |
| 2056 | `icons/sezona/mesic-01.webp` (14 kB) | leden – Led a jinovatka | ledový kopec, rampouchy na truhle i kamenech, zamrzlé jezírko, ojíněný strom |
| 2057 | `icons/sezona/mesic-02.webp` (12 kB) | únor – Masopust | tající sníh, konfety a serpentýny, masopustní maska na truhle, praporky |
| 2058 | `icons/sezona/mesic-03.webp` (12 kB) | březen – První sněženky | sněženky a petrklíče, poslední sníh, pučící strom |
| 2059 | `icons/sezona/mesic-04.webp` (13 kB) | duben – Aprílové počasí | mráček s deštěm, duha za truhlou, louže, žlutý deštník |
| 2060 | `icons/sezona/mesic-05.webp` (14 kB) | květen – Rozkvetlý máj | kvetoucí třešeň, konvalinky, věneček na truhle |
| 2061 | `icons/sezona/mesic-06.webp` (13 kB) | červen – Slunce a slunečnice | slunečnice, slunce za truhlou, slaměný klobouk |
| 2062 | `icons/sezona/mesic-07.webp` (12 kB) | červenec – Léto u moře | písečná duna, vlny, mušle, hvězdice, slunečník |
| 2063 | `icons/sezona/mesic-08.webp` (11 kB) | srpen – Padající hvězdy | noční nebe s padajícími hvězdami, táborák, lucerna |
| 2064 | `icons/sezona/mesic-09.webp` (12 kB) | září – Zpátky do školy | pastelky jako plot, jablko, aktovka, první žluté listí |
| 2065 | `icons/sezona/mesic-10.webp` (12 kB) | říjen – Listí a draci | podzimní listí, papírový drak, dýně |
| 2066 | `icons/sezona/mesic-11.webp` (11 kB) | listopad – Lampiony | soumrak, lampiony na tyčích, holý strom, zlatá záře truhly |
| 2067 | `icons/sezona/mesic-12.webp` (13 kB) | prosinec – Sníh a světýlka | sníh, girlanda světýlek, ozdobený stromek, sněhová čepice a mašle na truhle |

Čekající (nepovinné, dá se generovat po 28. 12. 2026, kdy se obnoví kredity): arch D se srpnem až listopadem znovu jako vystřižený kopec (stejně jako archy A a B), pokud by kulaté odznaky vadily. Zatím se nic negeneruje.

### Společný začátek promptu (všechny tři archy)

Stav: vygenerováno, zapojeno (14. 12. 2026). 1 : 1, 1.5K (1536 × 1536; věta o 2048 px v promptu je jen popis, rozměr určuje uzel), průhledné pozadí, připojená stylová předloha sovy.

```text
Sheet of four separate cartoon sticker game icons arranged in a strict 2 × 2 grid, one icon centered in each quadrant (top left, top right, bottom left, bottom right), all four the same size, each filling about 72 % of its quadrant, with wide even empty space between them so they never touch or overlap. All four in exactly the same art style as the attached owl mascot image (use it ONLY as a style reference for line weight, colors and shading; do not draw the owl): thick dark maroon outline of the same weight on every icon, flat bold colors with simple cel shading, soft warm light from the upper left with small glossy highlights, a thin cream-colored sticker border around each whole icon. All four show the same scene, the reward path of a monthly game season: a small rounded hill seen from the front, a winding path of flat golden stepping stones climbing from the bottom left up to a small wooden treasure chest with golden trim that stands on the summit at the upper right, and two or three tiny pennant flags on thin poles beside the path. Keep this hill, path and chest the same shape, size and position in all four icons; only the seasonal dressing changes as described for each quadrant. Simple bold shapes that stay readable as a tiny 40 px icon, no fine details, no clutter. Fully transparent background, no shadow under the icons, no floor, no frame, no grid lines, no dividers. No people, no animals, no birds, no characters, no faces, no text, no letters, no numbers, no logo, no watermark.
```

### 2067, 2056–2058. Arch A – prosinec, leden, únor, březen

```text
Top left: the hill is covered with thick fresh white snow with soft pale blue shadows, the golden stepping stones peek out of the snow, a string of glowing fairy lights with small round bulbs in red, yellow, green and blue hangs between the flag poles along the path, a small snowy fir tree decorated with tiny red baubles stands beside the chest, the chest has a soft snow cap on its lid and a red ribbon bow, a few white snowflakes float around; flags red and green.
Top right: an icy frozen hill in pale ice blue and white with glittering frost, long clear icicles hang from the chest lid and from the edges of the stepping stones, a small frozen pond with a shiny pale blue ice surface at the foot of the hill, a small bare tree covered in white frost, a few sparkling ice crystals around; flags light blue and white.
Bottom left: a hill with patches of melting snow on fresh green grass, colorful carnival confetti and curly paper streamers in pink, purple, yellow and turquoise scattered along the path, a purple carnival eye mask with a feather hangs on the side of the chest, a small garland of triangle party flags in bright carnival colors along the path.
Bottom right: a fresh light green hill with the last small patches of melting snow, white snowdrops and yellow primroses blooming along the path, small fresh green sprouts, a small budding tree with tiny pale green leaves beside the chest; flags yellow and fresh green.
Square image, aspect ratio 1:1, 2048 × 2048 px.
```

### 2059–2062. Arch B – duben, květen, červen, červenec

```text
Top left: a lush green hill with shiny little rain puddles on the path, a small fluffy white rain cloud with blue raindrops floating above the summit and a bright rainbow arching behind the chest, a yellow umbrella standing open in the grass beside the path; flags blue and green.
Top right: a lush green hill with a small blossoming cherry tree full of pink and white blossoms beside the chest, pink petals drifting along the path, white lily-of-the-valley flowers along the stepping stones, a garland of small pink flowers on the chest; flags pink and lilac.
Bottom left: a sunny golden-green summer hill with tall bright yellow sunflowers along the path, a big round golden sun with simple rays rising behind the chest (just a sun shape, no face), a straw hat with a sky blue ribbon resting on the chest; flags yellow and sky blue.
Bottom right: the hill is a warm sandy beach dune with small curling turquoise sea waves at its foot, seashells and an orange starfish along the path, a striped red and white beach umbrella beside the chest; flags turquoise and coral.
Square image, aspect ratio 1:1, 2048 × 2048 px.
```

### 2063–2066. Arch C – srpen, září, říjen, listopad

```text
Top left: a summer night: behind the hill a round deep navy blue night sky disc with small golden stars and two golden shooting stars streaking above the chest, the hill in dark moonlit greens, a small cozy campfire beside the path, a glowing lantern on the chest; flags orange and indigo.
Top right: a green hill with the first yellow and orange autumn leaves, big colorful crayons stuck upright in the ground like little fence posts along the path, a red apple and a small brown school satchel beside the chest; flags red and yellow.
Bottom left: an autumn hill in warm orange, red and brown with fallen maple and oak leaves along the path, a colorful diamond-shaped paper kite with a long bow-tied tail flying above the chest, two small orange pumpkins beside the path; flags orange and red.
Bottom right: a hill at misty dusk in muted violet, plum and brown tones with a small bare tree, glowing round paper lanterns in warm orange and red hanging on poles along the path, fallen brown leaves, the chest lit by a warm golden glow; flags violet and amber.
Square image, aspect ratio 1:1, 2048 × 2048 px.
```
