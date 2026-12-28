## 126. Hnízdo – kapr koi, krevetka a čtyři dinosauři, šest vajec, Podvodní zahrada a káď do Sovího lesa: hotové prompty, nic negenerováno

**Stav: připraveno 27. 12. 2026, nic se negenerovalo.** Kód, server, texty a karty jsou v oddílu [150 Sovičky](../sovicka/150-ryba-kreveta-dinosauri.md). Obrázky přijdou po obnově kreditů v ElevenLabs (28. 12. 2026 v 18:09). Ceny jsou z oddílu 123, před první dávkou se zůstatek ověří znovu (`account_get_usage`).

### Co je potřeba

| Obrázek | Kolik |
| --- | --- |
| Těla 6 tvorů v pěti fázích (`hnizdo-<druh>-<1 až 5>`) | 30 |
| Roztažená křídla archaeopteryxe, fáze 2 až 5 (`-kridla`) | 4 |
| Vzory dospělých dinosaurů (`mozaikova`, `podzimni`, `pralesni`, `drahokamova`) | 4 |
| Super vzácná vejce (`vejce-achatove`, `vejce-malachitove`, `vejce-ametystove`, `vejce-lazuritove`) | 4 |
| Přírodní vejce (`vejce-prirodni-koi`, `vejce-prirodni-krevetka`) | 2 |
| Domov `tun` (den, soumrak, noc) | 3 |
| Nepořádek `neporadek-misto-tun` | 1 |
| Káď s vodou do Sovího lesa pro tvory, kteří dýchají pod vodou (`kad-les`) | 1 |

**Zdarma ze skriptů:** výrazy zavřené, šťastné, smutné a velké oči a mrknutí (z vlastního těla podle `EYES`), masky scény, skořápky, nátěry přírodních vajec, barvy kapra a krevetky, křídla ve vzoru Drahokamová (`pattern_layers`), přední vrstva domova, portréty v duelu, přední stěna kádě (`scripts/hnizdo-kad.py`). Zima u tvorů pod vodou (Odhrnout sníh z ledu) používá stávající lopatku `predmet-lopatka`.

### Postup s nejmenším počtem obrázků

1. **Arch fází:** Seedream 4 stojí 151 kreditů v 1K i ve 4K. Pět fází jednoho tvora je proto na jednom archu 3 × 2 (šesté políčko prázdné). Tvor na jednom archu vypadá ve všech fázích stejně, což by u pěti samostatných obrázků nebylo jisté. Seedream 4 neumí poměr 3 : 2, arch je proto 4 : 3 (ověřeno 28. 12. 2026). Ve 4K má políčko přes 1 300 bodů, zdroj má 1 024, takže se nic nezvětšuje.
2. **Rozřezání:** `scripts/rozrez-faze.py` z archu udělá zdroje `branding/hnizdo/hnizdo-<druh>-<fáze>.png` (1 024 × 1 024, pozadí přesně `#2d3034`, nohy na společné čáře, velikost fází 72, 80, 87, 93 a 100 % dospělého). `scripts/rozrez-arch.py` z nových předmětů se na tvory nehodí: každé políčko zvětší na stejnou velikost, takže by mládě bylo stejně velké jako dospělý a křídla by neseděla na tělo.
3. **Křídla:** úprava celého archu archaeopteryxe naráz. S volbou `--jako=<arch těl>` dostane každé políčko stejný posun a zvětšení jako tělo.
4. **Vzory:** úprava hotového dospělého, každý zvlášť.

Skript je vyzkoušený na archu složeném ze stávajících obrázků pterodaktyla (těla i křídla), na čtyřech stávajících vejcích a na výrazech jednorožce: hlavy těla a křídel se lišily průměrně nejvýš o 0,3 stupně barvy z 255, prázdné políčko a useknutou kresbu ohlásil jako chybu. Dva tvory, kteří se v archu jen trochu dotýkají, nemusí poznat sám (ohlásí jen podezřelé zvětšení), proto je náhled povinný.

### Cena

| Položka | Obrázků | Model | Kreditů |
| --- | --- | --- | --- |
| Triceratops (arch fází, vzor) | 2 | Seedream 4 | 302 |
| Stegosaurus (arch fází, vzor) | 2 | Seedream 4 | 302 |
| Brachiosaurus (arch fází, vzor) | 2 | Seedream 4 | 302 |
| Archaeopteryx (arch fází, arch křídel, vzor) | 3 | Seedream 4 | 453 |
| Kapr koi (arch fází) | 1 | Seedream 4 | 151 |
| Krevetka (arch fází) | 1 | Seedream 4 | 151 |
| Čtyři super vejce (jeden arch) | 1 | Seedream 4 | 151 |
| Dvě přírodní vejce (jeden arch) | 1 | Seedream 4 | 151 |
| Domov den, soumrak, noc | 3 | Seedream 4 | 453 |
| Nepořádek | 1 | Muse Image 2 | 61 |
| Káď s vodou do Sovího lesa | 1 | Muse Image 2 | 61 |
| **Základ** | **18** | | **2 538** |
| Rezerva: jedna oprava fáze na tvora | 6 | Seedream 4 | 906 |
| Rezerva: super vejce po jednom, kdyby arch nebyl dost krásný | 4 | Seedream 4 | 604 |
| Rezerva: dvě opravy křídel | 2 | Seedream 4 | 302 |
| Rezerva: jedna oprava domova | 1 | Seedream 4 | 151 |
| Rezerva: jedna oprava kádě | 1 | Muse Image 2 | 61 |
| **Nejvýš i s rezervou** | **32** | | **4 562** |

- Základ jsou asi 2 % měsíčních kreditů (asi 121 000), s celou rezervou necelá 4 %.
- Úvodní sleva 50 % (oddíl 123) by základ snížila asi na 1 270. Platí na omezený počet obrázků a mezitím ji mohly vyčerpat jiné dávky, proto s ní tabulka nepočítá.
- Pro srovnání: všech 49 obrázků po jednom přes Muse Image 2 by stálo 2 989 kreditů a fáze by se mohly lišit vzhledem. Přes Nano Banana 2 Lite 10 094.
- Kvalita Seedreamu a Muse v našem stylu **není vyzkoušená**. První arch (triceratops, 151 kreditů) je proto zároveň zkouška: pokračuje se, jen když projde kontrolou. Když neprojde, jsou dvě cesty: Muse Image 2 s předlohou po jedné fázi (61), nebo Nano Banana 2 Lite (206), která styl hry už umí.

### Jak posílat předlohy

Předloha stylu je hotový dospělý stejného druhu kresby ze zdrojů `branding/hnizdo/` (PNG na tmavě šedém pozadí). Posílá se jen obrázek, žádné jméno, e-mail ani název projektu. U úprav (křídla, vzory, soumrak, noc) je jedinou předlohou vlastní obrázek tvora nebo domova, cizí předloha dřív přenášela barvy (oddíl 117, první dávka křídel).

### Postup krok za krokem

1. Ověřit zůstatek kreditů a cenu Seedream 4 (4K) a Muse Image 2.
2. Arch 1 (triceratops). Uložit do `branding/hnizdo/archy/126-triceratops.png`, rozřezat na zkoušku a prohlédnout ve 2×:
   `python3 scripts/rozrez-faze.py triceratops branding/hnizdo/archy/126-triceratops.png --zkouska=<složka> --nahled=<složka>/n.png`
   Kontrola: pět fází téhož tvora, jedno oko s čistou kůží kolem, celý obrys, žádný stín, rohy mláděte dozadu a dospělého dopředu.
3. Když je v pořádku, archy 2, 3, 4, 6 a 7. Pak arch 5 (křídla, předloha arch 4), archy 8 a 9, domov den, z něj soumrak a noc, nepořádek a káď. Po každém archu kontrola okem, chybná fáze se opraví promptem „Oprava jedné fáze“.
4. Zapsat zdroje (stejný příkaz bez `--zkouska`), křídla a vejce:
   - `python3 scripts/rozrez-faze.py archaeopteryx <arch 5> --vrstva=kridla --jako=<arch 4>`
   - `python3 scripts/rozrez-faze.py --nazvy=vejce-achatove,vejce-malachitove,vejce-ametystove,vejce-lazuritove <arch 8> --mrizka=2x2`
   - `python3 scripts/rozrez-faze.py --nazvy=vejce-prirodni-koi,vejce-prirodni-krevetka <arch 9> --mrizka=2x1 --vyska=0.62`
5. Vzory (předloha `hnizdo-<druh>-5.png`) uložit v 1 024 × 1 024 jako `branding/hnizdo/barvy/hnizdo-<druh>-5-<vzor>.png`. Domov zmenšit na 768 × 1 376 a uložit jako `branding/hnizdo/domovy/tun-<den|soumrak|noc>.jpg`.
6. **Oči:** změřit obrys oka ve všech 30 tělech a zapsat předpisy do `EYES` v `scripts/hnizdo-vyrazy.py` (`make: VSE`, u tmavé hlavy klíč `vicko`). Potom `python3 scripts/rozrez-faze.py <druh> --vyrazy` pro každý druh. Bez zdrojů výrazů se neudělají ani křídla.
7. Převod do hry (bash):
   - `python3 scripts/hnizdo-art.py hnizdo-{triceratops,stegosaurus,brachiosaurus,archaeopteryx,koi,krevetka}-{1..5}`
   - `python3 scripts/hnizdo-art.py mozaikova podzimni pralesni drahokamova`
   - `python3 scripts/hnizdo-art.py vejce-{achatove,malachitove,ametystove,lazuritove,prirodni-koi,prirodni-krevetka} domov-tun-{den,soumrak,noc} neporadek-misto-tun`

   Pak `python3 scripts/hnizdo-mezery.py --kontrola triceratops stegosaurus brachiosaurus archaeopteryx koi krevetka` a schválené mezery zapsat do `MEZERY`.
8. `python3 scripts/vejce-obrys.py`, `python3 scripts/vejce-nater.py koi krevetka`, `python3 scripts/duel-portrety.py`.
9. **Barvy všech šesti druhů:** pravidla do `SPECIES` v `scripts/hnizdo-barvy.py` (návrh níž), místa očí ve všech fázích do `scripts/hnizdo-ochrana.json`, pak
   - `python3 scripts/hnizdo-barvy.py triceratops stegosaurus brachiosaurus archaeopteryx koi krevetka`
   - `python3 scripts/hnizdo-ochrana.py triceratops stegosaurus brachiosaurus archaeopteryx koi krevetka --layers=vse --vypis` (bez nálezů)

   Barvy má každý druh ve všech fázích a vrstvách (tělo, výrazy, mrknutí, u archaeopteryxe křídla). Dinosauři mají navíc každý jeden vzor z kroku 7, ten se nepřebarvuje (`docs/obrazky/93-vzory-super-tvoru.md`). Potom kontrola podle `docs/obrazky/83-prebarveni.md`: archy 2×, oko beze změny ve všech barvách, žádné fleky ani nepřebarvené ostrůvky.
10. **Domov:** z hotového dne odečíst přední okraj pískového lůžka a upravit `DOMOV_EDGE['tun']` v `scripts/hnizdo-art.py`, `FRONT_PX.tun`, `BED_PX.tun` a pásma `SCENE.tun` v `nest-domovy-ui.js`. Teď jsou tam prozatím hodnoty podle jezera.
11. **Káď:** uložit v 1 024 × 1 024 jako `branding/hnizdo/kad-les.png` a spustit `python3 scripts/hnizdo-kad.py --nahled=<složka>/kad.png`. Skript najde hladinu podle modré barvy, srovná káď na rozměry ve hře a uloží `kad-les.webp` (celá káď za tvorem) a `kad-les-predek.webp` (přední stěna a voda před tvorem). Na náhledu stojí v kádi axolotl a chobotnice. Když hladinu nenajde, zadá se ručně `--voda=x0,y0,x1,y1`. Nakonec v `nest-kad-ui.js` přepnout `ready` na `true` (hlídá `tests/nest-kad.test.js`). Do té doby sedí tito tvorové na větvi jako dřív.
12. Kontaktní archy 2× na světlém i tmavém pozadí (těla, výrazy, mrknutí, křídla, barvy, vejce, skořápky) a `python3 scripts/hnizdo-vyrazy.py triceratops stegosaurus brachiosaurus archaeopteryx koi krevetka --barvy` bez nálezů.
13. Testy a nasazení podle oddílu 150 Sovičky.

### Co už je ve skriptech

`scripts/hnizdo-art.py`: všech šest druhů ve `WINK_MAIN_EYE` a `HEAD_HOLE_FILL`, archaeopteryx ve `WING_FOLDS` a `WING_FINE`, domov `tun` v `DOMOVY`, `DOMOV_EDGE`, `DOMOV_WOBBLE` a `DOMOV_BOTTOM`. Ve `SCENE_CREAM_FLOOD` jsou stegosaurus, brachiosaurus, archaeopteryx a krevetka. Triceratops tam není kvůli slonovinovým rohům a kapr koi kvůli bílému tělu, výplň by je vyřízla (stejně jako u Lochnesky a jednorožce), jejich mezery řeší `scripts/hnizdo-mezery.py`.

### Návrh pravidel přebarvení (naladí se podle hotových obrázků)

| Druh | Co se přebarví | Návrh pro `SPECIES` v `scripts/hnizdo-barvy.py` | Co se nepřebarví |
| --- | --- | --- | --- |
| Kapr koi | červenooranžové skvrny, ve fázi 1 nic | `'hue': [(15, 75)], 'cmin': 0.07, 'paint': True` | bílé tělo, ploutve, vousky, oko |
| Krevetka | celý krunýř, nohy a tykadla | `'hue': [(0, 45), (345, 360)], 'cmin': 0.04, 'paint': True` | oko, obrys |
| Triceratops | hnědá kůže | `'hue': [(25, 75)], 'cmin': 0.035` | tyrkysový límec, rohy, zobák, břicho, oko (`balls`) |
| Stegosaurus | zelená kůže | `'hue': [(95, 150)], 'cmin': 0.03` | oranžové desky, ostny, břicho, oko |
| Brachiosaurus | modrošedá kůže | `'hue': [(200, 280)], 'cmin': 0.012` | krémové břicho, nehty, oko |
| Archaeopteryx | rezavé peří těla, křídla a ocas jen v odlesku | `'hue': [(25, 70)], 'cmin': 0.04`, křídla jako havran (`dark`, `sheen`) | čenich, nohy, oko |

Odstíny jsou ve stupních OKLCh a jsou to jen výchozí hodnoty. Bílý kapr s přebarvenými skvrnami zůstane poznat ve všech barvách, protože skuteční kapři koi mají barevné skvrny na bílém podkladu také.

### Prompty

**Arch 1: triceratops, fáze 1 až 5**

- Zdroje: `hnizdo-triceratops-1 až -5`
- Seedream 4, 4K, 4 : 3, předloha `hnizdo-raptor-5`

> Use the attached image only as a guide for the drawing style, line weight, shading and the cream sticker border. Do not copy its animal, its colors or its pose. Cartoon mobile game sticker illustration: thick dark maroon outline (#3a1b20), soft cel shading with two or three tones, thin cream-colored sticker border (#fbf4e2) around the whole figure, on one plain solid flat dark grey background, color #2d3034. A character growth sheet: exactly five separate pictures of THE SAME individual Triceratops dinosaur growing up, laid out in an invisible grid of 3 columns and 2 rows, in reading order from left to right. The sixth place, row 2 right, stays completely empty, only the plain background. All five have the same colors, the same markings, the same eye and the same pose and viewing angle, only the age and the proportions change. The animal: a sturdy, friendly plant-eating dinosaur with warm terracotta-brown skin, a slightly darker back with a few soft oval spots, a cream belly, a rounded bony neck frill in turquoise with a cream scalloped edge, ivory horns, a small ivory parrot-like beak, short strong legs with rounded cream hooves and a short thick tail on the left. One large friendly golden-amber eye with a dark outline and one white highlight, clearly visible and surrounded by plain skin of one color, gentle closed smile. Side view with a slight three-quarter turn, body and head turned to the right, standing calmly on all four legs, all feet on one horizontal line. The five ages: (1, row 1 left) a newborn hatchling, very chubby, huge round head, very short legs, the frill is only a tiny soft collar, no horns yet, only two tiny rounded buds above the eyes and one on the nose. (2, row 1 middle) a small baby, chubby, big head, a small rounded frill, two very short blunt horns above the eyes and a tiny nose bump. (3, row 1 right) a growing juvenile, the frill is bigger with a wavy edge, two short horns above the eyes gently curved BACKWARD, a short nose horn. (4, row 2 left) an adolescent, a strong body, a wide frill with a scalloped edge, two medium long straight horns pointing up, a clear nose horn. (5, row 2 middle) the adult, massive and calm, a big round frill with a bold scalloped edge and a darker turquoise pattern, two long strong horns above the eyes curved FORWARD, a short nose horn. All five are drawn at one common scale with exactly the same outline thickness: compared with the adult (100 %), figure 1 is about 72 %, figure 2 about 80 %, figure 3 about 87 % and figure 4 about 93 % of its size. The feet of all figures in one row stand on the same invisible horizontal line. Each figure is centered in its own place, the biggest one fills at most 64 % of the width and height of its place, with very wide empty gaps of plain background between all figures and at the edges of the sheet. No figure touches or overlaps another one and nothing is cropped. No text, no letters, no numbers, no labels, no grid lines, no frames, no panels, no shadow, no ground, no plants, no water, no bubbles, no eggshell, no glow and no particles outside the outline. Wide image, aspect ratio 4:3.

**Arch 2: stegosaurus, fáze 1 až 5**

- Zdroje: `hnizdo-stegosaurus-1 až -5`
- Seedream 4, 4K, 4 : 3, předloha `hnizdo-varan-5`

> Use the attached image only as a guide for the drawing style, line weight, shading and the cream sticker border. Do not copy its animal, its colors or its pose. Cartoon mobile game sticker illustration: thick dark maroon outline (#3a1b20), soft cel shading with two or three tones, thin cream-colored sticker border (#fbf4e2) around the whole figure, on one plain solid flat dark grey background, color #2d3034. A character growth sheet: exactly five separate pictures of THE SAME individual Stegosaurus dinosaur growing up, laid out in an invisible grid of 3 columns and 2 rows, in reading order from left to right. The sixth place, row 2 right, stays completely empty, only the plain background. All five have the same colors, the same markings, the same eye and the same pose and viewing angle, only the age and the proportions change. The animal: a calm plant-eating dinosaur with olive-green skin, darker green soft spots on the back, a pale yellow-cream belly, a high arched back, a small narrow head with a tiny ivory beak held low, short front legs and longer hind legs, a tail on the left. Along the back runs a double row of upright rounded kite-shaped bony plates in warm coral-orange with a darker orange edge, the plates stand close together with no gaps of background between them at the base. One large friendly golden-brown eye with a dark outline and one white highlight, clearly visible and surrounded by plain skin of one color, gentle closed smile. Side view with a slight three-quarter turn, body and head turned to the right, standing calmly on all four legs, all feet on one horizontal line. The five ages: (1, row 1 left) a newborn hatchling, very chubby, big round head, only a row of tiny soft rounded coral bumps on the back, a short stubby tail without spikes. (2, row 1 middle) a small baby, chubby, small rounded coral plates, a short tail with four tiny blunt buds. (3, row 1 right) a growing juvenile, medium plates, a longer tail with four short blunt ivory spikes. (4, row 2 left) an adolescent, tall plates, a strong tail with four clear ivory spikes. (5, row 2 middle) the adult, massive, big tall plates with the largest ones above the hips, a strong tail with four long ivory spikes. All five are drawn at one common scale with exactly the same outline thickness: compared with the adult (100 %), figure 1 is about 72 %, figure 2 about 80 %, figure 3 about 87 % and figure 4 about 93 % of its size. The feet of all figures in one row stand on the same invisible horizontal line. Each figure is centered in its own place, the biggest one fills at most 64 % of the width and height of its place, with very wide empty gaps of plain background between all figures and at the edges of the sheet. No figure touches or overlaps another one and nothing is cropped. No text, no letters, no numbers, no labels, no grid lines, no frames, no panels, no shadow, no ground, no plants, no water, no bubbles, no eggshell, no glow and no particles outside the outline. Wide image, aspect ratio 4:3.

**Arch 3: brachiosaurus, fáze 1 až 5**

- Zdroje: `hnizdo-brachiosaurus-1 až -5`
- Seedream 4, 4K, 4 : 3, předloha `hnizdo-varan-5`

> Use the attached image only as a guide for the drawing style, line weight, shading and the cream sticker border. Do not copy its animal, its colors or its pose. Cartoon mobile game sticker illustration: thick dark maroon outline (#3a1b20), soft cel shading with two or three tones, thin cream-colored sticker border (#fbf4e2) around the whole figure, on one plain solid flat dark grey background, color #2d3034. A character growth sheet: exactly five separate pictures of THE SAME individual Brachiosaurus dinosaur growing up, laid out in an invisible grid of 3 columns and 2 rows, in reading order from left to right. The sixth place, row 2 right, stays completely empty, only the plain background. All five have the same colors, the same markings, the same eye and the same pose and viewing angle, only the age and the proportions change. The animal: a gentle giant plant-eating dinosaur with smooth blue-grey skin, slightly darker blue-grey soft spots on the back, a cream throat and belly, a long neck held high and gently curved, a small rounded head with a soft bump on the forehead, pillar-like legs with the FRONT legs clearly longer than the hind legs, so the back slopes down toward the tail, small cream toenails, a rather short tail curled gently on the left. One large friendly warm brown eye with a dark outline and one white highlight, clearly visible and surrounded by plain skin of one color, gentle closed smile. Side view with a slight three-quarter turn, body and head turned to the right, standing calmly on all four legs, all feet on one horizontal line. The five ages: (1, row 1 left) a newborn hatchling, very chubby, big round head, a very short thick neck, tiny stubby legs. (2, row 1 middle) a small baby, chubby, big head, a short thick neck about as long as the head. (3, row 1 right) a growing juvenile, a neck of medium length held up, sturdy legs. (4, row 2 left) an adolescent, a long upright neck, a slimmer body, long front legs. (5, row 2 middle) the adult, majestic, a very long upright neck with a small friendly head at the top, a broad chest, strong pillar legs. The whole figure still fits into a square. All five are drawn at one common scale with exactly the same outline thickness: compared with the adult (100 %), figure 1 is about 72 %, figure 2 about 80 %, figure 3 about 87 % and figure 4 about 93 % of its size. The feet of all figures in one row stand on the same invisible horizontal line. Each figure is centered in its own place, the biggest one fills at most 64 % of the width and height of its place, with very wide empty gaps of plain background between all figures and at the edges of the sheet. No figure touches or overlaps another one and nothing is cropped. No text, no letters, no numbers, no labels, no grid lines, no frames, no panels, no shadow, no ground, no plants, no water, no bubbles, no eggshell, no glow and no particles outside the outline. Wide image, aspect ratio 4:3.

**Arch 4: archaeopteryx, fáze 1 až 5**

- Zdroje: `hnizdo-archaeopteryx-1 až -5`
- Seedream 4, 4K, 4 : 3, předloha `hnizdo-havran-5`

> Use the attached image only as a guide for the drawing style, line weight, shading and the cream sticker border. Do not copy its animal, its colors or its pose. Cartoon mobile game sticker illustration: thick dark maroon outline (#3a1b20), soft cel shading with two or three tones, thin cream-colored sticker border (#fbf4e2) around the whole figure, on one plain solid flat dark grey background, color #2d3034. A character growth sheet: exactly five separate pictures of THE SAME individual Archaeopteryx dinosaur growing up, laid out in an invisible grid of 3 columns and 2 rows, in reading order from left to right. The sixth place, row 2 right, stays completely empty, only the plain background. All five clearly show the same individual with the same design, the same eye and the same pose and viewing angle, only the age and the proportions change and the colors slowly grow stronger as described below. The animal: a slim feathered dinosaur-bird the size of a raven with a rusty brown head, neck, chest and thighs, glossy blue-black wing feathers and a long bony tail with blue-black feathers along both sides, held out to the left and never lower than the feet. Its face has a short rounded scaly snout in warm grey (NOT a bird beak) with a closed mouth and only two or three tiny teeth peeking out, slim yellow-ochre legs with three toes, and three tiny claws on the bend of each wing. The wings are folded neatly on the body. One large friendly golden eye with a dark outline and one white highlight, clearly visible and surrounded by plain skin of one color, gentle closed smile. Side view with a slight three-quarter turn, body and head turned to the right, standing calmly on two legs, both feet on one horizontal line. The five ages: (1, row 1 left) a newborn hatchling, a round ball of soft fluffy rusty-brown down, big head, tiny stubby wings without flight feathers, a very short fluffy tail. (2, row 1 middle) a small baby, fluffy rusty-brown down, small wings with the first short blue-black feathers, a short tail. (3, row 1 right) a growing juvenile, partly fluffy, medium wings, a longer tail with short feathers on both sides. (4, row 2 left) an adolescent, sleek feathers, long folded wings, a long feathered tail. (5, row 2 middle) the adult, elegant, glossy blue-black folded wings with a soft blue shine, a long tail with a neat double row of feathers. All five are drawn at one common scale with exactly the same outline thickness: compared with the adult (100 %), figure 1 is about 72 %, figure 2 about 80 %, figure 3 about 87 % and figure 4 about 93 % of its size. The feet of all figures in one row stand on the same invisible horizontal line. Each figure is centered in its own place, the biggest one fills at most 56 % of the width and height of its place, with very wide empty gaps of plain background between all figures and at the edges of the sheet. No figure touches or overlaps another one and nothing is cropped. No text, no letters, no numbers, no labels, no grid lines, no frames, no panels, no shadow, no ground, no plants, no water, no bubbles, no eggshell, no glow and no particles outside the outline. Wide image, aspect ratio 4:3.

**Arch 5: archaeopteryx s roztaženými křídly**

- Zdroje: `hnizdo-archaeopteryx-2-kridla až -5-kridla`
- Seedream 4, 4K, 4 : 3, úprava archu 4, předloha arch 4 (jediná předloha)

> Edit the attached sheet. Keep the layout, the size, the position, the head, the face, the eye, the snout, the chest, the legs, the feet, the tail, the colors, the outline thickness, the cream sticker border and the plain dark grey background #2d3034 of every figure exactly the same and in exactly the same place. Leave the first figure (row 1 left) completely unchanged. Change only the wings of the other four figures: the folded wing on the body disappears and under it the plain feathered side of the body is visible, and both wings are spread open. The near wing is raised up and back to the left, fanned out with clearly separated long blue-black flight feathers and three tiny claws on the bend, and it does not cover the head, the eye or the tail. The far wing is visible behind the chest on the right, smaller, also open. The wings are joined to the shoulder naturally. The wings have the same dark outline and the same cream sticker border as the body. No figure touches another one and no wing is cropped. The place in row 2 right stays empty. No text, no letters, no numbers, no labels, no grid lines, no frames, no panels, no shadow, no ground, no plants, no water, no bubbles, no eggshell, no glow and no particles outside the outline. Same aspect ratio 4:3.

**Arch 6: kapr koi, fáze 1 až 5**

- Zdroje: `hnizdo-koi-1 až -5`
- Seedream 4, 4K, 4 : 3, předloha `hnizdo-kareta-5`

> Use the attached image only as a guide for the drawing style, line weight, shading and the cream sticker border. Do not copy its animal, its colors or its pose. Cartoon mobile game sticker illustration: thick dark maroon outline (#3a1b20), soft cel shading with two or three tones, thin cream-colored sticker border (#fbf4e2) around the whole figure, on one plain solid flat dark grey background, color #2d3034. A character growth sheet: exactly five separate pictures of THE SAME individual koi carp growing up, laid out in an invisible grid of 3 columns and 2 rows, in reading order from left to right. The sixth place, row 2 right, stays completely empty, only the plain background. All five clearly show the same individual with the same design, the same eye and the same pose and viewing angle, only the age and the proportions change and the colors slowly grow stronger as described below. The animal: a friendly Japanese koi carp of the white and red kohaku kind, pearl-white scales with soft pale blue-grey shading, a few big rounded patches of bright vermilion red-orange on the head and the back, translucent white fins with fine rays, a rounded tail fin on the left, a rounded snout with short barbels. One large friendly dark brown eye with a dark outline and one white highlight, clearly visible and surrounded by plain skin of one color, gentle closed smile. Side view, the whole fish floats calmly and horizontally, the head turned to the right, the body gently curved, fins softly spread. A light grey-blue tone and a complete dark outline separate the white body from the cream sticker border. The five ages: (1, row 1 left) a newly hatched fry, tiny and chubby, big round head and big eye, a pale golden almost translucent body without patches, very small rounded fins, no barbels. (2, row 1 middle) a small baby fish, chubby, pale cream-white with one soft pale orange patch on the back, small rounded fins, two tiny barbels. (3, row 1 right) a growing young fish, white with two orange patches, medium fins, short barbels. (4, row 2 left) an adolescent, slimmer, white with three bright red-orange patches, longer flowing fins, clear barbels. (5, row 2 middle) the adult, big, strong and elegant, pearl-white with four bold vermilion patches with sharp edges, long flowing fins and a wide tail fin, two pairs of barbels. All five are drawn at one common scale with exactly the same outline thickness: compared with the adult (100 %), figure 1 is about 72 %, figure 2 about 80 %, figure 3 about 87 % and figure 4 about 93 % of its size. All figures float at the same height: the lowest fin of every figure in one row reaches the same invisible horizontal line. Each figure is centered in its own place, the biggest one fills at most 64 % of the width and height of its place, with very wide empty gaps of plain background between all figures and at the edges of the sheet. No figure touches or overlaps another one and nothing is cropped. No text, no letters, no numbers, no labels, no grid lines, no frames, no panels, no shadow, no ground, no plants, no water, no bubbles, no eggshell, no glow and no particles outside the outline. Wide image, aspect ratio 4:3.

**Arch 7: krevetka sladkovodní, fáze 1 až 5**

- Zdroje: `hnizdo-krevetka-1 až -5`
- Seedream 4, 4K, 4 : 3, předloha `hnizdo-rohac-5`

> Use the attached image only as a guide for the drawing style, line weight, shading and the cream sticker border. Do not copy its animal, its colors or its pose. Cartoon mobile game sticker illustration: thick dark maroon outline (#3a1b20), soft cel shading with two or three tones, thin cream-colored sticker border (#fbf4e2) around the whole figure, on one plain solid flat dark grey background, color #2d3034. A character growth sheet: exactly five separate pictures of THE SAME individual freshwater cherry shrimp growing up, laid out in an invisible grid of 3 columns and 2 rows, in reading order from left to right. The sixth place, row 2 right, stays completely empty, only the plain background. All five clearly show the same individual with the same design, the same eye and the same pose and viewing angle, only the age and the proportions change and the colors slowly grow stronger as described below. The animal: a cute small freshwater shrimp with a glossy cherry-red shell of smooth overlapping segments, slightly translucent with soft lighter stripes, a rounded head with a very short pointed nose, a gently arched back, a small fan-shaped tail on the left, five pairs of short slim walking legs in lighter red, the first two pairs with tiny claws, small rounded paddles under the tail, and two pairs of SHORT soft antennae curved up and back close to the head. All thin parts are drawn thick and rounded enough to have their own dark outline and cream sticker border. One large friendly black eye with a dark outline and one white highlight, clearly visible and surrounded by plain skin of one color, gentle closed smile. Side view, body and head turned to the right, standing calmly on the walking legs. The five ages: (1, row 1 left) a newly hatched tiny shrimp, very chubby, big head and big eye, an almost translucent pale pink body, very short legs and tiny antennae. (2, row 1 middle) a small baby shrimp, chubby, soft pink with light red stripes, short legs. (3, row 1 right) a growing young shrimp, light red with paler stripes, longer legs. (4, row 2 left) an adolescent, slimmer, bright red with a few pale stripes, clear antennae. (5, row 2 middle) the adult, deep glossy cherry red with soft highlights, a nicely arched back, a full tail fan and clear antennae. All five are drawn at one common scale with exactly the same outline thickness: compared with the adult (100 %), figure 1 is about 72 %, figure 2 about 80 %, figure 3 about 87 % and figure 4 about 93 % of its size. The tips of the walking legs of all figures in one row stand on the same invisible horizontal line. Each figure is centered in its own place, the biggest one fills at most 64 % of the width and height of its place, with very wide empty gaps of plain background between all figures and at the edges of the sheet. No figure touches or overlaps another one and nothing is cropped. No text, no letters, no numbers, no labels, no grid lines, no frames, no panels, no shadow, no ground, no plants, no water, no bubbles, no eggshell, no glow and no particles outside the outline. Wide image, aspect ratio 4:3.

**Vzor 1: triceratops Mozaiková**

- Zdroje: `barvy/hnizdo-triceratops-5-mozaikova`
- Seedream 4 (nebo Muse Image 2), 1 : 1, předloha `hnizdo-triceratops-5` z archu

> Edit the attached dinosaur image. Keep absolutely everything identical, the same pose, size, position, silhouette, outline thickness, face, eye, horn shape, frill shape, legs, the thin cream sticker border and the plain dark grey background #2d3034, and change ONLY the colors and the painted pattern into an ANCIENT MOSAIC look: the whole skin is laid from small glossy glass and stone tiles with thin light joints, deep sea blue and turquoise on the back and legs, warm ivory on the belly, the frill is a big sunburst mosaic of golden, coral and turquoise tiles, a few bold curling golden lines of tiles run across the flank, the horns and the beak are polished gold and ivory. The tiles are big enough to be readable when the picture is small. The eye does not change and stays clearly readable, with plain skin of one color right around it. Same cartoon cel shading with light and shadow. No glow, sparks or particles outside the outline. Do not move, resize, crop or redraw the shape. No text. Square 1:1, same framing.

**Vzor 2: stegosaurus Podzimní**

- Zdroje: `barvy/hnizdo-stegosaurus-5-podzimni`
- Seedream 4 (nebo Muse Image 2), 1 : 1, předloha `hnizdo-stegosaurus-5` z archu

> Edit the attached dinosaur image. Keep absolutely everything identical, the same pose, size, position, silhouette, outline thickness, face, eye, shape of the back plates, tail spikes, legs, the thin cream sticker border and the plain dark grey background #2d3034, and change ONLY the colors and the painted pattern into an AUTUMN FOREST look: every back plate is colored like one glowing autumn leaf with fine golden veins, from deep crimson through orange to golden yellow, the plate shapes do not change, the skin is warm chestnut brown fading to honey on the belly, with a painted pattern of small falling oak and maple leaves and thin curling golden twigs on the flank and legs, the tail spikes are polished dark wood with golden tips. The eye does not change and stays clearly readable, with plain skin of one color right around it. Same cartoon cel shading with light and shadow. No glow, sparks or particles outside the outline. Do not move, resize, crop or redraw the shape. No text. Square 1:1, same framing.

**Vzor 3: brachiosaurus Pralesní**

- Zdroje: `barvy/hnizdo-brachiosaurus-5-pralesni`
- Seedream 4 (nebo Muse Image 2), 1 : 1, předloha `hnizdo-brachiosaurus-5` z archu

> Edit the attached dinosaur image. Keep absolutely everything identical, the same pose, size, position, silhouette, outline thickness, face, eye, neck, tail, legs, the thin cream sticker border and the plain dark grey background #2d3034, and change ONLY the colors and the painted pattern into a LIVING RAINFOREST look: the skin is deep emerald and jade green like old stone covered with soft moss, with a painted pattern of fern leaves climbing up the legs, the chest and the long neck, small painted orchids in pink and white and a few golden beetles between them, turquoise dew drops along the back, a lighter mossy lime belly. All plants are painted flat on the skin and nothing sticks out of the outline. The eye does not change and stays clearly readable, with plain skin of one color right around it. Same cartoon cel shading with light and shadow. No glow, sparks or particles outside the outline. Do not move, resize, crop or redraw the shape. No text. Square 1:1, same framing.

**Vzor 4: archaeopteryx Drahokamová**

- Zdroje: `barvy/hnizdo-archaeopteryx-5-drahokamova`
- Seedream 4 (nebo Muse Image 2), 1 : 1, předloha `hnizdo-archaeopteryx-5` z archu

> Edit the attached dinosaur image. Keep absolutely everything identical, the same pose, size, position, silhouette, outline thickness, face, eye, feather shapes, snout, legs, tail, the thin cream sticker border and the plain dark grey background #2d3034, and change ONLY the colors and the painted pattern into a PRECIOUS JEWEL look: every feather is a cut and polished gemstone with clear facets and a thin golden setting, emerald and turquoise on the wing, sapphire and amethyst on the long tail, warm rubies and garnets on the head, neck and chest, the legs and the snout are soft gold. The dark outline stays, the facets are big and readable when the picture is small. The eye does not change and stays clearly readable, with plain skin of one color right around it. Same cartoon cel shading with light and shadow. No glow, sparks or particles outside the outline. Do not move, resize, crop or redraw the shape. No text. Square 1:1, same framing.

**Arch 8: čtyři super vzácná vejce**

- Zdroje: `vejce-achatove, vejce-malachitove, vejce-ametystove, vejce-lazuritove`
- Seedream 4, 4K, 1 : 1, bez předlohy

> Premium collectible mobile game art, cartoon sticker illustration. A sheet with exactly four separate, extremely precious magical eggs, each as rich and beautiful as a crown jewel, laid out in an invisible grid of 2 columns and 2 rows, all four exactly the same size and shape. Every egg: a classic plump smooth egg shape, wider at the bottom, standing upright, a thick dark maroon outline, a thin cream-colored sticker border all around, painterly cel shading with deep contrast, crisp intricate detail, strong glossy highlights and a clear feeling of polished precious stone and depth. All decoration is inlaid into the shell and lies completely inside the egg outline, the silhouette is one clean rounded egg with nothing sticking out. The main motif is big, bold and clearly readable also when the egg is shown very small. Plain solid flat dark grey background, color #2d3034, the same everywhere. (1, row 1 left) A polished AGATE egg: flowing concentric bands in sunset colors, coral, rose, apricot, cream and deep plum, around one big glowing oval heart of honey-colored crystal in a thin golden setting, thin golden lines between some of the bands. (2, row 1 right) A polished MALACHITE egg: big swirling rings of light and dark emerald green like ripples, crossed by elegant flowing golden veins, with a bold golden rosette set with small green tourmalines in the middle. (3, row 2 left) An AMETHYST egg: deep violet crystal seen as if looking inside the stone, with a luminous pink and blue nebula full of tiny silver stars in its depth, framed by two sweeping silver ribbons set with small pearls, one big faceted star-shaped amethyst in the middle. (4, row 2 right) A LAPIS LAZULI egg: deep royal night blue with fine golden dust, a bold golden constellation made of eight round golden stars connected by thin golden lines, and a wide golden engraved band with small moonstones around the lower third. Each egg fills about 70 % of the height of its place, with wide gaps of plain background between the eggs. No animals, no creatures, no footprints, no scales, no feathers, no horns, no leaves, no bones, no faces, no eyes, no cracks, no nest, no stand, no shadow, no glow, no sparkles or particles outside the eggs, no text, no letters, no numbers, no grid lines. Square image 1:1.

**Arch 9: dvě přírodní vejce**

- Zdroje: `vejce-prirodni-koi, vejce-prirodni-krevetka`
- Seedream 4, 4K, 4 : 3, mřížka 2 × 1, předloha `vejce-prirodni-snek`

> Use the attached image only as a guide for the drawing style, line weight, shading and the cream sticker border. Do not copy its colors. Cartoon mobile game sticker illustration: thick dark maroon outline (#3a1b20), soft cel shading with two or three tones, thin cream-colored sticker border (#fbf4e2) around the whole figure, on one plain solid flat dark grey background, color #2d3034. A sheet with exactly two separate natural eggs next to each other, one on the left half and one on the right half, both the same height, each filling about 62 % of the height of the image, with a very wide gap of plain background between them. Both have a perfectly smooth, rounded, whole silhouette with nothing sticking out, a complete dark maroon outline and a thin cream sticker border, a soft natural glow INSIDE the egg and one clear glossy highlight at the upper left. (left) An almost perfectly round egg like a pearl of honey-colored glass: translucent pale golden yellow, slightly darker amber toward the lower edge, a soft lighter rim along the inner edge. (right) A smooth plump oval egg like polished sea glass: translucent soft olive green fading to a warm golden-green in the middle, with a few very fine lighter flecks inside. Nothing is visible inside the eggs: no embryo, no animal, no eye, no spots shaped like an animal. No cracks, no nest, no water, no bubbles, no shadow, no glow outside the outline, no text. Wide image, aspect ratio 4:3.

**Domov tun, den**

- Zdroje: `domovy/tun-den`
- Seedream 4, 2K, 9 : 16, předloha `domovy/jezero-den` (jen styl)

> Use the reference image only as a style guide: the same warm, painterly storybook illustration style, soft light, rich texture, gentle colors, same camera distance and portrait 9:16 composition with one cozy resting place in the center. Create a NEW scene: a view UNDER the surface of a small, clear, sunny garden pond, a cozy underwater garden. The camera is under water and looks straight ahead at the bottom of the pond. At the very top the bright water surface seen from below with a few round water lily leaves and one pink water lily silhouette floating on it, soft beams of sunlight coming down through turquoise-green water. On both sides tall ribbon-like water plants, feathery green water plants and smooth mossy boulders frame the picture, in the distance a soft blue-green haze. In the middle of the frame, on a gently rising bottom of round colorful pebbles, one shallow round bed of fine pale sand edged with a ring of smooth rounded pebbles and a few tiny green water plants, as wide as about half of the image, its front edge at about 57 % of the image height, empty and ready for a creature to rest in (no animal, no egg). In front of the bed more round pebbles, a few empty snail shells and low green water moss. Cozy, magical, peaceful and friendly, not dark and not scary. No text, no letters, no frame, no creatures, no fish, no shrimp, no snails, no frogs, no people, no treasure, no air bubbles in the middle of the frame.

**Domov tun, soumrak**

- Zdroje: `domovy/tun-soumrak`
- Seedream 4, 2K, 9 : 16, úprava, předloha hotový `tun-den`

> Edit this image: change only the time of day to a warm evening at sunset. The water surface above glows orange, rose and violet, low golden light beams slant through the water from the left, the plants and pebbles have warm golden edges, long soft violet shadows between the boulders. Keep the composition, the water surface with the lily leaves, the water plants, the boulders, the pebbles, the round sand bed in the middle and all details exactly the same and in the same place, with the same framing. Painterly storybook illustration style. No creatures, no fish, no people, no text.

**Domov tun, noc**

- Zdroje: `domovy/tun-noc`
- Seedream 4, 2K, 9 : 16, úprava, předloha hotový `tun-den`

> Edit this image: change only the time of day to a calm clear night. Deep blue water, soft silver-blue moonlight coming from the upper right through the surface, pale gentle light beams, cool silver edges on the water plants and pebbles, a few faint tiny glowing green points between the plants. The round sand bed in the middle stays clearly readable and gently lit. Keep the composition, the water surface with the lily leaves, the water plants, the boulders, the pebbles, the round sand bed and all details exactly the same and in the same place, with the same framing. Painterly storybook illustration style. No creatures, no fish, no people, no text.

**Nepořádek v Podvodní zahradě**

- Zdroje: `neporadek-misto-tun`
- Muse Image 2, 16 : 9

> Cartoon sticker illustration: thick dark maroon outline, flat bold colors with simple cel shading. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Subject: four small separate pieces of litter lying loosely in one horizontal row across the middle of the image, the row spanning about 80 % of the image width with even gaps: one torn piece of ribbon-like green water plant, one small empty spiral snail shell, one fallen pink water lily petal and one small brown sunken leaf. No faces, no eyes and no smiles on any piece, no insects, no snail. Some pieces are slightly tilted. Each piece is its own tiny separate sticker with its own thin cream-colored border. All four pieces are about the same small size, each fits in a box about 13 % of the image width and 22 % of the image height. The pieces do not touch or overlap each other, there are wide gaps of the plain dark grey background between all of them. No shared base, no cream patch, no plate, no pile, no ground and no nest under the pieces, nothing else in the image. Wide image, aspect ratio 16:9.

**Káď s vodou do Sovího lesa**

- Zdroje: `kad-les`
- Muse Image 2, 1 : 1

> Cartoon mobile game sticker illustration: thick dark maroon outline (#3a1b20), soft cel shading with two or three tones, thin cream-colored sticker border (#fbf4e2) around the whole object, on one plain solid flat dark grey background, color #2d3034. One single object: a low and wide round wooden washtub made of warm honey-brown upright staves with two dull grey metal hoops, filled to the very brim with clean clear light blue water, color #8fd3ee. Seen from the front and slightly from above, so the water surface is one big complete unbroken light blue ellipse, and the whole outer front wall with both hoops is visible below it. The thin wooden rim runs all the way around the water. The tub is perfectly symmetrical and level, the bottom is slightly narrower than the top. The whole tub is about 2.3 times as wide as it is tall. The water ellipse is about 5 times as wide as it is high and takes up almost the whole width of the tub. Two small soft white highlights and one gentle ripple line lie on the water, clearly inside the ellipse. The tub is completely empty apart from the water: no animal, no person, no plants, no leaves, no handles, no ladle, no soap, no foam, no bubbles, no drops, no spilled water. The tub is centered and fills about 84 % of the width of the image. No text, no letters, no numbers, no labels, no frame, no shadow, no ground, no glow and no particles outside the outline. Square image.

**Oprava jedné fáze (jen když některá v archu neprojde)**

- Muse Image 2 (61) nebo Seedream 4 (151), 1 : 1, předloha celý arch
- `<N>` je číslo postavy v archu, `<WHAT IS WRONG>` krátký anglický popis chyby. Velikost sjednotí `python3 scripts/rozrez-faze.py <druh> <obrázek> --mrizka=1x1 --faze=<N> --prepis` podle hotového dospělého a zkontroluje se proti ostatním fázím.
- U archaeopteryxe se fáze opravují před archem křídel a opravená fáze se vloží zpátky na své místo v archu 4, jinak by křídla neseděla na tělo.

> The attached image shows five ages of the same animal. Redraw ONLY the figure number <N> from the attached sheet as one single picture, with the same design, colors, markings, pose, eye and outline thickness, and fix this: <WHAT IS WRONG>. Cartoon mobile game sticker illustration: thick dark maroon outline (#3a1b20), soft cel shading with two or three tones, thin cream-colored sticker border (#fbf4e2) around the whole figure, on one plain solid flat dark grey background, color #2d3034. One single figure, centered, its feet at about 88 % of the image height, wide empty margin on all sides, nothing cropped. No text, no letters, no numbers, no labels, no grid lines, no frames, no panels, no shadow, no ground, no plants, no water, no bubbles, no eggshell, no glow and no particles outside the outline. Square image 1:1.

### Co se nezkontrolovalo

- Seedream 4 a Muse Image 2 se v našem stylu ještě nepoužily, není jisté, že arch udrží pět oddělených postav a jednolité pozadí.
- Prompty jsou napsané, ale žádný nebyl vyzkoušený.
- Skript na káď je vyzkoušený jen na zkušební kádi nakreslené programem (les, tažení prstem, cesta z hnízda do lesa).
- Předpisy očí, obrysy vajec, nátěry, portréty v duelu, přední vrstva domova a barvy se dají změřit až z hotových obrázků.
