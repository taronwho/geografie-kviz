## 89. Čistý den: oslava s Mudrlantem v letu, obálkou, vánočními ozdobami, kraslicemi, mraky, Sovím lesem, padáky a dárky (č. 2640–2649)

Oslava Čistého dne (jednou za den, když hráč dohraje všechny hry dne, splní potřeby tvorů v Hnízdě a odklikne všechna upozornění).
Animace jsou v samostatném modulu `cisty-den-anim.js` (vzhled `.cdn-*` v `src/input.css`), logiku, server a zapojení do záložky Dnes
má jiný modul a popis hry je v `docs/sovicka/`. Obrázky jsou jen tam, kde výrazně pomůžou: Mudrlant, který přinese dopis, obálka ve
třech vrstvách (zavřená, otevřená, přední kapsa), čtyři vánoční ozdoby, čtyři kraslice, dva mraky pod duhu a noční Soví les pod
ohňostroj, tři padáky a tři dárky ve třech vrstvách (zavřený, otevřená krabice, víko) pro sníh a padáky. Praporky, světýlka, duha,
slunce, měsíc, kopce, závěj, louka, kytičky, dopis a šňůry padáků jsou CSS a SVG, jiskry, sníh a konfety kreslí canvas.
Z Hnízda se berou tvorové v průvodu (`MudrlantNest.owlArt`), peříčko, obal balíčku a velikonoční vejce.

**Stav: dodané, převedené a zapojené v modulu (21. 12. 2026), padáky a dárky téhož dne.** Obrázky jsou v precache service workeru
(`sw.js`, asi 270 kB).

**Zdroj a cena:** Gemini, Nano Banana 2 Lite (`lite`), 1K. Pět archů bez předlohy jednou dávkou `submit_image_batch`
(`batches/2v1yhfd627iy60tuuzm1umuxxd8qdy0881z4`, 16 : 9, odhad asi 0,084 $, všech pět použitelných). Mudrlant v letu přes
`generate_image` s předlohou (4 : 3, asi 0,034 $): `branding/sova-original.jpg` a `branding/hadej/cestovatel.jpg` přes
`raw.githubusercontent.com` s číslem commitu `bcb86e4a188e47e0f3cb7934bdaab01179b76b14`. Padáky a dárky (č. 2646–2649) druhou dávkou
`submit_image_batch` (`batches/7ao3nd6rnlytwdmghxcvs5cf6v6gi6n7q5as`, 16 : 9, odhad asi 0,067 $, všechny čtyři použitelné, žádný
se neopakoval). Celkem 10 obrázků, asi 0,19 $. ElevenLabs se nepoužil. Zdroje jsou v `branding/cisty-den/`.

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
- **Padáky** (`padak-cerveny`, `padak-zluty`, `padak-modry`, 280 × 179, 10 kB): jen vrchlík, šňůry kreslí SVG v modulu.
- **Dárky** (`darek-cerveny|zeleny|modry-zavreny|otevreny|viko`, šířka 220 px, 5 až 11 kB): z archu se bere zavřený dárek (vlevo)
  a otevřená krabice (uprostřed), pravý předmět ne. Víko je horní část zavřeného dárku až po spodní hranu obrysu víka (poslední
  neprůhledný řádek přesahu víka těsně vedle těla dárku, 45 až 48 % výšky), krabice má šířku těla dárku a stojí dole. Všechny tři
  vrstvy mají stejné plátno, takže víko a krabice dají přesně zavřený dárek. Archy dárků bez `holes()`: tmavé dno modré krabice má
  skoro barvu pozadí, ale díra to není.

Kontrola: každý obrázek ve zvětšení 2× na světlém i tmavém podkladu (zbytky pozadí, halo, uříznuté části), pak snímky scén v prohlížeči.

### Animace (cisty-den-anim.js)

`CistyDenAnim.pick(day, prevKind[, { creatures }])` vybere druh pro pražský den: Vánoce 20. až 26. 12. sníh, 31. 12. a 1. 1. silvestrovský
ohňostroj, Velikonoční neděle a pondělí (počítané) vajíčka, jinak jeden z pěti běžných druhů (dopis, průvod, ohňostroj, duha, padáky)
podle data (FNV-1a s promícháním bitů, každý druh asi pětina dní), nikdy stejný jako předchozí. S `{ creatures: [] }` se průvod
nevybere. `CistyDenAnim.play({ kind, root, creatures, reward, reduced[, day, note] })` vrátí Promise, který se vyřeší po zavření
hodnotou druhu, který se opravdu hrál (průvod bez vylíhnutého tvora nahradí dopis). `reward` je jeden objekt (`{ kind: 'feathers',
amount }` nebo `{ kind: 'pack', title }`), pole odměn (peříčka i balíček) nebo `null`, `note` je věta místo „Odměny se ukládají
po přihlášení.“.

Oslava trvá 3,4 až 4,3 s (`CARD_AT`, u sněhu a padáků až po rozbalení dárků), pak se ukáže karta Čistý den (medailon s fajfkou,
nadpis druhu, „Hry dne, péče o tvory i upozornění: všechno hotovo.“, odměna peříčka, balíček nebo obojí ve dvou řádcích, u hosta „Odměny se ukládají po přihlášení.“ a tlačítko Hurá) s konfetami, u ohňostroje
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
- **Sníh** (Vánoce): hustě sněží po celé obrazovce, světýlka spadnou a blikají, čtyři ozdoby se zhoupnou na provázcích, vyjede závěj
  a na ni se snesou tři dárky na padácích (viz níž). Sníh po kartě ještě 5,5 s padá a pak ustane.
- **Padáky** (běžný druh): Soví les za soumraku, nízké slunce za stromy, dva mraky a louka, na kterou se snesou tři dárky na padácích.
- **Silvestrovský ohňostroj** (4,3 s): zlato a stříbro, zlaté vrby, finále tří velkých raket naráz a dvou vrb, na kartě „Šťastný nový
  rok“ s rokem (na Silvestra i na Nový rok stejný).
- **Vajíčka** (3,6 s, Velikonoce): slunce, kopec, pět vajec (čtyři kraslice a velikonoční vejce z Hnízda) spadne, odrazí se a zavrtí,
  rozkvetou kytičky.

**Dárky na padácích** (sníh a padáky, modul `cisty-den-darky.js`, vrstva `.cdn-play` nad canvasem): tři dárky se snesou shora na
barevných padácích (prostřední první, pak levý a pravý, po 0,33 s, každý 2,1 s), houpají se ve větru kolem vrchlíku, nad zemí
zpomalí, dosednou s pružením a padák splaskne a vítr ho odnese. Asi za 3,3 s dárky lákají ke klepnutí: kývnou se a poskočí, září,
třpytí se, panel uprostřed říká „Klepni na dárek“ a má tlačítko Rozbalit vše. Klepnutí dárek natřese, víko odletí stranou
a z krabice vyskočí odznak s obsahem (+15 s peříčkem, Balíček, Přání, Zajímavost, Vzkaz), v panelu je celý obsah a peříčka
z dárku vyletí do počítadla v panelu. Obsah: peříčka na tři celé díly (polovina, třetina, zbytek: 20 = 10 + 7 + 3, 30 = 15 + 10 + 5,
40 = 20 + 13 + 7), s balíčkem je balíček v prostředním dárku a peříčka ve dvou (60 a 40 %, 30 = 18 + 12), host dostane přání
(„Krásné Vánoce“, mimo Vánoce „Hezký den“), krátkou zajímavost podle data a „Odměny se ukládají po přihlášení.“ (nebo `note`).
Karta Čistý den přijde 1,6 s po rozbalení posledního dárku nebo po Rozbalit vše (nejde to zablokovat). Klepnutí nebo Enter během
pádu dárky rovnou posadí (karta ne). Dárky jsou tlačítka („Dárek 1 ze 3, rozbalit“, po rozbalení „Dárek 1 ze 3: +15 peříček“),
Tab koluje mezi nerozbalenými dárky a Rozbalit vše, Enter rozbalí a fokus přejde na další dárek, Escape zavře. V klidném režimu
dárky hned stojí (bez padáků) a rozbalí se bez pohybu.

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

### Padáky a dárky (16 : 9, dávka `batches/7ao3nd6rnlytwdmghxcvs5cf6v6gi6n7q5as`, č. 2646–2649)

č. 2646 padáky (`padak-cerveny`, `padak-zluty`, `padak-modry`):

```text
Flat cartoon game UI asset in a cozy warm storybook style: thick dark maroon outline around every shape, flat bold colors with simple cel shading, warm palette. Subject: three separate parachute canopies in one row with even empty space between them, each one shown alone, seen straight from the side at eye level, perfectly symmetric, no tilt, all three the same size and the same shape, each filling about 28 % of the image width, vertically centered: a rounded dome canopy made of vertical fabric panels, the lower edge of the dome gently scalloped between the panels, one soft curved highlight on the upper left of the dome. 1) panels alternating bright red and cream white, 2) panels alternating sunny yellow and orange, 3) panels alternating sky blue and white. Only the fabric canopy: no cords, no strings, no ropes, no harness, no person, no box, nothing hanging below the canopy. Shown alone. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no writing, no logo, no watermark. Aspect ratio 16:9.
```

č. 2647 až 2649 dárky (`darek-cerveny-*`, `darek-zeleny-*`, `darek-modry-*`), tři prompty se stejným textem a jiným popisem dárku.
Generátor místo samotného víka (vpravo) nakreslil u červeného dárku ještě jeden zavřený dárek a u zeleného a modrého víko nad krabicí,
proto se víko bere ze zavřeného dárku (viz Převod).

```text
Flat cartoon game UI asset in a cozy warm storybook style: thick dark maroon outline around every shape, flat bold colors with simple cel shading, warm palette. Subject: the same square gift box shown three times in one row as three separate objects with plenty of empty space between them, seen from the front and slightly from above so the top of the lid is just visible, perfectly symmetric, no tilt, no side faces, all three at exactly the same scale, each about 26 % of the image width, all three standing on the same invisible baseline. The gift: {POPIS}. LEFT: the closed gift, the lid on the box, the bow on top. MIDDLE: the same box body without the lid, open and empty, the dark shaded inside visible through the top opening, the {STUHA} ribbon on the front, no bow. RIGHT: the lid alone with its big {MAŠLE} bow, exactly as wide as on the closed gift, floating at the same height as on the closed gift. No Christmas motifs, no holly, no tags. Shown alone. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no writing, no logo, no watermark. Aspect ratio 16:9.
```

- č. 2647 červený: `{POPIS}` = „a bright red box with small white dots and a golden ribbon running vertically down the middle of the front,
  a slightly wider red lid with a golden ribbon band and a big golden bow on top“, `{STUHA}` golden, `{MAŠLE}` golden.
- č. 2648 zelený: `{POPIS}` = „an emerald green box with thin light green stripes and a bright red ribbon running vertically down the middle
  of the front, a slightly wider green lid with a red ribbon band and a big red bow on top“, `{STUHA}` red, `{MAŠLE}` red.
- č. 2649 modrý: `{POPIS}` = „a deep royal blue box with small golden stars and a white ribbon running vertically down the middle of the
  front, a slightly wider blue lid with a white ribbon band and a big white bow on top“, `{STUHA}` white, `{MAŠLE}` white.
