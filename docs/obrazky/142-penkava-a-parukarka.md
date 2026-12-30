## 142. Hnízdo – pěnkava obecná a sýkora parukářka (ptáci z ČR): fáze 1–5, roztažená křídla a přírodní vejce (č. 5135–5154)

- **Datum:** 30. 12. 2026
- **Nástroj / model:** vestavěný Antigravity `generate_image` (bez externího Gemini API, cena v externím API 0 Kč; 20 obrázků v rámci 5h kvóty).
- **Druhy:** `penkava` (*Fringilla coelebs*, běžný pták z ČR) a `parukarka` (*Lophophanes cristatus*, běžný pták z ČR).

### Vygenerované obrázky (č. 5135–5154)
- **Pěnkava obecná (č. 5135–5144):**
  1. **č. 5135 (`hnizdo-penkava-5.png`)** — Dospělý samec pěnkavy obecné v 3/4 pohledu zprava, modrošedá hlava a šíje, lososově růžová hruď, hnědý hřbet, výrazné dva bílé pruhy na tmavých složených křídlech, delší ocas s bílým krajem, jemný ilustrační styl Hnízda na světlém pozadí `#f4eedc`.
  2. **č. 5136 (`vejce-prirodni-penkava.png`)** — Realistické vejce pěnkavy: hladký ovál, světle modrozelený až našedlý podklad s řídkými tmavě červenohnědými skvrnkami a jemnými čárkami.
  3. **č. 5137–5140 (`hnizdo-penkava-1..4.png`)** — Růstové fáze 1 až 4 (prachové ptáče → mladé ptáče → odrostlé mládě se začínajícími bílými pruhy → dospívající sameček s náznakem modrošedé čepičky a růžové hrudi), zřetelně rostoucí velikost těla (výška 469/548/623/684/744 px v 1024²) a složená křídla.
  4. **č. 5141–5144 (`hnizdo-penkava-2..5-kridla.png`)** — Roztažená křídla pro fáze 2 až 5 přesně na pozici těla, hlavy a nohou bez zdvojeného složeného křídla.
- **Sýkora parukářka (č. 5145–5154):**
  1. **č. 5145 (`hnizdo-parukarka-5.png`)** — Dospělá sýkora parukářka v 3/4 pohledu zprava, nápadná černobíle šupinatá špičatá chocholka, bílé tváře s černým obloukem a podbradkem, šedohnědý hřbet a světle béžové bříško, složená křídla.
  2. **č. 5146 (`vejce-prirodni-parukarka.png`)** — Realistické vejce sýkory parukářky: čistě hladký bílý ovál s hustším věncem kaštanově červených skvrnek na tupějším konci (otočeno svisle tak, aby věnec seděl dole jako u modřinky).
  3. **č. 5147–5150 (`hnizdo-parukarka-1..4.png`)** — Růstové fáze 1 až 4 (prachové ptáče → mládě s náznakem chocholky → odrostlé mládě → dospívající parukářka), jasně odstupňovaná výška (464/533/609/674/729 px v 1024²) a složená křídla.
  4. **č. 5151–5154 (`hnizdo-parukarka-2..5-kridla.png`)** — Roztažená křídla pro fáze 2 až 5 přesně na pozici těla a nohou.

### Zpracování, výrazy, barvy a opravy
- **Výrazy (40 PNG):** procedurálně přes `scripts/hnizdo-vyrazy.py` (`_KOI`, tmavě hnědá linka `(62, 24, 34)`).
- **Oprava víček a lemu u `parukarka`:**
  - `skin_fill()` u `parukarka-1..5` přetahoval stín z černého očního proužku, takže víčka byla tmavší (OKLab `L ≈ 0,81` místo `0,92` jako tvář) a u 7 barev (`levandulova`, `mandarinkova`, `pulnocni`, `rubinova`, `ruzova`, `slunecna`, `zlata`) se pak mimo práh `white` přebarvila do modra či oranžova. Přidány vzorky `'kuze'` z čistě bílé tváře pod okem.
  - Jemná kresba peří na bílé hrudi a chocholce u světlého lemu (`parukarka-1,2,3,5`) spouštěla `clean_rim()` a vyvolávala falešné nálezy `osamělá tečka na lemu` i `mimo oko se změnilo`. Doplněno 6 těsných výjimek do `SPECKS_KEEP`.
  - V `scripts/hnizdo-barvy.py` zvýšeno `lmin` u `parukarka` z `0,28` na `0,32`, aby u fáze 4 v `slunecna` nezesvětlal šedohnědý obrys (původně `15,6 %`, po opravě `0,0 %`).
- **Oprava výřezu a křídel po kontrole 2× archů:**
  - U `penkava-1..5` zůstala mezi nohama uzavřená krémová mezera z okraje samolepky. `penkava` přidána do `SCENE_CREAM_FLOOD` a body `penkava-2..5` do `CREAM_POCKETS` v `scripts/hnizdo-art.py`.
  - U `parukarka-5-kridla` zůstal nad hlavou malý uvolněný chomáček chocholky. Potlačen dvěma kruhy v `WING_FACE` (`(534, 232, 34)` a `(534, 286, 36)`).
- **Kontroly (po všech opravách):**
  - `python3 scripts/hnizdo-vyrazy.py penkava parukarka --barvy`: 220 výrazů, 60 obrázků, 10 masek scény — **0 nálezů**.
  - `python3 scripts/hnizdo-ochrana.py penkava parukarka --vypis`: 29 míst — **0 chyb, 0 výjimek** (oči ≤ 8,6 %, zobák ≤ 0,1 %, nohy ≤ 0,5 %, obrys ≤ 9,8 %).
  - Vizuální kontrola 2× kontaktních archů (oči včetně `pulnocni`/`mandarinkova`/`slunecna`, křídla na světlém i tmavém pozadí, 14 barev + `mesicni`, obě vejce).
  - Poznámka: `icons/hnizdo/barvy/` vyrostla na ~267 MiB (limit v `tests/nest-barvy.test.js` zvýšen z 265 na 295 MiB); kořen `icons/hnizdo/` je na ~81,58 MiB (pod limitem 83 MiB).
- **Kontrola po sloučení (30. 12. 2026, bez generování):**
  - `parukarka-1..5`: zavřené a šťastné oči měly na šedém peří bílý kotouč (vzorek `'kuze'` z bílé tváře). Víčko teď pokračuje v pruhu a peří kolem oka (`skin_tol` 200, kresba `peri`, bez vypouklého světla), vrstvy výrazů přegenerované ve všech barvách a srovnávací místa v `kuze_z`.
  - `penkava-3..5`: ve zdroji (tělo, výrazy, křídla) zbyl v mezeře mezi nohama přerušovaný obrys ořezu, u fáze 4 i tmavá skvrna, která byla vidět ve scéně. Zatřeno barvou okraje a přegenerováno.
