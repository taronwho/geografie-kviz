## 134. Hnízdo – dudek chocholatý (ptáci z ČR): fáze 1–5, roztažená křídla a přírodní vejce přes Antigravity `generate_image` (č. 5105–5114)

**Stav: vygenerováno, převedeno, zkontrolováno a zapojeno (29. 12. 2026, schéma 128).**

- **Dudek chocholatý** (`dudek`, *Upupa epops*, `vzacne`, `bird: true`, `g: 'm'`, `wings: true`, `paint: true`) — všech 5 zřetelně odlišených fází růstu (od holátka bez chocholky přes rostoucí špičky a složenou chocholku F4 po plnou vějířovitou korunku F5), 4 snímky roztažených křídel (F2–F5) a realistické oválné bledě modrozelené přírodní vejce (`vejce-prirodni-dudek`).

### Model, počet obrázků a cena

- **Zdroj:** vestavěný nástroj `generate_image` v Antigravity (0 Kč z externího Gemini API; po 12 obrázcích — 10 obrázcích dudka a 2 připravených náhledech vlhy pestré na příště — narazil nástroj na 5hodinový limit kvóty, externí API nebylo podle přání uživatele použito).
- **Vygenerováno pro dudka (č. 5105–5114, 10 obrázků, 0 Kč z API):** dospělý F5 (`hnizdo-dudek-5.png`), přírodní vejce (`vejce-prirodni-dudek.png`), fáze F1–F4 (`hnizdo-dudek-1..4.png`) a roztažená křídla F2–F5 (`hnizdo-dudek-2..5-kridla.png`).
- **Procedurální výrazy očí (20 obrázků, 0 Kč):** všechny čtyři výrazy (`zavrene`, `stastne`, `smutne`, `velke`) pro F1–F5 složeny z vlastního těla přes `scripts/hnizdo-vyrazy.py` (`VSE`).

### Prompty

- **Styl:** ručně kreslená 2D samolepka ve stylu ptáků Hnízda (reference `hnizdo-stehlik-5.png` a `vejce-prirodni-stehlik.png`), tmavě vínový obrys `#3a1b20`, hladké cel-shading stínování, tenký krémový lem `#fbf4e2`, jednolité tmavě šedé pozadí `#2d3034`, bez stínu, rekvizit a textu.
- **Těla F1–F5:** klidný tříčtvrteční postoj doprava na společné linii nohou (88 % výšky), křídla úhledně složená u těla, výrazné rozlišení fází velikostí i tvarem chocholky a zobáku (F1 sedící chmýřové kuřátko bez chocholky, F2 malé mládě se 4–5 špičkami, F3 poloviční chocholka, F4 složená dozadu položená chocholka, F5 plná otevřená vějířovitá korunka).
- **Roztažená křídla F2–F5:** úprava vlastního těla (hlava, oko, chocholka, zobák, hruď, ocas i nohy beze změny, složené křídlo odstraněno, obě pruhovaná křídla roztažená).
- **Přírodní vejce:** realistické hladké oválné vejce dudka chocholatého v bledě modrozeleném až šedoolivovém odstínu bez prasklin a přesahů.

### Zpracování, kontrola a opravy (29. 12. 2026)

- **`scripts/hnizdo-art.py`:** `dudek` přidán do `SCENE_CREAM_FLOOD`, `WINK_MAIN_EYE`, `HEAD_HOLE_FILL`, `WING_FOLDS`, `WING_SEATED`, `WING_FINE`; `hnizdo-dudek-2` přidán do `SCENE_FLOOD_OFF` a `SCENE_REACH_OF` (`12`), aby bílá špička chocholky zůstala neporušená.
- **`scripts/hnizdo-barvy.py` a `scripts/hnizdo-ochrana.json`:** pravidlo `BIRD` s přesně změřenými 512px souřadnicemi očí, zobáku a nohou (včetně ochrany v `cut`).
- **Kontrola:** 2× kontaktní archy očí (F1–F5 × 6 stavů), roztažených křídel (světlé i tmavé pozadí) a všech barevných variant zkontrolovány okem. `python3 scripts/hnizdo-vyrazy.py dudek --barvy`: **110 výrazů, 30 obrázků a 5 masek scény, 0 nálezů**.

### Kontrola po sloučení a opravy (29. 12. 2026)

- **Barvy:** pravidlo `BIRD` nechávalo u kořene zobáku oranžový flek, na břiše skvrny a křídla měla jinou barvu než tělo. Nové vlastní pravidlo `hue` (jako stehlík a poštolka) přebarví jen skořicové peří, černé a bílé pruhy, zobák, nohy a oči zůstávají. Pruhy složeného křídla drží mnohoúhelníky `DUDEK_PRUHY`. Všechny vrstvy ve všech barvách jsou přegenerované.
- **Masky scény:** ve fázi 2 zůstával krém mezi nohama a u roztažených křídel maska ukusovala obrys špiček per a odkrývala místa bez peří (test hlásil 518 bodů, teď 0). Opraveno přes `SCENE_REACH_OF`, `SCENE_FLOOD_OFF` a body v `hnizdo-mezery.py`.
- **Bez nálezu:** oči, víčka a mrkání ve všech fázích, smutný výraz se složeným víčkem, vejce a skořápky, usazení fází.
- **Omezení zdrojů:** fáze 3 a 4 mají podobný postoj, liší se velikostí, chocholkou a délkou zobáku. Nový obrázek se kvůli tomu negeneroval.

### Co se nezkontrolovalo lokálně

- V pracovním VM není nainstalovaný lokální PostgreSQL ani Playwright: shoda `nest_admin_catalog()` byla ověřena v Node a nasazením migrace `127 → 128` do Supabase; plné SQL a E2E Playwright testy ověřuje CI na GitHub Actions.
