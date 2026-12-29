## 132. Ikonky oblékání Mudrlanta: 70 nových ikonek ze sedmi archů a barevné varianty (29. 12. 2026)

**Stav: vygenerováno 29. 12. 2026 v ElevenLabs, model Muse Image 2, obrázky jsou v aplikaci.** Dřívější ikonky byly výřezy z obrázku oblečené sovy, takže na nich zůstaly kusy obrysu a peří. Nová ikonka je samostatný předmět, stejně velký a vystředěný. Popis šatníku je v [oddílu 169](../sovicka/169-oblekani-mudrlanta.md).

### Co se vygenerovalo

| Arch | Předměty | Uzel |
| --- | --- | --- |
| 1 (3 × 3) | Helma, Přilba, Cylindr, Kouzelnický klobouk, Pirátský klobouk, Vrtulka, Cestovatelský klobouk, Kuchařská čepice, Zimní čepice | `PaEprPCqyHdpVjvWVbNY` |
| 2 (3 × 3) | Svatozář, Ptačí hnízdo, Monokl, Tesařská tužka, Knihy, Čelovka, Laboratorní brýle, 3D brýle, Hvězdné brýle | `GQUufA1IyOl5UeoNLEYG` |
| 3 (3 × 3) | Knír, Dalího knír, Půlměsícové brýle, Pirátská páska, Šnorchl, Metr, Stetoskop, Krejzlík, Zlaté rouno | `01auIf1MhGR6xfHL3VUm` |
| 4 (3 × 3) | Dalekohled, Filmový pás, Vlaječka, Svitek, Síťka, Mikrofon, Brk, Hůlka, Meč | `Pi1Ho6I7OmRVXnJEcHh7` |
| 5 (3 × 3) | Pochodeň, Hrnek, Globus, Blesk, Kladívko, Baňka, Magnet, Paleta, Plány | `QvFppyz84zZtVBJG70ls` |
| 6 (3 × 3) | Popcorn, Pohár, Klíč, Pánev, Deštník, Konvalinky, Zmrzlina, Tužka, Lampion | `YzdBxJ0CG69ZCevdsuCT` |
| 7 (4 × 4) | Krystal, Kytara, Jablko, Plášť, Praporky, Květinový věnec, Letecké brýle, Slaměný klobouk, Maska, Námořnická čepice, Čelenka, Dvourohý klobouk, Ozubené kolo, Zlatý řetěz, Zimní šála, Karnevalová maska | `ICtA0eTg5pI6kVrjjSRg` |

Dohromady **7 × 61 = 427 kreditů** (strop byl 430), každý arch vyšel napoprvé, žádná oprava. Flow `7Wpo6YW0J72Po2aGrZtp`, poměr 1 : 1, bez předlohy.

Bez generování, z čisté části vrstvy na sově s novým obrysem a okrajem, je devět ikonek: Kompas, Baret, Výbuch, Píšťalka, Kuchařský šátek, Dýně, Srdíčkové brýle, Jarní věneček a Vavřín. Zbytek je ze starších samostatných obrázků.

### Soubory a zpracování

| Zdroj | Ve hře | Skript |
| --- | --- | --- |
| `branding/doplnky-ikony/<id>.jpg` (výřez z archu) | ikonka `<id>-ikona.webp` (128 × 128) | `scripts/oblekani-ikony.py` |
| ikonka | osm barev `<id>-ikona-<barva>.webp` | `scripts/oblekani-barvy.py` |
| `branding/doplnky/<id>.jpg` nebo `.png` | vrstva na sově `<id>.webp`, osm barev `<id>-<barva>.webp` a krémový lem `<id>-lem.webp` (vše 804 × 886) | `scripts/oblekani/` |
| `branding/sova-original.jpg` a obrázky podob | loga `icons/logo*.webp` a masky `icons/logo-maska*.webp` (387 × 480) | `scripts/owl-logo.py`, `owl-age.py`, `owl-robes.py`, `oblekani/export.py --masky` |

### Vrstvy na sově z velkých zdrojů (29. 12. 2026)

První verze vrstev z téhož dne se hráči nelíbila: na Mudrlantovi zůstávala barva, okraje byly nečisté a šála měla podlouhlé skvrny. Byly to malé výřezy (402 × 443) dodatečně čištěné. Všech 87 vrstev se proto udělalo znovu z velkých zdrojů, bez generování a bez kreditů.

Postup v prázdné pracovní složce (`P` je složka `scripts/oblekani`):

1. `python3 P/warp.py` zarovná zdroje na společné plátno 1608 × 1772 (do `warp/`), `python3 P/masky.py` připraví místa, kde se logu skrývá čepice a ruka (do `mask/`).
2. `P/items.py` je ruční popis každého předmětu: `ne` (plocha, která k němu nepatří), `cely` a `jen` (obrys), `oblast`, `ubrat`, `dira` (vyjmenované průhledné otvory), `barva` (co se barví), `zare` a `jiskry`. `P/build.py` z toho složí masku: plná silueta s tmavým obrysem, otvory jen vyjmenované. Vínová látka taláru ze zdroje se z vrstvy vždy odebere, jinak by byla vidět na jiném obleku.
3. `python3 P/export.py vse` zapíše vrstvy, barvy a lemy do `icons/doplnky` (asi 20 minut), jednotlivě `python3 P/export.py sala lupa`.
4. `python3 P/archy.py predmety|kombinace|vek <složka>` složí kontrolní archy z hotových souborů, `python3 P/kontrola.py` změří všechny vrstvy a zapíše `P/kontrola.json`.

- **Lem je samostatná vrstva pod sovou.** Dřív byl součástí předmětu a kreslil se přes peří. Teď obepíná celou sovu i s doplňky a nikde ji nepřekrývá. Kreslí ho `look-owl.js` jako obyčejný obrázek (`-z-10`), bez plátna, takže je všude: v hlavičce, v profilu i u ostatních hráčů.
- **Barví se jen plocha předmětu.** Barevná varianta má přesně stejnou průhlednost jako původní vrstva, na to spoléhá dopočet vlastního odstínu.
- **Loga jsou větší** (387 × 480 místo 258 × 320). Starší podoby mají lem ve stejné barvě jako mladý Mudrlant a obrys kolem očí v barvě obleku. Bílý oblek je bez bílých teček na přechodech.
- Dýně nově schová čepici (`hidesHat`), jinak z ní po stranách koukala.
- Vrstva `<id>-zaklad.webp` je jen u vlaječky (tyčka nad vlajkou státu).
- Skripty `owl-accessory-icons.py` a `owl-accessories*.py` tyhle soubory už nevyrábějí, spuštění by vrátilo dřívější vzhled. `owl-accessories.py` dál dodává zarovnání.

### Ruka šedé a bílé podoby

Dvacet předmětů má ve vrstvě nakreslenou i ruku, vždy hnědou. Pro šedou a bílou podobu Mudrlanta (stupeň 4 a 5) proto leží nad předmětem malá vrstva `<id>-ruka-vek4.webp` nebo `<id>-ruka-vek5.webp` (804 × 886, nejvýš 11 kB) jen s peřím ruky v barvě ruky z `logo-vek4` a `logo-vek5`. Obrys a předmět se nemění, proto funguje se všemi barvami předmětu i s vlastním odstínem a bez plátna. Vyrábí ji `python3 P/ruce.py vse` (stejná pracovní složka jako u vrstev, bez generování): plošky peří jsou v `PERI` určené bodem uvnitř. Skript po uložení změří barvu proti ruce na logu a zbylé hnědé peří a zapíše `P/ruce.json`, meze hlídá `tests/oblekani-vrstvy.test.js`. Prohlídka: `python3 P/archy.py ruce <složka>`. Lupa, Vlaječka, Svitek, Síťka, Mikrofon a Brk používají ruku z loga, takže vrstvu nepotřebují.

### Velikost

Vrstva má průměrně 13,5 kB (nejvíc 30 kB, deštník), lem 5 kB. Stahuje se jen to, co má sova na sobě, tedy nejvýš čtyři vrstvy a čtyři lemy, asi 75 kB. Do první mezipaměti přibyl jen rozdíl velikosti log. Základní logo má 41 kB místo 23 kB, masky 2 až 4 kB.

### Kontrola

- `tests/oblekani-vrstvy.test.js` hlídá meze v `scripts/oblekani/kontrola.json`: shodu se zdrojem, otvory navíc, změnu mimo barvenou plochu, podíl obarvené plochy, průhlednost variant a úplnost lemu. Otisk souborů prozradí vrstvu změněnou bez nového měření.
- Ručně prohlédnuté archy ve zvětšení 3×: každý předmět v původní barvě a ve třech barvách na vínovém, modrém, zeleném a bílém obleku, světlé i tmavé pozadí, pět podob Mudrlanta a 28 kombinací čtyř doplňků.

### Co je dané zdrojem

- Helma a medaile: řetízek monoklu je nakreslený ve zdroji přes předmět.
- Deštník: sova ve zdroji je menší, předmět je proto přizpůsobený.
- Čelovka nemá kužel světla a Vrtulka čárky pohybu, ve zdroji splývají s pozadím.
- Brýle s průhledným sklem mají ve skle oko mladé sovy, i když je Mudrlant starší.
- Ikonka Geologického kladívka má plochou a špičatou stranu, na sově je špičák. Ikonka Zlatého rouna je rozložená kožešina, na sově je kolem krku.

### Prompty

**Arch 1** (uzel `PaEprPCqyHdpVjvWVbNY`)

> Game UI icon sheet: exactly nine separate objects in a strict 3 by 3 grid on one plain solid dark grey background (#2d3034). Every object sits exactly in the middle of its own cell with wide empty margins, all objects have the same visual size, nothing touches and nothing crosses into another cell. Hand-drawn cartoon sticker style: thick dark burgundy-brown outline (#3a1020), a thin even cream border (#fdeed5) around each whole object, smooth cel shading, a few crisp highlights, clear saturated colors, simple bold shapes readable at a tiny size. Each object is complete, standing alone, seen from the front. Top row: 1) an ancient hero helmet of orange bronze with cheek guards, a tall orange crest on top and one small white wing on each side, the face opening is empty and dark; 2) a bright yellow climbing helmet with a round grey headlamp in the middle; 3) a tall black top hat with a golden ribbon band. Middle row: 4) a dark blue pointed wizard hat with a bent tip, wide brim, one cream crescent moon and a few small cream stars; 5) a black pirate tricorn hat with golden trim and one fluffy white feather on the right side, without any skull; 6) a yellow beanie cap with a small red and blue propeller on top. Bottom row: 7) a sand beige safari pith helmet with a wide brim; 8) a tall puffy white chef hat; 9) a light blue knitted winter beanie with a folded brim, a white pompom and one white snowflake. Only the hats themselves. No head, no face, no hands, no wings except on the bronze helmet, no owl, no animals, no characters, no text, no letters, no numbers, no shadows on the background, no grid lines, no frames.

**Arch 2** (uzel `GQUufA1IyOl5UeoNLEYG`)

> Game UI icon sheet: exactly nine separate objects in a strict 3 by 3 grid on one plain solid dark grey background (#2d3034). Every object sits exactly in the middle of its own cell with wide empty margins, all objects have the same visual size, nothing touches and nothing crosses into another cell. Hand-drawn cartoon sticker style: thick dark burgundy-brown outline (#3a1020), a thin even cream border (#fdeed5) around each whole object, smooth cel shading, a few crisp highlights, clear saturated colors, simple bold shapes readable at a tiny size. Each object is complete and standing alone. Top row: 1) one golden angel halo ring, a thick shining gold ring seen slightly from above; 2) a round brown bird nest woven of twigs with one cream egg inside; 3) a golden monocle: one round golden rim with light blue-grey empty glass and a short golden chain hanging from it, without any eye. Middle row: 4) a short thick wooden carpenter pencil with a reddish orange painted body and a sharpened tip, placed diagonally; 5) a stack of three thick closed books with golden brown covers and cream pages; 6) a headlamp: a big round silver-grey lamp with a glowing pale yellow lens on a dark blue-grey elastic strap curving to both sides. Bottom row, three pairs of glasses seen exactly from the front, lying flat, lenses without any eyes behind them: 7) laboratory safety goggles with a thick dark steel blue frame, one wide pale green transparent glass and a short strap at both sides; 8) paper 3D cinema glasses with a white cardboard frame, the left lens red and the right lens cyan; 9) rock star glasses with two big star-shaped golden frames and dark glass. No head, no face, no eyes, no hands, no owl, no animals, no characters, no text, no letters, no numbers, no shadows on the background, no grid lines, no frames.

**Arch 3** (uzel `01auIf1MhGR6xfHL3VUm`)

> Game UI icon sheet: exactly nine separate objects in a strict 3 by 3 grid on one plain solid dark grey background (#2d3034). Every object sits exactly in the middle of its own cell with wide empty margins, all objects have the same visual size, nothing touches and nothing crosses into another cell. Hand-drawn cartoon sticker style: thick dark burgundy-brown outline (#3a1020), a thin even cream border (#fdeed5) around each whole object, smooth cel shading, a few crisp highlights, clear saturated colors, simple bold shapes readable at a tiny size. Each object is complete and standing alone, seen from the front. Top row: 1) one big bushy white moustache of an old scientist; 2) one thin elegant black moustache with both long tips curled upwards in spirals; 3) half-moon reading glasses with a thin golden frame, two small half-circle lenses and a thin golden chain hanging at both sides. Middle row: 4) a black pirate eye patch with its black strap forming one closed loop; 5) a turquoise diving mask with pale empty glass and a turquoise snorkel tube at its right side; 6) a yellow measuring tape reel with a short piece of yellow tape pulled out, with simple black tick marks only. Bottom row: 7) a doctor stethoscope with a turquoise tube, silver ear tips and one round silver chest piece, neatly curved; 8) a round white pleated ruff collar from the Renaissance, a full closed ring of white folds seen slightly from above; 9) a golden fleece: one fluffy curly golden sheep skin lying flat, with four short rounded corners. No head, no face, no eyes, no hands, no owl, no animals, no characters, no text, no letters, no numbers, no shadows on the background, no grid lines, no frames.

**Arch 4** (uzel `Pi1Ho6I7OmRVXnJEcHh7`)

> Game UI icon sheet: exactly nine separate objects in a strict 3 by 3 grid on one plain solid dark grey background (#2d3034). Every object sits exactly in the middle of its own cell with wide empty margins, all objects have the same visual size, nothing touches and nothing crosses into another cell. Hand-drawn cartoon sticker style: thick dark burgundy-brown outline (#3a1020), a thin even cream border (#fdeed5) around each whole object, smooth cel shading, a few crisp highlights, clear saturated colors, simple bold thick shapes readable at a tiny size. Each object is complete, standing alone, nobody holds it. Top row: 1) brass golden binoculars seen from the front; 2) a short curled strip of cream colored film with dark square perforation holes along both edges and empty picture windows; 3) a plain blue rectangular flag waving on a short brown wooden pole, the flag has no symbol. Middle row: 4) an open cream parchment scroll with both ends rolled and one red wax seal, the paper is blank; 5) a butterfly net: a round wooden hoop with a cream net bag and a short brown wooden handle, placed diagonally; 6) a retro silver-grey stage microphone with a short handle, placed diagonally. Bottom row: 7) one large cream white quill feather pen standing in a small black ink bottle; 8) a short dark wooden magic wand with one glowing golden star on its tip, placed diagonally; 9) a knight sword with a wide silver blade and a golden hilt, placed diagonally, blade pointing up. No hands, no fingers, no owl, no animals, no characters, no text, no letters, no numbers, no music notes, no shadows on the background, no grid lines, no frames.

**Arch 5** (uzel `QvFppyz84zZtVBJG70ls`)

> Game UI icon sheet: exactly nine separate objects in a strict 3 by 3 grid on one plain solid dark grey background (#2d3034). Every object sits exactly in the middle of its own cell with wide empty margins, all objects have the same visual size, nothing touches and nothing crosses into another cell. Hand-drawn cartoon sticker style: thick dark burgundy-brown outline (#3a1020), a thin even cream border (#fdeed5) around each whole object, smooth cel shading, a few crisp highlights, clear saturated colors, simple bold thick shapes readable at a tiny size. Each object is complete, standing alone, nobody holds it. Top row: 1) a short golden bronze victory torch with a big orange and yellow flame; 2) a teal mug full of brown cocoa with one small curl of steam; 3) a school globe with blue oceans and golden tan continents on a golden brown stand. Middle row: 4) one single fat zigzag golden yellow lightning bolt; 5) a geologist rock hammer with a silver-grey steel head, one end flat and one end pointed, and a brown wooden handle, placed diagonally; 6) a triangular glass laboratory flask with bubbling bright cyan liquid. Bottom row: 7) a red horseshoe magnet with silver tips pointing up; 8) a brown wooden painter palette with a thumb hole and five round blobs of paint: red, yellow, green, blue and black; 9) one rolled blue architect blueprint with a partly unrolled end showing simple white floor plan lines. No hands, no fingers, no owl, no animals, no characters, no text, no letters, no numbers, no shadows on the background, no grid lines, no frames.

**Arch 6** (uzel `YzdBxJ0CG69ZCevdsuCT`)

> Game UI icon sheet: exactly nine separate objects in a strict 3 by 3 grid on one plain solid dark grey background (#2d3034). Every object sits exactly in the middle of its own cell with wide empty margins, all objects have the same visual size, nothing touches and nothing crosses into another cell. Hand-drawn cartoon sticker style: thick dark burgundy-brown outline (#3a1020), a thin even cream border (#fdeed5) around each whole object, smooth cel shading, a few crisp highlights, clear saturated colors, simple bold thick shapes readable at a tiny size. Each object is complete, standing alone, nobody holds it. Top row: 1) a paper bucket with blue and white vertical stripes full of golden popcorn; 2) a golden winner cup with two handles on a small golden foot, without any symbol; 3) an adjustable wrench of blue-grey steel, placed diagonally. Middle row: 4) a dark blue-grey frying pan with a golden pancake lying in it, seen slightly from above; 5) an open bright yellow umbrella with a brown wooden curved handle; 6) a small bouquet of lilies of the valley: white bell flowers and wide green leaves tied with a thin cream ribbon. Bottom row: 7) an ice cream cone with one pink scoop on top of one cream white scoop in a golden waffle cone; 8) a thick yellow school pencil with a sharpened tip, a silver band and a pink eraser, placed diagonally; 9) a round glowing orange paper lantern on a short dark wooden stick. No hands, no fingers, no owl, no animals, no characters, no text, no letters, no numbers, no shadows on the background, no grid lines, no frames.

**Arch 7** (uzel `ICtA0eTg5pI6kVrjjSRg`)

> Game UI icon sheet: exactly sixteen separate objects in a strict 4 by 4 grid (four rows, four columns) on one plain solid dark grey background (#2d3034). Every object sits exactly in the middle of its own cell with wide empty margins, all objects have the same visual size, nothing touches and nothing crosses into another cell. Hand-drawn cartoon sticker style: thick dark burgundy-brown outline (#3a1020), a thin even cream border (#fdeed5) around each whole object, smooth cel shading, a few crisp highlights, clear saturated colors, simple bold thick shapes readable at a tiny size. Each object is complete, standing alone, nobody wears it. Row 1: 1) a purple faceted crystal pendant on a short thin brown leather cord; 2) a yellow electric guitar with a dark neck, placed diagonally; 3) one golden yellow apple with a small green leaf; 4) a flowing royal blue hero cape with a golden round clasp at the collar. Row 2: 5) a string of small cream triangular party bunting flags hanging in one arc, all flags plain cream with a red-brown outline; 6) a round Hawaiian lei wreath of orange, yellow and white flowers with green leaves; 7) round aviator goggles with a golden brown leather and brass frame and empty amber orange glass, seen from the front; 8) a straw sun hat with a wide brim and a blue ribbon. Row 3: 9) a blue superhero eye mask with two empty almond eye holes, seen from the front; 10) a white sailor captain cap with a dark blue band, a black visor and a golden anchor; 11) a dark blue gymnast headband, one closed loop, with one small golden star in front; 12) a black bicorne hat of a French emperor, seen from the front, with a small round golden cockade. Row 4: 13) a silver-blue gear wheel pendant on a short dark purple-grey chain; 14) a thick golden chain necklace with a round golden medallion with a star; 15) a dark green knitted winter scarf with white snowflakes and fringes, neatly looped; 16) a purple carnival eye mask with golden dots, empty eye holes and orange and teal feathers on one side. No head, no face, no eyes, no hands, no body, no owl, no animals, no characters, no text, no letters, no numbers, no shadows on the background, no grid lines, no frames.
