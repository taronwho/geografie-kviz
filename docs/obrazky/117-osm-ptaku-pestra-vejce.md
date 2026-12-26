## 117. Hnízdo – 8 vzácných ptáků s pestrými přírodními vejci (alkoun úzkozobý, drozd stěhovavý, cetie jižní, emu hnědý, tinama větší, sokol stěhovavý, kulík zlatý, vlhovec červenokřídlý) přes Gemini (č. 4846–4983)

**Stav: vygenerováno, převedeno, zkontrolováno a zapojeno (25. 12. 2026, schéma 119).** Osm nových vzácných ptáků proslulých přirozeně pestře zbarvenými vejci (podle přehledu *Naturally Vibrant Colored Bird Eggs*) s věrnými přírodními vajíčky (`vejce-prirodni-*`), pěti zřetelně odlišenými fázemi růstu, výrazy očí, roztaženými křídly (sedm létajících druhů; emu je nelétavý, `wings: false`) a pohádkovým přebarvením (`paint: true`, včetně Měsíční):

- **Alkoun úzkozobý** (`alkoun`, *Uria aalge*, `tier: 'vzacne'`, `bird: true`, `g: 'm'`, `wings: true`, host na `utes`) — *přírodní vejce* hruškovité (pyriformní) tyrkysové s tmavohnědými až černými klikyháky (`g: 'C'`, `z: 'XL'`).
- **Drozd stěhovavý** (`drozd`, *Turdus migratorius*, `tier: 'vzacne'`, `bird: true`, `g: 'm'`, `wings: true`, hnízdo na stromě) — *přírodní vejce* čistě nebesky tyrkysové bez jediné tečky (`g: 'C'`, `z: 'M'`).
- **Cetie jižní** (`cetie`, *Cettia cetti*, `tier: 'vzacne'`, `bird: true`, `g: 'f'`, `wings: true`, host v `jezirko`) — *přírodní vejce* sytě cihlově červené bez teček (`g: 'B'`, `z: 'S'`).
- **Emu hnědý** (`emu`, *Dromaius novaehollandiae*, `tier: 'vzacne'`, `bird: true`, `g: 'm'`, `wings: false`, host v `haj`) — *přírodní vejce* obří tmavě smaragdové se zrnitým povrchem (`g: 'C'`, `z: 'XL'`).
- **Tinama větší** (`tinama`, *Tinamus major*, `tier: 'vzacne'`, `bird: true`, `g: 'f'`, `wings: true`, host v `prales`) — *přírodní vejce* oválné porcelánově lesklé tyrkysové bez teček (`g: 'C'`, `z: 'L'`).
- **Sokol stěhovavý** (`sokol`, *Falco peregrinus*, `tier: 'vzacne'`, `bird: true`, `g: 'm'`, `wings: true`, host na `stit`) — *přírodní vejce* krémové hustě rezavě hnědě skvrnité (`g: 'B'`, `z: 'L'`).
- **Kulík zlatý** (`kulik`, *Pluvialis apricaria*, `tier: 'vzacne'`, `bird: true`, `g: 'm'`, `wings: true`, host na `horska`) — *přírodní vejce* hruškovité žlutookrové s velkými tmavohnědými skvrnami (`g: 'B'`, `z: 'L'`).
- **Vlhovec červenokřídlý** (`vlhovec`, *Agelaius phoeniceus*, `tier: 'vzacne'`, `bird: true`, `g: 'm'`, `wings: true`, host v `jezirko`) — *přírodní vejce* světle modrozelené s tmavými klikyháky u širšího konce (`g: 'C'`, `z: 'S'`).

### Model, dávky a cena

Všechny generované obrázky vznikly modelem **`gemini-3.1-flash-lite-image`** (Nano Banana 2 Lite, poměr 1:1, 1K; Batch API ≈ 0,39 Kč / 0,017 $ za obrázek, jednotlivé volání ≈ 0,80 Kč / 0,034 $ za obrázek při kurzu 23 Kč/$):

- **Batch #1 (`batches/rdlr6a3g22dpshfs82wfffx8auyjfqjw7tbw`, č. 4846–4861, 16 obr., ≈ 6,24 Kč):** 8 dospělých (`hnizdo-*-5.png`) + 8 přírodních vajec (`vejce-prirodni-*.png`), 16/16 úspěšných, schváleno uživatelem.
- **Batch #2 (`batches/3wp71t2d5g12uv37x9zmsabiwvvvom2lecba`, č. 4862–4893, 32 obr., ≈ 12,48 Kč):** fáze 1–4 všech 8 ptáků se zřetelným biologickým vývojem (pruhovaná kuřátka emu, bílé chmýří a hnědý mladý šat sokola, kropenaté mládě drozda, prostý šat kulíka, pruhovaný hnědý mladý vlhovec), 32/32 úspěšných.
- **Batch #3 (`batches/opq9mcikxsejm9ab0mvhnbaqdxjo46gadxkg`, č. 4894–4961, 68 obr., ≈ 26,52 Kč):** 40 smutných očí (`-smutne`, F1–F5 všech 8 druhů, 40/40 bez chyby) + 28 snímků roztažených křídel (7 létajících druhů × F2–F5).
- **Batch #3b (`batches/fgmgqa7g55z7ma781w9y9w8hqlc3uu6z6kzh`, č. 4962–4979, 18 obr., ≈ 7,02 Kč):** přegenerování 18 snímků roztažených křídel jen s vlastním tělem jako jedinou referencí (v Batch #3 přebíral model oranžovou hruď a ocas z přiložené stylové reference jiného druhu).
- **Jednotlivé opravy křídel (č. 4980–4983, 4 obr., ≈ 3,20 Kč):** `hnizdo-sokol-5-kridla.png`, `hnizdo-drozd-5-kridla.png`, `hnizdo-tinama-3-kridla.png`, `hnizdo-cetie-3-kridla.png` (čisté usazení těla, ocasu a hlavy bez prosvítání složeného křídla).
- **Procedurální výrazy očí (120 obr., 0 Kč):** `zavrene`, `stastne`, `velke` všech 40 těl (8 × 5 fází) složeny z vlastního těla předpisem `SKLADEM` v `scripts/hnizdo-vyrazy.py` a uloženy do `branding/hnizdo/` (úspora ≈ 46,80 Kč a 0 změněných bodů mimo oko).
- **Celková cena generování:** **138 obrázků**, přibližně **55,46 Kč** (~2,41 USD při kurzu 23 Kč/USD).

### Prompty

- **Společný styl ptáků (F5, č. 4846–4853):** čistá kreslená samolepka ve stylu stávajících ptáků Hnízda (silný tmavě vínový obrys `#3a1b20`, hladké cel-shading stínování, tenký krémový okraj `#fbf4e2`, jednolité tmavě šedé pozadí `#2d3034`, bez rekvizit, stínu a textu), klidný tříčtvrteční postoj z profilu doprava, křídla úhledně složená u těla, obě nohy na jedné vodorovné linii kolem 87 % výšky, jedno velké čitelné tmavé oko s bílým odleskem. Každý druh s biologicky přesným popisem opeření, zobáku, nohou i rozlišením oproti podobným druhům (alkoun bez bílé tváře papuchalka, drozd stěhovavý s tmavě břidlicovou hlavou a žlutým zobákem, cetie se vztyčeným vějířovitým ocasem, nelétavý emu s dlouhými tříprstými nohami a chundelatým šedohnědým peřím, tinama s velmi krátkým ocasem a modrošedýma nohama, sokol s černou „přilbou“, vousem a příčným vlnkováním na hrudi, kulík zlatý ve svatebním šatu se zlatě skvrnitým hřbetem a bílým pruhem lemujícím černou hruď, vlhovec leskle černý s červeno-žlutým ramenním znakem).
- **Společný styl přírodních vajec (č. 4854–4861):** realistické přírodní ptačí vejce ve stejném samolepkovém stylu (`#3a1b20`, `#fbf4e2`, `#2d3034`), oblá hladká silueta bez jakýchkoli přesahů a prasklin, 66–70 % výšky snímku. Jednotlivé druhy: alkoun a kulík hruškovité (pyriformní), drozd čistě nebesky tyrkysové, cetie čistě cihlově červené, emu velké tmavě smaragdové jemně zrnité, tinama porcelánově lesklé tyrkysové, sokol rezavě skvrnité, vlhovec světle modrozelené s tmavými klikyháky u širšího konce.
- **Fáze růstu 1–4 (č. 4862–4893):** reference vlastního dospělého F5 + jasný popis mláděcího šatu a velikostních proporcí každé fáze (F1 holátko/kuřátko ~46 %, F2 mládě ~60 %, F3 odrostlé mládě v mladistvém šatu ~74 %, F4 dospívající přepeřující ~86 % výšky; po vygenerování sjednoceno do zřetelných schodů 72 / 80 / 87 / 93 / 100 % výšky F5 na společné linii nohou).
- **Smutné oči (č. 4894–4933):** reference vlastního těla, úprava výhradně jediného oka (mírně sklopené horní víčko a drobná lesklá světle modrá slzička na dolním okraji oka, tělo, tvář, zobák i peří beze změny).
- **Roztažená křídla (č. 4934–4983):** v Batch #3b a 4 opravách výhradně reference vlastního těla (`hnizdo-<druh>-<fáze>.png`), úplné odstranění složeného křídla z boku a roztažení obou křídel (bližší nahoru doleva bez zakrytí hlavy/oka/ocasu, vzdálenější vykukující za hrudí doprava) se zachováním polohy hlavy, zobáku, hrudi, ocasu i nohou.

### Zpracování, nátěry a přebarvení

- `scripts/hnizdo-vyrazy.py`: přidáno všech 40 těl do `EYES` (`SKLADEM` pro `zavrene`, `stastne`, `velke`). U tmavých hlav (`alkoun-1..5`, `drozd-4..5`, `sokol-3..5`, `kulik-5`, `vlhovec-4..5`) plastické oblé víčko s klíčem `vicko`, u `kulik-4` přirozené světlé víčko navazující na bílý nadoční pruh (`kuze: (650, 250)`).
- `scripts/hnizdo-art.py`: všech 8 druhů v `SCENE_CREAM_FLOOD`, `WINK_MAIN_EYE` a `HEAD_HOLE_FILL`; 7 létajících druhů ve `WING_FOLDS` a `WING_FINE`; přesně usazená křídla `sokol-5`, `drozd-5`, `kulik-4`, `tinama-3`, `cetie-3` ve `WING_SEATED`; tmavé fáze s chladným obrysem v `DARK_OUTLINE`; `'vejce-prirodni-emu': 14` v `EGG_LINE` a doplněný fallback tmavého obrysu v `themed_shells()` pro zelená vejce bez vínového obrysu.
- `scripts/vejce-obrys.py` a `scripts/vejce-nater.py`: doplněny obrysy všech 8 vajec do `nest-lihnuti-ui.js` a podklady nátěru do `icons/hnizdo/` a `nest-nater.js`.
- `scripts/hnizdo-barvy.py`: `alkoun` a `vlhovec` s pravidlem `dark` + kovový lesk `sheen` (u vlhovce v `cut` chráněný červenožlutý ramenní znak, u alkouna bílá hruď); `drozd`, `cetie`, `emu`, `tinama`, `sokol`, `kulik` s pravidlem `BIRD`, vlastními elipsami `eyes` a chráněnými oblastmi zobáků a nohou `cut`.
- `scripts/hnizdo-ochrana.json`: doplněna chráněná místa očí, zobáků a nohou všech 8 ptáků (fáze 2–5).
- `scripts/duel-portrety.py`: přegenerován `duel-portrety.js` pro všech 97 druhů.

### Kontrola a opravy (25. 12. 2026)

Všechny fáze 1–5, výrazy, mrknutí, roztažená křídla, přírodní vejce, skořápky, nátěry i barevné varianty prošly kontrolou 2× kontaktních archů na světlém i tmavém pozadí, automatickými skripty i zobrazením přímo v aplikaci na 390 × 780 (dub, Mořský útes i Blahovičníkový háj, ve dne i v noci):

- **Jediný šumový pixel** na `cetie-4.png` (`y = 1023`) odstraněn při sjednocení růstových schodů F1–F4.
- **Roztažená křídla:** v Batch #3 přebíralo 18 z 28 snímků barvy cizí stylové reference → přegenerováno v Batch #3b bez cizí reference; zbylé 4 snímky s posunem měřítka nebo lemem (`sokol-5`, `drozd-5`, `tinama-3`, `cetie-3`) přegenerovány jednotlivě a zařazeny do `WING_SEATED`.
- **Skořápky vejce emu:** původní `themed_shells()` v `scripts/hnizdo-art.py` hledalo jen vínový obrys (`R - G > 20`), což u tmavě zeleného vejce emu vedlo k černým skořápkám → doplněn fallback tmavého obrysu + `EGG_LINE['vejce-prirodni-emu'] = 14`, skořápky jsou nyní čistě smaragdově zelené.
- **Výrazy v barvách:** původně 7 nálezů v `hnizdo-vyrazy.py --barvy` (`vlhovec-3`, `sokol-4`, `kulik-4`). Vyřešeno zvednutím `lmax` u mladého vlhovce (`2: 0.88, 3: 0.90`), vypnutím automatického `eye_ball` u sokola (`'eye': False` při zachování `eyes`) a sjednocením víčka `kulik-4` s bílým nadočním pruhem (`kuze: (650, 250)`). Výsledek `python3 scripts/hnizdo-vyrazy.py alkoun drozd cetie emu tinama sokol kulik vlhovec --barvy`: **880 výrazů, 240 obrázků a 40 masek scény, 0 nálezů**.
- **Ochrana barev:** zvednutím `lmin`/`rim` u `emu` (`0.27`, `(0.35, 0.43, 22)`) a `tinama` (`0.30`, `(0.36, 0.44, 22)`) a `kulik` (`4: 0.25, 5: 0.27`) prošel `python3 scripts/hnizdo-ochrana.py alkoun drozd cetie emu tinama sokol kulik vlhovec --vypis` se **0 chybami ze 124 měřených míst** (největší změna: obrys 7,4 % u drozda-5, oči 5,7 % u emu-4 a tinamy-4, zobák 1,1 % u kulíka-2, nohy 0,0 %).

### Co se nezkontrolovalo lokálně

- V pracovním VM není nainstalovaný lokální PostgreSQL ani Playwright: shoda `nest_admin_catalog()` v `supabase/schema.sql` i `supabase/aktualizace-118-na-119.sql` byla ověřena 1:1 proti `Nest.SPECIES_IDS` (97), `Nest.REAL_IDS` (70) a `Cards.STYLE_IDS` (215) skriptem v Node a spuštěním migrace přímo v Supabase; plné SQL a E2E Playwright testy ověřuje CI na GitHub Actions a vizuální zobrazení v aplikaci (390 × 780, den i noc, dub i speciální domovy) bylo ověřeno ve vestavěném prohlížeči.

### Kontrola po nasazení (26. 12. 2026)

Kontaktní archy ve zvětšení 2× (všechny fáze, výrazy, křídla, masky scény a barvy dospělých). Žádný obrázek se negeneroval znovu, 0 Kč:

- **Cetie 2:** výplň krémových mezer protekla mezerou v obrysu světlou hrudí, ve scéně měla v hrudi díru. Stejná výplň vyřízla podšívku
  vzdáleného křídla u alkouna 2 a 4 a sokola 2. Tyto snímky jsou v `SCENE_FLOOD_OFF` (`scripts/hnizdo-art.py`).
- **Mezery mezi nohama** alkouna 2–5, drozda 1 a sokola 1 a 2 a mezery mezi pery jsou v `MEZERY` (`scripts/hnizdo-mezery.py`).
- Křídla cetie ve fázích 2 a 3 jsou přebarvená znovu ve všech barvách.

**Křídla nakreslená znovu (č. 4984–4986, 3 obr., asi 0,10 $, 2,30 Kč):** `sokol-3-kridla`, `alkoun-2-kridla` a `alkoun-4-kridla`. Dřívější snímky
měly vedle roztaženého křídla i složené (sokol navíc rezavé jako poštolka) a u alkouna světlý proužek mezi hrudí a vzdáleným křídlem.
Nano Banana 2 Lite (`lite`), 1K, `generate_image` s vlastním tělem jako předlohou, všechny vyšly napoprvé. Prompt: vše kromě křídel beze změny,
složené křídlo z boku úplně pryč a bok domalovat stejným peřím, bližší křídlo zvednuté doleva za hřbet, menší vzdálené za hrudí vpravo pod
zobákem a přímo u obrysu hrudi bez světlé mezery, právě dvě křídla, obrys `#3a1b20`, krémový okraj `#fbf4e2`, pozadí `#2d3034`. U sokola navíc
čokoládově hnědá pera s tenkými světlými lemy, žádná rezavá.
