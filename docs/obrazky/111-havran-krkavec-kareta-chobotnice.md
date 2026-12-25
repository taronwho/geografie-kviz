## 111. Hnízdo – 4 realističtí tvorové (havran polní, krkavec velký, kareta obrovská, chobotnice karibská) a jejich přírodní vejce přes Gemini (č. 4420–4540)

**Stav: vytvořeno, zapojeno (24. 12. 2026, schéma 108).** Čtyři noví realističtí tvorové s věrnými přírodními vajíčky (`vejce-prirodni-*`), 5 fázemi růstu, výrazy očí, roztaženými křídly (ptáci) a pohádkovým přebarvením (`paint: true`, včetně Měsíční):

- **Havran polní** (`havran`, *Corvus frugilegus*, `tier: 'bezne'`, `bird: true`, `wings: true`, dub) — *přírodní vejce* světle modrozelené s olivově hnědými tečkami (`g: 'C'`, `z: 'M'`).
- **Krkavec velký** (`krkavec`, *Corvus corax*, `tier: 'vzacne'`, `bird: true`, `wings: true`, dub) — *přírodní vejce* zelenavé s výraznými tmavohnědými skvrnami (`g: 'C'`, `z: 'L'`).
- **Kareta obrovská** (`kareta`, *Chelonia mydas*, `tier: 'vzacne'`, `reptile: true`, `wings: false`, `laguna`) — *přírodní vejce* dokonale kulaté matné pergamenově bílé jako pingpongový míček (`g: 'F'`, `z: 'L'`).
- **Chobotnice karibská** (`chobotnice`, *Octopus briareus*, `tier: 'vzacne'`, `bug: true`, `wings: false`, `laguna`) — *přírodní vejce* štíhlá průsvitná mléčně-perleťová kapsle (`g: 'G'`, `z: 'S'`).

*(Červenka obecná `cervenka` byla ve hře již dříve — oddíl 99.)*

### Model, dávky a cena

Vše generováno modelem **`gemini-3.1-flash-lite-image`** (1:1, 1K; Batch API ≈ 0,39 Kč/obrázek, jednotlivá oprava ≈ 0,80 Kč/obrázek):

- **Batch #1 (`batches/3ebpjr5zk37xj2p6281p2hx7wkz78zl24b47`, 8 obr., ≈ 3,12 Kč):** 4 dospělí (`hnizdo-*-5.png`) + 4 přírodní vejce (`vejce-prirodni-*.png`), 8/8 úspěšných.
- **Oprava tvarů vajec (2 obr., ≈ 1,60 Kč):** `vejce-prirodni-kareta.png` (dokonale kulaté) a `vejce-prirodni-chobotnice.png` (štíhlá symetrická průsvitná kapsle).
- **Batch #2 (`batches/nffdeu7uvczsdnmnn7dcclyavb7bioi50cbc`, 16 obr., ≈ 6,24 Kč):** fáze 1–4 všech 4 tvorů, 16/16 úspěšných.
- **Batch #2b (`batches/f5d47ga5tfxtzglgo6dtmxkct3a6l4ps4vqk`, 8 obr., ≈ 3,12 Kč):** přegenerování fází 3–4 všech 4 tvorů pro zřetelnější rozdíl růstu vůči dospělým, 8/8 úspěšných.
- **Batch #3 (`batches/q41i2wrbur5r2umasih81j465ox82o920u5n`, 88 obr., ≈ 34,32 Kč):** 80 výrazů očí (`zavrene`, `stastne`, `smutne`, `velke` pro F1–F5) + 8 snímků roztažených křídel (`havran` a `krkavec` F2–F5), 88/88 úspěšných.
- **Oprava křídel (1 obr., ≈ 0,80 Kč):** `hnizdo-krkavec-4-kridla.png` (roztažení křídel za tělem bez překrytí hlavy).
- **Celková cena:** **123 obrázků**, cca **49,20 Kč** (přibližně 2,14 USD při kurzu 23 Kč/USD).

### Zpracování, nátěry a přebarvení

- `scripts/hnizdo-art.py`: všechny 4 druhy v `SCENE_CREAM_FLOOD` a `HEAD_HOLE_FILL`; `havran`, `krkavec`, `kareta`, `chobotnice-4`, `chobotnice-5` v `WINK_MAIN_EYE`.
- `scripts/vejce-obrys.py`: zapsány obrysy všech 4 přírodních vajec do `nest-lihnuti-ui.js`.
- `scripts/vejce-nater.py`: vygenerovány masky nátěrů `vejce-prirodni-<druh>-skorapka` (a `-podklad` u havrana a krkavce) do `icons/hnizdo/` a obdélníky zapsány do `nest-nater.js`.
- `scripts/hnizdo-barvy.py`: pravidla všech čtyř druhů byla po kontrole přepsaná, platné znění je v oddílu Kontrola a opravy níž.

### Kontrola a opravy (24. 12. 2026)

Všechny fáze, výrazy, mrkání, křídla a barvy prošly kontaktními archy ve zvětšení 2× na světlém, zeleném a tmavém pozadí. Nic se negenerovalo znovu, cena oprav je 0 Kč.

**Chyby zdrojů a co se s nimi stalo**

- **Oči všech čtyř druhů** (`zavrene`, `stastne`, `velke` a z nich `-mrk`): generátor místo oka překreslil celou tvář. Havran a krkavec měli kolem víčka světlou skvrnu a u velkých očí hvězdy na peří mimo oko, kareta smazané šupiny a ve fázi 1 bílý obličej, chobotnice přidaná ústa a zobák, oči posunuté o kus vedle a při mrknutí ve fázi 2 oko napůl otevřené. Skládají se proto z vlastního těla (`SKLADEM` v `scripts/hnizdo-vyrazy.py`), mimo oko se nezmění ani bod. Smutné oči jsou dál z generátoru, ty seděly.
- **Křídla havrana 2 až 5 a krkavce 3 až 5**: na snímku bylo pod roztaženým křídlem vidět složené, ocas, nohy a hlava byly jinak než na těle. Zdroje v `branding/hnizdo/` mají teď ocas, břicho, hlavu a nohy z těla, druhy jsou ve `WING_FOLDS`, `WING_FINE` a nově ve `WING_SEATED` (zdroj sedí přesně, dorovnání podle obličeje by ho posunulo). Tím zmizela i chyba testu `hnizdo-havran-5-kridla`.
- **Masky scény havrana a krkavce 1 až 5** ukusovaly obrys na prstech, ocasu a zobáku, protože je skoro stejně šedý jako peří. Druhy jsou v `DARK_OUTLINE`.
- **Krémové mezery** mezi chapadly chobotnice 2 až 5, mezi nohama havrana 2 a mezi zobákem a křídlem havrana 2 až 4 a krkavce 3 jsou vyříznuté (`MEZERY` v `scripts/hnizdo-mezery.py`). Po každém novém běhu `hnizdo-art.py` nad těmito maskami se `hnizdo-mezery.py` pouští znovu.

**Barvy** (`scripts/hnizdo-barvy.py`, všechny vrstvy všech barev přegenerované)

- **Havran, krkavec** (`dark`): peří se barvilo jen ve fleku na hlavě a křídle, břicho, ocas a okolí oka zůstaly černé, u havrana prosvítaly modré ostrůvky a krkavci se barvil zobák. Nové pravidlo bere celé peří i s vnitřní kresbou, obrys drží `hem` a `band`, zobák, holá kůže a nohy jsou v `cut`, oči v `eyes` a `balls`, víčko drží barvu hlavy (`lids` s `'vlastni': True`).
- **Kareta** (`hue`): jeden krunýř měl dva až tři odstíny, hlava zůstala olivová a ve fázích 2 a 3 kolem barevného středu svítil rezavý prstenec. Rozsah odstínu je teď od 330 do 150 i s tmavě hnědými šupinami, krémové břicho je v `cut`. Skoro černé štíty mláďat zůstávají černé, proto je barva ve fázi 2 jemná.
- **Chobotnice** (`hue`): kolem rezavých skvrn zůstávaly šedozelené nepřebarvené plochy a tyrkysová hlava kolem očí. Skvrny se posouvají s kůží (`take`, `even`), přísavky a otvor nálevky zůstávají krémové.
- `scripts/hnizdo-ochrana.json`: elipsy očí mířily vedle oka, jsou znovu změřené podle skutečných očí, u karety a chobotnice jako mnohoúhelníky. Největší změna v chráněných místech těl: oči 8,7 %, obrys 12,1 %, zobák a nohy bez měřitelné změny.
- Měření vrstvy křídel (`--layers=vse`) hlásí u havrana 4 a 5 a krkavce 2, 4 a 5 obrys 27 až 36 %. Není to chyba obrázku: měří se podél kraje těla, který je na snímku křídel uvnitř postavy a barví se jako stín peří. Stejně vychází i straka 5 (32 %). Test měří jen tělo.

**Vejce** jsou v pořádku: souměrná, skořápky i masky sedí na bod přesně a nic nepřesahuje obrys. Soubory `skorapka-prirodni-*-spodni`, `-vicko` a `vejce-prirodni-*-skorapka` existují u všech čtyř druhů. Kareta a chobotnice nemají `-podklad` správně, vejce bez kresby ho nepotřebuje.

**Víčka havrana a krkavce (25. 12. 2026).** Hlášení hráče: „ti ptáci dva mají jenom namalované čárky jako zavřené oči“. Zavřené oko byla
světlá čára rovnou na peří. Teď má ve fázích 2 až 5 oblé víčko v odstínu peří, nahoře tmavý záhyb, dole linku řas a pod ní tenký světlý
kraj (klíč `vicko` v `scripts/hnizdo-vyrazy.py`), šťastné oko totéž pod obloukem. Barví se s peřím, pravidlo `lids` už oba druhy nemají.
Obrázky se negenerovaly, cena 0 Kč. Peří má nově kovový lesk (`sheen`, oddíl 83). Obecný návod je v `docs/NOVY-TVOR.md`.

**Co zůstalo:** fáze 2 a 3 a fáze 4 a 5 karety jsou skoro stejně velké (rozdíl do 5 bodů), poznají se hlavně podle barvy krunýře. Dospělé karetě v Měsíční má čára šťastného a smutného oka slabě hnědý kraj.

Výrazy určují i výřezy portrétů v Karetním duelu: po změně vrstvy `-zavrene` se pouští `python3 scripts/duel-portrety.py`.
