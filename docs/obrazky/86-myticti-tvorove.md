## 86. Hnízdo: kontrola mytických tvorů, křídla kokatrice, mládě kokatrice a jejich přebarvení (č. 2518, 2650–2655)

Čtyři legendární tvory salamandru, kokatrici, wyvernu (od 22. 12. 2026 se složenými křídly, oddíl 104) a amfisbaenu přidal 20. 12. 2026 agent Antigravity (zdroje
`branding/hnizdo/hnizdo-<druh>-<fáze>[-<výraz>|-kridla].png`, prompty nezapsal). Kontrola 21. 12. 2026 prošla všechny fáze, výrazy,
mrkání, křídla a přebarvení v kontaktních arších (zvětšení 2× a oči 3–4×) a opravila jasné chyby. **Stav: opraveno, zbývající drobnosti
jsou v seznamu známých chyb na konci.**

### Kokatrice, fáze 5: tři křídla při protřepání (č. 2518)

Snímek křídel od Antigravity zvedl levé křídlo, ale pod ním zůstala špička složeného křídla z těla. Na kartě se vrstva křídel kreslí přes
tělo bez masky (`nest-card.js`), takže kokatrice měla při protřepání tři křídla a test křídel v `tests/hnizdo-art.test.js` měl pro ni
výjimku `outMax` 0,0035. Nový snímek z Gemini (`generate_image`, tělo fáze 5 jako předloha) a úprava vrstvy:

1. Šest pokusů přes `generate_image` (prompty níž). Žádný sám nezakryl celé složené křídlo, nejlepší byl v4 (vějíř levého křídla
   s pery dolů až k ocasu, 3. úprava v řadě v2 → v3 → v4).
2. Pod spodní pera vějíře v4 se vložily tři otočené kopie celých dlouhých per i s obrysem (kopie z kořene a špičky pera ve zdroji
   na kořen a špičku v cíli), okraj kopií vyhlazený. Krémový okraj samolepky v4 (asi 25 px a rozmazaný) se nahradil ostrým 13 px jako
   u těla a zbylé výstupky těla pod vějířem se vyplnily krémovou. Výsledek je `branding/hnizdo/hnizdo-kokatrice-5-kridla.png`,
   původní snímek od Antigravity je v historii (`git show edbe7ec5:branding/hnizdo/hnizdo-kokatrice-5-kridla.png`).
3. `scripts/hnizdo-art.py`: kopie per leží přes podobně hnědé složené křídlo, takže je maska změn nevidí. `WING_FORCE` přidá do masky
   vrstvy mnohoúhelník, který patří k vrstvě vždy. Kokatrice je v `SCENE_CREAM_FLOOD` (krémové zátoky mezi špičkami per jsou hlubší
   než `SCENE_REACH` a ve scéně by zůstaly krémové zbytky).
4. `python3 scripts/hnizdo-art.py hnizdo-kokatrice-1 … hnizdo-kokatrice-5` (změnily se jen masky scén a vrstva křídel fáze 5)
   a `python3 scripts/hnizdo-barvy.py kokatrice --jobs=2`. Výjimka v testu odpadla, platí `outMax` 0,003 jako u ostatních.

**Zdroj a cena:** Gemini, model Nano Banana 2 Lite (`lite`), 1K, šest obrázků přes `generate_image` (s předlohou, batch nejde),
asi 0,034 $ za obrázek, celkem asi 0,20 $. ElevenLabs kredity se nepoužily. Pokusy v1–v6 zůstaly jen v pracovní složce.

#### 2518. `hnizdo-kokatrice-5-kridla.png` – kokatrice fáze 5 se zvednutými křídly – ✅ použito (v4 a doplněná pera)

Předloha v1, v2 a v6: `https://raw.githubusercontent.com/taronwho/geografie-kviz/a1989d2c695e6f818cf6596ef134b34d95397273/branding/hnizdo/hnizdo-kokatrice-5.png`.
Předloha v3, v4 a v5: výsledek předchozího pokusu (v2, v3, v4) z výstupu `generate_image`.

v1 (levé křídlo roztažené dolů, složené zůstalo vidět):

```
Edit the attached image of a cartoon cockatrice (a rooster with a green scaly serpent tail). Keep absolutely everything identical – the same rooster facing to the right, pose, size, position, red comb, head, face, eye, beak, wattles, neck feathers, chest, body, legs, feet, the green serpent tail with its arrow tip, colors, thick dark outline, thin cream sticker border and plain dark grey background #2d3034 – and change ONLY the wings: both wings are lifted and spread wide open, as in the middle of a quick happy wing shake. The left wing (on the viewer's left) is fully spread: it fans out from the shoulder upward and far out to the left, and its long brown flight feathers fan down along the left side so the spread wing completely covers the whole area where the old folded wing was – no part of the old folded wing may stay visible below or behind the spread wing, there is only one wing on the left side. The right wing (on the viewer's right) is raised behind the back, spread upward. The wings keep their colors and markings (golden brown with cream feather bars); the thick dark outline and the thin cream sticker border follow the new wing outline. Do not mirror or flip the image: the head and beak still point to the right. Do not move, resize, crop or redraw anything else: the head, comb, face, eye, beak, chest, legs, feet and tail stay exactly in place, pixel for pixel. Only two legs. No text, no letters, no watermark. Square image, aspect ratio 1:1, the same framing as the attached image.
```

v2 (vějíř do půlkruhu, dolní pera krátká):

```
Edit the attached image of a cartoon cockatrice (a rooster with a green scaly serpent tail). Keep absolutely everything identical – the same rooster facing to the right, pose, size, position, red comb, head, face, eye, beak, wattles, neck feathers, chest, body, legs, feet, the green serpent tail with its arrow tip, colors, thick dark outline, thin cream sticker border and plain dark grey background #2d3034 – and change ONLY the wings, as in the middle of a quick happy wing shake. The big wing on the viewer's left is opened into a huge half-circle fan of feathers: the feathers fan out from the shoulder pointing straight up, then up-left, then straight left, then down-left, and the lowest long flight feathers point down and end just above the green serpent tail on the left side, so the fan is wider and reaches lower than the old folded wing and completely hides it – only one wing on the left side. The other wing (on the viewer's right) is raised up behind the back. The wings keep their colors and markings (golden brown with cream feather bars); the thick dark outline and the thin cream sticker border follow the new wing outline. Do not mirror or flip the image: the head and beak still point to the right. Do not move, resize, crop or redraw anything else: the head, comb, face, eye, beak, chest, legs, feet and tail stay exactly in place, pixel for pixel. Only two legs. No text, no letters, no watermark. Square image, aspect ratio 1:1, the same framing as the attached image.
```

v3 (podle v2, delší spodní pera):

```
Edit the attached image of a cartoon cockatrice (a rooster with a green scaly serpent tail) with spread wings. Keep absolutely everything identical – the same framing, position and size, the rooster facing to the right, comb, head, face, eye, beak, wattles, neck, chest, body, legs, feet, the green serpent tail, the wing on the viewer's right, colors, thick dark outline, thin cream sticker border and plain dark grey background #2d3034. Change ONLY the lower edge of the spread wing on the viewer's left: add three or four more long golden-brown flight feathers below its current lowest feathers, so the fan of that wing continues further down along the left side of the body; the new lowest feathers point down-left and end just above the green serpent tail on the left. The thick dark outline and the thin cream sticker border follow the new wing outline. Do not mirror, flip, move, resize, crop or redraw anything else, pixel for pixel. No text, no letters, no watermark. Square image, aspect ratio 1:1.
```

v4 (podle v3, vyplněný zářez uprostřed vějíře, **použito**):

```
Edit the attached image of a cartoon cockatrice (a rooster with a green scaly serpent tail) with spread wings. Keep absolutely everything identical – the same framing, position and size, the rooster facing to the right, comb, head, face, eye, beak, wattles, neck, chest, body, legs, feet, the green serpent tail, the wing on the viewer's right, colors, thick dark outline, thin cream sticker border and plain dark grey background #2d3034. Change ONLY the spread wing on the viewer's left: make its middle flight feathers (the ones pointing to the left, between the upper cream-barred feathers and the lowest long feathers) longer, so they reach as far to the left as the upper feathers. The left edge of this wing becomes one smooth, full, rounded fan of feathers from the top to the bottom with no gap or notch in the middle. The thick dark outline and the thin cream sticker border follow the new wing outline. Do not mirror, flip, move, resize, crop or redraw anything else, pixel for pixel. No text, no letters, no watermark. Square image, aspect ratio 1:1.
```

v5 (podle v4, spodní pera šikmo doleva, pera se zdeformovala):

```
Edit the attached image of a cartoon cockatrice (a rooster with a green scaly serpent tail) with spread wings. Keep absolutely everything identical – the same framing, position and size, the rooster facing to the right, comb, head, face, eye, beak, wattles, neck, chest, body, legs, feet, the green serpent tail, the wing on the viewer's right, colors, thick dark outline, thin cream sticker border and plain dark grey background #2d3034. Change ONLY the lowest long flight feathers of the spread wing on the viewer's left: make them longer and point them more to the left, diagonally down-left at about 45 degrees, so the bottom of that wing fans out wider toward the lower left and its lowest feather tips end far out on the left, at the same distance from the body as the upper feathers, just above the green serpent tail. The wing stays one smooth, full fan. The thick dark outline and the thin cream sticker border follow the new wing outline. Do not mirror, flip, move, resize, crop or redraw anything else, pixel for pixel. No text, no letters, no watermark. Square image, aspect ratio 1:1.
```

v6 (znovu z těla, křídlo se jen zvětšilo, složené zůstalo vidět):

```
Edit the attached image of a cartoon cockatrice (a rooster with a green scaly serpent tail). Keep absolutely everything identical – the same framing, rooster facing to the right, pose, size, position, red comb, head, face, eye, beak, wattles, neck feathers, chest, body, legs, feet, the green serpent tail with its arrow tip, colors, thick dark outline, thin cream sticker border and plain dark grey background #2d3034 – and change ONLY the wings, as in the middle of a quick happy wing shake. The big wing on the viewer's left opens like a fan right where it is now: it keeps covering exactly the same place as the old folded wing, including its long lower feather tips on the far left, and it grows bigger in every direction – its upper feathers lift up and out to the upper left and new long flight feathers fan out to the left and down-left beyond the old outline. The other wing (on the viewer's right) is raised up behind the back. The wings keep their colors and markings (golden brown with cream feather bars); the thick dark outline and the thin cream sticker border follow the new wing outline. Do not mirror or flip the image. Do not move, resize, crop or redraw anything else: the head, comb, face, eye, beak, chest, legs, feet and tail stay exactly in place, pixel for pixel. Only two legs. No text, no letters, no watermark. Square image, aspect ratio 1:1, the same framing as the attached image.
```

### Další opravy bez generování

- **Mrkání** (`-mrk`): salamandra (fáze 2, 4, 5), kokatrice (3–5), wyverna (2–5) a amfisbaena (2–5) vidí z profilu jedno oko a řez
  napůl nechal pootevřené oko zavřené (nebo vzal změnu u hřebínku či na druhé hlavě). `WINK_MAIN_EYE` v `scripts/hnizdo-art.py` bere
  po fázích celé největší oko. Salamandra ve fázi 1 měla obě oči a pusu v jednom celku a mrkala oběma očima, `WINK_ONE_PART` řeže jen v něm.
- **Křídla wyverny a amfisbaeny na kartě:** snímky křídel mají posunutý krk a hlavu, takže vrstva křídel nesla krémový okraj samolepky
  a kusy pozadí přes tělo (krémové úlomky u wyverny ve fázích 2 a 3, bílá šmouha přes krk amfisbaeny ve fázích 2 až 4, tmavá skvrna mezi
  krkem a křídlem amfisbaeny ve fázi 5). `WING_BODY_SHOWS`: vrstva je průhledná tam, kde snímek mimo svůj obrys leží přes tělo nebo jeho
  krémový okraj, a ve velkých plochách barvy pozadí. Maska scény s křídly tam patří tělu, jinak by v mezeře mezi krkem a křídlem
  svítila scéna bez peří (amfisbaena ve fázi 5, wyverna ve fázi 4; hlídá `ghost` v `tests/hnizdo-art.test.js`). Wyverna má od 22. 12. 2026
  složená křídla a místo `WING_BODY_SHOWS` pravidlo `WING_FOLDS` (oddíl 104). U amfisbaeny navíc `EYE_GROUPS`: oblast očí (výrazy pod křídly zůstanou vidět) se
  bere zvlášť pro každou hlavu, jinak pruh mezi hlavami vyřízl z křídel diagonální pás (to byla ta bílá šmouha).
- **Přebarvení:** salamandra, wyverna a amfisbaena přešly na pravidlo `dark`, kokatrice má upravené `hue` (popis
  v `docs/obrazky/83-prebarveni.md`). Všechny vrstvy fází 2–5 všech čtyř tvorů jsou přegenerované ve všech barvách.
  Kontrola archů po přegenerování našla a opravila ještě tři věci:
  - wyverna, fáze 4: šupiny jsou šedomodré skoro bez sytosti a s `cmax` 0,08 se přebarvily i rohy, oranžová ouška, horní část
    bříška a hnědá blána křídel. Fáze 4 má vlastní střed barvy `ref` (posunutý k modrozeleným odleskům šupin) a `cmax` 0,045,
    blána křídel zůstává hnědá jako oranžová blána ostatních fází;
  - wyverna, fáze 5: obdélník `cut` pro tmavou blánu vzdáleného křídla zasahoval do šupin paže křídla (nepřebarvený modrý
    trojúhelník u ramene), mnohoúhelník teď vede po obrysu blány (od 22. 12. 2026 `cut` není, useknuté křídlo zmizelo, oddíl 104);
  - amfisbaena: smaragdové krovky křídel obklopené zlatohnědými pery jsou malé plochy se sytým lemem a pravidlo je vyřadilo jako
    duhovku (zdvižené vzdálené křídlo dospělého zůstalo smaragdové, u mláďat pruhy per). `big` 400 je bere jako šupiny.

### Druhá kontrola 21. 12. 2026: oči ve spánku, ořez, barvy vzorů a mládě kokatrice (č. 2650–2655)

Hráč nahlásil u amfisbainy pootevřené vzdálené oko ve spánku a špatný ořez (pozadí uzavřené ve smyčce ocasu, krémové plochy mezi
křídlem a krkem a mezi nohama), u astrální wyverny a královské kokatrice jinou barvu hlavy při mrknutí a výrazech a u mláděte kokatrice
zvednutá křídla i ve spánku. Kontrola prošla všechny fáze, výrazy, mrkání, křídla a masky scén čtyř mytických tvorů a všech tvorů
přidaných od 18. 12. 2026 (krtník, hipogryf, chameleon, ještěrka, tukan, plameňák, šest běžných ptáků oddílu 83, devět vzácných ptáků
oddílu 86 schématu) automatickými kontrolami a archy ve zvětšení 2×. Opravy v `scripts/hnizdo-art.py`:

- **Skutečné mezery** (`real_gap`): `HEAD_HOLE_FILL` vyplňoval každou malou uzavřenou díru barvou okolí, i skutečnou mezeru mezi
  křídlem a tělem. Díra s krémovým lemem samolepky (1–6 px), vnitřkem v barvě pozadí a tmavým obrysem za lemem zůstane průhledná:
  smyčka ocasu amfisbainy ve fázi 4 (výjimka `enclosed` v testu křídel), mezery u křídel amfisbainy (4, 5), wyverny (2), papuchalka (5),
  páva (4), labutě (5) a pelikána (2). Nozdry a oči (ara, papuchalk ve fázi 1) zůstanou vyplněné. Masky scén páva (3, 5) a pelikána
  (2–5) byly ze starší verze skriptu a nesedily k nově vyrobeným maskám s křídly, jsou přegenerované i s barvami.
- **Vzdálené oko ve spánku** (`FAR_EYE`): amfisbaena ve fázi 2 má ve zdroji `zavrene` vzdálené oko pootevřené. Zavřené výrazy braly
  oblast toho oka ze `stastne` (zavřený oblouček) a pootevřené oko (`-mrk`) ho neotevře. Od třetí kontroly (níž) ho `zavrene` zakryje
  kůží.
- **Celé pootevřené oko** (`WINK_MAIN_EYE`): tukan, plameňák, sýkora, kos, vrabec, čáp, vlaštovka a kachna otevíraly při mrknutí jen
  část oka. Naga ve fázi 4 při mrknutí měnila i ústa, `WINK_ABOVE` bere jen oblast nad nimi.
- **Krémové plochy ve scéně:** wyverna a amfisbaena jsou v `SCENE_CREAM_FLOOD`. Nově se zaplaví i krém spojený s průhlednou dírou,
  nejen s okrajem obrázku (`scene_alpha`, `hole_cream`): krémový lem mezi nohama, pod křídlem nebo mezi ocasem a nohama zmizel
  ze scény u amfisbainy, kokatrice (dřív známá chyba fáze 4), wyverny, čápa, plameňáka, sýkory, kachny, ary, kosa, labutě, vrabce,
  páva, husy, kivi, pelikána a tukana (masky scén přegenerované, tělo beze změny).
- **Vzory bez vlastních výrazů** (`pattern_layers`, `pattern_map`): astrální wyverna, porcelánová amfisbaena, solární salamandra,
  královská kokatrice a berušky Zlatotečková a Vitrážová mají zdroj jen těla a jejich výrazy, pootevřené oko a křídla byly kopie
  původních barev (při mrknutí tyrkysová hlava astrální wyverny, oranžová hlava královské kokatrice). Vrstvy mají stejné masky jako
  původní a barvy se převedou na vzor: barva výrazu (Lab a poloha) najde nejbližší pixely původního těla v okolí a vezme jejich barvu
  ve vzoru, světlost proti nim zůstane (stín víčka). Barvy, které tělo v okolí nemá (slza, ruměnec, jiskry v oku), a tmavé čáry řas
  zůstanou z výrazu.
- **Mládě kokatrice** (fáze 2) mělo ve výchozím obrázku vzdálené křídlo zvednuté nad zády (ne trvale zobrazená vrstva `-kridla`).
  Nové tělo se složeným křídlem a nové výrazy a snímek křídel z Gemini (níž). Odrostlé mládě a dospívající kokatrice (3, 4) mají vějíř
  křídla za zády, amfisbaena (2, 3) křídla mírně zvednutá a wyverna (2, 3) pootevřené blány: je to kresba druhu, ne chyba vrstvy, zatím
  beze změny. Wyverna má složená křídla od 22. 12. 2026 (oddíl 104).

Pak `python3 scripts/hnizdo-barvy.py` ve všech barvách: amfisbaena, wyverna a kokatrice celé, u ostatních fáze se změněnou maskou
scény celé, jinak jen změněné vrstvy (`--phases`, `--layers=mrk,kridla`). Kontrola archů 2× před a po (původní, Půlnoční, Korálová,
Čokoládová nebo Měsíční a vzory, tmavé i světlé pozadí) a automatický rozdíl barvy okraje každé vrstvy proti tělu pod ní.

**Zdroj a cena:** Gemini, model Nano Banana 2 Lite (`lite`), 1K, šest obrázků přes `generate_image` (s předlohou), asi 0,034 $ za obrázek,
celkem asi 0,20 $. ElevenLabs kredity se nepoužily. Původní obrázky od Antigravity jsou v historii (`git show a1989d2c:branding/hnizdo/hnizdo-kokatrice-2.png`).

#### 2650–2655. `hnizdo-kokatrice-2[-zavrene|-stastne|-smutne|-velke|-kridla].png` – mládě kokatrice se složenými křídly – ✅ použito

Tělo (č. 2650), předlohy: `https://raw.githubusercontent.com/taronwho/geografie-kviz/cd372256bab3a90ba8eb8552314375fd43337fd6/branding/hnizdo/hnizdo-kokatrice-2.png`
a `https://raw.githubusercontent.com/taronwho/geografie-kviz/cd372256bab3a90ba8eb8552314375fd43337fd6/branding/hnizdo/hnizdo-kokatrice-5.png`:

```
Edit the first attached image of a cartoon baby cockatrice (a fluffy golden-brown chick with a small red comb and red wattles and a green scaly serpent tail). Keep absolutely everything identical – the same framing, position and size, the chick facing to the right, head, comb, face, eyes, beak, wattles, the fluffy golden body with cream speckles, the folded wing on its side, legs, feet, the green serpent tail curling out to the left, colors, thick dark outline, thin cream sticker border and plain dark grey background #2d3034 – and change ONLY the wing that is raised up behind its back (on the viewer's upper left): fold this wing down so it rests closed against the back, tucked behind the body and mostly hidden behind the near folded wing, like a calm resting chick. No wing sticks up above the back anymore. Where the raised wing was, there is now only the plain dark grey background, and the rounded back of the chick continues smoothly with the thick dark outline and the thin cream sticker border. The second attached image shows the adult of the same creature, only as a reference for the style. Do not mirror or flip the image: the head and beak still point to the right. Do not move, resize, crop or redraw anything else, pixel for pixel. Only two legs. No text, no letters, no watermark. Square image, aspect ratio 1:1, the same framing as the first attached image.
```

Výrazy a křídla (č. 2651–2655), předloha nové tělo z výstupu `generate_image`. Společný začátek:

```
Edit the attached image of a cartoon baby cockatrice chick. Keep absolutely everything identical – the same chick, pose, size, position, comb, beak, wattles, feathers, wing, legs, the green serpent tail, colors, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: <výraz>. Do not move, resize, crop or redraw anything else, and keep the eye color of the attached image. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image.
```

- 2651 `zavrene`: `both eyes peacefully closed, drawn as gentle downward-curved lines, the eyelids in the surrounding golden feather color, a relaxed sleepy face`
- 2652 `stastne`: `both eyes happily squeezed shut as upward-curved arcs like ^ ^, a joyful smiling face`
- 2653 `smutne`: `both eyes open but sad: the eyelids drooping halfway down towards the outer corners, the pupils looking slightly down, a small shine in the eyes, a sad face, no tears`
- 2654 `velke`: `both eyes opened extra wide and round with large pupils and two big white sparkle highlights in each eye, an eager hopeful look`
- 2655 `kridla`:

```
Edit the attached image of a cartoon baby cockatrice chick. Keep absolutely everything identical – the same chick, pose, size, position, head, face, eyes, beak, comb, wattles, body, legs, feet, the green serpent tail, feathers, colors, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the wings: both small wings slightly lifted away from the body and spread a little outward, the wing feathers fluffed up, as in the middle of a quick happy feather ruffle. The wings stay attached at the same shoulders and keep their colors and markings; the thick dark outline and the thin cream sticker border follow the new wing outline. Do not move, resize, crop or redraw anything else: the head, face, eyes, beak, chest, legs, feet and tail stay exactly in place, pixel for pixel. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image.
```

Všech šest bylo použitelných napoprvé (stejný rám jako původní tělo, výrazy jen v očích).

### Třetí kontrola 22. 12. 2026: vzdálené oko ve spánku a ořezy (bez generování)

Hráč nahlásil, že amfisbaena má ve spánku pořád otevřené vzdálené oko, a že jsou u některých věkových fází špatné ořezy (mladá
amfisbaena v oáze s hlavou useknutou rovně nahoře). Snímek odpovídá stavu před druhou kontrolou (otevřené oko s odleskem), nejspíš
ho ukázala stará mezipaměť obrázků (`mudrlant-obrazky-v1` drží starý obrázek do dalšího otevření). Nasazená verze měla oko zavřené
háčkem ze `stastne`, který ale neseděl k přednímu oku zavřenému obloučkem dolů.

- **Vzdálené oko zakryté kůží** (`FAR_EYE`, `far_cover`, `expr_src`): u každého zavřeného výrazu ve `FAR_EYE` se ve zdroji výrazu
  zakryje kruh vzdáleného oka. Obrys podél krémového okraje samolepky zůstane ve stejné tloušťce (barva a tloušťka obrysu změřená
  v mezikruží kolem oka), zbytek kruhu dostane barvu okolní kůže (rozmazaný průměr kůže v mezikruží, beze změny stínování), na kraji
  kruhu plynulý přechod. Kruh patří vždy do vrstvy výrazu a nikdy do pootevřeného oka (`-mrk`), takže mrknutí ho neotevře.
  - amfisbaena, fáze 2: `zavrene` zakryté kůží, `stastne` si nechá zavřený háček (sedí k přednímu oku `^`), `-mrk` přes `zavrene`.
  - amfisbaena, fáze 4: malá hlava na ocase měla v obrysu odlesk vzdáleného oka v `zavrene` i `stastne`, zakryté v obou.
  - wyverna, fáze 3: vzdálené oko s bílým odleskem v `zavrene`, `stastne` i `-mrk`, zakryté v obou výrazech.
- **Vzdálené oko pod křídly** (`FAR_EYE` s `'kridla'`, `wing_layer`): protřepání křídel jde vždy se šťastnýma očima. Snímek křídel
  wyverny 3 kreslí hlavu u vzdáleného oka jako tělo, takže by oko s odleskem znovu otevřel. V kruhu oka je vrstva křídel průhledná
  tam, kde snímek odpovídá tělu (blána křídla za hlavou zůstane). U malé hlavy amfisbainy 4 leží oko při protřepání pod křídlem,
  vrstva křídel zůstala beze změny (výjimka v testu křídel `FAR_EYE_UNDER_WING`).
- **Maska vzdáleného oka i s obrysem** (`sticker_outside`): maska kruhu ve výrazu brala jen pixely odlišné od barvy pozadí. Tmavý obrys
  u oka má skoro barvu pozadí (#2d3034), proto u malé hlavy amfisbainy ve fázi 4 prosvítal odlesk z těla. Pozadí je teď jen plocha
  barvy pozadí souvislá s okrajem obrázku (od obrysu ji dělí krémový okraj samolepky).
- **Kolibřík, fáze 2** (ořez): ve zdroji těla a všech výrazů byly vpravo dole dva obdélníky barvy pozadí (zbytek dřívějšího přemalování
  větvičky). Usekly krémový okraj samolepky a spojily tmavý obrys s pozadím, takže výřez nechal průhledné všechny čáry těla i křídel
  (na světlém pozadí bledý kolibřík bez obrysu). Krémový okraj je ve zdroji těla a výrazů dokreslený podle vzdálenosti od kresby ve
  stejné šířce jako jinde (14 px), původní obsah mimo obdélníky zůstal. Tělo, scéna a křídla přegenerované, výrazy vyšly stejné.

Systematická kontrola všech tvorů a fází mimo bezobratlé (beruška, šnek, ruměnice, tesařík, roháč, světluška, vážka, tarantule,
goliáš kontroluje jiný agent):

- **Oči:** detektor ve zdroji (každý zavřený výraz a `-mrk` proti tělu: světlé body a tmavé zornice uvnitř zavřených oblastí, které
  `velke` a `smutne` mají jako oko) a ve vrstvách 512 ve všech barvách. 109 kandidátů prošlo okem ve výřezech, skutečné chyby jen tři
  výše. Ostatní byly peří, zuby, světlé šupiny, zobáky nebo lesklá víčka robota. Beze změny zůstalo: wyverna 2 má ve spánku vzdálené
  oko jako prázdné víčko bez zornice a odlesku (zavřené), krtník 3 a wyverna 1 mají ve `stastne` drobné lesky na obloučcích (styl).
- **Ořezy:** neprůhledné pixely na okraji plátna a dlouhé rovné hrany ve všech 19 560 vrstvách (tělo, výrazy, `-mrk`, křídla, scény,
  barvy). Okraje se dotkl jen ocas vlaštovky 4 dole (8 px, známé usazení `FEET_BOTTOM`). Žádný zdroj se okraje plátna nedotýká.
  Nekrémový okraj samolepky (useknutý okraj) našel jen kolibříka 2 (výše), drobné nálezy beze změny: výr 2 (10 × 2 px mezi nohama),
  želvička 5 (záře prskavky, záměr) a bezobratlí světluška 2–5 a goliáš 5 (pro kontrolu bezobratlých).
- **Amfisbaena, všechny fáze:** tělo, výrazy, `-mrk`, křídla i masky scén nejsou useknuté (nejvyšší bod samolepky v 512: fáze 1 146,
  2 77, 3 124, 4 70, 5 39), rohy, ocas s hlavou i nohy odpovídají dospělému. Rovně useknutou hlavu ze snímku vrstvy nevysvětlují.
  Příčinou bude rozložení scény v oáze nebo stará mezipaměť, k ověření v prohlížeči.

Pak `python3 scripts/hnizdo-barvy.py`: amfisbaena (`--phases=2,4 --layers=zavrene,stastne,mrk`), wyverna (`--phases=3
--layers=zavrene,stastne,mrk,kridla`) a kolibřík (`--phases=2 --layers=telo,kridla`) ve všech barvách. Archy 2× před a po se zvětšenými
výřezy oka (4×) a rohu kolibříka na světlém i tmavém pozadí, rozdíl barvy těsně kolem kruhu proti tělu ve všech barvách.

**Zdroj a cena:** bez generování, jen úprava zdrojů skriptem, 0 $. ElevenLabs ani Gemini se nepoužily. Původní zdroje kolibříka jsou
v historii (`git show 755ce6c7~1:branding/hnizdo/hnizdo-kolibrik-2.png`).

### Známé chyby (zdroj od Antigravity, k opravě novým obrázkem)

- **Salamandra, fáze 5, `smutne`:** hnědá šupinatá klenba obočí zůstane v barvách nahnědlá (je jiné barvy než tělo). `zavrene`: slabý
  obrys vyboulení oka.
- **Kokatrice, výrazy fáze 4:** obličej v `zavrene` je napůl červená kůže a napůl peří, v barvách je přechod skvrnitý. Ve `stastne`
  zůstane červená spodní část obličeje (ve zdroji je tam kůže) s ostřejším přechodem do barvy peří.
- **Wyverna, fáze 5, Čokoládová:** světlé tyrkysové šupinky na tváři mají v hnědé nádech do olivova (pravidlo `dark` zachová odstín
  kresby jako odchylku od barvy šupin; drobnost, vidět jen ve zvětšení).
- **Amfisbaena, fáze 1, `smutne`:** malé hlavě na ocase přibyly ve výrazu výstupky rohů, které tělo nemá (drobnost).
- **Kokatrice, fáze 3, `zavrene`:** slabý obrys kroužku kolem zavřeného oka (drobnost, vidět jen ve zvětšení).
- **Kokatrice, fáze 5, `zavrene` a `stastne`:** zdroj nahradil červenou kůži obličeje zlatým peřím, ve spánku je obličej celý v barvě
  peří (drobnost).
- **Křídla odrostlého mláděte a dospívající kokatrice** (fáze 3, 4) jsou ve výchozím obrázku vějířem za zády, ve spánku tak vypadají
  zvednutá. Stejně jako u mláděte (č. 2650) by šla složit novým tělem a vrstvami přes `generate_image` (asi 0,20 $ za fázi).
- **Vzory bez vlastních výrazů, `velke` a `smutne`:** duhovka, která v těle není (velké oko s jiskrami), zůstane v barvě původního
  výrazu. U porcelánové amfisbainy je tak ve `velke` jantarová místo modré jako v těle vzoru (drobnost). Úplná oprava chce zdrojové
  výrazy vzoru (`barvy/hnizdo-<druh>-5-<výraz>-<vzor>.png` přes `generate_image` s tělem vzoru jako předlohou).
- **Solární salamandra, `zavrene`:** zavřené oko je na černé kůži slabě vidět (stejně jako u původní barvy).
- **Kakadu, fáze 3:** maska scény a snímek křídel jsou ze starší verze skriptu (přidání ptáků, 41df3e42). Současný `scene_alpha` by
  v masce s křídly nechal krémové zálivy mezi pery chocholky (bílého kakadu nejde dát do `SCENE_CREAM_FLOOD`, krém by zaplavil tělo)
  a test křídel by hlásil odkryté místo bez peří, proto zůstávají beze změny, i s malou vyplněnou mezerou mezi chocholkou a zvednutým
  křídlem.
- **Tukan, fáze 3, `zavrene`:** obličej kolem zavřeného oka je bílý místo krémového (zdroj, drobnost).
