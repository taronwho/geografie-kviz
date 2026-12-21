## 86. Hnízdo: kontrola mytických tvorů, křídla kokatrice a jejich přebarvení (č. 2518)

Čtyři legendární tvory salamandru, kokatrici, wyvernu a amfisbaenu přidal 20. 12. 2026 agent Antigravity (zdroje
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
  svítila scéna bez peří (amfisbaena ve fázi 5, wyverna ve fázi 4; hlídá `ghost` v `tests/hnizdo-art.test.js`). U amfisbaeny navíc `EYE_GROUPS`: oblast očí (výrazy pod křídly zůstanou vidět) se
  bere zvlášť pro každou hlavu, jinak pruh mezi hlavami vyřízl z křídel diagonální pás (to byla ta bílá šmouha).
- **Přebarvení:** salamandra, wyverna a amfisbaena přešly na pravidlo `dark`, kokatrice má upravené `hue` (popis
  v `docs/obrazky/83-prebarveni.md`). Všechny vrstvy fází 2–5 všech čtyř tvorů jsou přegenerované ve všech barvách.
  Kontrola archů po přegenerování našla a opravila ještě tři věci:
  - wyverna, fáze 4: šupiny jsou šedomodré skoro bez sytosti a s `cmax` 0,08 se přebarvily i rohy, oranžová ouška, horní část
    bříška a hnědá blána křídel. Fáze 4 má vlastní střed barvy `ref` (posunutý k modrozeleným odleskům šupin) a `cmax` 0,045,
    blána křídel zůstává hnědá jako oranžová blána ostatních fází;
  - wyverna, fáze 5: obdélník `cut` pro tmavou blánu vzdáleného křídla zasahoval do šupin paže křídla (nepřebarvený modrý
    trojúhelník u ramene), mnohoúhelník teď vede po obrysu blány;
  - amfisbaena: smaragdové krovky křídel obklopené zlatohnědými pery jsou malé plochy se sytým lemem a pravidlo je vyřadilo jako
    duhovku (zdvižené vzdálené křídlo dospělého zůstalo smaragdové, u mláďat pruhy per). `big` 400 je bere jako šupiny.

### Známé chyby (zdroj od Antigravity, k opravě novým obrázkem)

- **Salamandra, fáze 5, `smutne`:** hnědá šupinatá klenba obočí zůstane v barvách nahnědlá (je jiné barvy než tělo). `zavrene`: slabý
  obrys vyboulení oka.
- **Kokatrice, fáze 4, scéna:** krémová plocha uzavřená mezi nohama a ocasem zůstane ve scéně vidět (byla tam už dřív).
- **Kokatrice, výrazy fáze 4:** obličej v `zavrene` je napůl červená kůže a napůl peří, v barvách je přechod skvrnitý. Ve `stastne`
  zůstane červená spodní část obličeje (ve zdroji je tam kůže) s ostřejším přechodem do barvy peří.
- **Wyverna, fáze 4, křídla:** mezi levým křídlem a krkem zůstal ve vrstvě kus krémového okraje s úlomkem obrysu posunutého krku
  (drobnost, vidět jen ve zvětšení).
- **Wyverna, fáze 5, Čokoládová:** světlé tyrkysové šupinky na tváři mají v hnědé nádech do olivova (pravidlo `dark` zachová odstín
  kresby jako odchylku od barvy šupin; drobnost, vidět jen ve zvětšení).
- **Amfisbaena, fáze 1, `smutne`:** malé hlavě na ocase přibyly ve výrazu výstupky rohů, které tělo nemá (drobnost).
- **Kokatrice, fáze 3, `zavrene`:** slabý obrys kroužku kolem zavřeného oka (drobnost, vidět jen ve zvětšení).
- **Vzory mytických tvorů** (`barvy/hnizdo-<druh>-5-<vzor>` z Antigravity: amfisbaena porcelánová, kokatrice královská, salamandra
  solární, wyverna astrální): zdroj je jen tělo, výrazy, mrkání a křídla vzoru jsou kopie původních barev (u bílé solární salamandry
  černé skvrny kolem očí). `patterns()` je neumí vyrobit, oprava chce zdrojové výrazy a křídla vzoru (`barvy/hnizdo-<druh>-5-<výraz>-<vzor>.png`).
