## 97. Hnízdo – užovka stromová, varan krajkový a ježura: fáze, výrazy a vejce přes Gemini (č. 3300–3377)

**Stav: vytvořeno, převedeno a zapojeno (22. 12. 2026, schéma 97).** Popis ve hře je v `docs/sovicka/89-uzovka-varan-jezura.md`, domov varana a ježury a vzor Pastelková v oddílu 100. Sada má
u každého tvora pět fází, u každé fáze čtyři výrazy (zavřené, šťastné, smutné a velké oči), dvě přírodní vejce vzácných druhů a vlastní
Bodlinkové vejce ježury, dohromady 78 obrázků v `branding/hnizdo/`. Křídla žádný z nich nemá. Pootevřené oko (`-mrk`) skládá
`scripts/hnizdo-art.py` z těla a zavřených očí.

**Zdroj a cena:** Gemini, Nano Banana 2 Lite (`lite`), 1K, 1 : 1. ElevenLabs ani Higgsfield se nepoužily.

- Dávka `batches/qgwndrmw6dv5pzxt0yaleg8qwmcrmpnedy5u` (`mudrlant-uzovka-varan-jezura-faze-a-vejce`): 12 těl fází 1 až 4 a 3 vejce
  jen podle textu, 15 z 15 hotových, asi 0,25 $. Čtrnáct se použilo tak, jak přišly, jen fáze 1 ježury měla prasečí rypák a opravila se
  jednou úpravou.
- `generate_image`: 75 obrázků po asi 0,034 $ (dospělí s předlohami, 60 výrazů s tělem jako předlohou, opravy), asi 2,52 $.
- **Celkem asi 2,77 $.** Skutečnou cenu nástroj nevrací, odhad je podle ceníku Lite.

Předlohy stylu šly přes `raw.githubusercontent.com` s číslem commitu `fac0ce74`, vlastní výsledky přes adresu, kterou vrátil nástroj.

### Co se povedlo a co ne

- **Dospělý varan** potřeboval pět pokusů: první byl dobrý barvou, ale s malou hlavou bez vzdáleného oka, další měly pod břichem tmavou
  skvrnu místo zadní nohy. Vybraná třetí verze má skvrnu odstraněnou skriptem (dopočet pozadí a okraje samolepky). Tvor je z profilu
  s jedním viditelným okem, stejně jako fáze 3 a 4.
- **Ježura** dostala v první verzi uši a široký zobák ptakopyska. Pomohlo popsat rypáček jako „knitting needle or a drinking straw“
  a uši výslovně zakázat („echidnas have no visible ears“).
- **Užovka** v první verzi vypadala moc skutečně, druhá úprava podle Nágy dala velké přátelské oči. Fáze 4 je z profilu s jedním okem,
  pokus o přidání vzdáleného oka se zahodil.
- **Výrazy** mění u Lite nepatrně i odstín kůže kolem očí (o 6 až 9 bodů z 255), po složení vrstev by kolem očí zůstala stopa. Všech 60 výrazů se
  proto srovnalo s tělem skriptem: rozdíl barvy z míst beze změny, rozmazaný (σ 14 px), se přičetl i pod oči. Rozdíl klesl na 2 až 3 body.
- **Ruční opravy zdrojů skriptem bez generování:** varan 3 (pahýl zadní nohy), varan 4 (krémová ploška mezi nohama, šedý stín pod bradou,
  přerušená pusa), varan 5 smutný (zbytky kresby u koutku), varan 2 velké oči (růžový odlesk), užovka 4 (šmouhy na čelisti), užovka 5
  šťastná (zbytek otevřeného vzdáleného oka nahrazený obloučkem), užovka 4 a 5 smutná (víčka v barvě kůže), ježura 1 se zavřenýma očima
  (pusa podle těla), ježura 2 velké oči a ježura 5 smutná (světlé tečky na tvářích).

### Převod a kontrola

- `scripts/hnizdo-art.py`: všechny tři druhy jsou v `SCENE_CREAM_FLOOD` (smyčky hada, mezery mezi nohama a bodlinami) a `HEAD_HOLE_FILL`,
  tvorové z profilu v `WINK_MAIN_EYE` (užovka 4, varan 3 až 5: `-mrk` pootevře jediné viditelné oko). Přírodní vejce užovky je
  v `EGG_CREAM` (široký krémový okraj samolepky, jinak kolem obrysu zbyl světlý proužek).
- `scripts/vejce-obrys.py`: obrysy tří vajec v `nest-lihnuti-ui.js`. Obrys všech tří vajec je hladký ovál (plocha 99,6 % konvexního obalu),
  nic z něj nevyčnívá.
- **Přebarvení** (`scripts/hnizdo-barvy.py`, pravidla podle oddílu 83):
  - *Užovka*: olivová kůže podle odstínu (`hue` 48 až 125). Stín na krémovém břiše má skoro stejný odstín, proto `lmax` podle fáze.
    Nový klíč `solid: (tenké, mezery)` odstraní z masky tenké linky, zacelí mezery a dobarví malé světlé odlesky na závitech. Žlutý
    půlměsíc na hlavě, čelist a břicho zůstanou přírodní.
  - *Varan*: břidlicová kůže jako tmavé peří (`dark`), krémové pruhy, tečky a břicho zůstanou.
  - *Ježura*: hnědá srst (`hue` 18 až 66), světlé bodliny, šedý rypáček a drápy zůstanou, `lmax` podle fáze odděluje bodliny. Sluneční,
    Zlatá a Čokoládová mají vlastní odstín (`over`), protože na hnědé srsti vycházely nazelenalé nebo skoro černé.
- Kontrola archy ve zvětšení 2×: všech 5 fází × tělo, 4 výrazy a pootevřené oko, na světlém i tmavém pozadí s maskou scény.

### Seznam obrázků

| Číslo | Soubor v `branding/hnizdo/` | ID souboru Gemini |
| --- | --- | --- |
| 3300 | `hnizdo-uzovka-1.png` | `0aa3f8f5c070470d8344e91b65510198` |
| 3301 | `hnizdo-uzovka-1-zavrene.png` | `f319a2ae021a4567946843eafa1300ec` |
| 3302 | `hnizdo-uzovka-1-stastne.png` | `3650ceaea4834db78fd1564aa3634dd5` |
| 3303 | `hnizdo-uzovka-1-smutne.png` | `6bd100466a6345dabee6839b028a2d49` |
| 3304 | `hnizdo-uzovka-1-velke.png` | `6d8a2988143a4708a66570d949dbbde6` |
| 3305 | `hnizdo-uzovka-2.png` | `5eddde101797440faf122be401aaf542` |
| 3306 | `hnizdo-uzovka-2-zavrene.png` | `3a725c3bc9314c729a37d2dc5ef235c3` |
| 3307 | `hnizdo-uzovka-2-stastne.png` | `4f2c05b8af37449a808bd6bf2ac2b2da` |
| 3308 | `hnizdo-uzovka-2-smutne.png` | `b2f885d57537455d9be0f89ce7013d3d` |
| 3309 | `hnizdo-uzovka-2-velke.png` | `2e02984738ff4ec89314549891649fc4` |
| 3310 | `hnizdo-uzovka-3.png` | `61f2401d5d6746ee887ba6ef6917e4b0` |
| 3311 | `hnizdo-uzovka-3-zavrene.png` | `ef285cf79ee9423282fae7ef53a034d1` |
| 3312 | `hnizdo-uzovka-3-stastne.png` | `955d778eddca414a88c47f2708c18ba9` |
| 3313 | `hnizdo-uzovka-3-smutne.png` | `220bc63384b44b479c64bdfeea54f6b9` |
| 3314 | `hnizdo-uzovka-3-velke.png` | `df11574210e64855b6559d2e297ad54d` |
| 3315 | `hnizdo-uzovka-4.png` | `91253a361b7c4020b53583cc81e9f00d` |
| 3316 | `hnizdo-uzovka-4-zavrene.png` | `c186cf97a5f041a7917186146491ed04` |
| 3317 | `hnizdo-uzovka-4-stastne.png` | `0085285a5c954204955ba1de0ead763d` |
| 3318 | `hnizdo-uzovka-4-smutne.png` | `0a624cd646d840c09b104d83e0be1523` |
| 3319 | `hnizdo-uzovka-4-velke.png` | `b33e2aed485c459b9b9cc8e8466cd924` |
| 3320 | `hnizdo-uzovka-5.png` | `0b3729ea47f34a83a82a67ff94c5240a` |
| 3321 | `hnizdo-uzovka-5-zavrene.png` | `a205146a530f4d57bfe4a3b90d2a0613` |
| 3322 | `hnizdo-uzovka-5-stastne.png` | `d3358bd7cabe4d6092b78837a713aec2` |
| 3323 | `hnizdo-uzovka-5-smutne.png` | `99b8096db273403cbe7dfef50bb02432` |
| 3324 | `hnizdo-uzovka-5-velke.png` | `c9f4a67ddd79431c84f078f31503072d` |
| 3325 | `hnizdo-varan-1.png` | `27fa90b79d33423fbc2de044131b47b9` |
| 3326 | `hnizdo-varan-1-zavrene.png` | `878344b2197e4af8b4b88e73d2d46a22` |
| 3327 | `hnizdo-varan-1-stastne.png` | `7482f150300846ff954362347390f18f` |
| 3328 | `hnizdo-varan-1-smutne.png` | `11b35bee0ce343e7ac8c7a2135bf2290` |
| 3329 | `hnizdo-varan-1-velke.png` | `dcc125909c834a2e9a8d74db9cc7cc1d` |
| 3330 | `hnizdo-varan-2.png` | `96a4e7bdef1248d6956d4668c208f1a5` |
| 3331 | `hnizdo-varan-2-zavrene.png` | `d36d0eccfafc4f18aab33b0ff5b85b9b` |
| 3332 | `hnizdo-varan-2-stastne.png` | `4923a3d3b71b4ca09c11c756ecfe1b8a` |
| 3333 | `hnizdo-varan-2-smutne.png` | `ecdb073dff3b4b33befc792efd7b2bf8` |
| 3334 | `hnizdo-varan-2-velke.png` | `94f72e67d5b5468fbefb336be7eede90` |
| 3335 | `hnizdo-varan-3.png` | `8d8cddf308bf4d96aa32574a3c1ce91f` |
| 3336 | `hnizdo-varan-3-zavrene.png` | `1d3c0285c91a43388437eac560b57876` |
| 3337 | `hnizdo-varan-3-stastne.png` | `1121156d685c45e6881de183a5cd11e5` |
| 3338 | `hnizdo-varan-3-smutne.png` | `cb0bde21e8664b4db1e865764f99f956` |
| 3339 | `hnizdo-varan-3-velke.png` | `ef37a742d6b74334aa4118169f2c0153` |
| 3340 | `hnizdo-varan-4.png` | `ebbca08e3a8b4e79a60663b9e6360879` |
| 3341 | `hnizdo-varan-4-zavrene.png` | `5859fb78cfe540ecb8f6f9ad64350e06` |
| 3342 | `hnizdo-varan-4-stastne.png` | `7f01fc7e2397493d96167b4436fc1441` |
| 3343 | `hnizdo-varan-4-smutne.png` | `79e1d2df7be742e286d7e58163fea798` |
| 3344 | `hnizdo-varan-4-velke.png` | `e301dd29eb4a46a5ae1dfe5d39c543c3` |
| 3345 | `hnizdo-varan-5.png` | `08e2af9502344d27b4e717dbd825ff84` |
| 3346 | `hnizdo-varan-5-zavrene.png` | `ea4cd62a515d4ca9a3d553be268bcae8` |
| 3347 | `hnizdo-varan-5-stastne.png` | `77ea1420fc9747d48369432817d5d661` |
| 3348 | `hnizdo-varan-5-smutne.png` | `88a892a2a33b4ccaafa39b080ce5b686` |
| 3349 | `hnizdo-varan-5-velke.png` | `5e610247d3904af8b7490c22bbfcea4f` |
| 3350 | `hnizdo-jezura-1.png` | `d417665e14d0409584f1aee22528861a` |
| 3351 | `hnizdo-jezura-1-zavrene.png` | `6885984bc1504fd8a7b832c9b4a30899` |
| 3352 | `hnizdo-jezura-1-stastne.png` | `befe02bb4c8c4f168ca57fff07313225` |
| 3353 | `hnizdo-jezura-1-smutne.png` | `e17fb1addae3461ca340f8a7041c152f` |
| 3354 | `hnizdo-jezura-1-velke.png` | `0349ba8289e046fea694fcaf3d8dcb7a` |
| 3355 | `hnizdo-jezura-2.png` | `d1190dd3f7eb4ee88f35b35435f3de56` |
| 3356 | `hnizdo-jezura-2-zavrene.png` | `21a6b01aa29b43c0b7733e351a9e50bd` |
| 3357 | `hnizdo-jezura-2-stastne.png` | `9f8aa3ec41bc4d12817402336156c36e` |
| 3358 | `hnizdo-jezura-2-smutne.png` | `00b4b07825984445b425e7a47877c1a5` |
| 3359 | `hnizdo-jezura-2-velke.png` | `2480e038e19b4eb189d4f5913c2445eb` |
| 3360 | `hnizdo-jezura-3.png` | `a7c150e4d3574358aea8811463a67145` |
| 3361 | `hnizdo-jezura-3-zavrene.png` | `02d686b4ea5942248b8f2312965f296f` |
| 3362 | `hnizdo-jezura-3-stastne.png` | `5771080be0494f75b7979d0d5cb6559a` |
| 3363 | `hnizdo-jezura-3-smutne.png` | `603a05451667460691019abb8d4eecd3` |
| 3364 | `hnizdo-jezura-3-velke.png` | `a4354336e6ca47d3b9ce65578d02b2b7` |
| 3365 | `hnizdo-jezura-4.png` | `24e9fcd5c02e47a5bb46a4b15121c2bc` |
| 3366 | `hnizdo-jezura-4-zavrene.png` | `e624619e2ba2416c8a4d6cc9c98e3379` |
| 3367 | `hnizdo-jezura-4-stastne.png` | `5196af20e296452ba333c85867b37fe7` |
| 3368 | `hnizdo-jezura-4-smutne.png` | `384d3e0d13e348fb8967ab14c6897e67` |
| 3369 | `hnizdo-jezura-4-velke.png` | `1e4010099f7d421f96592c2b09dde8b8` |
| 3370 | `hnizdo-jezura-5.png` | `63efd87cb8e240ee8b647a907c37f806` |
| 3371 | `hnizdo-jezura-5-zavrene.png` | `9a0e424e70dc47878d149c1a8ee7c50d` |
| 3372 | `hnizdo-jezura-5-stastne.png` | `a790ddfb71d34251ae342f8bfe539e44` |
| 3373 | `hnizdo-jezura-5-smutne.png` | `b7a051b64acf4ce483e0f1ae31a51683` |
| 3374 | `hnizdo-jezura-5-velke.png` | `874d0754b1f04144adb64449873fd6aa` |
| 3375 | `vejce-prirodni-uzovka.png` | `bdce8fbc3f984d7c878cd697e04c2cd2` |
| 3376 | `vejce-prirodni-varan.png` | `c28ea3c14a7841c297d3c3d0354b332b` |
| 3377 | `vejce-bodlinkove.png` | `586a764f2b0544c68616e045469901f5` |

Zamítnuté verze (nejsou v repozitáři): `uzovka-5-v1` `933b640b65584d86911344fa48c0e0df`, `varan-5-v1` `b8fad39bfa3c4854a1443b9cf993659a`, `jezura-5-v1` `d6fedd173ea745a7829185642d6a1867`, `jezura-5-v2` `13de30046e834f68a009fd330f8da64c`, `varan-5-v2` `6f60d68f809a418782414a5da2aff399`, `varan-5-v4` `a466af72cbcc421c81fd8c3457992234`, `varan-5-v5` `65e04478018d43ddb3b67acb487d1969`, `uzovka-5-velke` `c9f4a67ddd79431c84f078f31503072d`, `varan-5-velke` `5e610247d3904af8b7490c22bbfcea4f`, `jezura-5-velke` `874d0754b1f04144adb64449873fd6aa`, `vejce-prirodni-varan` `c28ea3c14a7841c297d3c3d0354b332b`, `uzovka-4-v2` `68c810c99bd241bfafa684b65052eb56`, `uzovka-1-velke` `6d8a2988143a4708a66570d949dbbde6`, `uzovka-2-velke` `2e02984738ff4ec89314549891649fc4`, `uzovka-3-velke` `df11574210e64855b6559d2e297ad54d`, `uzovka-4-velke` `b33e2aed485c459b9b9cc8e8466cd924`, `varan-1-velke` `dcc125909c834a2e9a8d74db9cc7cc1d`, `varan-2-velke` `94f72e67d5b5468fbefb336be7eede90`, `varan-3-velke` `ef37a742d6b74334aa4118169f2c0153`, `varan-4-velke` `e301dd29eb4a46a5ae1dfe5d39c543c3`, `jezura-1-velke` `0349ba8289e046fea694fcaf3d8dcb7a`, `jezura-2-stastne-v1` `76ecf4f59ba044eb94a5292477b115f9`, `jezura-2-velke` `2480e038e19b4eb189d4f5913c2445eb`, `jezura-3-velke` `a4354336e6ca47d3b9ce65578d02b2b7`, `jezura-4-smutne-v1` `48dc48deb3ce46f7b8b1db5b1365bed1`, `jezura-4-velke` `1e4010099f7d421f96592c2b09dde8b8`.

### Prompty

#### Dospělí (`generate_image` s předlohami)

**Užovka, první verze.** Předlohy: `branding/sova-original.jpg`, `hnizdo-jesterka-5.png`, `hnizdo-naga-5.png` (styl).

```text
Cartoon sticker illustration in exactly the same art style as the attached reference images: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl mascot, the green lizard and the blue cobra ONLY as style references (line thickness, shading, big friendly eyes, cute cartoon proportions). Do NOT draw an owl, a lizard or a cobra: no hood, no widened neck, no crown, no jewels, no monocle, no robe, no accessories, no legs. Subject: a cute grown-up Aesculapian snake (Zamenis longissimus), a slender harmless European tree-climbing snake, drawn as a friendly game pet. Pose: the lower body lies in two neat relaxed coils on an invisible line at about 88 % of the image height, the slim front part of the body rises from the coils in an elegant S-curve, the head is held up and turned three-quarters to the right towards the viewer, the thin pointed tail tip peeks out on the left side of the coils, everything fully inside the frame. The neck is slim and the same width as the front body all the way to the head. Colors (natural): glossy olive-brown to bronze back with smooth scales and small scattered white flecks on the scale edges, pale butter-yellow belly with simple belly scales visible on the raised front, a small smooth narrow oval head with a rounded snout, a slightly lighter yellowish patch at the back of the jaw. Eyes: two big round dark brown eyes with a white shine, both looking at the viewer, clearly separated and fully visible, eyes wide open. Mouth closed with a small gentle smile line, calm content expression, no tongue, no fangs. No branch, no leaves, no ground, no props, no shadow. Square image, aspect ratio 1:1, 1024 × 1024 px.
```

**Užovka, konečná (úprava první verze).** Předlohy: první verze užovky, `hnizdo-naga-5.png` (styl).

```text
Edit the first attached image, the olive-brown snake. Keep the same snake, the same coils, the same raised S-curve, the same tail tip, the same olive-brown back with small white flecks, the same pale butter-yellow belly, the thick dark maroon outline, the thin cream-colored sticker border and the plain flat dark grey background #2d3034. Change ONLY the head and the shading: redraw the head a little bigger, rounder and cuter, turned three-quarters towards the viewer so that BOTH eyes are clearly visible, two big round friendly dark brown eyes with a white shine like the eyes of the blue snake in the second image, a short rounded snout with two tiny nostrils, a small gentle closed smile, a soft yellowish patch at the back of the jaw. Smooth simple flat cel shading in the same way as the second image: clean flat areas, no blurry airbrush gradients, no realistic head plates. The second image is ONLY a style reference for the eyes, the face proportions and the clean shading: do NOT copy its hood, crown, jewels or blue color. The neck stays slim, the same width as the body. No tongue, no fangs, no legs, no props, no shadow, no text, no watermark. The lowest coil rests at about 88 % of the image height. Square image, aspect ratio 1:1, 1024 × 1024 px.
```

**Varan, první verze.** Předlohy: `branding/sova-original.jpg`, `hnizdo-jesterka-5.png`, `hnizdo-chameleon-5.png` (styl).

```text
Cartoon sticker illustration in exactly the same art style as the attached reference images: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl mascot, the green lizard and the chameleon ONLY as style references (line thickness, shading, big friendly eyes, cute cartoon proportions). Do NOT draw an owl, a small green lizard or a chameleon: no monocle, no robe, no accessories, no crest, no spikes. Subject: a cute grown-up lace monitor (Varanus varius), a big Australian tree-climbing goanna, drawn as a friendly game pet. Pose: standing on its four strong legs on an invisible line at about 88 % of the image height, body turned three-quarters to the right so the side of the body is visible, a clearly long slender neck raised up and holding the head high, head facing the viewer slightly, the very long tail curves behind the body and up in a gentle arc on the left, fully inside the frame. Each foot has five toes with long curved dark claws made for climbing. Colors (natural): medium slate blue-grey body with a clear lace-like pattern of cream-yellow spots and dots arranged in cross bands over the back, sides, legs and neck, broad cream-yellow bands on the tail, bold dark slate and pale yellow stripes across the snout, chin and throat, pale creamy belly. A long narrow head with a rounded snout, small nostrils and a low brow ridge, a gentle face. Eyes: two big round dark brown eyes with a white shine, both looking at the viewer, clearly separated and fully visible, eyes wide open. Mouth closed with a small gentle smile line, calm content expression, no tongue. No branch, no leaves, no ground, no props, no shadow. Square image, aspect ratio 1:1, 1024 × 1024 px.
```

**Varan, konečná.** Předlohy: `hnizdo-jesterka-5.png` (hlava a styl), první verze varana (barvy).

```text
Draw a new cartoon sticker illustration in exactly the same art style as the attached images. Take the head angle and the face from the first image (the green lizard): the head is turned three-quarters to the viewer, so TWO big round dark brown eyes with white shine are clearly visible, the near eye and also the far eye at the right side of the face, a wide gentle closed smile, two small nostrils. Take the species, colors and pattern from the second image: an adult lace monitor (Varanus varius), slate blue-grey body with a lace-like pattern of cream-yellow spots and dots in cross bands, broad cream-yellow bands on the long tail, bold dark slate and pale yellow stripes across the snout, chin and throat, pale creamy belly. NOT green. Pose: standing on four strong legs on an invisible line at about 88 % of the image height, body turned three-quarters to the right, a long slender raised neck, a long narrow head with a rounded snout, a very long tail curving up in a gentle arc on the left, everything fully inside the frame. Exactly four legs: near hind leg, near front leg, far front leg, and the far hind leg partly hidden behind the belly but clearly drawn as a normal leg with a foot. Each foot has five toes with long curved dark claws. Thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object, plain solid flat dark grey background, color #2d3034, no gradient, no shadow, no floor, no frame. No tongue, no crest, no spikes, no props, no text, no logo, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px.
```

**Ježura, první verze.** Předlohy: `branding/sova-original.jpg`, `hnizdo-ptakopysk-5.png` (styl).

```text
Cartoon sticker illustration in exactly the same art style as the attached reference images: thick dark maroon outline, flat bold colors with simple cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 80 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no numbers, no logo, no watermark. Use the attached owl mascot and the attached platypus ONLY as style references (line thickness, shading, big friendly eyes, cute chubby cartoon proportions). Do NOT draw an owl or a platypus: no duck bill, no flat tail, no monocle, no robe, no accessories. Subject: a cute chubby grown-up short-beaked echidna (Tachyglossus aculeatus) from Australia, drawn as a friendly game pet. Pose: standing on its four short sturdy legs on an invisible line at about 88 % of the image height, round dome-shaped body turned three-quarters to the right so the side of the body is visible, the head low in front and turned slightly to the viewer, everything fully inside the frame. Anatomy: a clearly long, thin, straight tube-like dark grey snout like a pencil, about as long as the head, with a tiny mouth and two small nostrils at its tip; no visible ears; short strong legs with big dark digging claws, the claws of the hind feet point backwards; the back and sides are covered with many neat, thick, smooth spines leaning backwards, cream-yellow spines with dark brown tips, growing out of warm dark brown fur; the face, legs and belly have short warm brown fur, a little lighter around the eyes. Eyes: two round dark brown eyes with a white shine, friendly and fairly big for a cartoon, both looking at the viewer, clearly separated and fully visible at the base of the snout, eyes wide open. A small gentle smile line at the base of the snout, calm content expression, no tongue. No ants, no branch, no leaves, no ground, no props, no shadow. Square image, aspect ratio 1:1, 1024 × 1024 px.
```

**Ježura, úprava (bez uší, delší rypáček).** Předlohy: první verze ježury.

```text
Edit the attached image of a cartoon short-beaked echidna. Keep the same animal, pose, size, body, fur colors, cream spines with dark tips, legs, eyes, smile, thick dark maroon outline, thin cream-colored sticker border and the plain flat dark grey background #2d3034. Change ONLY three things. First, remove both ears completely: an echidna has no visible ears, the brown fur of the head continues smoothly into the spines, the forehead is simply round. Second, redraw the snout: a longer and much thinner straight tube like a pencil, evenly narrow from the face to the tip, dark grey, rounded tiny tip with two tiny nostrils, not a duck bill, not wide, not flat, not a pig nose; it points forward to the lower right and stays fully inside the frame. Third, the claws of the hind foot point backwards to the left, the claws of the front feet point forward. No tongue, no ants, no props, no shadow, no text, no watermark. The feet rest at about 88 % of the image height. Square image, aspect ratio 1:1, 1024 × 1024 px.
```

**Ježura, konečná (tenký rypáček).** Předlohy: druhá verze ježury.

```text
Edit the attached image of a cartoon echidna. The snout is wrong: it is far too wide and looks like a duck bill. Replace it with the real snout of an echidna: a very slim, long, straight beak-like tube, like a knitting needle or a drinking straw, only about one third as thick as it is now, equally thin along its whole length, starting from a small soft cone of brown fur between the eyes and pointing forward to the lower right, dark grey, ending in a tiny rounded tip with two tiny dots as nostrils and a tiny mouth. The slim snout has the same thick dark maroon outline and the same thin cream-colored sticker border around it as the rest of the picture. Also remove the small dark ear bump at the right edge of the head behind the far eye, so the head outline is one smooth round curve from the spines to the cheek: echidnas have no visible ears. Keep everything else absolutely identical: the body, spines, fur colors, legs, claws, both eyes, the small smile on the cheek, the size and position in the frame and the plain flat dark grey background #2d3034. No text, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px.
```

#### Fáze 1 až 4 a vejce (batch)

Společný začátek všech promptů dávky (vejce mají místo výšky postavy 72 % výšky obrázku):

```text
Cartoon sticker illustration, cute mobile game style: thick dark maroon outline, flat bold colors with simple clean cel shading, a thin cream-colored sticker border around the whole object. Single centered subject filling about 70 % of the frame with even empty space around it. Plain solid flat dark grey background, color #2d3034, no gradient, no shadow on the background, no floor, no frame. No text, no letters, no logo, no watermark.
```

**Užovka, fáze 1**

```text
Subject: a tiny newborn baby Aesculapian snake (Zamenis longissimus), a harmless European snake, growth stage 1 of 5, drawn as an adorable game pet. A very big round head with a short rounded snout on a short chubby little body, the body lies in one single small round coil on an invisible line at about 88 % of the image height, the front part is raised only a little, a short pointed tail tip peeks out on the left. The head is turned three-quarters to the right towards the viewer. The neck is as wide as the body, no cobra hood. Colors: light olive-brown body with rows of small dark brown spots, a bright yellow crescent-shaped patch right behind the head with a thin dark edge, pale butter-yellow belly with simple belly scales on the raised front. Two very big round dark brown eyes with a white shine, both clearly visible, wide open, looking at the viewer. Mouth closed with a small gentle smile line. No tongue, no fangs, no legs, no crown, no hood, no props, no egg, no ground. Square image, 1:1.
```

**Užovka, fáze 2**

```text
Subject: a cute baby Aesculapian snake (Zamenis longissimus), a harmless European snake, growth stage 2 of 5, drawn as an adorable game pet. A big round head with a short rounded snout, a chubby body lying in two soft coils on an invisible line at about 88 % of the image height, the front part raised in a small gentle S-curve, the pointed tail tip peeks out on the left. The head is turned three-quarters to the right towards the viewer. The neck is as wide as the body, no cobra hood. Colors: light olive-brown body with rows of small dark brown spots along the back, a bright yellow crescent-shaped patch behind the head, pale butter-yellow belly with simple belly scales on the raised front. Two big round dark brown eyes with a white shine, both clearly visible, wide open, looking at the viewer. Mouth closed with a small gentle smile line. No tongue, no fangs, no legs, no crown, no hood, no props, no ground. Square image, 1:1.
```

**Užovka, fáze 3**

```text
Subject: a cute young Aesculapian snake (Zamenis longissimus), a harmless European snake, growth stage 3 of 5, a playful child, drawn as a friendly game pet. A fairly big rounded oval head with a rounded snout, a slimmer longer body lying in two relaxed coils on an invisible line at about 88 % of the image height, the front part raised in an S-curve about half as high as the image, the thin pointed tail tip peeks out on the left. The head is turned three-quarters to the right towards the viewer. The neck is slim, the same width as the body, no cobra hood. Colors: olive-brown body, the dark brown spots along the back are small and already fading, a soft yellow patch behind the head, a few tiny white flecks on the back, pale butter-yellow belly with simple belly scales on the raised front. Two big round dark brown eyes with a white shine, both clearly visible, wide open, looking at the viewer. Mouth closed with a small gentle smile line. No tongue, no fangs, no legs, no crown, no hood, no props, no ground. Square image, 1:1.
```

**Užovka, fáze 4**

```text
Subject: a cute teenage Aesculapian snake (Zamenis longissimus), a slender harmless European tree-climbing snake, growth stage 4 of 5, almost grown up, drawn as a friendly game pet. A smooth oval head with a rounded snout, a slim body lying in two neat relaxed coils on an invisible line at about 88 % of the image height, the front part rises in an elegant S-curve, the thin pointed tail tip peeks out on the left side of the coils. The head is turned three-quarters to the right towards the viewer. The neck is slim, the same width as the body all the way to the head, no cobra hood. Colors: glossy olive-brown back with small scattered white flecks, no dark spots any more, a small pale yellowish patch at the back of the jaw, pale butter-yellow belly with simple belly scales on the raised front. Two big round dark brown eyes with a white shine, both clearly visible, wide open, looking at the viewer. Mouth closed with a small gentle smile line. No tongue, no fangs, no legs, no crown, no hood, no props, no ground. Square image, 1:1.
```

**Varan, fáze 1**

```text
Subject: a tiny newborn baby lace monitor (Varanus varius), an Australian goanna lizard, growth stage 1 of 5, drawn as an adorable chubby game pet. A very big round head with a short rounded snout, a short chubby body, four short stubby legs with tiny claws, a short thick tail curling up on the left. It stands on its four legs on an invisible line at about 88 % of the image height, the body turned three-quarters to the right, the head turned towards the viewer. Colors: slate blue-grey body with bold broad cream-yellow cross bands and a few round cream-yellow dots, cream-yellow bands on the tail, dark slate and pale yellow stripes on the snout and chin, pale creamy belly. Two very big round dark brown eyes with a white shine, both clearly visible, wide open, looking at the viewer. Mouth closed with a small gentle smile line, two tiny nostrils. Not green. No tongue, no crest, no spikes, no props, no egg, no ground. Square image, 1:1.
```

**Varan, fáze 2**

```text
Subject: a cute baby lace monitor (Varanus varius), an Australian tree-climbing goanna lizard, growth stage 2 of 5, drawn as an adorable game pet. A big rounded head with a short rounded snout, a chubby body, a short neck, four sturdy little legs with small dark claws, a medium long tail curving up in a gentle arc on the left. It stands on its four legs on an invisible line at about 88 % of the image height, the body turned three-quarters to the right, the head turned towards the viewer. Colors: slate blue-grey body with bold cream-yellow cross bands and rows of round cream-yellow dots, broad cream-yellow bands on the tail, dark slate and pale yellow stripes on the snout, chin and throat, pale creamy belly. Two big round dark brown eyes with a white shine, both clearly visible, wide open, looking at the viewer. Mouth closed with a small gentle smile line, two tiny nostrils. Not green. No tongue, no crest, no spikes, no props, no ground. Square image, 1:1.
```

**Varan, fáze 3**

```text
Subject: a cute young lace monitor (Varanus varius), an Australian tree-climbing goanna lizard, growth stage 3 of 5, a playful child, drawn as a friendly game pet. A fairly big head with a rounded snout, a slimmer body, a medium long raised neck, four strong legs with five toes and curved dark claws on each foot, a long tail curving up in a gentle arc on the left. It stands on its legs on an invisible line at about 88 % of the image height, the body turned three-quarters to the right, the head turned towards the viewer. Colors: slate blue-grey body with a lace-like pattern of cream-yellow spots and dots arranged in clear cross bands over the back, sides, legs and neck, broad cream-yellow bands on the tail, bold dark slate and pale yellow stripes across the snout, chin and throat, pale creamy belly. Two big round dark brown eyes with a white shine, both clearly visible, wide open, looking at the viewer. Mouth closed with a small gentle smile line, two small nostrils. Not green. No tongue, no crest, no spikes, no props, no ground. Square image, 1:1.
```

**Varan, fáze 4**

```text
Subject: a cute teenage lace monitor (Varanus varius), an Australian tree-climbing goanna lizard, growth stage 4 of 5, almost grown up, drawn as a friendly game pet. A longer narrow head with a rounded snout, a slim body, a long slender raised neck, four strong legs with five toes and long curved dark claws on each foot, a very long tail curving up in a gentle arc on the left. It stands on its legs on an invisible line at about 88 % of the image height, the body turned three-quarters to the right, the head turned slightly towards the viewer. Colors: slate blue-grey body with a fine lace-like pattern of cream-yellow spots and dots arranged in cross bands over the back, sides, legs and neck, broad cream-yellow bands on the tail, bold dark slate and pale yellow stripes across the snout, chin and throat, pale creamy belly. Two big round dark brown eyes with a white shine, both clearly visible, wide open, looking at the viewer. Mouth closed with a small gentle smile line, two small nostrils. Not green. No tongue, no crest, no spikes, no props, no ground. Square image, 1:1.
```

**Ježura, fáze 1**

```text
Subject: a tiny newborn baby echidna called a puggle (short-beaked echidna, Tachyglossus aculeatus), growth stage 1 of 5, drawn as an adorable chubby game pet. A round, soft, completely hairless body with warm pinkish-beige skin and a few cute skin folds, no spines at all, no fur, a big round head, a very short thin tube-shaped grey-pink snout with a tiny rounded tip and two tiny nostrils, no ears, four short stubby legs with tiny soft claws. It sits on its belly and four legs on an invisible line at about 88 % of the image height, the body turned three-quarters to the right, the head turned towards the viewer. Two big round dark brown eyes with a white shine at the base of the snout, both clearly visible, wide open, looking at the viewer. A small gentle smile line on the cheek at the base of the snout. Not a pig, not a mole, not a duck bill. No ears, no tail, no tongue, no ants, no props, no egg, no ground. Square image, 1:1.
```

**Ježura, fáze 2**

```text
Subject: a cute baby echidna (short-beaked echidna, Tachyglossus aculeatus), growth stage 2 of 5, drawn as an adorable chubby game pet. A round body covered with short soft light brown fuzzy fur, on the back only a few rows of very short, tiny, blunt cream-colored spines with brown tips just starting to grow, a big round head, a short very thin straight tube-shaped dark grey snout like a pencil stub with a tiny rounded tip and two tiny nostrils, no ears, four short legs with small dark claws. It stands on its four legs on an invisible line at about 88 % of the image height, the body turned three-quarters to the right, the head low in front and turned towards the viewer. Two big round dark brown eyes with a white shine at the base of the snout, both clearly visible, wide open, looking at the viewer. A small gentle smile line on the cheek at the base of the snout. Not a pig, not a mole, not a duck bill, not a hedgehog. No ears, no tongue, no ants, no props, no ground. Square image, 1:1.
```

**Ježura, fáze 3**

```text
Subject: a cute young echidna (short-beaked echidna, Tachyglossus aculeatus), growth stage 3 of 5, a playful child, drawn as a friendly game pet. A round dome-shaped body, warm brown fur on the head, legs and belly, the back and sides covered with neat short cream-yellow spines with dark brown tips leaning backwards, a fairly big round head, a medium long, very thin, straight tube-shaped dark grey snout like a pencil with a tiny rounded tip and two tiny nostrils, no ears, four short sturdy legs with dark digging claws. It stands on its four legs on an invisible line at about 88 % of the image height, the body turned three-quarters to the right, the head low in front and turned towards the viewer. Two big round dark brown eyes with a white shine at the base of the snout, both clearly visible, wide open, looking at the viewer. A small gentle smile line on the cheek at the base of the snout. Not a duck bill, not a hedgehog. No ears, no tongue, no ants, no props, no ground. Square image, 1:1.
```

**Ježura, fáze 4**

```text
Subject: a cute teenage echidna (short-beaked echidna, Tachyglossus aculeatus), growth stage 4 of 5, almost grown up, drawn as a friendly game pet. A round dome-shaped body, warm brown fur on the head, legs and belly, the back and sides densely covered with neat, thick, smooth, medium long cream-yellow spines with dark brown tips leaning backwards, a round head, a long, very thin, straight tube-shaped dark grey snout like a pencil, about as long as the head, with a tiny rounded tip and two tiny nostrils, no ears, four short strong legs with big dark digging claws. It stands on its four legs on an invisible line at about 88 % of the image height, the body turned three-quarters to the right, the head low in front and turned towards the viewer. Two round dark brown eyes with a white shine at the base of the snout, both clearly visible, wide open, looking at the viewer. A small gentle smile line on the cheek at the base of the snout. Not a duck bill, not a hedgehog. No ears, no tongue, no ants, no props, no ground. Square image, 1:1.
```

**Přírodní vejce užovky stromové**

```text
Subject: the egg of an Aesculapian snake (Zamenis longissimus): a clearly elongated smooth oval reptile egg with both ends similarly rounded, with a soft leathery, parchment-like shell (not a hard bird shell), creamy white, matte, with very fine lengthwise wrinkles. This egg is rare in the game, so gently emphasize its most striking real feature: the elongated shape and the delicate parchment-like texture with fine lengthwise lines. Draw only the egg, true to the real egg of this species in color, markings, gloss and shape. The egg stands upright, slightly turned to the right, its bottom resting on an invisible line at about 88 % of the image height; whatever its real size, draw it large: its height is about 72 % of the image and its width follows the true proportions of this egg. The cream sticker border follows the egg outline all around, also at the bottom, with no flat base, no stand and no ground ellipse under the egg. The silhouette is one clean, smooth, rounded egg outline with nothing sticking out of it. No nest, no straw, no feathers, no snake, no cracks, no shadow, and nothing around the egg: no glow, no sparkles. Square image 1:1.
```

**Přírodní vejce varana krajkového**

```text
Subject: the egg of a lace monitor (Varanus varius), an Australian goanna: a large plump oval reptile egg with a thick leathery, parchment-like shell (not a hard bird shell), white to pale cream with a faint warm sandy tint, matte, with a very fine soft grain on the surface. This egg is rare in the game, so gently emphasize its most striking real feature: the thick soft leathery shell with a faint sandy tint from the termite mound where it was laid. Draw only the egg, true to the real egg of this species in color, markings, gloss and shape. The egg stands upright, slightly turned to the right, its bottom resting on an invisible line at about 88 % of the image height; whatever its real size, draw it large: its height is about 72 % of the image and its width follows the true proportions of this egg. The cream sticker border follows the egg outline all around, also at the bottom, with no flat base, no stand and no ground ellipse under the egg. The silhouette is one clean, smooth, rounded egg outline with nothing sticking out of it. No nest, no soil, no termites, no lizard, no cracks, no shadow, and nothing around the egg: no glow, no sparkles. Square image 1:1.
```

**Bodlinkové vejce (ježura)**

Od 22. 12. 2026 překreslené, nová podoba a prompt jsou v oddílu [105](105-krasna-super-vejce.md).

```text
Subject: the magical game egg of an echidna, inspired by its real soft leathery egg: a plump, almost round oval with a soft leathery matte shell in warm creamy beige, and a decorative pattern painted flat on the shell: neat rows of small, short, slanted quill shapes in cream-yellow with dark brown tips, like little brush strokes, arranged like scales over the lower two thirds and fading out towards the plain creamy top. The whole pattern lies completely inside the egg outline and is flat on the surface, nothing sticks out, no real spikes, no fur, no legs. The egg stands upright, slightly turned to the right, its bottom resting on an invisible line at about 88 % of the image height, its height is about 72 % of the image. The cream sticker border follows the egg outline all around, also at the bottom, with no flat base, no stand and no ground ellipse under the egg. The silhouette is one clean, smooth, rounded egg outline with nothing sticking out of it. No nest, no animal, no cracks, no shadow, nothing around the egg: no glow, no sparkles. Square image 1:1.
```

**Ježura, fáze 1, oprava rypáčku** (`generate_image` s výsledkem z dávky)

```text
Edit the attached image of a newborn baby echidna (puggle). Keep the same animal, pose, body, skin folds, legs, size, position, eyes, smile, colors, outline, cream sticker border and plain dark grey background #2d3034, and change ONLY the snout: it is a short, slim, straight, smooth tube of one even soft grey-brown color, about half as thick as now, starting between the eyes with a narrow base and ending in a small rounded tip of the same grey-brown color with two tiny dark nostrils on top. No pink tip, no flat round pig nose disc, no duck bill. Do not move, resize, crop or redraw anything else. No text, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image.
```

#### Výrazy (`generate_image` s tělem jako předlohou)

Zástupné prompty, u ostatních fází a druhů se mění jen jméno zvířete, barva víček a slova o jeho částech:

**Zavřené oči**

```text
Edit the attached image of a cartoon snake. Keep absolutely everything identical – the same snake, pose, size, position, scales, colors, smile, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes peacefully closed, the near eye and also the small far eye at the right edge of the head, each drawn as one gentle downward-curved dark maroon line, the eyelids in exactly the olive-brown color of the surrounding skin, no white, no disc, no ring, a relaxed sleepy face. Do not move, resize, crop or redraw anything else. No text, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image.
```

**Šťastné**

```text
Edit the attached image of a cartoon snake. Keep absolutely everything identical – the same snake, pose, size, position, scales, colors, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes happily squeezed shut as upward-curved arcs like ^ ^ in the same thin dark maroon line, the near eye and also the small far eye at the right edge of the head, the skin around them in exactly the olive-brown color of the head, no white, no disc, a joyful smiling face with the same closed smile. Do not move, resize, crop or redraw anything else. No text, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image.
```

**Smutné**

```text
Edit the attached image of a cartoon snake. Keep absolutely everything identical – the same snake, pose, size, position, scales, colors, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes and the mouth line: both eyes open but sad: olive-brown upper eyelids drooping halfway down towards the outer corners, the dark brown pupils looking slightly down, a small white shine in the eyes, and the closed mouth line gently curved down at its corner, a sad face, no tears. The far eye at the right edge of the head is sad too. Do not move, resize, crop or redraw anything else, and keep the eye color of the attached image. No text, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image.
```

**Velké**

```text
Edit the attached image of a cartoon snake. Keep absolutely everything identical – the same snake, pose, size, position, scales, colors, smile, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes: both eyes opened extra wide and round, a little bigger than now, with large dark pupils and two big white sparkle highlights in each eye, an eager hopeful look. The eyes stay in the same place. Do not move, resize, crop or redraw anything else, and keep the brown eye color of the attached image. No text, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image.
```

**Zavřené oko u tvora z profilu (užovka 4, varan 3 až 5)**

```text
Edit the attached image of a cartoon snake seen from the side. Keep absolutely everything identical – the same snake, pose, size, position, scales, colors, smile, outline, sticker border and plain dark grey background – and change ONLY the single visible eye: the eye is peacefully closed, drawn as one gentle downward-curved dark maroon line, the eyelid in exactly the olive-brown color of the surrounding skin, no white, no disc, no ring, a relaxed sleepy face. Do not draw any second eye. Do not move, resize, crop or redraw anything else. No text, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image.
```

**Smutné u ježury (úsměv na tváři)**

```text
Edit the attached image of a cartoon echidna. Keep absolutely everything identical – the same animal, pose, size, position, spines, fur, thin snout, colors, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the eyes and the small mouth line on the cheek: both eyes open but sad: brown upper eyelids drooping halfway down towards the outer corners, the dark brown pupils looking slightly down, a small white shine in the eyes, the small eyebrow lines raised in the middle, and the small mouth line on the cheek gently curved down instead of up, a sad face, no tears. Do not move, resize, crop or redraw anything else, and keep the eye color of the attached image. No text, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image.
```
