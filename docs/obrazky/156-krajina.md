## 156. Krajina z dálky a přiblížení na místa (31. 12. 2026, ukázka ke schválení)

Obrazy pro krajinu z dálky (plán ve `docs/sovicka/198-prostredi-dospelych.md`, oddíl 198.3). Zatím nejsou v aplikaci, čekají na schválení ukázkového videa. Vše z ElevenLabs, flow `7Wpo6YW0J72Po2aGrZtp`.

**Výběr:** z prvních tří návrhů uživatel vybral pohled od dubu (generace `2hUnAsK4sYjIvkDoZsaj`) a chtěl větší dálku. Z pěti nových variant je vybraná `3K6Gcb1ftqBrV970B2fw` (muse-image-2, 9:16, 61 kreditů, node `t11qXusaQgOf29jaKWvo`).

| Vrstva | Generace | Model | Kredity | K čemu je |
| --- | --- | --- | --- | --- |
| krajina bez dubu, s řekou do moře | `jP1w6XpztrBYElEalopH` | nano-banana-3, 4K | 859 | hlavní obraz |
| krajina bez dubu (mezikrok) | `Z2tyCUrFHuQx8quihoR0` | nano-banana-3, 4K | 859 | předloha pro řeku |
| krajina s dubem, ostrá | `MLF5VzpR0Ry2dxOck5po` | nano-banana-3, 4K | 859 | barvy dubu |
| dub na purpurovém pozadí | `a5gKaDPlVdJ4y3HQy4Bl` | nano-banana-3, 4K | 859 | průhlednost dubu |
| brána lesa | `aVw5YX0WrBMoako2QUWc` | muse-image-2 | 61 | podrobný výřez lesa |
| kmeny brány zblízka | `bXv0oUcK4Tiwp4QtB6ae` | muse-image-2 | 61 | poslední část průletu |
| vnitřek lesa | `XVQLbrwyXecGFNml4FhK` (vybraný ze čtyř) | muse-image-2 | 4× 61 | pěšina mezi branou a Sovím lesem |
| vnitřek lesa, ostrý | `fa3zH2ysv18N7f0gmEkx` | nano-banana-3, 4K | 859 | použitá verze |
| konec pěšiny, průchod purpurově | `RpLuL9Ovky5997v5927S` (použitý), `tfk6n9o68yOeLH7EahNw` | nano-banana-3, 4K | 2× 859 | okolí Sovího lesa |
| rybník s vrbou | `pxIh2rNM4VR3i1l75Uk5` | nano-banana-3, 4K | 859 | podrobný výřez rybníka |

**Jak vznikl podrobný výřez:** kus hotového obrazu se ve flow vyřízne uzlem `eleven_image_transform` (zdarma) a model dostane pokyn „Change: only the sharpness and the amount of fine painted detail. Keep: the framing, the position and outline exactly the same.“ Výsledek sedí na původní obraz bod po bodu, takže se při přiblížení jen zostří. Barvy velkých ploch se pak srovnají podle krajiny. Nano-banana udělá z velmi zvětšeného výřezu kostičky (stalo se u kmenů zblízka, `Rznxr2ntImUAcBowWeAu`, nepoužito), muse-image-2 detail opravdu domaluje.

**Kamera:** každá vrstva má hloubku, měřítko je převrácená hodnota vzdálenosti kamery, vzdálenost klesá podle plynulé křivky (rozjezd i dojezd). Dub leží blíž než krajina a odjede první, Soví les leží dál. Zkušební skládání je v `scripts/krajina-pokus/` (`vrstvy.py`, `dub.py`, `index.html`, `nahraj.js`).

**Soví les:** nemaloval se znovu. Dnešní `sovi-les-*` leží jako vzdálenější rovina za průhledem mezi dvěma kmeny brány, kamera proletí průhledem a zastaví přesně na dnešní scéně.

**Třetí ukázka:** mezi bránou a Sovím lesem je ještě vnitřek lesa (`nitro.py`). Soví les je hlouběji a zakrývá ho mlha, která se rozplývá až při vjezdu do brány. Tvorové tak zvenku nepůsobí jako obři.

**Čtvrtá ukázka:** mlha ze třetí ukázky se rozplynula za necelou vteřinu, takže les pořád působil, že se zjevil. Teď stojí dva stromy Sovího lesa od prvního snímku na konci pěšiny (`most.py`, maska podle jejich obrysu) a jen se k nim letí. Opar slábne rovnoměrně po celý let. Rychlost kamery se řídí nejbližším předmětem, aby brána neproletěla skokem.

**Bez krémového okraje:** ukázky 1 až 4 kreslily tvory bez masky, proto měli světlý lem. Do scén se vždy bere maska `-scena.webp`. Zbytky lemu v maskách modřinky (fáze 2–5) a parukářky (fáze 3–5) čistí `scripts/hnizdo-lem.py`, pouští se po `hnizdo-art.py`.

### Hory s vodopádem a spojovací obrazy lípy (31. 12. 2026)
- **Hory:** výřez krajiny (zleva 53 %, zprava 21 %, shora 0, zdola 74 %, uzel `NvX3X7osLFoTwzk11H9b`, zdarma) → `muse-image-2`, 4 × 61 kr., uzel `KxekCKltGfYKPAq3qOoo`, generace `hsdy3H395qos51qgg7wp`, `Q6f2rMgHh301EYSRjnNV`, `UC3T5fDWgPqjHHQL4roD`, `jqUgEuvu2hinmTp1LpfH`. Všechny drží tvar krajiny.
- **Lípa s okolím:** dnešní `lipa-den` uprostřed prázdného plátna (x a y 28 %, šířka 44 %, uzel `7W6z7dE75VDY9Xmn0B7d`) → `gemini-nano-banana-3` 4K, 2 × 859 kr., uzel `sh0di1CUYmzizflQXfdn`, `qdwR77mE9s7xAdr8EjuI` (použitá) a `80SORsgSi5yeKuVvabju`. Původní obrázek zůstal na místě s přesností na pixel (shoda 0,98).
- **Lípa v krajině:** výřez krajiny (zleva 39 %, zprava 33 %, shora 46 %, zdola 26 %, uzel `DOsbm6NE7FN2xcUAfaMr`), do něj lípa s okolím (x 29 %, y 34 %, šířka 42 %, uzel `8DS0MnJXtrqgayUbB0q4`) → `gemini-nano-banana-3` 4K, 2 × 859 kr., uzel `wEW7qkvWoL4unLC3BR1v`, `ToDZqSdIN5A9v6NeAUxh` (použitá), `ddTiLKkkBFOR5v1nm4B5` (zůstal viditelný obdélník).
- **Prostřední stupeň:** výřez lípy z krajiny a do něj zpět dnešní `lipa-den` (uzel `DqegZhbDifUneHCFvAOa`) → `gemini-nano-banana-3` 4K, 2 × 859 kr. Upravit jen okraje vloženého obrázku a výsledek pak místně vložit zpět do krajiny, ať jsou všechny stupně totožné.
- Druhý obrázek se do uzlu `eleven_image_transform` vkládá přes `assets: {"lipa": {"type": "image", "reference": {"generation_id": "<id>"}}}` (nebo `content_asset_id`).
- Prostřední stupeň vyšel: uzel `ajkXulKBi1KZju9zNKjD`, generace `h8lW2hGRFeyMRYuyA72e` (použitá) a `UyqIScT1cQ0MW9d53bml`. Zdroje: `branding/krajina/lipa-v-krajine.webp`, `lipa-okoli.webp`, `hory.webp`.
- Skládání `scripts/krajina-pokus/lipa.py` a `lipa.html`: krajina, lípa v krajině, lípa s okolím a dnešní hnízdo leží na sobě ve stejném místě. Kamera jen couvá (5 s ven, 3 s zpět), prosluněný háj za kmenem během couvání plynule pohasne, jinak by strom zdálky svítil.

### Lety ze šesti hnízd (31. 12. 2026)
Model `gemini-nano-banana-3` 4K (859 kr.), kde není uvedeno jinak. Zdroje `branding/krajina/lety/`, skládání `scripts/krajina-pokus/lety/` (`vrstvy.py` srovná barvy okrajů a udělá měkké masky, `let.html` kreslí let na plátno, `nahraj.js` ukládá snímky).

Postup: (1) dnešní obrázek hnízda uprostřed plátna, domalovat okolí, (2) okolí vložit do výřezu krajiny ve skutečné velikosti a nechat zmizet obdélník, (3) z výsledku výřez kolem hnízda, do něj zpět dnešní obrázek a znovu zahladit. Každý krok sedí na předchozí bod po bodu. Pokyn: „only make the rectangle disappear, sharpen the soft blurred surroundings, keep everything within the rectangle EXACTLY as it is, in the same place and size“.

| hnízdo | okolí (1) | v krajině (2) | zblízka (3) |
| --- | --- | --- | --- |
| louka | `JO7Hh6gtVvJHx23ZVenB` | `zmljNYY3tndU6UuaVEwi` | `rXTRCCGODOq5GVUKBsCC` |
| pravěk | `h08C0mwGx5sMXhLYyoiY` | `y3uwUmWVMFoUcvj8pyxO` | `Lo4yoeUPxkxaQcXZVNkY` |
| sluj | `GH8oYvHJpEKmSoSRcoyZ` | `ni0Z8c3mc3Q7MF0Phw1S` | `WKHRMq1WlPkXEP1HipCW` |
| štít | `Om3Ryc6SO6uToHBc1owB` | `oVWNybch2td4eFOXNzM0` | `e3EqxHBzJ9r0ia11Olp8` |
| Nebesa | `bcGvR9WMWY7rL3AxH1sU` (první verze `ZvMs6fBkP15pvLop8WCY` měla stuhy ve vzduchu) | `REdOMrluL6aIHEExCsZ7` | `cwVRkb42SEZzfTANxFi8` |

**Krmítko** má o stupeň víc, protože je ve skutečnosti malé: svah jen se smrky `2tLK2HLfTw09KzpPN1Zg` → celý smrk s maličkým krmítkem `YERhyo1Eyw4zzYywyYcW` → krmítko ve větvích `LHSbNfKlZ7DeiKq5htIr`, zostřené `muse-image-2` (61 kr.) `ufVfMz82hDAGPoi30pzd` (použité, druhá verze `KvZnW6nceCP1Eg1dx6ky`). Nepoužité: `91hyM986q5aRIj6erAJ8`, `0qe4KV8Xgz5NWQ5ZrOFl` (krmítko velké jako chata), `JF7Cn5xnwEdh9QI2TaPR` (jiné větve). `muse-image-2` bere předlohu nejvýš 4096 px vysokou, větší se nejdřív zmenší uzlem.

**Nové obrázky Nebeské terasy** (stuhy uvázané na sloupu, 2K, 458 kr. za kus): den `pmHUyptSdzdDo4OTAPV4` (druhý návrh `TnFzoXWlBeYTOmEPoadG`), soumrak `7w1VCq2ELBMyaefGeHh6`, noc `KYXrVadq9tirBZ7LYFUj`.

### Pět míst pro dospělé (31. 12. 2026)
Výřez krajiny (uzel `eleven_image_transform`, zdarma) → `gemini-nano-banana-3` 4K, 859 kr. za kus. Pokyn: překreslit ostřeji a nechat každý obrys na svém místě, přidat jen body, kam si tvorové sednou. Výsledek sedí na krajinu (shoda 0,97 až 0,98). Zdroje `branding/krajina/mista/`, zkušební usazení tvorů `scripts/krajina-pokus/tvori.py`.

| místo | výřez v krajině (zleva, shora, šířka) | uzel výřezu | generace | přidáno |
| --- | --- | --- | --- | --- |
| Hory v oblacích | z obrazu hor `hsdy3H395qos51qgg7wp` 30 %, 13 %, 60 % | `oakkjIT6qdTgPf6MP0fq` | `yqYLvJuOKedb18nlawFP` | kry a sníh u jezera, skalní římsy |
| Louka a rybník | z obrazu rybníka `pxIh2rNM4VR3i1l75Uk5` 22 %, 26 %, 60 % | `SkbHTD5Z94COUP27tz4G` | `Qi8v2w513AvvJKxPrMJN` | holé větve vrby, plochý kámen |
| Pobřeží | 47 %, 70 %, 28 % | `B9XKyxCc1LGdN6WSIBUr` | `X6r0MZjblJSBV0BoQpXJ` | ploché římsy na skalách, mořská tráva |
| Savana a poušť | 2 %, 16 %, 28 % | `OMdHFqb0shF3kKF7weie` | `3MdCEGKbb7OofFQpifza` | holá větev akácie, ploché kameny |
| Prales pod vodopádem | 55 %, 14 %, 24 % | `NsZEZodYqzKBp7OC1IN7` | `zNNb9FOpQqEzyL18xzTR` | tropické stromy, mýtina, dvě větve, balvan, velké listy |

Prales má navíc podobu z dálky bez velkých větví a listů, aby v krajině nepůsobily jako obří.

### Noc a soumrak (31. 12. 2026)
Vstup je denní obraz, `gemini-nano-banana-3` 4K, 859 kr. za kus. Pokyn: „Relight this exact landscape as a clear moonlit night / warm dusk just after sunset. Change ONLY the light and colors. Everything must stay EXACTLY in the same place with the same shape and size. No moon/sun disc, no lights, no buildings, no animals, no people, no text.“ Shoda obrysů s dnem 0,94 až 0,996.

| obraz | noc | soumrak |
| --- | --- | --- |
| Krajina | `ZXmebfVDChsF405aqqT2` | `RxuIs8QvxehtHZglSLfQ` |
| Hory v oblacích | `9dDSAr935PgfaZuNleHt` (první `qeMoM6qQOLXX3QM8VwhU` byla vadná, chyběl štít) | `IMmlMVN2FxQLvB1HdkLh` |
| Louka a rybník | `04H9NBrS4TSsAlIaBkKi` | `IncmYZ0ioLFPliBiTjza` |
| Pobřeží | `NiQ6MF5qpD8mEOwFxAK3` | `D5uW2lEwFG00moeQDJNW` |
| Savana a poušť | `krFLCwA6MF3TsP99TjrJ` | `R1ENcbOIpMteBnZE3lCn` |
| Prales pod vodopádem | `Tc1QFK6vEOLf9klFT0hx` | `s6GcqNLg63JyALGReLgj` |

Prales z dálky (bez velkých větví a listů): `pdWWqgSGQFSDzQd0r1VN`, 859 kr., noc a soumrak se z něj dopočítají podle pralesa.

### Opravy podle připomínek uživatele (31. 12. 2026)
Rozmazaný okraj krajiny, jiné světlo kolem hnízd a obloha u berušky. Vše `gemini-nano-banana-3` 4K, 859 kr. za kus, vstup je vždy obraz s vloženým menším obrazem na daném místě a pokyn „obdélník zmizí, okolí i střed zůstanou přesně na místě, stejné světlo“.

| obraz | generace | poznámka |
| --- | --- | --- |
| Panorama krajiny (krajina na 20 %, 20 %, šířka 60 %) | `Cx9ReZeHs1QD5S14Gy0f` | den, shoda středu 0,998 |
| Panorama za soumraku a v noci | `KLIcZXsm7yNOi5MPyaKW`, `ay9vgya6ruVxTedrId5X` | přesvětlení dne |
| Okolí listu na louce za soumraku a v noci | `H2ohqJzF6q8D22WDvVOQ`, `HL3EGxqegx6XqM6T90Ao` | přesvětlení `JO7Hh6gtVvJHx23ZVenB`, z nich je i scéna louky bez oblohy |
| Svah z výšky (25 %, 30 %, šířka 50 % obrazu svahu) | `9SKSo9vjM7SksoS0DG6Q` | podklad dalšího řádku |
| Svah s loukou vcelku | `EIgWhxj2LyTViecVdUBv` | použitý |
| Louka zblízka bez kostkatých keřů | `Zfhenjf7yijdy4qGkSac` | použitý |
| Lípa v prosluněném háji | `NnonQOVCr16T4l6xH0An` | nahrazený |
| Krmítko v tmavých větvích | `dGjMKkaWkObFNXfks9DP` | nahrazený |
| Pravěká mýtina z výšky | `HfTWfyoLHqSpiygcgnUh` | použitý |
| Nepoužité pokusy o svah | `oOO6zJByG738DZ7qvpfH`, `AduXp1XYL5Lhv52vJZ6j` (`muse-image-2`, 61 kr.) | první louku přiblížil, druhý vymazal květy |

Celkem 12 obrazů po 859 kr. a jeden za 61 kr., asi 10 400 kr. Denní vrstvy a scénu louky z nich skládá `scripts/krajina-pokus/lety/opravy.py`. Jeden let se přegeneruje `JEN=louka python3 scripts/krajina-vrstvy.py hnizda`. Lípa se stmívá podle vlastní scény, okolí listu má vlastní soumrak a noc.

### Světlo krmítka a lípy (31. 12. 2026 odpoledne)
Uživatel: „U krmítka i u lípy je pořád divný přechod těch světel.“ Vše `gemini-nano-banana-3` 4K, 9:16, 859 kr. za obraz, ve stejném flow.

| Obraz | Generace | Předloha |
|---|---|---|
| Krmítko o pár kroků dál, stejný světlý zimní les | `2KA4b4XQoG7mT4AH0o4Y` | scéna krmítka uprostřed plátna |
| Celý smrk s krmítkem | `ypQU6bH3uh7yxoeBuzdL` | předchozí obraz uprostřed plátna |
| Zasněžený svah s tímto smrkem | `JlOP4FMCevNoM3jXZfjY` | svah s vloženým předchozím obrazem |
| Lípa ve světle krajiny | `NtiBEmPFXvSXXXatHBZE` | lípa v prosluněném háji |
| Okolí lípy pod sněhem | `33PUyywd9UFASAowzt0W` | lípa zblízka s vloženou zasněženou scénou |

Pokyn ve všech: prostřední malba zůstává přesně na místě, okolí pokračuje ve stejném světle, žádný viditelný rámeček. Navíc nepoužitá ikona přepravky `2wCwGky8cMpUQoSkNGYY` (`muse-image-2`, 61 kr.), hra už lepší měla. Celkem 4 356 kr. Zimní vrstvu udělá `python3 scripts/krajina-vrstvy.py zima`.

### Soubory pro aplikaci
`python3 scripts/krajina-vrstvy.py [krajina|mista|hnizda|les]` udělá ze zdrojů v `branding/krajina/` soubory `icons/hnizdo/krajina/` (WebP, 124 souborů, asi 25 MB, stahují se jen potřebné): krajina, místa s měkkým průhledným okrajem, vrstvy letů `let-<hnízdo>-<krok>` a vrstvy vjezdu do lesa `les-*`, vše pro den, soumrak a noc.
