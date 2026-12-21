## 89. Čistý den: oslava s Mudrlantem v letu, obálkou, vánočními ozdobami, kraslicemi, mraky a Sovím lesem (č. 2640–2645)

Oslava Čistého dne (jednou za den, když hráč dohraje všechny hry dne, splní potřeby tvorů v Hnízdě a odklikne všechna upozornění).
Animace jsou v samostatném modulu `cisty-den-anim.js` (vzhled `.cdn-*` v `src/input.css`), logiku, server a zapojení do záložky Dnes
má jiný modul a popis hry je v `docs/sovicka/`. Obrázky jsou jen tam, kde výrazně pomůžou: Mudrlant, který přinese dopis, obálka ve
třech vrstvách (zavřená, otevřená, přední kapsa), čtyři vánoční ozdoby, čtyři kraslice, dva mraky pod duhu a noční Soví les pod
ohňostroj. Praporky, světýlka, duha, slunce, měsíc, kopce, závěj, kytičky a dopis jsou CSS, jiskry, sníh a konfety kreslí canvas.
Z Hnízda se berou tvorové v průvodu (`MudrlantNest.owlArt`), peříčko, obal balíčku, dárky a velikonoční vejce.

**Stav: dodané, převedené a zapojené v modulu (21. 12. 2026).** Obrázky jsou v precache service workeru (`sw.js`, asi 170 kB).

**Zdroj a cena:** Gemini, Nano Banana 2 Lite (`lite`), 1K. Pět archů bez předlohy jednou dávkou `submit_image_batch`
(`batches/2v1yhfd627iy60tuuzm1umuxxd8qdy0881z4`, 16 : 9, odhad asi 0,084 $, všech pět použitelných). Mudrlant v letu přes
`generate_image` s předlohou (4 : 3, asi 0,034 $): `branding/sova-original.jpg` a `branding/hadej/cestovatel.jpg` přes
`raw.githubusercontent.com` s číslem commitu `bcb86e4a188e47e0f3cb7934bdaab01179b76b14`. Celkem 6 obrázků, asi 0,12 $.
ElevenLabs se nepoužil. Zdroje jsou v `branding/cisty-den/`.

### Převod

`python3 scripts/cisty-den-art.py` → `icons/cisty-den/*.webp` (Pillow, numpy, opencv; výsledek je pokaždé stejný).

- **Mudrlant v letu** (`mudrlant-leti`, 360 × 276, 26 kB): krémový okraj samolepky přes `scripts/topic-icons.py cut()`. Drápy jsou
  v obrázku asi na 39 % šířky a 86 % výšky (`TALON` v modulu), tam visí horní hrana obálky.
- **Archy předmětů** (obálky, ozdoby, kraslice, mraky): pozadí #2d3034 přes `scripts/hadej-vzhled-art.py cutout()` (bez tmavého
  i krémového hala), rozdělení na předměty podle sloupců bez obsahu a ořez. Uzavřené díry barvy pozadí (očko ozdoby) zprůhlední funkce
  `holes()` s měkkým pásmem 3 px k vínovému obrysu.
- **Obálka:** `obalka-zavrena` (440 × 316, 16 kB) a `obalka-otevrena` (440 × 453, 18 kB) mají stejnou šířku, takže se při otevření
  nepohnou. `obalka-predek` (440 × 453, 12 kB) je jen přední kapsa otevřené obálky (vše pod horní čarou bočních chlopní a oblouku spodní
  chlopně), aby dopis vyjel zevnitř. V rámečku otevřené obálky (zarovnané dole) začíná zavřená na 30,1 % výšky (`CLOSED_TOP`).
- **Ozdoby** (`ozdoba-cervena`, `-zlata`, `-modra`, `-hvezda`, výška 168 px, 6 kB), **kraslice** (`kraslice-cervena`, `-zluta`, `-modra`,
  `-zelena`, výška 176 px, 6 až 7 kB), **mraky** (`mrak-velky`, `mrak-maly`, šířka 300 px, 8 kB).
- **Les** (`les`, 1200 × 338, 27 kB): bílé pozadí souvislé s horním okrajem zmizí, okraj se dopočítá k tmavému obrysu (bez světlého lemu).

Kontrola: každý obrázek ve zvětšení 2× na světlém i tmavém podkladu (zbytky pozadí, halo, uříznuté části), pak snímky scén v prohlížeči.

### Animace (cisty-den-anim.js)

`CistyDenAnim.pick(day, prevKind[, { creatures }])` vybere druh pro pražský den: Vánoce 20. až 26. 12. sníh, 31. 12. a 1. 1. silvestrovský
ohňostroj, Velikonoční neděle a pondělí (počítané) vajíčka, jinak jeden ze čtyř běžných druhů podle data (FNV-1a), nikdy stejný jako
předchozí. S `{ creatures: [] }` se průvod nevybere. `CistyDenAnim.play({ kind, root, creatures, reward, reduced[, day] })` vrátí Promise,
který se vyřeší po zavření hodnotou druhu, který se opravdu hrál (průvod bez vylíhnutého tvora nahradí dopis).

Oslava trvá 3,4 až 4,3 s (`CARD_AT`), pak se ukáže karta Čistý den (medailon s fajfkou, nadpis druhu, „Hry dne, péče o tvory i upozornění:
všechno hotovo.“, odměna peříčka nebo balíček, u hosta „Odměny se ukládají po přihlášení.“ a tlačítko Hurá) s konfetami, u ohňostroje
s výbuchy nad kartou. Karta stojí uprostřed volného místa scény (mimo obálku, tvory, les, duhu a ozdoby), na displeji nižším než 600 px
uprostřed. Klepnutí kamkoli nebo Enter dřív přeskočí na kartu, Escape i Hurá zavřou (okno se rozplyne za 0,22 s), fokus je na Hurá a Tab
z okna neuteče.

- **Dopis** (3,75 s): Mudrlant přiletí zleva s obálkou v drápech (mává křídly), u středu ji pustí, obálka dopadne, poskočí, pečeť
  praskne v jiskrách, obálka se otevře a vyjede dopis, z dopisu vyroste karta.
- **Průvod** (3,5 s): praporky spadnou na provázek, louka vyjede a zleva přijde až šest tvorů hráče (od čtyř cik cak ve dvou řadách),
  poskakují a kolébají se, na konci vlna a konfetové dělo z obou stran. Na kartě se tvorové dál pohupují.
- **Ohňostroj** (3,8 s): les vyjede, měsíc, dvanáct raket z korun stromů, jiskry jako čárky ve směru letu se září (canvas, `lighter`).
- **Duha** (3,8 s): slunce, kopce, duha se odkryje zleva mezi mraky, dvanáct peříček se snese a slétne do počítadla nahoře, které
  napočítá odměnu (bez peříček v odměně jen spadnou).
- **Sníh** (3,4 s, Vánoce): hustě sněží po celé obrazovce, světýlka spadnou a blikají, čtyři ozdoby se zhoupnou na provázcích, závěj
  a tři dárky vyskočí. Sníh po kartě ještě 5,5 s padá a pak ustane.
- **Silvestrovský ohňostroj** (4,3 s): zlato a stříbro, zlaté vrby, finále tří velkých raket naráz a dvou vrb, na kartě „Šťastný nový
  rok“ s rokem (na Silvestra i na Nový rok stejný).
- **Vajíčka** (3,6 s, Velikonoce): slunce, kopec, pět vajec (čtyři kraslice a velikonoční vejce z Hnízda) spadne, odrazí se a zavrtí,
  rozkvetou kytičky.

**Klidný režim** (`reduced`, nebo `prefers-reduced-motion` v systému): žádný pohyb, scéna rovnou v klidové poloze (otevřená obálka s dopisem,
tvorové na louce, rozvité ohňostroje a vločky jako jeden nehybný snímek canvasu) a hned karta. Výchozí CSS stav každého prvku je jeho
klidová poloha, pohyb (Web Animations API, `fill: both`) vede z výchozí polohy do ní, proto přeskočení i klidný režim dají stejný obrázek.
Žádné inline styly (CSP), canvas s DPR nejvýš 2 a smyčka kreslení se zastaví, když nic nezbývá.

### Archy (16 : 9, dávka `batches/2v1yhfd627iy60tuuzm1umuxxd8qdy0881z4`, č. 2640–2644)

č. 2640 obálka zavřená a otevřená (`obalka-zavrena`, `obalka-otevrena`, `obalka-predek`):

```text
Flat cartoon game UI asset in a cozy warm storybook style: thick dark maroon outline around every shape, flat bold colors with simple cel shading, warm palette. Subject: the same cream paper envelope shown twice side by side as two separate objects with plenty of empty space between them, both seen flat from the back side, perfectly straight front view, no perspective, no tilt, both the same size and the same colors, each filling about 40 % of the image width, vertically centered. LEFT: the envelope closed, slightly wider than tall, its triangular top flap folded down and sealed with a round glossy red wax seal in the middle; the seal is completely blank (no letter, no emblem, no symbol). RIGHT: the identical envelope opened and empty: the triangular top flap is folded up and points upward above the envelope, there is no seal, the inside back wall of the envelope is visible as a slightly darker shaded cream area, nothing inside, and the front pocket is formed by the two side flaps and the bottom flap that meet in a shallow V shape in the lower middle. Shown alone. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no writing, no logo, no watermark. Aspect ratio 16:9.
```

č. 2641 vánoční ozdoby (`ozdoba-cervena`, `ozdoba-zlata`, `ozdoba-modra`, `ozdoba-hvezda`):

```text
Flat cartoon game UI asset in a cozy warm storybook style: thick dark maroon outline around every shape, flat bold colors with simple cel shading, warm palette. Subject: four Christmas tree ornaments in one row with even empty space between them, each one shown alone, seen flat from the front, hanging straight down, all four the same height, each filling about 55 % of the image height, vertically centered: 1) a glossy round red glass bauble with a small golden metal cap and a little ring loop on top and a thin white snowflake pattern band around the middle, 2) a glossy round golden glass bauble with a small golden metal cap and a little ring loop on top and a simple pattern of white dots, 3) a glossy round deep blue glass bauble with a small golden metal cap and a little ring loop on top and a thin silver band of tiny stars, 4) a flat golden five-pointed star ornament with a little ring loop at its top point. Each ornament has one soft curved white highlight. Shown alone. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame, no strings. No text, no letters, no numbers, no writing, no logo, no watermark. Aspect ratio 16:9.
```

č. 2642 kraslice (`kraslice-cervena`, `kraslice-zluta`, `kraslice-modra`, `kraslice-zelena`):

```text
Flat cartoon game UI asset in a cozy warm storybook style: thick dark maroon outline around every shape, flat bold colors with simple cel shading, warm palette. Subject: four decorated Czech Easter eggs (kraslice) standing upright in one row with even empty space between them, each one shown alone, seen flat from the front, all the same size and the same classic smooth rounded egg shape (slightly narrower at the top), each filling about 60 % of the image height, vertically centered. Traditional Czech folk painted patterns: 1) deep red egg with white folk flowers and white dots, 2) sunny yellow egg with red and green zig-zag bands, 3) sky blue egg with white dots and little red hearts, 4) leaf green egg with an orange and white tulip ornament. Each egg has one soft curved highlight. All decoration stays inside the egg outline, nothing sticks out beyond the egg outline, no ribbons, no grass, no stands. Shown alone. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no writing, no logo, no watermark. Aspect ratio 16:9.
```

č. 2643 noční Soví les (`les`):

```text
Flat cartoon game illustration in a cozy warm storybook style: thick dark navy outline around the shapes, flat colors with simple cel shading. Subject: a wide panoramic band of a magical night forest seen from the front, spanning the WHOLE image width from the left edge to the right edge and filling only the bottom half of the image: a row of rounded deciduous tree crowns and a few pointed fir trees of different heights in deep dark blue-green and teal night colors with soft lighter rim highlights from moonlight on their tops, and in the middle one bigger old oak tree with a round owl hollow in its trunk glowing warm yellow and two tiny warm glowing lanterns hanging on its branches. The forest reaches down to the bottom edge of the image, the lower part of the forest is very dark. The top of the treeline is one clear continuous outline. The whole upper half of the image above the trees is completely empty: plain solid flat white background, color #ffffff, no sky, no moon, no stars, no clouds, no birds. No text, no letters, no numbers, no logo, no watermark, no frame. Aspect ratio 16:9.
```

č. 2644 mraky (`mrak-velky`, `mrak-maly`):

```text
Flat cartoon game UI asset in a cozy warm storybook style: thick dark maroon outline around every shape, flat bold colors with simple cel shading, warm palette. Subject: two separate fluffy white cartoon clouds side by side with plenty of empty space between them, seen flat from the front, each cloud made of a few big round puffs with a flat bottom, soft pale blue-grey shading on the lower part and one soft highlight on top, the left cloud a bit wider than the right one, each filling about 40 % of the image width, vertically centered. Shown alone. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no writing, no logo, no watermark. Aspect ratio 16:9.
```

### Mudrlant v letu (4 : 3, `generate_image` s předlohou, č. 2645)

`mudrlant-leti`, předlohy `branding/sova-original.jpg` a `branding/hadej/cestovatel.jpg` (styl samolepky):

```text
Cartoon character sticker in exactly the same art style as the attached images: thick dark maroon outline, flat bold colors with simple cel shading, warm storybook palette, a cream sticker border around the whole character. Subject: the attached owl mascot (exactly the same owl character: same face, same golden feathers, same monocle with chain, same maroon scholar robe, same maroon square cap with the golden knob on top) flying happily toward the RIGHT, full body in three-quarter side view, both big golden wings spread wide open in a joyful flapping pose, the short legs stretched down below the body with open talons as if carrying something, beak slightly open in a happy smile, eyes looking forward to the right. The owl holds nothing: no letter, no objects. Shown alone: no background scene, no clouds. Centered, the whole owl with spread wings fills about 85 % of the image width with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Aspect ratio 4:3.
```
