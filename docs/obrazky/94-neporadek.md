## 94. Hnízdo – nepořádek podle tvora a místa: 15 pásů tvorů, 27 pásů míst a 3 ikony úklidu přes Gemini (č. 3400–3453)

**Stav: vygenerováno a zapojeno 22. 12. 2026.** Pás Blahovičníkového háje a pás ježury přibyly později a jsou v oddílu 100 (č. 3603 a 3605). Zdroje jsou v `branding/hnizdo/`, `scripts/hnizdo-art.py` z nich dělá `icons/hnizdo/*.webp` (pásy 640 px přes `WIDE`, ikony 256 × 256). Prohlédnuto v kontaktních arších ve zvětšení 2× a ve scéně všech 27 míst. Co kde leží, texty péče a poloha ve scéně jsou v `docs/sovicka/90-neporadek.md` (modul `nest-neporadek-ui.js`).

Původní nepořádek byl jeden obrázek pro všechna místa i tvory (`hnizdo-neporadek.png`, č. 1548 v oddílu 52: stébla, větvičky a šedá peříčka z dubového hnízda se sovou). Na listu lopuchu u šneka proto ležela peříčka. Nově má každá skupina tvorů vlastní pás (co tvor zanechá) a každé místo vlastní pás (co tam napadá). Ve scéně se vždy kreslí oba pásy vedle sebe, takže je nepořádek smíchaný z tvora a místa.

### Model, dávky a cena

- Zůstatek ElevenLabs 22. 12. 2026 (`account_get_usage`): 121 288 z 121 359 znaků, zbývá 71. Proto levnější cesta přes Gemini.
- Dávka pásů **`batches/gsyt59d9tgj68pjz0kztnt884a3k1m6d6e7n`** (název `mudrlant-neporadek-41`), model `gemini-3.1-flash-lite-image` (Nano Banana 2 Lite, `lite`), 16 : 9, 1K, 41 promptů, 41 z 41 hotových, každý 1376 × 768 px. Odhad asi **0,69 $** (batch za polovinu, asi 0,017 $ za obrázek).
- Dávka ikon **`batches/3exbcgmz2v36h55j9b3h6jgkm57ejgfo44r1`**, stejný model, 1 : 1, 1K, 3 prompty, 3 z 3 hotové, 1024 × 1024 px. Odhad asi **0,05 $**.
- Opravy přes `generate_image` (`lite`, 16 : 9, 1K): 9 obrázků po 0,034 $, asi **0,31 $** (z toho 2 zamítnuté).
- Pás Starého kmene (domov přibyl po dávce): 1 obrázek přes `generate_image` (`lite`, 16 : 9, 1K), asi **0,03 $**, napoprvé.
- Celkem 54 vygenerovaných obrázků, 45 použitých, asi **1,08 $**.

### Číslování

| Č. | Soubor | Zdroj |
|---|---|---|
| 3400–3414 | `neporadek-tvor-<skupina>.png` v pořadí tabulky Pásy tvorů | batch (sova, šnek, pavouk, mlok nahrazené opravou) |
| 3415–3440 | `neporadek-misto-<místo>.png` v pořadí tabulky Pásy míst | batch (louka, sopka, nora nahrazené opravou) |
| 3441–3443 | `predmet-lopatka.png`, `predmet-hrabicky.png`, `predmet-sitko.png` | batch ikon |
| 3444 | louka, oprava 1 | `generate_image`, použito |
| 3445 | pavouk, oprava 1 | `generate_image`, zamítnuto |
| 3446 | pavouk, oprava 2 | `generate_image`, použito |
| 3447 | sova, oprava | `generate_image`, použito |
| 3448 | šnek, oprava 1 | `generate_image`, zamítnuto |
| 3449 | mlok, oprava | `generate_image`, použito |
| 3450 | nora, oprava | `generate_image`, použito |
| 3451 | sopka, oprava | `generate_image`, použito |
| 3452 | šnek, oprava 2 | `generate_image`, použito |
| 3453 | `neporadek-misto-kmen.png` (Starý kmen) | `generate_image`, použito |

### Společný prompt pásů

Celý prompt = začátek + obsah z tabulky + konec. Styl je stejný jako u dnešního nepořádku (oddíl 52, č. 1548): samolepky s krémovým okrajem, tmavě vínový obrys, každý kousek zvlášť. Pás má čtyři kousky (dnešní sedm), protože ve scéně leží dva pásy vedle sebe.

Začátek:

> Cartoon sticker illustration: thick dark maroon outline, flat bold colors with simple cel shading. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Subject: four small separate pieces of litter lying loosely in one horizontal row across the middle of the image, the row spanning about 80 % of the image width with even gaps:

Konec:

> . Some pieces are slightly tilted. Each piece is its own tiny separate sticker with its own thin cream-colored border. All four pieces are about the same small size, each fits in a box about 13 % of the image width and 22 % of the image height. The pieces do not touch or overlap each other, there are wide gaps of the plain dark grey background between all of them. No shared base, no cream patch, no plate, no pile, no ground and no nest under the pieces, nothing else in the image. Wide image, aspect ratio 16:9.

### Pásy tvorů (č. 3400–3414)

Skupina se tvorovi přiřadí podle druhu (tabulka v oddílu 90 Sovičky). Obsah je tak, jak šel do dávky. U opravených je níž i nový obsah.

| Č. | Skupina | Obsah |
|---|---|---|
| 3400 | sova | two small fluffy light grey owl down tufts (soft wispy fluff with a tiny quill) and two small owl feathers, light brown with darker brown cross stripes |
| 3401 | ptak | two small soft bird feathers (one warm brown, one white with a grey tip) and two empty split sunflower seed husks (black and grey striped shells, broken open) |
| 3402 | rybar | one small white bird feather, one tiny cartoon fish skeleton picked clean (head, spine with rib bones and tail), one small curled empty pink shrimp shell and one shiny round silvery fish scale |
| 3403 | plaz | two crinkled pieces of shed reptile skin (thin, papery, pale translucent beige with a faint scale pattern, curled at the edges) and two loose small rounded reptile scales (one green, one olive brown) |
| 3404 | mlok | four crinkled scraps of shed amphibian skin: very thin, see-through, pale pinkish beige papery pieces, curled and torn into different shapes, smooth with no scales |
| 3405 | pravek | two loose shiny prehistoric reptile scales (rounded, dark olive green with a lighter rim) and two small fluffy primitive dinosaur feathers (soft brown downy tufts on a thin quill) |
| 3406 | hmyz | two small green leaves nibbled by insects (round bite holes and chewed scalloped edges) and two tiny clusters of crumbs (little brown and green crumbs close together, each cluster inside one shared cream border) |
| 3407 | snek | two green leaves nibbled by a snail (big rounded bites out of the edges) and two short wavy trails of shiny silvery snail slime with small sparkles, like flat glittering ribbons |
| 3408 | pavouk | two wisps of tangled white spider silk, one tiny round ball of white silk and one small empty shed tarantula skin (a pale, hollow, papery grey-violet moult) |
| 3409 | fenix | two small flakes of pale grey ash with tiny glowing orange edges and two little golden-orange spark stars (four-pointed sparkle shapes) |
| 3410 | drak | two small glowing coals (dark charcoal lumps with glowing orange-red cracks) and two loose shiny dragon scales (rounded, one emerald green, one dark teal, each with a lighter rim) |
| 3411 | robot | one small steel screw, one small hexagonal brass nut and two small shiny drops of dark golden machine oil |
| 3412 | bajny | two shimmering golden-brown feathers with iridescent tips and two tiny fluffy golden down tufts |
| 3413 | krtnik | four small loose green spines of different lengths, each a short green stalk with a round green ball tip (like tiny green pins with a round knob) |
| 3414 | ptakopysk | two small tufts of soft dark brown fur and two small empty shells of tiny freshwater crayfish (a reddish brown claw and a curled tail shell) |

### Pásy míst (č. 3415–3440 a 3453)

| Č. | Místo | Obsah |
|---|---|---|
| 3415 | nest (dub) | one small dry brown oak twig, one short dry yellow straw, one small dry brown oak leaf with rounded lobes and one empty acorn cap |
| 3416 | lipa | one short dry yellow straw, one small green heart-shaped linden leaf, one linden seed cluster (a pale green leaf-like wing with two little round nutlets on a thin stalk) and one small tuft of green moss |
| 3417 | skala | one short dry yellow straw, one small dry brown twig and two small rounded pale yellowish beige sandstone pebbles |
| 3418 | krmitko | two short sprigs of dark green spruce needles and two small brown spruce cone scales |
| 3419 | pravek | two small pieces of green fern frond (a few leaflets each), one short segmented green horsetail stem and one small dry brown twig |
| 3420 | jezirko | two short pieces of green and brown reed stem, one small fallen white water lily petal and one small tangle of bright green pond weed |
| 3421 | prales | two small fallen glossy tropical leaves (one bright green, one yellowing), one short curled piece of brown liana vine and one fallen pink orchid petal |
| 3422 | zidka | two small flat grey stone chips, one sprig of wild thyme with tiny purple flowers and one small dry brown leaf |
| 3423 | dvorek | two short golden straws, one small curled light wood shaving and one small wisp of hay |
| 3424 | louka | one green grass blade, one dry yellow grass blade, one fallen white daisy petal and one fallen red poppy petal |
| 3425 | dilna | two curly light wood shavings, one small pinch of sawdust and one crumpled scrap of white paper |
| 3426 | hrad | two small broken grey stone chips, one short dry straw and one small dry ivy leaf |
| 3427 | ohen | two short cinnamon sticks (rolled brown bark quills), one small dry twig with a charred black tip and one small amber drop of myrrh resin |
| 3428 | sopka | two small porous black volcanic pebbles (with tiny holes) and two small flakes of dark grey volcanic ash |
| 3429 | sluj | two small grey rock chips, one small broken stalactite tip (a pale grey beige cone) and one dull grey pebble |
| 3430 | stit | two small sprigs of dry purple heather, one short dry straw and one small grey rock chip |
| 3431 | horska | one small wisp of hay, one dry grass blade, one fallen deep blue gentian flower (trumpet shaped) and one fallen yellow buttercup petal |
| 3432 | oaza | one frayed strip of brown palm fiber, one small dry palm leaflet and two brown date pits |
| 3433 | savana | two blades of dry golden savanna grass and two dry brown twisted acacia seed pods |
| 3434 | potok | two narrow grey-green eucalyptus leaves (long and sickle shaped) and two thin curled strips of peeled pale eucalyptus bark |
| 3435 | laguna | two short ribbons of dark green seaweed, one small piece of pale driftwood and one broken piece of a white seashell |
| 3436 | kra | two small lumps of white snow and two small clear pale blue ice chips |
| 3437 | utes | two blades of dry beach grass, one short strand of brown seaweed and one small pink sea thrift flower head |
| 3438 | nebesa | two small wisps of soft white cloud fluff, one short frayed piece of red silk ribbon and one fallen pink cherry blossom petal |
| 3439 | lotos | two fallen pink lotus petals, one small torn piece of green lotus leaf and one short strand of green water weed |
| 3440 | nora | two small crumbly clods of brown soil, one tiny glowing blue crystal splinter and one small broken pale mushroom |
| 3453 | kmen | one small curved piece of rough grey-brown tree bark with a bit of green moss on its edge, one small pinch of light sawdust, one small dry golden-brown beech leaf (oval with a pointed tip and straight side veins) and one small crumbly splinter of rotten reddish-brown wood with a fibrous torn end. No faces, no eyes and no smiles on any piece |

### Ikony úklidu (č. 3441–3443)

Styl stejný jako dnešní koště (`predmet-kostet`): jeden předmět s krémovým okrajem. Celý prompt = začátek + obsah + `. Square image 1:1.`

> Cartoon sticker illustration: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Subject:

| Č. | Soubor | Obsah |
|---|---|---|
| 3441 | `predmet-lopatka` | a small cute snow shovel with a short light wooden handle and a light blue scoop carrying a little heap of white snow, tilted diagonally, with two tiny snowflakes flying next to it |
| 3442 | `predmet-hrabicky` | a small cute wooden rake for sand with a short light wooden handle and six rounded wooden teeth, tilted diagonally, with a few grains of golden sand at its teeth |
| 3443 | `predmet-sitko` | a small cute pond net with a short light wooden handle, a round rim and a light mesh net holding one small green leaf, tilted diagonally |

### Opravy přes generate_image (č. 3444–3452)

Začátek a konec promptu stejné jako u pásů, změněný je jen obsah.

- **pavouk** (batch č. 3408): svlečka sklípkana vyšla jako celý živý fialový pavouk. Oprava 1 (č. 3445, zamítnutá) „four small wisps of tangled white spider silk of different shapes (soft loose cobweb pieces with a few hanging threads)“ dala kapající tvary podobné medúzám. Použitá oprava 2 (č. 3446): „two small flat torn pieces of white cobweb (a few radial and spiral silk threads, like a little broken spider web) and two small loose tangled wisps of white silk thread. No spider anywhere“.
- **louka** (batch č. 3424): okvětní lístek vlčího máku vypadal jako červená ústa (uživatel si 22. 12. 2026 stěžoval na podivné úsměvy u tvorů). Použitá oprava (č. 3444): „one green grass blade, one dry yellow grass blade, one small fallen white daisy flower head with a yellow center and one small round pink clover flower head“.
- **nora** (batch č. 3440): hroudy hlíny měly ryté čárky jako zavřená očička a úsměv. Použitá oprava (č. 3450): „two small crumbly clods of brown soil with a few tiny pebbles in them, one tiny glowing blue crystal splinter and one small broken pale mushroom. No faces, no eyes and no smiles on any piece“.
- **sopka** (batch č. 3428): popel vyšel jako hladké černé placky se dvěma tečkami jako obličej. Použitá oprava (č. 3451): „two small porous black volcanic pebbles (with tiny holes) and two small flakes of grey volcanic ash with soft crumbly edges and a few glowing orange specks. No faces, no eyes and no smiles on any piece“.
- **sova** (batch č. 3400): chomáče prachového peří měly kresbu, která mohla působit jako obličej. Použitá oprava (č. 3447): „two small fluffy light grey owl down tufts (soft wispy fluff on a tiny quill, like a small dandelion puff) and two small owl feathers, light brown with darker brown cross stripes. No faces, no eyes and no smiles on any piece, no animal anywhere“.
- **mlok** (batch č. 3404): růžové kousky kůže vypadaly jako plátky šunky. Použitá oprava (č. 3449): „four crinkled scraps of shed amphibian skin: very thin, see-through, pale whitish grey papery pieces like crumpled cellophane, curled and torn into different shapes, smooth with no scales. No faces, no eyes and no smiles on any piece“.
- **snek** (batch č. 3407): na listech seděli malí živí šneci. Oprava 1 (č. 3448, zamítnutá, šneci zůstali) „two plain green leaves nibbled by a snail (big rounded bites out of the edges, nothing drawn on the leaves) and two short wavy trails of shiny silvery snail slime with small sparkles, like flat glittering ribbons. No snail, no animal, no faces, no eyes and no smiles anywhere“. Použitá oprava 2 (č. 3452): „two empty plain green leaves with several big round bite holes along the edges (only the leaf, nothing sitting on it) and two short wavy trails of shiny silvery slime with small sparkles, like flat glittering ribbons. The image contains only leaves and slime trails, no snail shell, no animal, no insect, no faces“.

Slabší, ale použitelné (oprava možná později, kdyby vadily ve hře): šupiny u plaza a pravěkého tvora vypadají spíš jako oblázky, ostny krtníka jako špendlíky, popel fénixe jako kámen a ocasní krunýř raka u ptakopyska jako ulita.

### Zpracování a kontrola

1. Zdroje uložené jako PNG v `branding/hnizdo/` (stejné názvy jako výsledné WebP), v `branding/hnizdo-neporadek/nahled/` zůstaly jen náhledy z návrhu.
2. Zpracování stejným kódem jako původní nepořádek: `wide()` ze `scripts/hnizdo-art.py` (výřez, odstranění pozadí `icons.cut()`, šířka 640 px) pro pásy a `item()` (256 × 256) pro ikony. Pro náhled se skript načetl s přepsaným `SRC` a `OUT` do dočasné složky, na dnešním `hnizdo-neporadek.png` dal bajtově stejný výsledek jako soubor v `icons/hnizdo`.
3. Pásy mají 640 × 88 až 640 × 171 px (poměr 3,7 až 7,3, dnešní 640 × 104, poměr 6,2) a 16 až 28 kB. Každý pás má přesně čtyři oddělené kousky (tři průhledné mezery mezi nimi), ikony 13 až 17 kB.
4. Kontaktní archy ve zvětšení 2× na tmavém a mechově zeleném podkladu: `branding/hnizdo-neporadek/nahled/arch-tvor-2x.jpg`, `arch-misto-2x.jpg` a `ikony-2x.jpg` (koště pro srovnání vlevo). Bez halo, bez zbytků pozadí, nic useknutého, krémový okraj kolem každého kousku.
5. Náhled ve scénách (pozadí, tvor ve fázi 3, přední vrstva domova, rozmístění podle oddílu 90 Sovičky): `branding/hnizdo-neporadek/nahled/scena-stupen-1.jpg` (všech 26 míst), `scena-stupen-4.jpg` (12 míst s nejvíc nepořádku) a pro srovnání dnešní stav `dnes-vsechna-mista.jpg`.
6. Pás kmene se generoval bez přiložené předlohy stylu (hotové pásy nejsou na veřejné adrese), stačil společný prompt: obrys, okraj i velikost kousků sedí k ostatním pásům.
7. Po zapojení snímky aplikace ve všech 27 místech: konečné rozmístění a zmenšení pro užší pelíšky je v oddílu 90 Sovičky.
