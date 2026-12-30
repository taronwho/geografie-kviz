## 144. Hnízdo – mlynařík dlouhoocasý (ptáci z ČR): fáze 1–5, roztažená křídla a přírodní vejce (č. 5155–5164)

- **Datum:** 30. 12. 2026
- **Nástroje / modely:**
  - **9 obrázků** přes vestavěný Antigravity `generate_image` (bez externího Gemini API, cena **0 Kč**): vejce, fáze 1–5 a roztažená křídla pro fáze 2, 4, 5.
  - **1 obrázek** (`mlynarik_3_kridla.jpg`) se souhlasem uživatele přes **Gemini REST Batch API** (`gemini-3.1-flash-lite-image`, úloha `batches/m06l4t3t56re1m9gly4uf6w34w6a9fatry7m`, `1 277` vstupních / `1 419` výstupních tokenů, cena cca **0,39 Kč**).
- **Druh:** `mlynarik` (*Aegithalos caudatus*, běžný pták z ČR).

### Vygenerované obrázky (č. 5155–5164)
1. **č. 5155 (`hnizdo-mlynarik-5.png`)** — Dospělý mlynařík dlouhoocasý v 3/4 pohledu zprava, kulaté načechrané tělíčko, sněhově bílá hlava, růžovohnědá ramena a boky, černobílá složená křídla a dlouhý stupňovitý ocas na plochém krémovém pozadí `#f4eedc`.
2. **č. 5156 (`vejce-prirodni-mlynarik.png`)** — Realistické vejce mlynaříka: drobný hladký krémově bílý ovál s jemným věncem rezavých teček na tupějším spodním konci (srovnané do šablony `vejce-prirodni-modrinka.png`).
3. **č. 5157–5160 (`hnizdo-mlynarik-1..4.png`)** — Růstové fáze 1 až 4 (prachové ptáče s krátkým ocáskem → mládě s hnědým nadočním proužkem → odrostlé mládě s delším ocasem a kouřovým proužkem → dospívající s mizícím proužkem a růžovými boky), zřetelně rostoucí výška a šířka těla (`353/409/456/497/520 px`, šířka `297/442/548/621/652 px` v 1024²).
4. **č. 5161–5164 (`hnizdo-mlynarik-2..5-kridla.png`)** — Roztažená křídla pro fáze 2 až 5 přesně na pozici těla, hlavy a nohou bez zdvojeného složeného křídla (SIFT `rot ≤ 0,04°`). Vzdálené oko viditelné v 3/4 pohledu u fází 1, 2 a 5.

### Zpracování, výrazy, barvy a opravy
- **Normalizace (`normalize_mlynarik.py`):** snížení prahu výplně krémového pozadí na `13`, aby bílé načechrané peří hlavy a břicha zůstalo neporušené bez děr; uzamčení blízkých i vzdálených očí (`LOCK_EYES`) na vrstvách křídel.
- **Výrazy (20 PNG):** procedurálně přes `scripts/hnizdo-vyrazy.py` (`_KOI`, `bulge: 0`, `skin_tol: 200`, linka `(62, 24, 34)`). U fází 1, 2 a 5 zakrývají `zavrene`, `stastne`, `smutne` a `velke` **obě** viditelná oka (blízké `'in': 1` i vzdálené `'in': -1`), `mrk` nechává blízké oko otevřené a vzdálené zavřené.
- **Oprava `SPECKS_KEEP` a vzdáleného oka F5:**
  - Jemná kresba peří na bílé hrudi, tváři a u ocasu spouštěla `clean_rim()` a vyvolávala falešné nálezy `osamělá tečka na lemu` i `mimo oko se změnilo`. Doplněny těsné výjimky pro `mlynarik-1..5`.
  - U `hnizdo-mlynarik-5` navíc `clean_rim()` odstranil vzdálené oko `(324, 240)` na okraji bílé hlavy — vráceno výjimkou `('hnizdo-mlynarik-5', 324, 240, 16, ...)`.
- **Oprava křídel a mezer:**
  - `WING_FACE` v `scripts/hnizdo-art.py` chrání vzdálená oka u `mlynarik-2` (`(620, 570, 22)`) a `mlynarik-5` (`(648, 480, 26)`), po opravě `eyeMax ≤ 3,72` na všech fázích 2–5.
  - Uzavřené krémové mezery mezi nohama, drápy a u zobáku přidány do `MEZERY` v `scripts/hnizdo-mezery.py` (bílé pruhy na křídle/ocase `mlynarik-3` do `NENI`). `hnizdo-mezery.py --kontrola mlynarik`: `9 masek, 0 nevyříznutých mezer`.
- **Přebarvení (`scripts/hnizdo-barvy.py`):** pravidlo `BIRD` bez masky `white`, takže se jemně přebarví celé bílé, růžové i hnědé peří (`mesicni` má `MOON_WHITE`, aby zůstala stříbřitě bílá). Oči chrání `eyes` s `oko_tma: 0,72` + těsné `balls` na přesně změřených tmavých oválech (blízké oko na `''`, `mrk`, `smutne`, `velke`; vzdálené oko F2/F5 na `''`, `smutne`, `velke`; u F4/F5 mírně zvětšeny na `11,5×9,5` a `12,5×10,5` + `5,0×8,0`), zobák a nohy chrání `cut`.
- **Velikost složek:** `icons/hnizdo/` cca `82,67 MiB` (limit v `tests/hnizdo-art.test.js` zvýšen z 83 na 95 MiB), `icons/hnizdo/barvy/` cca `268,84 MiB` (pod limitem 295 MiB).
- **Kontroly (po opravách):** `hnizdo-mezery.py --kontrola mlynarik` — `9 masek, 0 nevyříznutých mezer`; `hnizdo-vyrazy.py mlynarik --barvy` — `110 výrazů, lem 30 obrázků a 5 masek scény, nálezů 0`; `hnizdo-ochrana.py mlynarik --vypis` — `15 míst u 1 druhů: 0 chyb, 0 výjimek` (nejvýše `10,2 %` u F3 oči `slunecna`, F5 oči `6,5 %`, F4 oči `4,1 %`); křídla `4/4 ok` (`eyeMax ≤ 3,72`); vizuální kontrola výřezů očí F4/F5 bez bílého lemu.

### Oprava 30. 12. 2026: vínový obrys a víčko smutného oka

Zdroje od Antigravity neměly tmavý vínový obrys hry, bílé peří splývalo s krémovým lemem. Obrys (asi 6 bodů z 1024, barva 66, 16, 28) je dokreslený programově do všech 29 zdrojů podle hranice lemu, bez nového generování a bez kreditů. U křídel fází 2, 4 a 5 je v koutě mezi křídlem a ocasem doplněný lem, aby pod křídlem nevykukoval obrys složeného křídla. V `scripts/hnizdo-barvy.py` má smutné oko vlastní menší ochranu (`balls`), aby se víčko přebarvilo s hlavou a nezůstala nad ním šedá skvrna.
Vzdálené oko (fáze 1, 2 a 5) má ve `scripts/hnizdo-vyrazy.py` vlastní `skin_tol` 45, aby se do barvy víčka nedostal nový obrys.
