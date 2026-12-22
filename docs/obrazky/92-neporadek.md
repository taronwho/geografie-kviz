## 92. Hnízdo – nepořádek podle tvora a místa: 15 pásů tvorů, 26 pásů míst a 3 ikony úklidu přes Gemini (č. 2900–2952)

**Stav: vygenerováno 22. 12. 2026, uloženo v `branding/hnizdo-neporadek/` (mimo `branding/hnizdo`, ať je `scripts/hnizdo-art.py` nezpracuje dřív, než se zapojí), prohlédnuto v kontaktních arších ve zvětšení 2×, nezapojeno.** Návrh hry (co kde leží, texty péče, poloha ve scéně, plán zapojení) je v `docs/sovicka/84-neporadek.md`.

Dnešní nepořádek je jeden obrázek pro všechna místa i tvory (`hnizdo-neporadek.png`, č. 1548 v oddílu 52: stébla, větvičky a šedá peříčka z dubového hnízda se sovou). Na listu lopuchu u šneka proto leží peříčka. Nově má každá skupina tvorů vlastní pás (co tvor zanechá) a každé místo vlastní pás (co tam napadá). Ve scéně se vždy kreslí oba pásy vedle sebe, takže je nepořádek smíchaný z tvora a místa.

### Model, dávky a cena

- Zůstatek ElevenLabs 22. 12. 2026 (`account_get_usage`): 121 288 z 121 359 znaků, zbývá 71. Proto levnější cesta přes Gemini.
- Dávka pásů **`batches/gsyt59d9tgj68pjz0kztnt884a3k1m6d6e7n`** (název `mudrlant-neporadek-41`), model `gemini-3.1-flash-lite-image` (Nano Banana 2 Lite, `lite`), 16 : 9, 1K, 41 promptů, 41 z 41 hotových, každý 1376 × 768 px. Odhad asi **0,69 $** (batch za polovinu, asi 0,017 $ za obrázek).
- Dávka ikon **`batches/3exbcgmz2v36h55j9b3h6jgkm57ejgfo44r1`**, stejný model, 1 : 1, 1K, 3 prompty, 3 z 3 hotové, 1024 × 1024 px. Odhad asi **0,05 $**.
- Opravy přes `generate_image` (`lite`, 16 : 9, 1K): 9 obrázků po 0,034 $, asi **0,31 $** (z toho 2 zamítnuté).
- Celkem 53 vygenerovaných obrázků, 44 použitých, asi **1,05 $**.

### Číslování

| Č. | Soubor | Zdroj |
|---|---|---|
| 2900–2914 | `neporadek-tvor-<skupina>.png` v pořadí tabulky Pásy tvorů | batch (sova, šnek, pavouk, mlok nahrazené opravou) |
| 2915–2940 | `neporadek-misto-<místo>.png` v pořadí tabulky Pásy míst | batch (louka, sopka, nora nahrazené opravou) |
| 2941–2943 | `predmet-lopatka.png`, `predmet-hrabicky.png`, `predmet-sitko.png` | batch ikon |
| 2944 | louka, oprava 1 | `generate_image`, použito |
| 2945 | pavouk, oprava 1 | `generate_image`, zamítnuto |
| 2946 | pavouk, oprava 2 | `generate_image`, použito |
| 2947 | sova, oprava | `generate_image`, použito |
| 2948 | šnek, oprava 1 | `generate_image`, zamítnuto |
| 2949 | mlok, oprava | `generate_image`, použito |
| 2950 | nora, oprava | `generate_image`, použito |
| 2951 | sopka, oprava | `generate_image`, použito |
| 2952 | šnek, oprava 2 | `generate_image`, použito |

### Společný prompt pásů

Celý prompt = začátek + obsah z tabulky + konec. Styl je stejný jako u dnešního nepořádku (oddíl 52, č. 1548): samolepky s krémovým okrajem, tmavě vínový obrys, každý kousek zvlášť. Pás má čtyři kousky (dnešní sedm), protože ve scéně leží dva pásy vedle sebe.

Začátek:

> Cartoon sticker illustration: thick dark maroon outline, flat bold colors with simple cel shading. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Subject: four small separate pieces of litter lying loosely in one horizontal row across the middle of the image, the row spanning about 80 % of the image width with even gaps:

Konec:

> . Some pieces are slightly tilted. Each piece is its own tiny separate sticker with its own thin cream-colored border. All four pieces are about the same small size, each fits in a box about 13 % of the image width and 22 % of the image height. The pieces do not touch or overlap each other, there are wide gaps of the plain dark grey background between all of them. No shared base, no cream patch, no plate, no pile, no ground and no nest under the pieces, nothing else in the image. Wide image, aspect ratio 16:9.

### Pásy tvorů (č. 2900–2914)

Skupina se tvorovi přiřadí podle druhu (tabulka v oddílu 84 Sovičky). Obsah je tak, jak šel do dávky. U opravených je níž i nový obsah.

| Č. | Skupina | Obsah |
|---|---|---|
| 2900 | sova | two small fluffy light grey owl down tufts (soft wispy fluff with a tiny quill) and two small owl feathers, light brown with darker brown cross stripes |
| 2901 | ptak | two small soft bird feathers (one warm brown, one white with a grey tip) and two empty split sunflower seed husks (black and grey striped shells, broken open) |
| 2902 | rybar | one small white bird feather, one tiny cartoon fish skeleton picked clean (head, spine with rib bones and tail), one small curled empty pink shrimp shell and one shiny round silvery fish scale |
| 2903 | plaz | two crinkled pieces of shed reptile skin (thin, papery, pale translucent beige with a faint scale pattern, curled at the edges) and two loose small rounded reptile scales (one green, one olive brown) |
| 2904 | mlok | four crinkled scraps of shed amphibian skin: very thin, see-through, pale pinkish beige papery pieces, curled and torn into different shapes, smooth with no scales |
| 2905 | pravek | two loose shiny prehistoric reptile scales (rounded, dark olive green with a lighter rim) and two small fluffy primitive dinosaur feathers (soft brown downy tufts on a thin quill) |
| 2906 | hmyz | two small green leaves nibbled by insects (round bite holes and chewed scalloped edges) and two tiny clusters of crumbs (little brown and green crumbs close together, each cluster inside one shared cream border) |
| 2907 | snek | two green leaves nibbled by a snail (big rounded bites out of the edges) and two short wavy trails of shiny silvery snail slime with small sparkles, like flat glittering ribbons |
| 2908 | pavouk | two wisps of tangled white spider silk, one tiny round ball of white silk and one small empty shed tarantula skin (a pale, hollow, papery grey-violet moult) |
| 2909 | fenix | two small flakes of pale grey ash with tiny glowing orange edges and two little golden-orange spark stars (four-pointed sparkle shapes) |
| 2910 | drak | two small glowing coals (dark charcoal lumps with glowing orange-red cracks) and two loose shiny dragon scales (rounded, one emerald green, one dark teal, each with a lighter rim) |
| 2911 | robot | one small steel screw, one small hexagonal brass nut and two small shiny drops of dark golden machine oil |
| 2912 | bajny | two shimmering golden-brown feathers with iridescent tips and two tiny fluffy golden down tufts |
| 2913 | krtnik | four small loose green spines of different lengths, each a short green stalk with a round green ball tip (like tiny green pins with a round knob) |
| 2914 | ptakopysk | two small tufts of soft dark brown fur and two small empty shells of tiny freshwater crayfish (a reddish brown claw and a curled tail shell) |

### Pásy míst (č. 2915–2940)

| Č. | Místo | Obsah |
|---|---|---|
| 2915 | nest (dub) | one small dry brown oak twig, one short dry yellow straw, one small dry brown oak leaf with rounded lobes and one empty acorn cap |
| 2916 | lipa | one short dry yellow straw, one small green heart-shaped linden leaf, one linden seed cluster (a pale green leaf-like wing with two little round nutlets on a thin stalk) and one small tuft of green moss |
| 2917 | skala | one short dry yellow straw, one small dry brown twig and two small rounded pale yellowish beige sandstone pebbles |
| 2918 | krmitko | two short sprigs of dark green spruce needles and two small brown spruce cone scales |
| 2919 | pravek | two small pieces of green fern frond (a few leaflets each), one short segmented green horsetail stem and one small dry brown twig |
| 2920 | jezirko | two short pieces of green and brown reed stem, one small fallen white water lily petal and one small tangle of bright green pond weed |
| 2921 | prales | two small fallen glossy tropical leaves (one bright green, one yellowing), one short curled piece of brown liana vine and one fallen pink orchid petal |
| 2922 | zidka | two small flat grey stone chips, one sprig of wild thyme with tiny purple flowers and one small dry brown leaf |
| 2923 | dvorek | two short golden straws, one small curled light wood shaving and one small wisp of hay |
| 2924 | louka | one green grass blade, one dry yellow grass blade, one fallen white daisy petal and one fallen red poppy petal |
| 2925 | dilna | two curly light wood shavings, one small pinch of sawdust and one crumpled scrap of white paper |
| 2926 | hrad | two small broken grey stone chips, one short dry straw and one small dry ivy leaf |
| 2927 | ohen | two short cinnamon sticks (rolled brown bark quills), one small dry twig with a charred black tip and one small amber drop of myrrh resin |
| 2928 | sopka | two small porous black volcanic pebbles (with tiny holes) and two small flakes of dark grey volcanic ash |
| 2929 | sluj | two small grey rock chips, one small broken stalactite tip (a pale grey beige cone) and one dull grey pebble |
| 2930 | stit | two small sprigs of dry purple heather, one short dry straw and one small grey rock chip |
| 2931 | horska | one small wisp of hay, one dry grass blade, one fallen deep blue gentian flower (trumpet shaped) and one fallen yellow buttercup petal |
| 2932 | oaza | one frayed strip of brown palm fiber, one small dry palm leaflet and two brown date pits |
| 2933 | savana | two blades of dry golden savanna grass and two dry brown twisted acacia seed pods |
| 2934 | potok | two narrow grey-green eucalyptus leaves (long and sickle shaped) and two thin curled strips of peeled pale eucalyptus bark |
| 2935 | laguna | two short ribbons of dark green seaweed, one small piece of pale driftwood and one broken piece of a white seashell |
| 2936 | kra | two small lumps of white snow and two small clear pale blue ice chips |
| 2937 | utes | two blades of dry beach grass, one short strand of brown seaweed and one small pink sea thrift flower head |
| 2938 | nebesa | two small wisps of soft white cloud fluff, one short frayed piece of red silk ribbon and one fallen pink cherry blossom petal |
| 2939 | lotos | two fallen pink lotus petals, one small torn piece of green lotus leaf and one short strand of green water weed |
| 2940 | nora | two small crumbly clods of brown soil, one tiny glowing blue crystal splinter and one small broken pale mushroom |

### Ikony úklidu (č. 2941–2943)

Styl stejný jako dnešní koště (`predmet-kostet`): jeden předmět s krémovým okrajem. Celý prompt = začátek + obsah + `. Square image 1:1.`

> Cartoon sticker illustration: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Subject:

| Č. | Soubor | Obsah |
|---|---|---|
| 2941 | `predmet-lopatka` | a small cute snow shovel with a short light wooden handle and a light blue scoop carrying a little heap of white snow, tilted diagonally, with two tiny snowflakes flying next to it |
| 2942 | `predmet-hrabicky` | a small cute wooden rake for sand with a short light wooden handle and six rounded wooden teeth, tilted diagonally, with a few grains of golden sand at its teeth |
| 2943 | `predmet-sitko` | a small cute pond net with a short light wooden handle, a round rim and a light mesh net holding one small green leaf, tilted diagonally |

### Opravy přes generate_image (č. 2944–2952)

Začátek a konec promptu stejné jako u pásů, změněný je jen obsah.

- **pavouk** (batch č. 2908): svlečka sklípkana vyšla jako celý živý fialový pavouk. Oprava 1 (č. 2945, zamítnutá) „four small wisps of tangled white spider silk of different shapes (soft loose cobweb pieces with a few hanging threads)“ dala kapající tvary podobné medúzám. Použitá oprava 2 (č. 2946): „two small flat torn pieces of white cobweb (a few radial and spiral silk threads, like a little broken spider web) and two small loose tangled wisps of white silk thread. No spider anywhere“.
- **louka** (batch č. 2924): okvětní lístek vlčího máku vypadal jako červená ústa (uživatel si 22. 12. 2026 stěžoval na podivné úsměvy u tvorů). Použitá oprava (č. 2944): „one green grass blade, one dry yellow grass blade, one small fallen white daisy flower head with a yellow center and one small round pink clover flower head“.
- **nora** (batch č. 2940): hroudy hlíny měly ryté čárky jako zavřená očička a úsměv. Použitá oprava (č. 2950): „two small crumbly clods of brown soil with a few tiny pebbles in them, one tiny glowing blue crystal splinter and one small broken pale mushroom. No faces, no eyes and no smiles on any piece“.
- **sopka** (batch č. 2928): popel vyšel jako hladké černé placky se dvěma tečkami jako obličej. Použitá oprava (č. 2951): „two small porous black volcanic pebbles (with tiny holes) and two small flakes of grey volcanic ash with soft crumbly edges and a few glowing orange specks. No faces, no eyes and no smiles on any piece“.
- **sova** (batch č. 2900): chomáče prachového peří měly kresbu, která mohla působit jako obličej. Použitá oprava (č. 2947): „two small fluffy light grey owl down tufts (soft wispy fluff on a tiny quill, like a small dandelion puff) and two small owl feathers, light brown with darker brown cross stripes. No faces, no eyes and no smiles on any piece, no animal anywhere“.
- **mlok** (batch č. 2904): růžové kousky kůže vypadaly jako plátky šunky. Použitá oprava (č. 2949): „four crinkled scraps of shed amphibian skin: very thin, see-through, pale whitish grey papery pieces like crumpled cellophane, curled and torn into different shapes, smooth with no scales. No faces, no eyes and no smiles on any piece“.
- **snek** (batch č. 2907): na listech seděli malí živí šneci. Oprava 1 (č. 2948, zamítnutá, šneci zůstali) „two plain green leaves nibbled by a snail (big rounded bites out of the edges, nothing drawn on the leaves) and two short wavy trails of shiny silvery snail slime with small sparkles, like flat glittering ribbons. No snail, no animal, no faces, no eyes and no smiles anywhere“. Použitá oprava 2 (č. 2952): „two empty plain green leaves with several big round bite holes along the edges (only the leaf, nothing sitting on it) and two short wavy trails of shiny silvery slime with small sparkles, like flat glittering ribbons. The image contains only leaves and slime trails, no snail shell, no animal, no insect, no faces“.

Slabší, ale použitelné (oprava možná později, kdyby vadily ve hře): šupiny u plaza a pravěkého tvora vypadají spíš jako oblázky, ostny krtníka jako špendlíky, popel fénixe jako kámen a ocasní krunýř raka u ptakopyska jako ulita.

### Zpracování a kontrola

1. Zdroje uložené jako PNG v `branding/hnizdo-neporadek/` (stejné názvy jako výsledné WebP), při zapojení se přesunou do `branding/hnizdo/`.
2. Zpracování stejným kódem jako dnešní nepořádek: `wide()` ze `scripts/hnizdo-art.py` (výřez, odstranění pozadí `icons.cut()`, šířka 640 px) pro pásy a `item()` (256 × 256) pro ikony. Pro náhled se skript načetl s přepsaným `SRC` a `OUT` do dočasné složky, na dnešním `hnizdo-neporadek.png` dal bajtově stejný výsledek jako soubor v `icons/hnizdo`.
3. Pásy mají 640 × 88 až 640 × 171 px (poměr 3,7 až 7,3, dnešní 640 × 104, poměr 6,2) a 16 až 28 kB. Každý pás má přesně čtyři oddělené kousky (tři průhledné mezery mezi nimi), ikony 13 až 17 kB.
4. Kontaktní archy ve zvětšení 2× na tmavém a mechově zeleném podkladu: `branding/hnizdo-neporadek/nahled/arch-tvor-2x.jpg`, `arch-misto-2x.jpg` a `ikony-2x.jpg` (koště pro srovnání vlevo). Bez halo, bez zbytků pozadí, nic useknutého, krémový okraj kolem každého kousku.
5. Náhled ve scénách (pozadí, tvor ve fázi 3, přední vrstva domova, rozmístění podle oddílu 84 Sovičky): `branding/hnizdo-neporadek/nahled/scena-stupen-1.jpg` (všech 26 míst), `scena-stupen-4.jpg` (12 míst s nejvíc nepořádku) a pro srovnání dnešní stav `dnes-vsechna-mista.jpg`.
