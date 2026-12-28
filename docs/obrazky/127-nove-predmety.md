## 127. Nové předměty, nálezy do vitríny a výzdoba: 52 ikon ze sedmi archů (27. a 28. 12. 2026)

**Stav: hotovo 28. 12. 2026, všech 52 ikon je ve hře.** Hra a pravidla jsou v `docs/sovicka/138-nove-predmety.md`.

### Co se vygenerovalo

ElevenLabs, model Seedream 4 (`bytedance-seedream-4`), 4K, jedna varianta, flow `DoNk7CEzAFKlpoKOG0Td`. Ke každému archu jsou jako vzor stylu připojené uzly `L25XIkAVrZDjAstagaNB` (brouci) a `EDEajoIrGal9BEQUOdR7` (hříbek). Jeden arch stál 76 kreditů (plná cena 151, poloviční sleva přes MCP), dohromady **7 × 76 = 532 kreditů**, asi 10 za ikonu. Schváleno bylo 604.

| Arch | Rozvržení | Co z něj je | Generace |
|---|---|---|---|
| 1 | 4 × 4 | losos, sardinky, krabí klepeto, sušené maso, larvy, kobylky, houby, řepa, hrozny, pěna do koupele, kartáč, peřinka, ukolébavka | `B4O896umbKgFHiYAQwWN` |
| 2 | 3 × 3 | houpačka, tunel, papírový drak, schovaný poklad, hranol, knížka, bubínek, loutka, zvonkohra | `nsUa20zmm83lDpbbgZy4` |
| 3 | 3 × 3 | ptačí budka, větrník, levandule, mohylka, sněhulák, věnec, Bylinka zapomnění, dřevěný štít, stan z větví | `rkr07G32arw3K8YbJnO5` |
| 4 | 3 × 3 | jantar, perla, meteorit, starý klíč, dopis v lahvi | `rd9lea3j2QeqZyB8fnQE` |
| 5 | 3 × 3 | vzácné pírko, křišťál, mapa pokladu, vitrína, pohádka, kufřík, medvídek | `uMmkrS0MYVZ6xvkl4BoO` |
| 6 | 3 × 1, 16 : 9 | jahody, ořechový koláč, plástev medu | `38hyNRPGjVy4uWuoPlRh` |
| 7 | 3 × 2, 4 : 3 | trilobit, pravěký zub, římská mince, sopečné sklo, Zlatý glóbus, procházka | `gVY8H5ydorecnPsZG1vR` |

### Poučení pro další archy

- **Šestnáct předmětů na jednom archu je moc.** Arch 1 namaloval jeden předmět dvakrát a tři smíchal (jahody s ořechy, plástev s koláčem). Po devíti a po šesti se to nestalo.
- **Model přidává světlo a mřížku.** Arch 1 má v rohu paprsek světla, archy 2 a 3 krémové dělicí čáry. Do promptu patří: jednolité pozadí od rohu k rohu, žádné paprsky, žádná záře, žádné čáry ani políčka.
- **Zákaz nápisu na minci nepomohl ani podruhé.** Vymyšlená písmena odstraňuje skript.
- „Loutka na vahadle“ vyšla jako panáček na dřevěném kříži. Skript nechal jen vodorovné vahadlo a nitky.

### Rozřezání: `scripts/rozrez-arch.py`

`python3 scripts/rozrez-arch.py <1 až 7> <arch.jpg> --zkouska=<složka> --nahled=<nahled.png>` a zkontrolovat náhled 2× na světlém i tmavém podkladu. Bez `--zkouska` zapíše `branding/hnizdo/predmet-….png` (1024) a `icons/hnizdo/predmet-….webp` (256). Samolepka je všechno uvnitř krémového okraje, takže paprsky, záře a stíny kolem nevadí. Opravy bez generování jsou ve funkci `fix()`:

- losos: světlo z rohu archu pryč,
- houpačka: lana končí uzly na větvi,
- tunel: tmavý otvor až k zemi místo koule s okrajem,
- hranol: doplněný okraj duhy,
- loutka: bez svislého trámu, nitka k čepici,
- zvonkohra: závěs s kroužkem místo useknutých provázků,
- sněhulák: krémový okraj i kolem sněhu,
- jantar: okraj zakrytý září znovu,
- pohádka: noční obloha má obrys a okraj,
- mince: bez nápisu.

Testy: `node --test tests/hnizdo-art*.test.js tests/nest.test.js tests/nest-novinky.test.js tests/nest-predem.test.js`.

**Níž jsou původní prompty z 27. 12. 2026 pro čtyři archy (4 × 4 a 2 × 2).** Popisy předmětů se použily skoro beze změny, jen přerozdělené do archů výš.

### Společný začátek promptů k archům 1 až 3

> Sheet of sixteen separate cartoon sticker game icons arranged in a strict 4 × 4 grid, exactly one icon centered in each cell, all sixteen the same visual size, each filling about 65 % of its cell, with wide even empty space between them so they never touch or overlap. All sixteen in exactly the same art style: thick dark maroon outline (#3a1b20) of the same weight on every icon, flat bold colors with simple cel shading, the same soft warm light from the upper left with a small glossy highlight, a thin cream-colored sticker border (#fbf4e2) around each whole object. Each object seen from the front, tilted slightly at most, made of simple bold shapes that stay readable as a tiny 24 px icon, no fine details. Friendly storybook look for all ages. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame, no grid lines, no dividers, no sparkles or loose particles floating outside the sticker border. No text, no letters, no numbers, no logo, no watermark, no signature.

### Arch 1: jídlo, koupání a spánek

Společný začátek a za něj:

> Row 1, left to right: 1) one thick fresh salmon fillet, bright pink-orange flesh with soft white stripes and a silver skin edge, on a small green leaf; 2) three small silver-blue sardines side by side in an open oval tin, fish heads visible, plain round dot eyes; 3) one big bright red crab claw, slightly open, with a bit of white meat at its cut end; 4) two strips of dark reddish-brown dried meat tied together with a brown twine. Row 2: 5) a small round wooden bowl full of plump cream-yellow beetle grubs, clean and cute, no faces; 6) three bright green grasshoppers sitting on a large green leaf, simple friendly shapes; 7) a little cluster of three edible forest mushrooms, one with a big round brown cap and two small yellow chanterelles, standing together in a tuft of moss; 8) one round deep purple-red beetroot with a thin root tip and three fresh green leaves with red stems. Row 3: 9) one full bunch of juicy dark violet grapes with one green vine leaf; 10) a small round woven basket heaped with bright red strawberries with green caps; 11) a small round golden pie topped with whole walnuts and hazelnuts, one slice cut out so the nutty filling shows; 12) one chunk of golden honeycomb with clear hexagonal cells, thick honey dripping from its lower edge. Row 4: 13) a small light blue wooden washtub overflowing with a big fluffy mound of white bath foam, a few round bubbles sitting on the foam; 14) an oval wooden grooming brush with a short handle and soft cream bristles, seen from the bristle side; 15) a small cozy folded blanket woven from soft green fern fronds, thick and puffy, with curled fern tips at the corners; 16) a large spiral seashell, cream and pink, with a soft pale blue glow deep inside its opening and one small golden music note sitting on its rim. Square image, 4096 × 4096 px.

| | 1 | 2 | 3 | 4 |
|---|---|---|---|---|
| **řádek 1** | Losos `predmet-losos` | Sardinky `predmet-sardinky` | Krabí klepeto `predmet-krabi-klepeto` | Sušené maso `predmet-susene-maso` |
| **řádek 2** | Larvy `predmet-larvy` | Kobylky `predmet-kobylky` | Houby `predmet-houby` | Řepa `predmet-repa` |
| **řádek 3** | Hrozny `predmet-hrozny` | Jahody `predmet-jahody` | Ořechový koláč `predmet-orechovy-kolac` | Plástev medu `predmet-plastev-medu` |
| **řádek 4** | Pěna do koupele `predmet-pena-do-koupele` | Kartáč `predmet-kartac` | Kapradinová peřinka `predmet-kapradinova-perinka` | Ukolébavka v mušli `predmet-ukolebavka-v-musli` |

### Arch 2: hračky, výzdoba, Bylinka zapomnění

Společný začátek a za něj:

> Row 1, left to right: 1) a small wooden swing seat hanging on two thick ropes from a short sturdy horizontal branch with two green leaves; 2) a short curved crawl-through tunnel woven from willow twigs and green leaves, its round dark opening facing the viewer; 3) a classic diamond-shaped paper kite in four colors, red, yellow, teal and orange, with a wavy tail of three small bows; 4) a small half-open wooden treasure box with a golden clasp, peeking out of a heap of orange and yellow autumn leaves, a warm golden glow inside. Row 2: 5) a clear glass triangular prism standing upright with a short fan of rainbow colors coming out of its right side, the rainbow outlined like a solid shape; 6) a thick closed storybook with a dark blue cover, golden corners and one big golden moon on the cover, a red ribbon bookmark; 7) a small round toy drum, red sides with golden zigzag cords and a cream top, two short wooden drumsticks crossed in front; 8) a wooden string puppet of a small jester, simple smiling face, teal and orange clothes, hanging from a wooden cross handle by four short strings. Row 3: 9) a wind chime made of seashells, five cream and pink shells hanging on short strings from one horizontal piece of driftwood; 10) a small wooden birdhouse with a round entrance hole, a short perch and a red shingled roof, hanging on a short rope loop; 11) a colorful paper pinwheel with four curved blades, red, yellow, teal and pink, on a straight wooden stick stuck in a small tuft of moss; 12) a round terracotta flower pot with a dense bush of blooming purple lavender. Row 4: 13) a small stone cairn, five smooth flat grey and brown stones stacked from the largest to the smallest, a little moss at the base; 14) a cute small snowman made of two snowballs, a carrot nose, two coal eyes, a red knitted scarf and twig arms; 15) a large lush flower wreath densely covered with pink roses, white daisies and green leaves, no bow, open empty centre; 16) one magical herb, a single glowing pale blue bell-shaped flower with silvery green leaves growing out of a small round glass vial tied with a golden ribbon. Square image, 4096 × 4096 px.

| | 1 | 2 | 3 | 4 |
|---|---|---|---|---|
| **řádek 1** | Houpačka `predmet-houpacka` | Tunel `predmet-tunel` | Papírový drak `predmet-papirovy-drak` | Schovaný poklad `predmet-schovany-poklad` |
| **řádek 2** | Duhový hranol `predmet-duhovy-hranol` | Pohádková knížka `predmet-pohadkova-knizka` | Bubínek `predmet-bubinek` | Loutka `predmet-loutka` |
| **řádek 3** | Zvonkohra z mušlí `predmet-zvonkohra` | Ptačí budka `predmet-ptaci-budka` | Větrník `predmet-vetrnik` | Květináč s levandulí `predmet-levandule` |
| **řádek 4** | Kamenná mohylka `predmet-mohylka` | Sněhulák `predmet-snehulak` | Květinový věnec `predmet-kvetinovy-venec` | Bylinka zapomnění `predmet-bylinka-zapomneni` |

Větrník, levandule, mohylka a sněhulák v hnízdě stojí na mechu, zvonkohra, budka a věnec visí po stranách. Dnešní Věneček z lučních květů má růžovou mašli, proto je Květinový věnec bez ní a z růží.

### Arch 3: nálezy, Zlatý glóbus, vitrína a ikonky pro Přání dne

Společný začátek a za něj:

> Row 1, left to right: 1) a fossil trilobite, clear three-lobed ribbed body, dark brown, lying on a flat piece of light grey stone; 2) one smooth translucent golden-orange piece of amber with a single small fly clearly visible inside; 3) one old silver Roman coin with the simple profile of a bearded man wearing a laurel wreath, worn uneven edge, no letters; 4) an open grey oyster shell with a mother-of-pearl inside and one large shiny white pearl. Row 2: 5) one dark grey-brown meteorite with smooth thumbprint-like dents and a thin orange-hot edge on one side; 6) one large triangular fossil shark tooth, glossy dark grey blade with fine saw edges and a rough brown root; 7) one sharp piece of shiny black volcanic glass, obsidian, with curved shell-like fracture faces and bluish highlights; 8) one big old iron key with an ornate round bow, slightly rusty, warm brown and dark grey. Row 3: 9) a corked green glass bottle lying at a slight angle with a rolled paper letter tied with a red string inside; 10) one single bright shimmering blue feather with a white tip, gently curved; 11) a cluster of three clear colorless quartz crystals with pointed six-sided tips on a small piece of grey rock; 12) an old treasure map on yellowed parchment with curled torn edges, a dashed red path and one red cross, no letters. Row 4: 13) a small precious golden globe of the Earth on a golden stand, Africa and Europe facing the viewer, continents in shiny raised gold on deep teal oceans; 14) an empty wooden museum display cabinet with a glass front, seen from the front, two empty shelves with small cream cushions, warm honey-colored wood; 15) two simple little bird footprints and a winding light path leading between two round green bushes, one compact emblem; 16) an open storybook with a small golden moon and two golden stars rising just above its blank pages, all joined in one sticker shape. Square image, 4096 × 4096 px.

| | 1 | 2 | 3 | 4 |
|---|---|---|---|---|
| **řádek 1** | Trilobit `predmet-nalez-trilobit` | Jantar s muškou `predmet-nalez-jantar` | Římská mince `predmet-nalez-rimska-mince` | Perla `predmet-nalez-perla` |
| **řádek 2** | Meteorit `predmet-nalez-meteorit` | Pravěký zub `predmet-nalez-praveky-zub` | Sopečné sklo `predmet-nalez-sopecne-sklo` | Starý klíč `predmet-nalez-stary-klic` |
| **řádek 3** | Dopis v lahvi `predmet-nalez-dopis-v-lahvi` | Vzácné pírko `predmet-nalez-vzacne-pirko` | Křišťál `predmet-nalez-kristal` | Mapa pokladu `predmet-nalez-mapa-pokladu` |
| **řádek 4** | Zlatý glóbus `predmet-zlaty-globus` | prázdná vitrína `predmet-vitrina` | Přání dne: procházka `predmet-prochazka` | Přání dne: pohádka `predmet-pohadka` |

Kontrola podle skutečnosti: moucha v jantaru má jeden pár křídel, trilobit článkované tělo s hlavovým štítem a na glóbu jsou správně obě Ameriky, Afrika i Evropa. Pírko je modré, protože o modré barvě peří je zajímavost ve vitríně.

### Arch 4: hračky k Ochraně a Léčení (2 × 2)

Schopnosti Ochrana a Léčení přibyly až po prvních třech arších (`docs/sovicka/136-vychova-v-duelu.md`), proto mají jejich čtyři nové hračky vlastní malý arch. Celý prompt, bez společného začátku:

> Sheet of four separate cartoon sticker game icons arranged in a strict 2 × 2 grid, exactly one icon centered in each cell, all four the same visual size, each filling about 65 % of its cell, with wide even empty space between them so they never touch or overlap. All four in exactly the same art style: thick dark maroon outline (#3a1b20) of the same weight on every icon, flat bold colors with simple cel shading, the same soft warm light from the upper left with a small glossy highlight, a thin cream-colored sticker border (#fbf4e2) around each whole object. Each object seen from the front, tilted slightly at most, made of simple bold shapes that stay readable as a tiny 24 px icon, no fine details. Friendly storybook look for all ages. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame, no grid lines, no dividers, no sparkles or loose particles floating outside the sticker border. No text, no letters, no numbers, no logo, no watermark, no signature.
>
> Row 1, left to right: 1) a small round toy shield made of three warm brown wooden planks with a painted teal rim, one big simple golden sun in the middle and four round wooden pegs; 2) a small cozy teepee-shaped hideout built from thick brown branches tied together at the top with twine and covered with large overlapping green leaves, a dark triangular entrance facing the viewer. Row 2: 3) a small closed toy doctor's bag in warm red leather with a rounded top, a golden clasp, a short handle and one large cream-colored sticking plaster in the shape of an X on its front; 4) a sitting plush teddy bear with soft honey-brown fur, round ears, a simple friendly stitched face, a teal ribbon around its neck and one white bandage wrapped around its left paw. Square image, 4096 × 4096 px.

| | 1 | 2 |
|---|---|---|
| **řádek 1** | Dřevěný štít `predmet-dreveny-stit` | Stan z větví `predmet-stan-z-vetvi` |
| **řádek 2** | Doktorský kufřík `predmet-doktorsky-kufrik` | Plyšový medvídek `predmet-plysovy-medvidek` |

Na kufříku je náplast do kříže, ne kříž: červený kříž je chráněný znak. Stejná náplast je v duelu symbol Léčení.
